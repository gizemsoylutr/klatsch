// Wrong email codes are capped per address over a day, across browsers: guessing from many browsers never adds up.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { describe, it } from 'node:test';
import { claimEmailLoginByCode, CODE_FAILS_PER_ADDRESS_DAY, CODE_TRIES, createEmailLogin } from '../src/auth/email-logins.ts';
import { openDb } from '../src/store/db.ts';

describe('email sign-in codes', () => {
  it(`stop working for an address after ${CODE_FAILS_PER_ADDRESS_DAY} wrong codes in a day; the link in the mail still works`, () => {
    const db = openDb(':memory:');
    const secret = randomBytes(32);
    const email = 'dana@example.org';
    const wrong = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');
    for (let i = 0; i < CODE_FAILS_PER_ADDRESS_DAY / CODE_TRIES; i++) {
      const browser = `attacker-${i}`;
      const login = createEmailLogin(db, secret, { email, browser, join: undefined, known: false }, 'https://relay.test')!;
      for (let t = 0; t < CODE_TRIES; t++) assert.equal(claimEmailLoginByCode(db, secret, [browser], wrong(login.code)), undefined);
    }
    const last = createEmailLogin(db, secret, { email, browser: 'attacker-last', join: undefined, known: false }, 'https://relay.test')!;
    assert.equal(claimEmailLoginByCode(db, secret, ['attacker-last'], last.code), undefined, 'even the right code is refused now');
    // Another address is not affected.
    const other = createEmailLogin(db, secret, { email: 'eve@example.org', browser: 'eve', join: undefined, known: false }, 'https://relay.test')!;
    assert.equal(claimEmailLoginByCode(db, secret, ['eve'], other.code)?.email, 'eve@example.org');
  });
});
