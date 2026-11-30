import { legal, type Operator } from '../copy/legal.ts';
import { html, raw } from 'hono/html';
import { copy } from './copy.ts';

/**
 * Contrast (WCAG AA): --soft only on text of 22px and more; smaller grey text is --muted. White button text sits
 * on --button, which stays #0071E3 in dark mode too (#0A84FF would give 3.7:1); accent text on --accent-soft
 * uses --accent-text.
 *
 * The look of every web page: a white canvas, two-tone headings (the second half in a soft grey), pill
 * buttons, one blue accent, dark mode from the system setting. Inline stylesheets only, constants (the CSP
 * allows inline styles and nothing else), the system font stack, no web fonts, no scripts. Icons are inline
 * SVG, which needs no source. Never purple and never Inter: klatch.dev is another product and looks like that.
 */
const TOKENS = `
:root {
  color-scheme: light dark;
  --bg: #FFFFFF; --sunk: #F5F5F7; --fg: #1D1D1F; --soft: #86868B; --muted: #6E6E73; --line: #E8E8ED;
  --accent: #0071E3; --accent-soft: #E8F1FC; --accent-text: #0058B0; --button: #0071E3; --ink: #FFFFFF; --chip: #F0F0F5;
  --good: #1E7A34; --good-soft: #E8F6EC; --warn: #8A4B00; --warn-soft: #FFF4E5; --look: #FF9F0A;
  --bar: rgba(255,255,255,0.82);
  --sheet: 0 20px 50px -20px rgba(0,0,0,0.25), 0 0 0 1px rgba(0,0,0,0.05);
  --sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
}
/* Night or day: the device decides (Auto), unless the person chose one in the menu (data-theme on <html>). */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #000000; --sunk: #1C1C1E; --fg: #F5F5F7; --soft: #6E6E73; --muted: #A1A1A6; --line: #2C2C2E;
    --accent: #0A84FF; --accent-soft: #0A2A4A; --accent-text: #6CB4FF; --chip: #2C2C2E;
    --good: #30D158; --good-soft: #12301B; --warn: #FFB340; --warn-soft: #3A2A12;
    --bar: rgba(0,0,0,0.78);
    --sheet: 0 20px 50px -20px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.1);
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
    --bg: #000000; --sunk: #1C1C1E; --fg: #F5F5F7; --soft: #6E6E73; --muted: #A1A1A6; --line: #2C2C2E;
    --accent: #0A84FF; --accent-soft: #0A2A4A; --accent-text: #6CB4FF; --chip: #2C2C2E;
    --good: #30D158; --good-soft: #12301B; --warn: #FFB340; --warn-soft: #3A2A12;
    --bar: rgba(0,0,0,0.78);
    --sheet: 0 20px 50px -20px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.1);
}
:root[data-theme="light"] { color-scheme: light; }
*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; background: var(--bg); color: var(--fg);
  font: 15px/1.5 var(--sans); -webkit-font-smoothing: antialiased; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
a:focus-visible, button:focus-visible, input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
h1, h2, h3, p, ul, ol { margin: 0; }
h1 span, h2 span { color: var(--soft); }
.cup { width: 28px; height: 28px; border-radius: 8px; background: var(--accent); color: #FFFFFF; display: grid; place-items: center; flex-shrink: 0; }
.cup.lg { width: 52px; height: 52px; border-radius: 14px; padding: 0; min-height: 0; }
`;

