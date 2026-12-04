// Records the README demo of asking a friend from a chat: docs/assets/ask-demo.gif (and .mp4 beside it).
// Left: a stand-in chat app showing Klatsch's real card (the MCP Apps host side, as in test/ui/chat-card.spec.ts),
// on the real MCP client. Right: Bob's real Klatsch page. Alice's AI drafts a question to Bob, she sends it,
// Bob answers on his page, and the answer shows up in Alice's card by itself.
//
//   npm run demo:record:ask      (needs Playwright's WebKit and ffmpeg on PATH)
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { webkit, type Page } from '@playwright/test';
import { agent, startRelay } from '../test/e2e/harness.ts';

const ASSETS = join(import.meta.dirname, '..', 'docs', 'assets');
const PANE = { width: 760, height: 860 };
const QUESTION = 'Customers see rows twice on page 2 of our orders list, and some never show up. Node.js API on Postgres with OFFSET paging. How did you fix this?';
const ANSWER = 'OFFSET skips and repeats rows when new ones arrive. Switch to a keyset cursor on (created_at, id), ORDER BY both, and return next_cursor. Add id as the tie-breaker, created_at alone is not unique.';
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A chat app's side of MCP Apps, enough for one card, with Alice's request above it and a caption below. */
const HOST = `<!doctype html><html><head><style>
  body { margin: 0; background: #F4F4F6; font: 16px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #1D1D1F; }
  header { padding: 14px 22px; font-weight: 600; border-bottom: 1px solid #E2E2E6; background: #FFF; }
  .chat { padding: 18px 22px 0; }
  .me { margin-left: auto; max-width: 80%; background: #1D1D1F; color: #FFF; padding: 10px 14px; border-radius: 16px; }
  .ai { max-width: 85%; margin: 12px 0; color: #3A3A3C; }
  iframe { display: block; width: 100%; height: 520px; border: 0; background: #FFF; border-radius: 14px; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
  #cap { position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); max-width: 90%; padding: 10px 16px; border-radius: 10px;
    background: rgba(29,29,31,.88); color: #FFF; font-weight: 500; }
</style></head><body>
<header>Alice's chat app</header>
<div class="chat">
  <div class="me">My orders list repeats and skips rows on page 2. Ask @bob on Klatsch how he fixed it.</div>
  <div class="ai">I drafted the question for Bob in the Klatsch card. Nothing goes until you click Ask.</div>
  <iframe id="card" sandbox="allow-scripts"></iframe>
</div>
<div id="cap"></div>
<script>
  const frame = document.getElementById('card');
  window.addEventListener('message', async (event) => {
    if (event.source !== frame.contentWindow) return;
    const msg = event.data;
    const reply = (result) => frame.contentWindow.postMessage({ jsonrpc: '2.0', id: msg.id, result }, '*');
    if (msg.method === 'ui/initialize') {
      reply({ protocolVersion: msg.params.protocolVersion, hostInfo: { name: 'demo-chat', version: '0' }, hostCapabilities: { serverTools: {}, updateModelContext: { text: {} } }, hostContext: { theme: 'light' } });
    } else if (msg.method === 'ui/notifications/initialized') {
      frame.contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: window.toolResult }, '*');
    } else if (msg.method === 'tools/call') {
      reply(await window.klatschCall(msg.params));
    } else if (msg.id !== undefined) {
      reply({});
    }
  });
</script></body></html>`;

/** Bob's page caption, in CSS only: Klatsch's pages run no script of ours. */
async function bobCaption(page: Page, text: string) {
  await page.addStyleTag({
    content: `body::after { content: ${JSON.stringify(text)}; position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); max-width: 90%;
      padding: 10px 16px; border-radius: 10px; background: rgba(29,29,31,.88); color: #FFF; font: 500 16px/1.4 -apple-system, system-ui, sans-serif; }`,
  });
}
const aliceCaption = (page: Page, text: string) => page.evaluate(`document.getElementById('cap').textContent = ${JSON.stringify(text)}`);

