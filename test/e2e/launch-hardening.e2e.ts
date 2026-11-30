// Hardening found by the pre-launch review: answers and notices cannot flood anyone; a review account (whose password
// directory reviewers hold) reaches nobody real through circles; removal and declined requests stay meant; guests
// cannot hold every guest place; files save with the extension of what they are; a voice note is never a video.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { cleanName, sniff } from '../../src/attachments.ts';
import { browser, startRelay, type Relay } from './harness.ts';

describe('launch hardening', () => {
  let relay: Relay;
  let gizem = '', bob = '', carol = '', dana = '';
  let circle = '';

  before(async () => {
    relay = await startRelay({ guest: true });
    gizem = relay.klatsch.ensureUser('gizem', 'Gizem');
    bob = relay.klatsch.ensureUser('bob', 'Bob');
    carol = relay.klatsch.ensureUser('carol', 'Carol');
    dana = relay.klatsch.ensureUser('dana', 'Dana');
    relay.klatsch.ensureCircle('dana-own', dana);
    circle = relay.klatsch.createCircle(gizem, 'Crew');
    relay.klatsch.addMember(circle, bob, gizem);
    relay.klatsch.addMember(circle, carol, gizem);
  });
  after(async () => relay.close());

  it('answers stop at 60 a day, and many answers make one notice for the asker', () => {
    const q = relay.klatsch.askAround(gizem, circle, 'Where to eat?');
    const before = relay.notifications.length;
    for (let i = 0; i < 60; i++) relay.klatsch.answerQuestion(bob, q, `Place ${i}`);
    assert.throws(() => relay.klatsch.answerQuestion(bob, q, 'One more'), /60 times today/);
    assert.equal(relay.notifications.slice(before).filter((n) => n.startsWith('@gizem: ☕ Someone answered')).length, 1);
  });

  it('a busy room makes one notice per person, not one per message', () => {
    const room = relay.klatsch.space(gizem, circle).rooms[0]!.id;
    relay.klatsch.setCircleNotify(carol, circle, 'all');
    const before = relay.notifications.length;
    for (let i = 0; i < 10; i++) relay.klatsch.postRoomMessage(bob, room, `News ${i}`);
    assert.equal(relay.notifications.slice(before).filter((n) => n.startsWith('@carol:')).length, 1);
  });

  it('a review account makes, lists and joins no circles', () => {
    const password = relay.klatsch.setReviewAccount('reviewer', 'Directory Reviewer');
    assert.ok(password);
    const reviewer = (relay.db.prepare(`SELECT id FROM users WHERE handle = 'reviewer'`).get() as { id: string }).id;
    assert.throws(() => relay.klatsch.createCircle(reviewer, 'Reviewer lounge'), /demo friend only/);
    relay.klatsch.setListing(gizem, circle, true, 'A crew');
    assert.throws(() => relay.klatsch.requestToJoin(reviewer, circle), /demo friend only/);
  });

  it('a removed person is not let back in by an old request; a declined one waits a week', () => {
    relay.klatsch.setListing(gizem, circle, true, 'A crew');
    relay.klatsch.setHost(gizem, circle, bob, true);
    relay.klatsch.requestToJoin(dana, circle);
    relay.klatsch.addMember(circle, dana, gizem);
    relay.klatsch.setHost(gizem, circle, dana, true);
    relay.klatsch.removeMember(gizem, circle, dana);
    assert.throws(() => relay.klatsch.decideJoin(bob, circle, dana, true), /not waiting/);
    assert.equal(relay.klatsch.memberRole(dana, circle), undefined);
    const host = relay.db.prepare('SELECT 1 FROM circle_people WHERE circle_id = ? AND user_id = ?').get(circle, dana);
    assert.equal(host, undefined, 'no host role left waiting');
    const erin = relay.klatsch.ensureUser('erin', 'Erin');
    relay.klatsch.ensureCircle('erin-own', erin);
    relay.klatsch.requestToJoin(erin, circle);
    relay.klatsch.decideJoin(gizem, circle, erin, false);
    assert.throws(() => relay.klatsch.requestToJoin(erin, circle), /ask again in a week/);
  });

  it('a public circle is not listed in Explore', () => {
    const open = relay.klatsch.createCircle(gizem, 'Open house');
    relay.klatsch.setJoinLink(gizem, open, true);
    assert.throws(() => relay.klatsch.setListing(gizem, open, true, 'Come in'), /own join link/);
  });

  it('when every guest place is taken, the oldest guest who never made a friend makes room', () => {
    const t0 = Date.now();
    for (let i = 0; i < 300; i++) relay.klatsch.startGuest(t0 + i);
    const fresh = relay.klatsch.startGuest(t0 + 400);
    assert.ok(fresh, 'a new guest still gets in');
    const live = relay.db.prepare('SELECT count(*) AS n FROM users WHERE guest_expires_at IS NOT NULL').get() as { n: number };
    assert.equal(live.n, 300);
  });

  it('a file saves with the extension of what it is; a voice note with a video track is refused', async () => {
    const pdf = new Uint8Array([...Buffer.from('%PDF-1.4\n<html><script>x</script>'), ...Array(20).fill(32)]);
    assert.equal(cleanName('Invoice.hta', sniff(pdf)!), 'Invoice.pdf');
    assert.equal(cleanName('notes', sniff(pdf)!), 'notes.pdf');
    const mp3 = new Uint8Array([0xff, 0xfb, ...Array(20).fill(0)]);
    assert.equal(cleanName('x.html', sniff(mp3)!), 'x.mp3');
    const box = (type: string, body: number[]) => [0, 0, 0, 8 + body.length, ...Buffer.from(type), ...body];
    const video = new Uint8Array([...box('ftyp', [...Buffer.from('isom'), 0, 0, 0, 0]), ...box('hdlr', [0, 0, 0, 0, 0, 0, 0, 0, ...Buffer.from('vide'), ...Array(12).fill(0)])]);
    assert.equal(sniff(video), undefined);
    const audio = new Uint8Array([...box('ftyp', [...Buffer.from('M4A '), 0, 0, 0, 0]), ...box('hdlr', [0, 0, 0, 0, 0, 0, 0, 0, ...Buffer.from('soun'), ...Array(12).fill(0)])]);
    assert.equal(sniff(audio)?.mime, 'audio/mp4');
    // Over HTTP too: the download carries the safe name.
    relay.klatsch.addMember(relay.klatsch.friendCircle(gizem), bob, gizem);
    const id = relay.klatsch.sendMessage(gizem, '@bob', 'The invoice');
    const file = relay.klatsch.attachToMessage(gizem, id, { name: 'Invoice.hta', bytes: pdf });
    const bobB = await browser(relay, relay.loginLink(bob));
    const got = await bobB.fetchRaw(`/ui/attachments/${file.id}`);
    assert.match(got.headers.get('content-disposition') ?? '', /Invoice\.pdf/);
    assert.doesNotMatch(got.headers.get('content-disposition') ?? '', /\.hta/);
  });
});