const STYLE = `${TOKENS}
code, .cmd { font: 13px/1.6 var(--mono); }
.top { position: sticky; top: 0; z-index: 1; background: var(--bar); border-bottom: 1px solid var(--line);
  -webkit-backdrop-filter: saturate(180%) blur(20px); backdrop-filter: saturate(180%) blur(20px); }
.top-in { max-width: 1080px; margin: 0 auto; min-height: 56px; padding: 8px 24px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; }
.mark { display: flex; align-items: center; gap: 9px; color: var(--fg); font-size: 16px; font-weight: 600; }
.mark:hover, .tabs a:hover { text-decoration: none; }
.tabs { display: flex; gap: 2px; }
.tabs a { padding: 6px 12px; border-radius: 8px; color: var(--muted); font-size: 14px; text-align: center; }
.tabs a:hover { color: var(--fg); }
.tabs a[aria-current="page"] { color: var(--fg); background: var(--chip); font-weight: 500; }
.me { margin-left: auto; display: flex; align-items: center; gap: 8px; font-size: 14px; min-width: 0; }
.me .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 220px; }
.avatar { width: 30px; height: 30px; border-radius: 999px; background: var(--chip); color: var(--fg); display: inline-grid; place-items: center;
  font-size: 13px; font-weight: 600; flex-shrink: 0; }
.avatar.blue { background: var(--accent); color: var(--ink); }
.avatar.lg { width: 44px; height: 44px; font-size: 18px; }

/* Room at the bottom for the phone's own bars (Safari's address pill floats over the page): the last button scrolls clear. */
main.page { width: 100%; max-width: 980px; margin: 0 auto; padding: 40px 24px calc(96px + env(safe-area-inset-bottom)); }
.ph { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 16px; }
.ph h1 { font: 700 34px/1.12 var(--display); letter-spacing: -0.025em; overflow-wrap: anywhere; }
.ph .end { margin-left: auto; }
.chips { list-style: none; padding: 0; margin-top: 14px; display: flex; flex-wrap: wrap; gap: 8px; }
.chips li { font-size: 13px; padding: 5px 12px; border-radius: 999px; background: var(--chip); color: var(--muted); }
.chips b { color: var(--fg); }
.chips .hot { background: var(--accent-soft); color: var(--accent-text); }
.chips .hot b { color: var(--accent-text); }
.sec { margin-top: 36px; min-width: 0; }
.sec > h2 { font-size: 13px; font-weight: 600; color: var(--muted); margin-bottom: 10px; }
.sec > h2 em { font-style: normal; font-weight: 400; color: var(--muted); }
.sec > h2.big { font: 600 22px/1.2 var(--display); letter-spacing: -0.015em; color: var(--fg); margin-bottom: 0; }
.list { list-style: none; padding: 0; border-top: 1px solid var(--line); }
.list .list { border-top: none; padding-left: 28px; }
.list.plain { border-top: none; }
.item { display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: flex-start; padding: 16px 0; border-bottom: 1px solid var(--line); }
.list .list .item { border-bottom: none; border-top: 1px solid var(--line); }
.main { flex: 999 1 260px; min-width: 0; display: grid; gap: 4px; overflow-wrap: anywhere; }
.t { font-weight: 600; }
.m { font-size: 13px; color: var(--muted); font-weight: 400; }
.acts { flex: 1 1 auto; display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; align-items: center; }
.item form.answer { flex: 1 1 100%; display: grid; gap: 8px; margin-left: 50px; }
.item form.answer label { font-weight: 600; font-size: 14px; }
.item form.answer textarea { width: 100%; font: inherit; color: var(--fg); background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; resize: vertical; }
.item form.answer button { justify-self: start; }
.item .files { display: flex; flex-wrap: wrap; gap: 6px 14px; }
.item form.answer input[type=file] { font: inherit; font-size: 13px; }
.kind { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; flex-shrink: 0; font-size: 14px; font-weight: 600; }
.kind.ask { background: var(--accent-soft); color: var(--accent-text); }
.kind.draft { background: var(--warn-soft); color: var(--warn); }
.dot { width: 8px; height: 8px; margin-top: 7px; border-radius: 999px; background: var(--soft); flex-shrink: 0; }
.dot.looking { background: var(--look); }
.dot.solved, .dot.live { background: var(--good); }
.dot.want-to-discuss { background: var(--accent); }
.dot.tried { background: var(--warn); }
.pill { display: inline-block; font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 999px; background: var(--chip); color: var(--muted); }
.pill.open { background: var(--good-soft); color: var(--good); }
.pill.warn { background: var(--warn-soft); color: var(--warn); align-self: flex-start; }
.flag { padding: 6px 10px; border-radius: 8px; background: var(--warn-soft); color: var(--warn); font-size: 13px; text-align: left; justify-self: start; overflow-wrap: anywhere; }
.flag code { font-size: 12px; }
.offer { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 20px; padding: 18px 20px; margin-bottom: 28px; border-radius: 14px; background: var(--sunk); }
.offer .main { flex: 1 1 280px; min-width: 0; }
.offer h2 { font: 600 17px/1.3 var(--display); }
.offer p { color: var(--muted); font-size: 14px; margin-top: 4px; }
.offer .acts { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.offer form { display: contents; }
.hint { font-size: 13px; color: var(--muted); margin-top: 10px; max-width: 72ch; }
.split { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 0 32px; }
.thread { list-style: none; padding: 0; margin: 0 0 16px; display: grid; gap: 10px; }
.msg { max-width: min(80%, 560px); background: var(--sunk); border-radius: 14px 14px 14px 4px; padding: 10px 14px; display: grid; gap: 4px; overflow-wrap: anywhere; justify-self: start; }
.msg.mine { justify-self: end; background: var(--chip); border-radius: 14px 14px 4px 14px; }
.msg p { white-space: pre-wrap; }
.msg .files a { font-size: 14px; }
.reply { display: grid; gap: 8px; margin-top: 8px; }
.reply textarea { min-height: 80px; width: 100%; font: inherit; color: var(--fg); background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; resize: vertical; }
.reply input[type=file] { font: inherit; font-size: 13px; }
.reply .acts { display: flex; justify-content: flex-end; }
.conn { background: var(--sunk); border-radius: 14px; padding: 16px; display: grid; gap: 10px; overflow-wrap: anywhere; }
.conn + .conn { margin-top: 12px; }
.conn .who { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.conn .who .main { flex-basis: 140px; gap: 0; }
.group { border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.row { display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; padding: 14px 16px; }
.row + .row { border-top: 1px solid var(--line); }
.row .main { gap: 2px; }
.cmd { display: block; background: var(--sunk); border-radius: 10px; padding: 12px 14px; white-space: pre-wrap; overflow-wrap: anywhere; text-align: left; }
.cmd + .cmd, .hint + .cmd { margin-top: 10px; }
.seg { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 2px; border-radius: 9px; background: var(--chip); }
.seg a { padding: 5px 12px; border-radius: 7px; color: var(--muted); font-size: 13px; }
.seg a:hover { text-decoration: none; color: var(--fg); }
.seg a[aria-current="true"] { background: var(--bg); color: var(--fg); box-shadow: 0 1px 2px rgba(0,0,0,0.12); }

form { display: inline; margin: 0; }
button, a.button { font: inherit; font-size: 13px; font-weight: 500; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 32px; padding: 6px 14px; border-radius: 999px; border: none; background: var(--chip); color: var(--fg); cursor: pointer; text-align: center; }
a.button:hover { text-decoration: none; }
button.primary, a.button.primary { background: var(--button); color: var(--ink); }
button.link { background: transparent; color: var(--accent); padding: 4px 6px; min-height: 28px; border-radius: 6px; font-weight: 400; }
button.link:hover { text-decoration: underline; }
button.mic { width: 44px; height: 44px; min-height: 44px; padding: 0; border-radius: 999px; font-size: 20px; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
button.mic.on { background: #FF3B30; color: #FFFFFF; transform: scale(1.15); }
.msg audio { width: 260px; height: 40px; display: block; }
svg.ic { display: inline-block; vertical-align: -0.2em; flex-shrink: 0; }
.lg, .sheet button, .sheet a.button { min-height: 44px; padding: 10px 22px; font-size: 15px; }
input[type="email"], input[name="code"], input[name="handle"], input[name="how"] { font: inherit; width: 100%; min-height: 42px; padding: 8px 12px; border-radius: 10px;
  border: 1px solid var(--line); background: var(--sunk); color: var(--fg); }
input[name="code"] { font: 600 22px var(--mono); letter-spacing: 0.15em; text-align: center; text-transform: uppercase; min-height: 52px; }
.field { display: flex; flex-wrap: wrap; gap: 8px; }
.field input { flex: 1 1 220px; width: auto; }

.switch { position: relative; width: 51px; height: 31px; min-height: 31px; padding: 0; border-radius: 999px; background: var(--chip); flex-shrink: 0; }
.switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 999px; background: #FFFFFF; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
.switch[aria-checked="true"] { background: var(--good); }
.switch[aria-checked="true"]::after { left: 22px; }

/* Thanks: the author's own count on Home, and the button that becomes a quiet "Thanked". */
.helped { display: flex; flex-wrap: wrap; gap: 10px 12px; align-items: center; margin-top: 18px; padding: 12px 16px; border-radius: 14px; background: var(--sunk); }
.helped .main { flex-basis: 200px; gap: 0; }
.helped .end { margin-left: auto; font-size: 13px; }
.heart { width: 34px; height: 34px; border-radius: 999px; display: grid; place-items: center; background: var(--accent-soft); color: var(--accent-text); flex-shrink: 0; }
button.thanks { background: var(--accent-soft); color: var(--accent-text); }
.thanked { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 6px 14px; border-radius: 999px; font-size: 13px; color: var(--muted); box-shadow: 0 0 0 1px var(--line) inset; }
.sheet .thanked { justify-content: center; min-height: 44px; }
/* What the agent thanked for the person, each with an Undo. */
.agent-thanks { margin-top: 12px; padding: 10px 16px; border-radius: 14px; background: var(--sunk); font-size: 14px; }
.agent-thanks ul { list-style: none; margin: 0; padding: 0; }
.agent-thanks li { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--fg); }
.agent-thanks li svg { color: var(--accent-text); }
.agent-thanks p { margin: 6px 0 0; font-size: 13px; }

.choice { border: none; margin: 0; padding: 0; min-width: 0; display: grid; gap: 8px; justify-items: start; text-align: left; }
.choice legend { padding: 0; margin-bottom: 8px; font-size: 13px; color: var(--muted); }
.choice .options { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 2px; border-radius: 9px; background: var(--chip); }
.choice label { display: block; position: relative; cursor: pointer; }
.choice label > span { display: block; padding: 6px 14px; border-radius: 7px; font-size: 13px; color: var(--muted); }
.choice input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
.choice .why label { display: flex; gap: 8px; align-items: flex-start; cursor: pointer; }
.choice .why input { position: static; opacity: 1; width: auto; height: auto; margin: 3px 0 0; flex-shrink: 0; }
/* The radio sits right before its text: sibling selectors work in every browser, unlike :has(). */
.choice input:checked + span { background: var(--bg); color: var(--fg); font-weight: 500; box-shadow: 0 0 0 1px var(--line), 0 1px 2px rgba(0,0,0,0.12); }
.choice input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
.choice .why { font-size: 12px; color: var(--muted); margin: 0; }
/* Only where :has() works is the note of the other option hidden; elsewhere both notes show. */
.choice:has(input[value="open"]:checked) .why-ask, .choice:has(input[value="ask"]:checked) .why-open { display: none; }

/* Where an open note is readable: one checkbox per circle. */
.circles { border: none; margin: 0; padding: 0; min-width: 0; display: grid; gap: 6px; justify-items: start; text-align: left; }
.circles legend { padding: 0; margin-bottom: 6px; font-size: 13px; color: var(--muted); }
.circles label { display: flex; align-items: center; gap: 8px; font-size: 14px; cursor: pointer; }
.circles input { width: 18px; height: 18px; margin: 0; accent-color: var(--button); flex-shrink: 0; }
.circles .why { font-size: 12px; color: var(--muted); margin: -2px 0 0 26px; }
/* For a solved sip, what ticking a public circle means follows the picked visibility, where :has() works. */
:is(form, .item):has(input[name="visibility"][value="open"]:checked) .circles .why-ask,
:is(form, .item):has(input[name="visibility"][value="ask"]:checked) .circles .why-open { display: none; }

/* A link card: the title, and the host on a line of its own, so a title cannot pass for another site. */
.src { text-align: left; display: grid; gap: 2px; padding: 12px 14px; border-radius: 12px; box-shadow: 0 0 0 1px var(--line) inset; overflow-wrap: anywhere; }
.src-k { font-size: 11px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
.src .url { font-size: 11px; color: var(--muted); margin-top: 4px; }
.srcline { font-size: 14px; }
.host { color: var(--fg); font-weight: 600; }

main.center { flex-grow: 1; display: grid; place-items: center; padding: 48px 16px; }
.sheet { width: min(420px, 100%); border-radius: 18px; box-shadow: var(--sheet); background: var(--bg); padding: 30px 28px 26px;
  display: grid; gap: 14px; text-align: center; overflow-wrap: anywhere; }
.sheet > .cup, .sheet > .ok, .sheet > .pair { justify-self: center; }
.sheet h1 { font: 600 22px/1.25 var(--display); letter-spacing: -0.01em; }
.sheet .sub { color: var(--muted); }
.sheet .quote { text-align: left; background: var(--sunk); border-radius: 12px; padding: 12px 14px; }
.sheet .quote .m { display: block; font-size: 12px; }
.sheet .fine { font-size: 12px; color: var(--muted); }
.sheet .flag { justify-self: stretch; }
.sheet ul.sub { text-align: left; margin: 0; padding-left: 20px; display: grid; gap: 6px; }
.sheet form { display: grid; gap: 10px; }
.mailapps { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.sheet .mailapps a.button { min-height: 36px; padding: 6px 14px; font-size: 13px; }
.tags { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; list-style: none; padding: 0; }
.tags li { font-size: 12px; padding: 2px 9px; border-radius: 999px; background: var(--chip); color: var(--muted); }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.two button { width: 100%; }
.pair { display: flex; }
.pair .avatar + .avatar { margin-left: -8px; box-shadow: 0 0 0 3px var(--bg); }
.ok { width: 52px; height: 52px; border-radius: 999px; background: var(--good-soft); color: var(--good); display: grid; place-items: center; font-size: 26px; }
.ok.muted { background: var(--chip); color: var(--muted); }

/* Sign-in: one narrow column, and every line of text starts at the same left edge. */
/* One block in the middle of the screen, on a phone as on a wide screen: the sign, the words, the ways in. */
main.signin { flex-grow: 1; display: flex; justify-content: center; align-items: center; width: 100%; padding: 32px 24px calc(32px + env(safe-area-inset-bottom)); }
.chat { width: 100%; max-width: 360px; display: flex; flex-direction: column; gap: 20px; }
.chat .lockup { align-self: center; margin-bottom: 28px; }
/* Centred, like the ways in under it: one axis for the sign, the words, the buttons and the links. */
.chat .words h1 { text-align: center; }
.chat .more details.keeps summary { margin: 0 auto; }
/* A small, quiet entrance: the words knock once, the rest rises in. None for people who asked for less motion. */
@keyframes knock { 0%, 100% { transform: none; } 20% { transform: translateX(-3px) rotate(-0.6deg); } 40% { transform: translateX(3px); } 60% { transform: translateX(-2px); } 80% { transform: translateX(1px); } }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.chat .words .first { display: inline-block; animation: knock 520ms ease-in-out 200ms 1 both; }
.chat .words .sub, .chat .ways, .chat .mailway, .chat form.composer, .chat .more, .chat > p, .chat > ul, .chat > form { animation: rise 420ms cubic-bezier(0.2, 0.7, 0.2, 1) both; }
.chat .words .sub { animation-delay: 650ms; }
.chat .ways { animation-delay: 800ms; }
.chat .mailway { animation-delay: 900ms; }
.chat > p, .chat > ul { animation-delay: 650ms; }
.chat form.composer, .chat > form { animation-delay: 900ms; }
.chat .more { animation-delay: 1000ms; }
@media (prefers-reduced-motion: reduce) { .chat *, .chat { animation: none !important; } }
/* A page someone opens to answer at once (an Ask link): no entrance, the choices are there. */
.chat.still *, .chat.still { animation: none !important; }
.chat.still > p, .chat.still > p.lead { text-align: center; }
.chat .more p.promo { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; margin: 8px 0 0; color: var(--muted); }
.chat .more a.pill { display: inline-flex; align-items: center; height: 30px; padding: 0 12px; border-radius: 999px; box-shadow: 0 0 0 1px var(--line) inset; color: var(--fg); font-weight: 500; }
.chat .more a.pill:hover { text-decoration: none; background: var(--sunk); }
.chat .more form button.link { font-size: 12px; color: var(--soft); min-height: 0; }
.chat .lockup { display: inline-flex; align-items: center; gap: 8px; color: var(--fg); font: 600 15px/1 var(--display); }
.chat .lockup:hover { text-decoration: none; }
.chat .lockup .cup { width: 26px; height: 26px; border-radius: 7px; }
.chat .words h1 { font: 700 32px/1.1 var(--display); letter-spacing: -0.025em; }
.chat .words h1 .sub { color: var(--soft); display: block; }
.chat .words h1 .first { color: var(--fg); }
.chat > p, .chat > ul { font-size: 14px; color: var(--muted); margin: 0; }
.chat > p.lead { font-size: 15px; color: var(--fg); }
.chat > ul { padding-left: 18px; display: grid; gap: 4px; }
/* The ways in share one row, in equal parts, on any phone: never a second row. */
.replies { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; }
/* The ways in, one under the other at full width, each with its mark: the way most sign-in pages look. */
.ways { display: grid; gap: 10px; }
.ways:empty { display: none; }
.ways > [hidden] { display: none; }
.ways > span { display: grid; }
a.way, button.way { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; height: 48px; min-height: 48px; padding: 0 16px; border-radius: 12px;
  background: var(--bg); color: var(--fg); box-shadow: 0 0 0 1px var(--line) inset; font: 500 15px/1 var(--sans); text-decoration: none; border: 0; cursor: pointer; transition: background 120ms; }
a.way:hover, button.way:hover { text-decoration: none; background: var(--sunk); }
a.way svg, button.way svg { width: 18px; height: 18px; flex-shrink: 0; }
details.mailway { text-align: center; }
details.mailway summary { cursor: pointer; list-style: none; color: var(--accent); font-size: 15px; font-weight: 500; width: fit-content; margin: 0 auto; padding: 6px 0; }
details.mailway summary::-webkit-details-marker { display: none; }
details.mailway[open] summary { display: none; }
details.mailway form.composer { text-align: left; }
.replies > [hidden] { display: none; }
.replies > span { display: grid; }
.replies:empty { display: none; }
.chat .more { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: baseline; font-size: 13px; }
.chat .more a { color: var(--fg); }
.chat .more { flex-direction: column; align-items: center; text-align: center; }
a.chip, .replies button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 40px; min-height: 40px; min-width: 0; padding: 0 10px; white-space: nowrap; border-radius: 999px;
  background: transparent; color: var(--fg); box-shadow: 0 0 0 1px var(--line) inset; font: 500 14px/1 var(--sans); text-decoration: none; border: 0; }
a.chip:hover, .replies button:hover { text-decoration: none; background: var(--sunk); }
a.chip svg, .replies button svg { width: 16px; height: 16px; flex-shrink: 0; }
form.composer { display: flex; gap: 12px; align-items: center; border-bottom: 1px solid var(--line); padding: 0 0 8px; }
form.composer:focus-within { border-bottom-color: var(--accent); }
form.composer input[type="email"] { flex: 1; min-width: 0; min-height: 40px; border: 0; border-radius: 0; background: transparent; padding: 0; font-size: 16px; }
form.composer input[type="email"]:focus-visible { outline: none; }
/* The send arrow stays quiet until there is an address to send to: the app icon is the page's one blue thing. */
form.composer button.send { width: 36px; height: 36px; min-height: 36px; padding: 0; border-radius: 999px; font-size: 15px; flex-shrink: 0; background: transparent; color: var(--soft); box-shadow: none; }
form.composer:has(input:valid) button.send { background: var(--accent); color: #FFFFFF; }
details.keeps { font-size: 13px; color: var(--muted); }
details.keeps summary { cursor: pointer; list-style: none; width: fit-content; }
details.keeps summary::-webkit-details-marker { display: none; }
details.keeps summary::after { content: " ›"; display: inline-block; transition: transform 150ms; }
details.keeps[open] summary::after { transform: rotate(90deg); }
details.keeps > *:not(summary) { margin-top: 8px; }
.chat form:not(.composer) { display: grid; gap: 10px; }
.chat form:not(.composer) button { min-height: 46px; font-size: 15px; border-radius: 999px; }
a.gh { width: 100%; min-height: 46px; background: var(--fg); color: var(--bg); font-size: 15px; }
.or { width: 100%; display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 12px; }
.or::before, .or::after { content: ""; flex: 1; height: 1px; background: var(--line); }
[hidden] { display: none !important; }
.passkey { width: 100%; display: grid; gap: 14px; }
.passkey button { width: 100%; min-height: 46px; font-size: 15px; }

/* A messenger on the web: chats on the left, the open one on the right, each scrolling on its own. */
main.mess { flex-grow: 1; display: grid; grid-template-columns: 360px minmax(0, 1fr); height: 100vh; height: 100dvh; overflow: hidden; }
.side { border-right: 1px solid var(--line); display: flex; flex-direction: column; min-height: 0; }
.side .head { display: flex; align-items: center; gap: 4px; padding: 14px 12px 10px 20px; }
.side .head .lockup { display: inline-flex; align-items: center; gap: 8px; margin-right: auto; color: var(--fg); font: 600 16px/1 var(--display); }
.side .head .lockup:hover { text-decoration: none; }
.side .head .lockup .cup { width: 28px; height: 28px; border-radius: 8px; }
.side .head form { display: contents; }
.iconbtn, details.menu > summary { width: 38px; height: 38px; min-height: 38px; padding: 0; border-radius: 999px; display: grid; place-items: center; background: transparent; color: var(--fg); box-shadow: none; font-size: 20px; line-height: 1; cursor: pointer; }
.iconbtn:hover, details.menu > summary:hover { background: var(--sunk); text-decoration: none; }
details.menu { position: relative; }
details.menu > summary { list-style: none; }
details.menu > summary::-webkit-details-marker { display: none; }
details.menu > nav { position: absolute; right: 0; top: 44px; z-index: 2; min-width: 180px; display: grid; padding: 6px; border-radius: 14px; background: var(--bg); box-shadow: var(--sheet); animation: rise 160ms ease-out both; }
details.menu > nav a, details.menu > nav button { display: block; text-align: left; padding: 10px 12px; border-radius: 9px; color: var(--fg); background: transparent; box-shadow: none; font: 400 15px/1.2 var(--sans); min-height: 0; width: 100%; }
details.menu > nav a:hover, details.menu > nav button:hover { background: var(--sunk); text-decoration: none; }
details.menu > nav form { display: block; }
details.menu > nav form.theme { display: flex; gap: 4px; padding: 6px 6px 8px; border-bottom: 1px solid var(--line); margin-bottom: 4px; }
details.menu > nav form.theme button { flex: 1; text-align: center; padding: 8px 0; font-size: 16px; border-radius: 9px; }
details.menu > nav form.theme button[aria-pressed="true"] { background: var(--sunk); box-shadow: 0 0 0 1px var(--line) inset; }
.chats { list-style: none; margin: 0; padding: 0 8px 12px; overflow-y: auto; flex: 1; min-height: 0; }
.chats a.row { display: flex; gap: 12px; align-items: center; padding: 10px 12px; border-radius: 14px; color: var(--fg); }
.chats a.row:hover, .chats a.row[aria-current="page"] { background: var(--sunk); text-decoration: none; }
.row .avatar { width: 46px; height: 46px; font-size: 18px; }
.row .who { flex: 1; min-width: 0; display: grid; gap: 3px; }
.row .l1, .row .l2 { display: flex; gap: 8px; align-items: baseline; min-width: 0; }
.row .name { flex: 1; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row time { font-size: 12px; color: var(--muted); flex-shrink: 0; }
.row .last { flex: 1; min-width: 0; font-size: 14px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.row.new .last { color: var(--fg); font-weight: 500; }
.row.new time { color: var(--accent); }
.row .badge { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--accent); color: #FFFFFF; font-size: 12px; font-weight: 600; display: grid; place-items: center; flex-shrink: 0; }
.side .empty { padding: 12px 20px; font-size: 14px; color: var(--muted); }
/* Chats · Circles: two tabs under the sign, like a messenger's sections. */
.sidetabs { display: flex; gap: 4px; padding: 0 12px 8px; }
.sidetabs a { flex: 1; text-align: center; padding: 8px 10px; border-radius: 10px; color: var(--muted); font-size: 14px; font-weight: 500; display: inline-flex; justify-content: center; gap: 6px; align-items: center; }
.sidetabs a:hover { background: var(--sunk); text-decoration: none; }
.sidetabs a[aria-current="page"] { background: var(--sunk); color: var(--fg); }
.sidetabs .badge, .roomtabs .badge { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: var(--accent); color: #FFFFFF; font-size: 11px; font-weight: 600; display: inline-grid; place-items: center; }
form.newcircle { display: flex; gap: 6px; align-items: center; margin: 6px 12px 14px; padding: 4px 4px 4px 14px; border-radius: 999px; background: var(--sunk); }
form.newcircle input { flex: 1; min-width: 0; border: 0; background: transparent; color: var(--fg); font: inherit; font-size: 14px; min-height: 36px; }
form.newcircle input:focus-visible { outline: none; }
.circleacts { margin-left: auto; display: flex; gap: 8px; align-items: center; }
.roomtabs { display: flex; gap: 4px; padding: 8px 16px; border-bottom: 1px solid var(--line); overflow-x: auto; }
.roomtabs a { flex-shrink: 0; padding: 6px 12px; border-radius: 999px; color: var(--muted); font-size: 14px; display: inline-flex; gap: 4px; align-items: center; }
.roomtabs a:hover { background: var(--sunk); text-decoration: none; }
.roomtabs a[aria-current="page"] { background: var(--sunk); color: var(--fg); font-weight: 500; }
.mess .msg .from { font-weight: 600; color: var(--accent-text); }
.mess .msg b.at { font-weight: 600; color: var(--accent-text); }
.mess .msg.mine b.at { color: #FFFFFF; text-decoration: underline; }
.mess .msg b.at.me { background: var(--accent-soft); border-radius: 4px; padding: 0 3px; }
.rulesgate { display: grid; gap: 8px; padding: 14px 20px calc(14px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); }
.rulesgate .rules, .settingsform .rules { white-space: pre-wrap; color: var(--muted); font-size: 14px; }
.rulesgate button { justify-self: start; }
.cannot { padding: 14px 20px calc(14px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); color: var(--muted); font-size: 14px; }
.msgmenu .pop button.danger { color: #FF3B30; }
.settingsform { display: grid; gap: 22px; }
.settingsform .stack { display: grid; gap: 8px; }
.settingsform textarea, .settingsform select, .settingsform input[type="text"] { font: inherit; color: var(--fg); background: var(--sunk); border: 1px solid var(--line); border-radius: 10px; padding: 8px 12px; }
.settingsform .stack button { justify-self: start; }
.settingsform h2 { font-size: 13px; font-weight: 600; color: var(--muted); }
.settingsform .acts form { display: inline-flex; gap: 4px; align-items: center; }
.ph + p.lead { font-size: 16px; line-height: 1.5; margin: 0 0 18px; max-width: 62ch; }
/* Your AI: three numbered steps for ChatGPT and Claude; coding tools fold away. */
section.aisteps ol { list-style: none; margin: 4px 0 8px; padding: 0; display: grid; gap: 12px; }
section.aisteps li { display: flex; gap: 12px; align-items: flex-start; }
section.aisteps li > div { display: grid; gap: 8px; min-width: 0; }
section.aisteps li p { margin: 0; }
section.aisteps .num { width: 26px; height: 26px; flex-shrink: 0; border-radius: 999px; display: grid; place-items: center; font: 600 13px/1 var(--sans); background: var(--accent); color: #FFFFFF; }
code.copyable { user-select: all; -webkit-user-select: all; cursor: text; word-break: break-all; }
/* A guest's first steps on Home, and the sample circle's note. */
section.steps { display: grid; gap: 12px; margin: 8px 0 20px; }
section.steps h2 { font: 600 13px/1 var(--sans); color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
section.steps ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
section.steps li { display: flex; gap: 12px; align-items: center; padding: 14px 16px; border-radius: 14px; background: var(--sunk); }
section.steps li > div { flex: 1; min-width: 0; display: grid; gap: 2px; }
section.steps li .t { font-weight: 600; }
section.steps li .num { width: 26px; height: 26px; flex-shrink: 0; border-radius: 999px; display: grid; place-items: center; font: 600 13px/1 var(--sans); background: var(--bg); color: var(--fg); box-shadow: 0 0 0 1px var(--line) inset; }
section.steps li.done { opacity: 0.6; }
section.steps li.done .num { background: var(--good); color: #FFFFFF; box-shadow: none; }
section.steps li.done .t { text-decoration: line-through; }
section.steps li form, section.steps li .button { flex-shrink: 0; }
section.steps .sample a { color: var(--fg); display: inline-flex; gap: 6px; align-items: center; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.msg .from .handle { font-weight: 400; opacity: 0.7; }
ul.tally { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
ul.tally li { display: grid; grid-template-columns: minmax(80px, 30%) 1fr 32px; gap: 10px; align-items: center; }
ul.tally .bar { height: 10px; border-radius: 999px; background: var(--sunk); overflow: hidden; }
ul.tally .bar i { display: block; height: 100%; background: var(--accent); border-radius: 999px; }
ul.tally b { text-align: right; }
form.askform.link { display: grid; gap: 10px; }
form.askform.link .ways button.way { font-weight: 500; }
p.sidenote { margin: 12px 20px; font-size: 13px; color: var(--muted); }
p.samplenote { margin: 0; padding: 8px 20px; font-size: 13px; color: var(--muted); background: var(--sunk); text-align: center; }
/* Ask around: the question box, filters and search, the list; a question with its answers. */
.asklist, .question { display: grid; gap: 18px; }
form.askform { display: grid; gap: 8px; }
form.askform input, form.askform textarea, .askbar input[type="search"] { font: inherit; color: var(--fg); background: var(--sunk); border: 1px solid var(--line); border-radius: 12px; padding: 10px 14px; }
form.askform button { justify-self: start; }
.askbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }
.askbar .filters { display: flex; gap: 4px; }
.askbar .filters a { padding: 6px 12px; border-radius: 999px; color: var(--muted); font-size: 14px; }
.askbar .filters a[aria-current="page"] { background: var(--sunk); color: var(--fg); }
.askbar .search input { min-width: 220px; padding: 8px 14px; border-radius: 999px; }
ul.questions, ul.answers { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
ul.questions a { display: grid; gap: 4px; padding: 14px 16px; border-radius: 14px; background: var(--sunk); color: var(--fg); }
ul.questions a:hover { text-decoration: none; filter: brightness(1.05); }
ul.questions .qt { font-weight: 600; }
ul.questions li.listed { display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 14px 16px; border-radius: 14px; background: var(--sunk); }
ul.questions li.listed > div { display: grid; gap: 3px; }
b.solvedtag, p.solvedtag { color: var(--good); font-weight: 600; font-size: inherit; }
p.solvedtag { font-size: 13px; }
.question article.q h2 { font: 700 24px/1.2 var(--display); letter-spacing: -0.015em; }
.question .body { white-space: pre-wrap; }
.question h3 { font-size: 13px; color: var(--muted); font-weight: 600; }
ul.answers li { padding: 14px 16px; border-radius: 14px; background: var(--sunk); display: grid; gap: 6px; }
ul.answers li.solved { box-shadow: 0 0 0 2px var(--good) inset; }
ul.answers .acts, .question .acts { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-start; }
.pane { display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
.pane .scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 36px 40px calc(48px + env(safe-area-inset-bottom)); }
.pane .scroll > .inner { max-width: 760px; margin: 0 auto; }
.pane .pick { display: grid; gap: 4px; margin-bottom: 28px; }
.pane .pick h1 { font: 700 28px/1.15 var(--display); letter-spacing: -0.02em; }
.pane .pick p { color: var(--soft); font: 600 20px/1.2 var(--display); }
.chathead { display: flex; align-items: center; gap: 12px; padding: 12px 20px; border-bottom: 1px solid var(--line); min-height: 64px; }
.chathead .avatar { width: 40px; height: 40px; }
.chathead .who { display: grid; gap: 1px; min-width: 0; }
.chathead .who h1 { font: 600 16px/1.2 var(--sans); }
.chathead .who span { font-size: 13px; color: var(--muted); }
.chathead .back { display: none; }
/* The newest message at the bottom, and the view starts there: the list scrolls in reverse. */
.stream { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column-reverse; padding: 16px 20px; }
.stream .thread { margin: 0 auto; width: 100%; max-width: 760px; }
.stream .hint { margin: auto; text-align: center; }
.msg:last-child { animation: pop 260ms cubic-bezier(0.2, 0.7, 0.2, 1) both; }
/* Bubbles as in a messenger: the person's own in the one blue, the time small at the bottom. */
.mess .msg { gap: 2px; padding: 8px 12px 6px; }
.mess .msg time { font-size: 11px; color: var(--muted); justify-self: end; }
.mess .msg.mine { background: var(--accent); color: #FFFFFF; }
.mess .msg.mine time, .mess .msg.mine .m { color: rgba(255, 255, 255, 0.75); }
.mess .msg.ask { max-width: min(92%, 520px); gap: 8px; padding: 12px 14px; }
/* A message's own menu: a small ⌄ in its corner, shown on hover or focus (always, faintly, on a touch screen). */
.mess .msg { position: relative; }
.msgmenu { position: absolute; top: 2px; right: 4px; }
.msg.mine .msgmenu { right: auto; left: -30px; }
.msg:not(.mine) .msgmenu { right: -30px; }
.msgmenu > summary { list-style: none; width: 26px; height: 26px; border-radius: 999px; display: grid; place-items: center; cursor: pointer; color: var(--muted); font-size: 13px; opacity: 0; transition: opacity 120ms; }
.msgmenu > summary::-webkit-details-marker { display: none; }
.msg:hover .msgmenu > summary, .msgmenu > summary:focus-visible, .msgmenu[open] > summary { opacity: 1; }
@media (pointer: coarse) { .msgmenu > summary { opacity: 0.55; } }
/* Upward: the newest messages sit at the bottom of the conversation, where a menu opening down would be cut off. */
.msgmenu .pop { position: absolute; bottom: 28px; z-index: 3; min-width: 190px; display: grid; padding: 6px; border-radius: 12px; background: var(--sunk); color: var(--fg); box-shadow: var(--sheet); animation: rise 150ms ease-out both; }
.msg.mine .msgmenu .pop { left: 0; }
.msg:not(.mine) .msgmenu .pop { right: 0; }
.msgmenu .pop form { display: block; }
.msgmenu .pop button, .msgmenu .pop summary { display: block; width: 100%; text-align: left; padding: 9px 12px; border-radius: 8px; background: transparent; color: var(--fg); box-shadow: none; font: 400 14px/1.2 var(--sans); min-height: 0; cursor: pointer; list-style: none; }
.msgmenu .pop summary::-webkit-details-marker { display: none; }
.msgmenu .pop button { display: flex; align-items: center; justify-content: flex-start; gap: 10px; }
.msgmenu .pop button:hover, .msgmenu .pop summary:hover { background: var(--chip); }
.msgmenu .del[open] > summary { color: var(--muted); }
.msgmenu .del form button { color: #FF3B30; padding-left: 20px; }
.mess .msg.gone p { font-style: italic; color: var(--muted); }
.mess .msg.mine.gone { background: var(--sunk); color: var(--muted); }
.mess .msg.mine.gone time { color: var(--muted); }
.mess .msg:target { animation: flash 1.2s ease-out; }
@keyframes flash { from { box-shadow: 0 0 0 3px var(--accent); } to { box-shadow: 0 0 0 0 transparent; } }
.pinbar { display: flex; gap: 10px; align-items: baseline; padding: 8px 20px; border-bottom: 1px solid var(--line); font-size: 13px; color: var(--fg); background: var(--sunk); }
.pinbar:hover { text-decoration: none; }
.pinbar span { font-weight: 600; flex-shrink: 0; }
.pinbar q { quotes: none; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
ol.starred { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
ol.starred a { display: grid; gap: 4px; padding: 12px 14px; border-radius: 14px; background: var(--sunk); color: var(--fg); }
ol.starred a:hover { text-decoration: none; filter: brightness(1.05); }
.mess .msg.ask .chatmore { padding: 0; }
.mess .askacts { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; font-size: 13px; }
.mess .askacts form { display: inline; }
/* Answering a question: the question quoted above the bar, as a messenger shows the message being replied to. */
.replyto { margin: 0 12px; padding: 8px 12px; border-left: 3px solid var(--accent); border-radius: 8px; background: var(--sunk); display: grid; gap: 2px; font-size: 13px; animation: rise 220ms ease-out both; }
.replyto span { color: var(--accent-text); font-weight: 600; }
.replyto q { color: var(--muted); quotes: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.replyto small { color: var(--muted); font-size: 12px; }
/* Home inside the messenger: the pane's own heading says it; the old greeting and counts would repeat it. */
.mess .pane .scroll .dash .ph, .mess .pane .scroll .dash .chips { display: none; }
.mess .people > .ph h1 { display: none; }
.peoplelink { display: flex; align-items: center; gap: 8px; margin: 0 12px 6px; padding: 10px 12px; border-radius: 12px; color: var(--fg); font-size: 14px; }
.peoplelink:hover { background: var(--sunk); text-decoration: none; }
form.typebar { display: flex; align-items: flex-end; gap: 6px; padding: 10px 12px calc(10px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); background: var(--bg); }
.typebar textarea { flex: 1; min-width: 0; min-height: 42px; max-height: 160px; resize: none; border: 0; border-radius: 21px; padding: 10px 16px; background: var(--sunk); color: var(--fg); font: inherit; field-sizing: content; }
.typebar textarea:focus-visible { outline: 2px solid var(--accent); outline-offset: 0; }
.typebar label.attach { width: 42px; height: 42px; border-radius: 999px; display: grid; place-items: center; cursor: pointer; font-size: 19px; flex-shrink: 0; }
.typebar label.attach:hover { background: var(--sunk); }
.typebar label.attach input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.typebar button.send { width: 42px; height: 42px; min-height: 42px; padding: 0; border-radius: 999px; font-size: 16px; flex-shrink: 0; }
.typebar button.mic { width: 42px; height: 42px; min-height: 42px; font-size: 19px; background: transparent; box-shadow: none; }
.typebar button.mic.locked { background: #FF3B30; color: #FFFFFF; transform: none; animation: pulse 1.4s ease-in-out infinite; }
@keyframes pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(255, 59, 48, 0.5); } 50% { box-shadow: 0 0 0 8px rgba(255, 59, 48, 0); } }
.recstatus { font-size: 13px; color: var(--muted); padding: 0 20px; min-height: 0; }
.recstatus:empty { display: none; }
.chatmore { padding: 0 20px 10px; font-size: 13px; color: var(--muted); }
.chatmore summary { cursor: pointer; list-style: none; width: fit-content; }
.chatmore summary::-webkit-details-marker { display: none; }
.chatmore[open] > *:not(summary) { margin-top: 8px; }
@keyframes pop { from { opacity: 0; transform: translateY(6px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes slidein { from { opacity: 0.4; transform: translateX(24px); } to { opacity: 1; transform: none; } }
.chats li { animation: rise 320ms cubic-bezier(0.2, 0.7, 0.2, 1) both; }
.chats li:nth-child(2) { animation-delay: 40ms; } .chats li:nth-child(3) { animation-delay: 80ms; } .chats li:nth-child(4) { animation-delay: 120ms; }
.chats li:nth-child(5) { animation-delay: 160ms; } .chats li:nth-child(n+6) { animation-delay: 200ms; }
@media (max-width: 800px) {
  main.mess { grid-template-columns: minmax(0, 1fr); height: auto; min-height: 100vh; overflow: visible; }
  main.mess .side { border-right: 0; }
  main.mess:not(.open) .pane { border-top: 1px solid var(--line); overflow: visible; }
  main.mess:not(.open) .pane .scroll { overflow: visible; padding: 24px 16px calc(96px + env(safe-area-inset-bottom)); }
  main.mess:not(.open) .pane .pick { display: none; }
  /* Nothing but the "pick one" line: on a phone the list is the whole page. */
  main.mess:not(.open) .pane:not(:has(.inner > :not(.pick))) { display: none; }
  main.mess.open { height: 100vh; height: 100dvh; overflow: hidden; }
  main.mess.open .side { display: none; }
  main.mess.open .pane { animation: slidein 240ms cubic-bezier(0.2, 0.7, 0.2, 1) both; }
  .chathead { padding: 10px 12px; }
  .chathead .back { display: grid; }
  .stream { padding: 12px; }
  .msg { max-width: 85%; }
}
@media (prefers-reduced-motion: reduce) { .mess *, .mess { animation: none !important; } }

@media (max-width: 600px) {
  .item form.answer { margin-left: 0; }
  .top-in { padding: 8px 16px; }
  .tabs { order: 3; width: 100%; }
  .tabs a { flex: 1; padding: 6px 4px; }
  .me .name { display: none; }
  main.page { padding: 28px 16px calc(96px + env(safe-area-inset-bottom)); }
  .ph h1 { font-size: 28px; }
  .ph .end { margin-left: 0; }
  .split { grid-template-columns: minmax(0, 1fr); }
  .acts { justify-content: flex-start; }
  .sheet { padding: 26px 20px 22px; }
}
`;

