// Ask links in real browsers: Gizem makes a link from the menu; Ayşe, who has no account, opens it and taps
// Wednesday; Gizem sees the count; someone reports the link; Gizem closes it.
import { expect, test } from '@playwright/test';
import { startRelay, type Relay } from '../e2e/harness.ts';
import { person } from './people.ts';

test('a link anyone answers in a tap', async ({ browser }) => {
  const relay: Relay = await startRelay();
  const gizem = relay.klatsch.ensureUser('gizem', 'Gizem');
  relay.klatsch.ensureCircle('home', gizem);
  const g = await person(browser, relay, 'Gizem', import.meta.filename, relay.loginLink(gizem));
  await g.page.locator('details.menu > summary').click();
  await g.click(g.page.getByRole('link', { name: 'Ask links' }));
  await g.page.getByLabel('Your question').fill('Which evening works for dinner?');
  await g.page.getByLabel('Choices (optional, one per line)').fill('Tuesday\nWednesday\nThursday');
  await g.click(g.page.getByRole('button', { name: 'Make a link' }));
  const link = (await g.page.locator('code.copyable').innerText()).trim();
  await g.shot('ask-link-made.png');

  const a = await person(browser, relay, 'Ayşe', import.meta.filename, undefined, { member: false });
  await a.open(link);
  await expect(a.page.getByRole('heading', { level: 1 })).toContainText('Which evening works for dinner?');
  await a.shot('ask-link-answer.png');
  await a.page.getByLabel('Your name (optional)').fill('Ayşe');
  await a.click(a.page.getByRole('button', { name: 'Wednesday' }));
  await expect(a.page.getByText('Thanks. Your answer is in.')).toBeVisible();
  await a.shot('ask-link-thanks.png');
  await a.click(a.page.getByRole('button', { name: 'Report this link' }));
  await expect(a.page.getByText('The link is reported')).toBeVisible();

  await g.open(g.page.url());
  await expect(g.page.locator('ul.tally')).toContainText('Wednesday');
  await expect(g.page.locator('li.answer')).toContainText('Ayşe');
  await g.shot('ask-link-answers.png');
  await g.click(g.page.getByRole('button', { name: 'Close the link' }));
  await expect(g.page.getByText('1 answer · closed')).toBeVisible();
  for (const p of [g, a]) await p.expectCleanBrowser();
  for (const p of [g, a]) await p.context.close();
  await relay.close();
});