const relay = await startRelay();
const { klatsch } = relay;
const alice = klatsch.ensureUser('alice', 'Alice');
const bob = klatsch.ensureUser('bob', 'Bob');
klatsch.addMember(klatsch.friendCircle(alice), bob, alice);
const aliceChat = await agent(relay, relay.chatAppToken(alice), { dialogs: false, cards: true });
const card = ((await aliceChat.readResource('ui://klatsch/card.html')).contents[0] as { text: string }).text;

const videos = mkdtempSync(join(tmpdir(), 'klatsch-ask-demo-'));
const browser = await webkit.launch();
const left = await browser.newContext({ viewport: PANE, colorScheme: 'light', recordVideo: { dir: join(videos, 'a'), size: PANE } });
const right = await browser.newContext({ viewport: PANE, colorScheme: 'light', recordVideo: { dir: join(videos, 'b'), size: PANE } });
const a = await left.newPage();
const b = await right.newPage();
try {
  await b.goto(relay.loginLink(bob));
  await bobCaption(b, "Bob's Klatsch page");
  const asked = await aliceChat.call('ask_person', { handle: '@bob', question: QUESTION });
  await a.exposeFunction('klatschCall', async (params: { name: string; arguments: Record<string, unknown> }) => JSON.parse((await aliceChat.call(params.name, params.arguments)).raw));
  await a.setContent(HOST);
  await a.evaluate(`window.toolResult = ${JSON.stringify(JSON.parse(asked.raw))}; document.getElementById('card').srcdoc = ${JSON.stringify(card)};`);
  await aliceCaption(a, 'Her AI drafts the question. It cannot send it.');
  await pause(4500);

  const frame = a.frameLocator('#card');
  await aliceCaption(a, 'Alice reads it and clicks Ask.');
  await pause(1500);
  await frame.getByRole('button', { name: 'Ask', exact: true }).click();
  await frame.getByText('Waiting for their answer…').waitFor();
  await aliceCaption(a, 'Sent. The card waits for Bob.');

  await b.goto(`${relay.base}/ui`);
  await bobCaption(b, 'Bob gets the question, with Alice’s name.');
  await pause(2500);
  await b.getByText('asks you', { exact: false }).first().click();
  await b.waitForLoadState('load');
  await bobCaption(b, 'Bob opens it. Only he reads it.');
  await pause(1500);
  await b.getByLabel('Your answer').first().scrollIntoViewIfNeeded();
  await b.getByLabel('Your answer').first().pressSequentially(ANSWER, { delay: 12 });
  await bobCaption(b, 'Bob answers in a few lines and clicks Send answer.');
  await pause(1200);
  await b.getByRole('button', { name: 'Send answer' }).first().click();
  await b.waitForLoadState('load');
  await bobCaption(b, 'Only Alice reads it.');

  await frame.getByText(ANSWER.slice(0, 40)).waitFor({ timeout: 20_000 });
  await aliceCaption(a, "Bob's answer shows up in Alice's card by itself.");
  await pause(5000);
} catch (error) {
  console.error('BOB PAGE:', b.url(), (await b.locator('body').innerText()).slice(0, 1500));
  throw error;
} finally {
  await left.close();
  await right.close();
  await browser.close();
  await aliceChat.close();
  await relay.close();
}

const pick = (dir: string) => {
  const [file] = readdirSync(join(videos, dir)).filter((f) => f.endsWith('.webm'));
  if (!file) throw new Error(`No video in ${dir}.`);
  return join(videos, dir, file);
};
mkdirSync(ASSETS, { recursive: true });
const mp4 = join(ASSETS, 'ask-demo.mp4');
const gif = join(ASSETS, 'ask-demo.gif');
// Side by side, a thin divider, then an MP4 and a two-pass GIF (palette from the whole clip) at 1200px wide.
const stack = '[0:v]pad=iw+6:ih:0:0:color=0xE2E2E6[l];[l][1:v]hstack=inputs=2:shortest=1[v]';
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', pick('a'), '-i', pick('b'), '-filter_complex', stack, '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-vf', 'fps=12,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', gif], { stdio: 'inherit' });
rmSync(videos, { recursive: true, force: true });
console.log(`Wrote ${mp4} and ${gif}`);