/** The landing page's own rules on the same tokens: a wider column, product windows, bands. */
const LANDING_STYLE = `${TOKENS}
:root { --band: #F5F5F7; --win: #FFFFFF; --win-bar: #ECECEF; --term: #1D1D1F; --term-fg: #E8E8ED; --term-dim: #8E8E93; --term-ok: #63D17A; --term-acc: #64B5FF;
  --shadow: 0 30px 60px -20px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.06); }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --band: #111113; --win: #1C1C1E; --win-bar: #2C2C2E; --term: #0B0B0C; --shadow: 0 30px 60px -20px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.08); }
}
:root[data-theme="dark"] { --band: #111113; --win: #1C1C1E; --win-bar: #2C2C2E; --term: #0B0B0C; --shadow: 0 30px 60px -20px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.08); }
body { font-size: 16px; }
a.btn:hover, .nav a:hover, footer a:hover { text-decoration: none; }
.wrap { width: 100%; max-width: 1080px; margin: 0 auto; padding-left: max(20px, env(safe-area-inset-left, 0px)); padding-right: max(20px, env(safe-area-inset-right, 0px)); }
.nav { position: sticky; top: 0; z-index: 5; background: var(--bar); border-bottom: 1px solid var(--line);
  -webkit-backdrop-filter: saturate(180%) blur(20px); backdrop-filter: saturate(180%) blur(20px); }
.nav .wrap { display: flex; align-items: center; gap: 22px; height: 56px; }
.mark { display: flex; align-items: center; gap: 9px; font-weight: 600; font-size: 17px; color: var(--fg); }
.links { display: flex; gap: 20px; margin-left: auto; font-size: 14px; }
.links a { color: var(--muted); }
.links a:hover { color: var(--fg); }
.btn { display: inline-flex; align-items: center; height: 36px; padding: 0 16px; border-radius: 999px; font-size: 14px; font-weight: 500; white-space: nowrap; }
.btn.primary { background: var(--button); color: var(--ink); }
.btn.quiet { background: var(--chip); color: var(--fg); }
.btn.lg { height: 46px; padding: 0 24px; font-size: 16px; }
.hero { padding-top: 88px; text-align: center; }
.wordmark { font: 700 28px/1.1 var(--display); letter-spacing: -0.02em; margin-bottom: 14px; }
.eyebrow { display: inline-flex; flex-wrap: wrap; justify-content: center; gap: 4px 8px; font-size: 13px; color: var(--muted); background: var(--chip); padding: 5px 12px; border-radius: 999px; }
.eyebrow b { color: var(--fg); font-weight: 600; }
h1 { font: 700 clamp(40px, 7vw, 72px)/1.04 var(--display); letter-spacing: -0.035em; margin: 22px auto 0; max-width: 15ch; text-wrap: balance; }
.lead { font-size: clamp(17px, 2.2vw, 20px); color: var(--muted); max-width: 40ch; margin: 22px auto 0; text-wrap: balance; }
.ctas { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 32px; }
.hero .cmd { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 10px; font-size: 14px; color: var(--muted); margin-top: 18px; }
.hero .cmd code { font: 14px var(--mono); color: var(--fg); background: var(--chip); padding: 4px 10px; border-radius: 8px; }
figure { margin: 56px 0 0; text-align: left; }
figcaption { font-size: 12px; color: var(--muted); text-align: center; margin-bottom: 14px; }
.stage { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.win { background: var(--win); border-radius: 12px; box-shadow: var(--shadow); overflow: hidden; min-width: 0; }
.bar { height: 34px; background: var(--win-bar); display: flex; align-items: center; gap: 7px; padding: 0 13px; position: relative; }
.bar i { width: 11px; height: 11px; border-radius: 50%; display: block; }
.bar i:nth-child(1) { background: #FF5F57; } .bar i:nth-child(2) { background: #FEBC2E; } .bar i:nth-child(3) { background: #28C840; }
.bar span { position: absolute; inset: 0; display: grid; place-items: center; font-size: 12px; color: var(--muted); }
.term { background: var(--term); color: var(--term-fg); font: 13px/1.65 var(--mono); padding: 18px 20px 22px; white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; }
.term .d { color: var(--term-dim); } .term .ok { color: var(--term-ok); } .term .a { color: var(--term-acc); } .term b { font-weight: 700; }
.shot { padding: 26px 24px 24px; display: grid; gap: 14px; }
.shot .k, .small { font-size: 12px; color: var(--muted); margin: 0; }
.shot h3 { font: 600 20px/1.25 var(--display); margin: 0; letter-spacing: -0.01em; }
.quote { background: var(--band); border-radius: 10px; padding: 12px 14px; font-size: 14px; }
.tags { display: flex; gap: 6px; flex-wrap: wrap; list-style: none; padding: 0; margin: 0; }
.tags li { font-size: 12px; background: var(--chip); color: var(--muted); padding: 2px 9px; border-radius: 999px; }
.row2 { display: flex; gap: 10px; flex-wrap: wrap; }
.row2 .btn { height: 34px; }
section.block { padding-top: 96px; }
.kicker { font-size: 14px; font-weight: 600; color: var(--accent); }
h2 { font: 700 clamp(30px, 4.4vw, 44px)/1.1 var(--display); letter-spacing: -0.025em; margin: 8px 0 0; max-width: 20ch; text-wrap: balance; }
.sub { color: var(--muted); font-size: 18px; max-width: 52ch; margin: 14px 0 0; }
.steps { list-style: none; padding: 0; display: grid; gap: 72px; margin: 56px 0 0; }
.step { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); gap: 48px; align-items: center; }
.step:nth-child(even) .copy { order: 2; }
.num { font: 600 13px var(--mono); color: var(--accent); }
.step h3 { font: 600 26px/1.2 var(--display); letter-spacing: -0.015em; margin: 8px 0 10px; }
.step p { color: var(--muted); margin: 0; max-width: 42ch; }
.card { padding: 18px 20px; display: grid; gap: 12px; }
.person { display: flex; gap: 12px; align-items: center; }
.av { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; font-weight: 600; font-size: 14px; background: var(--chip); flex-shrink: 0; }
.person .who { display: grid; min-width: 0; } .person .who small { color: var(--muted); font-size: 12px; }
.state { margin-left: auto; font-size: 12px; font-weight: 600; color: var(--good); }
.state.quiet { color: var(--muted); }
.band { background: var(--band); margin-top: 110px; padding: 88px 0; }
.grid3 { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 40px 0 0; }
.tile { background: var(--win); border-radius: 14px; padding: 22px; display: grid; gap: 8px; align-content: start; }
.band .tile { background: var(--bg); }
section.block .tile { background: var(--sunk); }
.tile h3 { margin: 0; font-size: 17px; }
.tile p { margin: 0; color: var(--muted); font-size: 15px; }
.final { text-align: center; padding: 110px 0; }
.final h2, .final .sub { margin-left: auto; margin-right: auto; }
.legal { max-width: 680px; padding-top: 40px; padding-bottom: 64px; text-align: left; }
.legal h1 { margin: 0; font-size: 40px; text-align: left; max-width: none; }
.legal h2 { margin: 32px 0 8px; font-size: 20px; }
.legal p, .legal li { line-height: 1.6; margin: 0 0 10px; color: var(--fg); }
.legal ul { padding-left: 20px; margin: 0 0 10px; }
.legal .updated { color: var(--muted); font-size: 13px; }
footer { border-top: 1px solid var(--line); padding: 26px 0 40px; font-size: 13px; color: var(--muted); }
footer .wrap { display: flex; gap: 18px; flex-wrap: wrap; }
footer a { color: var(--muted); }
footer a:hover { color: var(--fg); }
footer .sp { margin-left: auto; }
@media (max-width: 820px) {
  .links { display: none; }
  .nav .btn { margin-left: auto; }
  .stage, .step, .grid3 { grid-template-columns: minmax(0, 1fr); }
  .step:nth-child(even) .copy { order: 0; }
  .hero { padding-top: 56px; }
  section.block { padding-top: 72px; }
  .steps { gap: 56px; }
  footer .sp { margin-left: 0; }
}
`;

/**
 * The landing page: black, like a night sky, whatever the device's theme: one huge centred line, pill buttons, thin
 * hairline cards with a small drawing each, and a bold first phrase that runs into a quieter line.
 */
const VLANDING_STYLE = `${TOKENS}
:root, :root[data-theme="light"], :root[data-theme="dark"] { color-scheme: dark;
  --bg: #000000; --fg: #EDEDED; --muted: #A1A1A1; --soft: #707070; --line: #262626; --card: #0A0A0A; --sunk: #111111; --chip: #1A1A1A;
  --accent: #3291FF; --good: #3ECF8E; --bar: rgba(0,0,0,0.72); }
body { font-size: 16px; background: var(--bg); color: var(--fg); }
a.btn:hover, .nav a:hover, footer a:hover { text-decoration: none; }
.wrap { width: 100%; max-width: 1080px; margin: 0 auto; padding-left: max(24px, env(safe-area-inset-left, 0px)); padding-right: max(24px, env(safe-area-inset-right, 0px)); }
.nav { position: sticky; top: 0; z-index: 5; background: var(--bar); border-bottom: 1px solid var(--line); -webkit-backdrop-filter: saturate(180%) blur(16px); backdrop-filter: saturate(180%) blur(16px); }
.nav .wrap { display: flex; align-items: center; gap: 28px; height: 64px; }
.mark { display: flex; align-items: center; gap: 9px; font-weight: 600; font-size: 17px; color: var(--fg); }
.links { display: flex; gap: 24px; margin-left: 12px; font-size: 14px; }
.links a { color: var(--muted); transition: color 120ms; }
.links a:hover { color: var(--fg); }
.nav .btn { margin-left: auto; }
.btn { display: inline-flex; align-items: center; justify-content: center; height: 34px; padding: 0 14px; border-radius: 999px; font-size: 14px; font-weight: 500; white-space: nowrap; transition: background 120ms, border-color 120ms; }
.btn.primary { background: #EDEDED; color: #0A0A0A; }
.btn.primary:hover { background: #FFFFFF; }
.btn.outline { color: var(--fg); box-shadow: 0 0 0 1px #3A3A3A inset; }
.btn.outline:hover { background: #111111; }
.btn.lg { height: 44px; padding: 0 22px; font-size: 15px; }
@keyframes up { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.hero { min-height: calc(78vh - 64px); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding-top: 72px; padding-bottom: 72px; }
.hero > * { animation: up 700ms cubic-bezier(0.2, 0.7, 0.2, 1) both; }
.hero .lead { animation-delay: 120ms; } .hero .ctas { animation-delay: 220ms; } .hero .cmd { animation-delay: 320ms; }
@media (prefers-reduced-motion: reduce) { .hero > * { animation: none; } }
h1 { font: 600 clamp(44px, 8vw, 84px)/1.02 var(--display); letter-spacing: -0.055em; margin: 0 auto; max-width: 13ch; text-wrap: balance; color: #F2F2F2; }
h1 span { display: block; color: #8F8F8F; }
.lead { font-size: clamp(17px, 2vw, 20px); color: var(--muted); max-width: 46ch; margin: 26px auto 0; text-wrap: balance; line-height: 1.5; }
.ctas { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 34px; }
.cmd { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 10px; font-size: 13px; color: var(--soft); margin-top: 22px; }
.cmd code { font: 13px var(--mono); color: var(--muted); border: 1px solid var(--line); padding: 4px 10px; border-radius: 8px; }
.cmd.left { justify-content: flex-start; margin-top: 28px; }
.strip { border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.strip ul { list-style: none; margin: 0; padding: 30px 0; display: flex; flex-wrap: wrap; gap: 18px 44px; justify-content: space-between; align-items: center; }
.strip li { font: 600 20px/1 var(--display); letter-spacing: -0.02em; color: #7A7A7A; }
section.block { padding-top: 120px; }
h2 { font: 600 clamp(32px, 5vw, 56px)/1.05 var(--display); letter-spacing: -0.045em; margin: 0; max-width: 18ch; text-wrap: balance; color: #F2F2F2; }
h2 span { color: #8F8F8F; }
.sub { color: var(--muted); font-size: 18px; max-width: 56ch; margin: 18px 0 0; line-height: 1.5; }
figure { margin: 48px 0 0; }
figcaption { font-size: 12px; color: var(--soft); margin-bottom: 14px; }
.stage { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 20px; align-items: stretch; }
.win { background: var(--card); border: 1px solid var(--line); border-radius: 12px; overflow: hidden; min-width: 0; }
.bar { height: 36px; border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 7px; padding: 0 13px; position: relative; }
.bar i { width: 10px; height: 10px; border-radius: 50%; display: block; background: #2A2A2A; }
.bar span { position: absolute; inset: 0; display: grid; place-items: center; font-size: 12px; color: var(--soft); }
.convo { padding: 22px; display: grid; gap: 14px; }
.convo p { margin: 0; font-size: 15px; line-height: 1.5; }
.convo .me { justify-self: end; max-width: 80%; background: #1A1A1A; padding: 10px 14px; border-radius: 16px; }
.convo .ai { color: var(--muted); }
.kcard { border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; display: grid; gap: 10px; background: #050505; }
.kcard .k { font-size: 12px; color: var(--soft); display: inline-flex; gap: 6px; align-items: center; }
.kcard .cup { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 5px; background: var(--accent); color: #FFFFFF; }
.row2 { display: flex; gap: 8px; flex-wrap: wrap; }
.pill { display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border-radius: 999px; font-size: 13px; box-shadow: 0 0 0 1px #3A3A3A inset; color: var(--fg); }
.pill.solid { background: #EDEDED; color: #0A0A0A; box-shadow: none; }
.phone { padding: 18px; display: flex; flex-direction: column; gap: 10px; }
.phone .who { margin: 0 0 6px; display: flex; gap: 8px; align-items: center; font-weight: 600; font-size: 14px; }
.av { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 600; background: var(--accent); color: #FFFFFF; }
.b { display: inline-flex; align-items: center; gap: 8px; max-width: 85%; padding: 8px 12px; border-radius: 16px; font-size: 14px; line-height: 1.4; }
.b.in { align-self: flex-start; background: #1A1A1A; border-bottom-left-radius: 6px; }
.b.out { align-self: flex-end; background: var(--accent); color: #FFFFFF; border-bottom-right-radius: 6px; }
.b small { font-size: 11px; opacity: 0.8; }
.wave { display: inline-block; width: 70px; height: 14px; background: repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 5px); -webkit-mask: linear-gradient(transparent 30%, #000 30% 70%, transparent 70%), linear-gradient(90deg, #000 0 100%); opacity: 0.85; border-radius: 2px; }
.feats { list-style: none; padding: 0; margin: 48px 0 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
.feats li { display: grid; gap: 18px; align-content: start; }
.feats .art { height: 260px; border: 1px solid var(--line); border-radius: 4px; background: var(--card); display: grid; place-items: center; padding: 20px; overflow: hidden;
  background-image: radial-gradient(circle at 1px 1px, #1C1C1C 1px, transparent 0); background-size: 22px 22px; }
.feats p, .cards p { margin: 0; color: var(--muted); font-size: 17px; line-height: 1.45; }
.feats b, .cards b { color: var(--fg); font-weight: 500; }
.ill { width: 100%; max-width: 280px; display: flex; flex-direction: column; gap: 8px; }
.ill .b { font-size: 13px; }
.ill .star { gap: 6px; }
.ill.brew .draft { border: 1px dashed #3A3A3A; border-radius: 12px; padding: 10px 12px; font-size: 13px; display: grid; gap: 4px; background: #050505; }
.ill.brew .draft small { color: var(--accent); font-size: 11px; font-weight: 600; }
.ill.circle .tabs { display: flex; gap: 6px; font-size: 11px; color: var(--soft); }
.ill.circle .tabs span { padding: 4px 8px; border-radius: 999px; display: inline-flex; gap: 4px; align-items: center; }
.ill.circle .tabs .on { background: #1A1A1A; color: var(--fg); }
.ill.circle .q { border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; display: grid; gap: 4px; background: #050505; font-size: 13px; }
.ill.circle .q small { color: var(--soft); font-size: 11px; }
.ill.circle em { color: var(--good); font-style: normal; font-weight: 600; }
.cards { list-style: none; padding: 0; margin: 44px 0 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--line); border-left: 1px solid var(--line); }
.cards li { padding: 28px; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); min-height: 150px; }
.final { text-align: center; padding: 140px 0 120px; }
.final h2, .final .sub { margin-left: auto; margin-right: auto; }
footer { border-top: 1px solid var(--line); padding: 28px 0 44px; font-size: 13px; color: var(--soft); }
footer .wrap { display: flex; gap: 18px; flex-wrap: wrap; }
footer a { color: var(--soft); }
footer a:hover { color: var(--fg); }
footer .sp { margin-left: auto; }
@media (max-width: 860px) {
  .links { display: none; }
  .stage, .feats, .cards { grid-template-columns: minmax(0, 1fr); }
  .hero { min-height: auto; padding-top: 88px; }
  section.block { padding-top: 88px; }
  .strip ul { justify-content: center; gap: 14px 28px; }
  .strip li { font-size: 16px; }
  footer .sp { margin-left: 0; }
}
`;

const CUP = (size: number) =>
  html`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="translate(0 -2)"><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"></path><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"></path></g></svg>`;

const GITHUB_MARK = html`<svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"></path></svg>`;

/** A small heart next to "Thanks" and in the count on Home; decorative, the words carry the meaning. */
export const heart = (size = 14) =>
  html`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.8 4.5 6.7 4.5c2.2 0 3.9 1.2 5.3 3 1.4-1.8 3.1-3 5.3-3 3.9 0 5.8 4.1 4.3 7.4C19.5 16.4 12 21 12 21z"></path></svg>`;

/** The cup on top of a sheet. */
export const icon = () => html`<span class="cup lg" aria-hidden="true">${CUP(28)}</span>`;
/**
 * The interface's icons: one line weight, one colour (the text's), the same on every device, unlike emoji. Drawn on a
 * 24-unit grid; `ICON_PATHS` is shared with the chat card's script, which builds the same icons.
 */
export const ICON_PATHS = {
  clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
  star: '<path d="m12 2.5 2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
  send: '<path d="M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.63l-19 6.5a.5.5 0 0 0-.02.93l7.93 3.18a2 2 0 0 1 1.11 1.11z"/><path d="m21.85 2.15-10.94 10.94"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  reply: '<path d="M9 17 4 12l5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
} as const;
export type IconName = keyof typeof ICON_PATHS;
/** One icon, hidden from screen readers (the button or link around it carries the words). */
export const ic = (name: IconName, size = 20) =>
  html`<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${raw(ICON_PATHS[name])}</svg>`;
/** The cup at the size of a chat list's sign. */
export const CUP_MARK = CUP(16);

/** The mark on top of a result: a tick for good news, a dash for anything else. */
export const outcome = (good: boolean) => html`<span class="ok${good ? '' : ' muted'}" aria-hidden="true">${good ? '✓' : '–'}</span>`;

/** A round initial for a person; `blue` once names are exchanged. */
export const avatar = (name: string, { blue = false, large = false } = {}) =>
  html`<span class="avatar${blue ? ' blue' : ''}${large ? ' lg' : ''}" aria-hidden="true">${[...name.trim()][0]?.toUpperCase() ?? '?'}</span>`;

/** Two people side by side on a sheet: "?" for someone not known yet. */
export const pair = (left: string, right: string, { leftBlue = false, rightBlue = true } = {}) =>
  html`<span class="pair" aria-hidden="true">${avatar(left, { blue: leftBlue, large: true })}${avatar(right, { blue: rightBlue, large: true })}</span>`;

/** Tags as chips. */
export const tagList = (tags: string[]) => html`<ul class="tags">${tags.map((tag) => html`<li>${tag}</li>`)}</ul>`;

/** Who is signed in: their name for the top bar, and the form token for its Sign out button. */
export interface Viewer {
  name: string;
  csrf: string;
}

export type Tab = 'home' | 'notes' | 'circle' | 'tokens' | 'settings';

/** The tab icon: the brand's white cup on its blue tile, inline so it costs no request or route. */
const FAVICON =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0071E3"/>' +
      '<g transform="translate(4 3)" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/></g></svg>',
  );

/** `title` is often the page's heading; the tab drops its closing full stop. */
function document(title: string, style: string, header: unknown, main: unknown, footer: unknown = '') {
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>${title.replace(/\.$/, '')} · ${copy.layout.brand}</title>
        <link rel="icon" type="image/svg+xml" href="${FAVICON}" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/ui/manifest.webmanifest" />
        <meta name="theme-color" content="#0071e3" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Klatsch" />
        <style>${raw(style)}</style>
      </head>
      <body>
        ${header}${main}${footer}
      </body>
    </html>`;
}

const brand = (href: string) => html`<a class="mark" href="${href}"><span class="cup" aria-hidden="true">${CUP(16)}</span><span>${copy.layout.brand}</span></a>`;

/** A page in the main column, under the top bar with the Home / Circle / Tokens / Settings tabs and Sign out. */
export function screen(title: string, viewer: Viewer, tab: Tab, body: unknown) {
  const nav = copy.layout.nav;
  const link = (href: string, name: Tab, label: string) => html`<a href="${href}"${tab === name ? html` aria-current="page"` : ''}>${label}</a>`;
  const header = html`<header class="top">
    <div class="top-in">
      ${brand('/ui')}
      <nav class="tabs" aria-label="${nav.label}">${link('/ui', 'home', nav.home)}${link('/ui/notes', 'notes', nav.notes)}${link('/ui/circle', 'circle', nav.circle)}${link('/ui/tokens', 'tokens', nav.tokens)}${link('/ui/settings', 'settings', nav.settings)}</nav>
      <div class="me">${avatar(viewer.name)}<span class="name">${viewer.name}</span>${button('/ui/logout', copy.dashboard.signOut, viewer.csrf, 'link')}</div>
    </div>
  </header>`;
  return document(title, STYLE, header, html`<main class="page">${body}</main>`);
}

/**
 * Home and conversations like a messenger on the web: the chats down the left, the open one (or Home's own news)
 * on the right. On a phone, the list first; a chat opens over it, with a way back.
 */
export function messenger(title: string, side: unknown, pane: unknown, open: boolean) {
  return document(
    title,
    STYLE,
    '',
    html`<main class="mess${open ? ' open' : ''}">
      <aside class="side" aria-label="${copy.chat.chats}">${side}</aside>
      <div class="pane">${pane}</div>
    </main>`,
  );
}

/** A centred sheet: approvals, codes, intros, results and errors. Without a viewer, no name in the bar. */
export function dialog(title: string, viewer: Viewer | undefined, body: unknown) {
  const header = html`<header class="top">
    <div class="top-in">${brand('/ui')}${viewer ? html`<div class="me">${avatar(viewer.name)}<span class="name">${viewer.name}</span></div>` : ''}</div>
  </header>`;
  // A page, not a modal: a labelled section, so assistive tech does not announce a dialog.
  return document(title, STYLE, header, html`<main class="center"><section class="sheet" aria-labelledby="title">${body}</section></main>`);
}

/** A visitor without a session: what Klatsch is on the left, how to get in on the right. */
export function signInScreen(title: string, body: unknown, sub = '', still = false) {
  // One narrow column where every line starts at the same edge: a small sign with the name, the words, the ways in.
  return document(
    title,
    STYLE,
    '',
    html`<main class="signin">
      <section class="chat${still ? ' still' : ''}" aria-labelledby="title">
        <a class="lockup" href="/"><span class="cup" aria-hidden="true">${CUP(15)}</span>${copy.layout.brand}</a>
        <div class="words"><h1 id="title"><span class="first">${title}</span>${sub ? html` <span class="sub">${sub}</span>` : ''}</h1></div>
        ${body}
      </section>
    </main>`,
  );
}

const GOOGLE_MARK = html`<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 2.9-2.2 5.4-4.7 7l7.3 5.7c4.3-4 7.2-9.9 7.2-17.2z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-8-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l8-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8L32.6 36.500c-2.100 1.400-4.800 2.300-8 2.300-6.200 0-11.500-4.100-13.400-9.800l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>`;

/** The privacy notice or the terms, on the landing page's look, so they read the same signed out. */
export function legalPage(page: 'privacy' | 'terms' | 'support', operator: Operator) {
  const t = copy.landing;
  const title = page === 'privacy' ? legal.privacyTitle : page === 'terms' ? legal.termsTitle : legal.supportTitle;
  const body = page === 'privacy' ? legal.privacy(operator) : page === 'terms' ? legal.terms(operator) : legal.support(operator, `${t.links.github}/issues`);
  return document(
    title,
    LANDING_STYLE,
    html`<header class="nav"><div class="wrap">${brand('/')}<a class="btn primary" href="/ui">${t.signIn}</a></div></header>`,
    html`<main class="wrap legal"><h1>${title}</h1>${page === 'support' ? '' : html`<p class="updated">${legal.updated}</p>`}${body}</main>`,
    html`<footer><div class="wrap"><span>${t.footer.line}</span><a class="sp" href="/privacy">${legal.footerPrivacy}</a><a href="/terms">${legal.footerTerms}</a><a href="/support">${legal.footerSupport}</a></div></footer>`,
  );
}

/** "Sign in with Google", beside GitHub's on the sign-in page. */
/** A quick-reply chip on the sign-in page: a short label, the full one for screen readers. */
/** A way in on the sign-in page: one full-width button with the provider's mark, "Continue with …". */
export const way = (href: string, label: string, mark: unknown) => html`<a class="way" href="${href}">${mark}<span>${label}</span></a>`;
export const chip = (href: string, label: string, full: string, mark: unknown = '') => html`<a class="chip" href="${href}" aria-label="${full}">${mark}<span>${label}</span></a>`;
export const GITHUB_ICON = () => GITHUB_MARK;
/** A key in one colour, like the GitHub mark beside it (an emoji key would be the only coloured drawing in the row). */
export const KEY_ICON = () => html`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3 20 3"/><path d="m16 7 3 3"/><path d="m18 5 2 2"/></svg>`;
export const GOOGLE_ICON = () => GOOGLE_MARK;
export const googleLink = (href: string, label: string) => html`<a class="button gh" href="${href}">${GOOGLE_MARK}<span>${label}</span></a>`;

/** "Sign in with GitHub", as the dark pill of the sign-in page. */
export const githubLink = (href: string, label: string) => html`<a class="button gh" href="${href}">${GITHUB_MARK}<span>${label}</span></a>`;

/** A form with one button; `kind` picks the style (secondary when omitted). */
export function button(action: string, label: string, csrf: string, kind?: 'primary' | 'link') {
  return html`<form method="post" action="${action}"><input type="hidden" name="csrf" value="${csrf}" /><button${kind ? html` class="${kind}"` : ''}>${label}</button></form>`;
}

/**
 * The bare relay address for a visitor: what Klatsch is. The terminal and the approval page in the hero
 * are an illustration (captioned as an example, with made-up data), not a live view of anything.
 * `github`: GitHub is the only way in, so the buttons say "Sign in with GitHub".
 */
export function landing(github: boolean, hasLegal = false, mcpUrl = '', guest = false) {
  const t = copy.landing;
  const signIn = github ? t.signInGitHub : t.signIn;
  const e = t.example;
  const dots = html`<i></i><i></i><i></i>`;
  const win = (title: string, body: unknown) => html`<div class="win"><div class="bar">${dots}<span>${title}</span></div>${body}</div>`;
  // Each feature's card shows a small drawing of it, made of the page's own shapes (no images).
  const drawing = (kind: string) =>
    kind === 'chat'
      ? html`<div class="ill chat"><span class="b in">Saturday still on?</span><span class="b out">Yes! 11 at the museum.</span><span class="b in voice">${ic('mic', 14)}<i class="wave"></i><small>0:07</small></span><span class="b out star">See you there ${ic('star', 12)}</span></div>`
      : kind === 'brew'
        ? html`<div class="ill brew"><span class="b in">Can you send me the slides?</span><div class="draft"><small>Draft</small>Sure, here they are. Shout if anything is missing.</div><div class="row2"><span class="pill solid">Send</span><span class="pill">Brew again</span></div></div>`
        : html`<div class="ill circle"><div class="tabs"><span class="on">Ask around</span><span># general</span><span>${ic('pin', 11)} news</span></div><div class="q"><b>Brunch on Sunday, where?</b><small>Bob · 3 answers · <em>solved</em></small></div><div class="q"><b>Who has a ladder?</b><small>Carol · 1 answer</small></div></div>`;
  const cards = (list: readonly { title: string; line: string }[], cls = '') =>
    html`<ul class="cards${cls}">${list.map((x) => html`<li><p><b>${x.title}</b> ${x.line}</p></li>`)}</ul>`;
  return document(
    t.title,
    VLANDING_STYLE,
    html`<header class="nav"><div class="wrap">
      ${brand('#top')}
      <nav class="links" aria-label="${t.nav.label}"><a href="#how">${t.nav.how}</a><a href="#features">${t.nav.features}</a><a href="#safe">${t.nav.privacy}</a><a href="#tools">${t.nav.tools}</a><a href="#self">${t.nav.selfHost}</a></nav>
      <a class="btn outline" href="/ui">${signIn}</a>
    </div></header>`,
    html`<main id="top">
      <section class="hero wrap">
        <h1>${t.headline[0]} <span>${t.headline[1]}</span></h1>
        <p class="lead">${t.lead}</p>
        <div class="ctas"><a class="btn primary lg" href="/ui">${signIn}</a>${guest ? html`<a class="btn outline lg" href="/ui/guest">${copy.guest.landing}</a>` : html`<a class="btn outline lg" href="#how">${t.howLink}</a>`}</div>
        ${mcpUrl ? html`<p class="cmd"><code>${t.connector(mcpUrl)[0]}</code><span>${t.connector(mcpUrl)[1]}</span></p>` : ''}
      </section>

      <section class="strip wrap" aria-label="${t.worksIn}"><ul>${t.apps.map((name) => html`<li>${name}</li>`)}</ul></section>

      <section class="block wrap" id="how" aria-labelledby="how-title">
        <h2 id="how-title">${e.heading}</h2>
        <p class="sub">${e.sub}</p>
        <figure>
          <figcaption>${e.caption}</figcaption>
          <div class="stage" aria-hidden="true">
            ${win(
              e.chatTitle,
              html`<div class="convo">
                <p class="me">${e.you}</p>
                <p class="ai">${e.assistant}</p>
                <div class="kcard"><span class="k"><span class="cup">${CUP(12)}</span> Klatsch · ${e.cardTo}</span><p>${e.cardText}</p><div class="row2"><span class="pill solid">${e.send}</span><span class="pill">${e.edit}</span></div></div>
              </div>`,
            )}
            ${win(
              e.phoneTitle,
              html`<div class="phone">
                <p class="who">${avatarMini(e.friend)} ${e.friend}</p>
                <span class="b in">${e.incoming}</span>
                <span class="b out">${e.reply}</span>
                <span class="b out voice">${ic('mic', 14)}<i class="wave"></i><small>${e.voice}</small></span>
              </div>`,
            )}
          </div>
        </figure>
      </section>

      <section class="block wrap" id="features" aria-labelledby="features-title">
        <h2 id="features-title">${t.features.heading}</h2>
        <p class="sub">${t.features.sub}</p>
        <ul class="feats">${t.features.cards.map(
          (x) => html`<li><div class="art" aria-hidden="true">${drawing(x.kind)}</div><p><b>${x.title}</b> ${x.line}</p></li>`,
        )}</ul>
      </section>

      <section class="block wrap" id="safe" aria-labelledby="safe-title">
        <h2 id="safe-title">${t.privacy.heading[0]} <span>${t.privacy.heading[1]}</span></h2>
        ${cards(t.privacy.tiles)}
      </section>

      <section class="block wrap" id="tools" aria-labelledby="tools-title">
        <h2 id="tools-title">${t.tools.heading}</h2>
        ${cards(t.tools.tiles, ' six')}
        <p class="cmd left"><code>${t.demo[0]}</code><span>${t.demo[1]}</span></p>
      </section>

      <section class="final wrap" id="self" aria-labelledby="self-title">
        <h2 id="self-title">${t.selfHost.heading[0]} <span>${t.selfHost.heading[1]}</span></h2>
        <p class="sub">${t.selfHost.sub}</p>
        <div class="ctas"><a class="btn primary lg" href="/ui">${signIn}</a><a class="btn outline lg" href="${t.links.selfHosting}">${t.selfHost.guide}</a></div>
      </section>
    </main>`,
    html`<footer><div class="wrap"><span>${t.footer.line}</span><a class="sp" href="${t.links.github}">${t.footer.github}</a><a href="${t.links.security}">${t.footer.security}</a><a href="${t.links.docs}">${t.footer.docs}</a>${hasLegal ? html`<a href="/privacy">${legal.footerPrivacy}</a><a href="/terms">${legal.footerTerms}</a><a href="/support">${legal.footerSupport}</a>` : ''}</div></footer>`,
  );
}

const avatarMini = (name: string) => html`<span class="av">${[...name][0]}</span>`;
