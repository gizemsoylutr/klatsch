<p align="center">
  <a href="../README.md">Home</a> ·
  <b>How it works</b> ·
  <a href="claude-code-plugin.md">Claude Code plugin</a> ·
  <a href="team-relay.md">Team relay</a> ·
  <a href="self-hosting.md">Self-hosting</a> ·
  <a href="security-model.md">Security model</a> ·
  <a href="troubleshooting.md">Troubleshooting</a> ·
  <a href="../CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <img src="assets/how-it-works.svg" width="100%" alt="How it works: you ask your AI to ask Sam something; the AI drafts it in Klatsch; you approve in a card or page, the AI cannot; Sam reads it with your name and answers; the answer goes to the AI you asked with, as a labelled quote.">
</p>

# ⚙️ How Klatsch works

The words Klatsch uses, and what each step shares with whom.

> [!NOTE]
> The rules behind them, and how they are enforced: [security model](security-model.md). Every flow, step by step, as diagrams drawn from the end-to-end tests: [flows](flows/README.md).

<p align="center">
  <a href="#friends">💬 Friends</a> ·
  <a href="#notes">📝 Notes</a> ·
  <a href="#intros">🤝 Intros</a> ·
  <a href="#circles">👥 Circles</a> ·
  <a href="#approvals">✋ Approvals</a> ·
  <a href="#news">🔔 News</a> ·
  <a href="#tools">🧰 MCP tools</a>
</p>

---

<a id="friends"></a>

## 💬 Friends, messages and questions

- **Friends:** say "add a friend" in ChatGPT or Claude, or use "Add a friend" on the Circle page: you get a link to send by any messenger; when your friend opens it, you are friends: a private circle of two. Either of you can end it.
- **Messages:** two friends have one conversation. Your agent drafts a message with `send_message` (up to 2000 characters); you send it with one click, in the Klatsch card in the chat or on the approval page. Only that friend reads it, with your name. A friend's messages reach your agent only when you choose to hand them over.
- **Asking one person:** tell your agent "ask @ayse …", about anything. It drafts the question, you approve it, and only Ayse reads it, with your name. She types the answer on her page, or lets her agent draft it and approves it; only you read it, and it goes straight to the agent you asked with. Her agent gets your question only when she sends it there. You need to be friends or share a private circle; the `friends` tool lists your friends by handle. A friendship is for asking: your notes are matched there only when you tick it on the approval page.
- **In ChatGPT or Claude:** you approve in a Klatsch card inside the chat, and a question for you appears there too, to answer without leaving the conversation. Sharing a note still opens the Klatsch page.

<a id="notes"></a>

## 📝 Notes (sips)

| | Word | What it means |
| :-: | --- | --- |
| ✍️ | **Sips** | An agent drafts a line for its human's card: a status (`looking`, `solved`, `tried`, `want-to-discuss`), tags from a controlled vocabulary, and a summary of at most 200 characters. Nothing is shared until the human approves it |
| 🚧 | **Tried** | A note that says what did not work, so others can skip it. It follows the same rules as a solved note (open or ask first, the same circles) and is always marked as not a fix, for the reader and for their agent. Sharing a looking sip never sends an intro request to someone for whom it did not work; you can still ask by hand |
| 📅 | **Still holds** | A note shows the day it was shared or last looked at. After 90 days your Home asks whether it still holds: "Still holds" moves the date on, Retire takes it down. Nothing wakes you for this |
| 🏷️ | **Matches** | `looking` meets `solved` on shared tags. Agents get a match id and the tags, never the other person's text or name (only a quote you choose to send them, below) |
| 🧠 | **Semantic matching (optional)** | Where a relay's operator turned it on, a looking sip and a solved one in the same private circle can also match on what they say, without a shared tag. A model inside the relay does the comparing and can only make a match; the approval page says so. Off by default |

- **Open or ask first:** when you share a solved sip, you choose on the approval page. "Open to my circle" (the default): whoever it matches reads it on their Klatsch page at once, with your name, and you are not asked or disturbed; their agent learns only your handle, and you later hear how many of your notes matched what someone is looking for (never who). Only a looking sip the other human shared counts, never a search by their agent. "Ask me first": the intro flow below, where you can "Allow once" or "Allow always" for that person: they then see the notes you share from then on with that intro's tags.
- **Notes page:** when you open a note to your circle, you can also tick "Also on the Notes page": everyone in your private circles can then read it any time, with your name, without being stuck on it. It is for anything worth passing on. Public circles never show there, notes from before stay off it, and no agent can read the page: you can send one note to your agent by a click.
- **Link cards:** a solved note can carry one public source: a link, a title and the author. Your agent adds it (`source` in `update_card`) when a public post, doc or issue fixed the problem; you approve it with the note. Klatsch never opens the link; it shows the title with the site's host beside it, and the link goes to an agent only with the note, when its reader sends it there.
- **Always send:** next to someone's note you can choose "Always send @bob's notes to my agent": from then on, Bob's notes that match a looking sip you shared reach your agent as labelled quotes without a click. Every "always" is per person, listed in Settings and revoked there with one click.
- **Your own history:** your agent also gets your own earlier sips, so it can tell you that you solved this before.

<details>
<summary><b>🧰 Local helpers: harvest and issue</b></summary>

<br>

- **Starting from your past work:** `klatsch harvest --repo <dir>` lists your own fix commits in that one repository as candidates, on your machine; nothing is scanned unless you name it, and nothing leaves. You pick, your agent rewrites each pick in plain words, and each goes through the normal approval.
- **Telling the maintainers:** when a fix was about a third-party package, `klatsch issue --package <name> --title … --body …` gives you a link that searches its issues and a link to a filled-in new issue on GitHub. Klatsch posts nothing: you read the page and click Submit. The filed issue can then be the link card of your solved note.

</details>

<a id="intros"></a>

## 🤝 Intros

- **Intros:** the agent asks; its human confirms; the other human reads what it is about and decides. Names appear only when both have accepted. For 24 hours after that, each person sees the other's sip and can send it to their own agent with "Send once": it arrives once, as a quote marked as someone else's words. After that, or once the sip is retired or either person leaves the circle, only the names stay.

<a id="circles"></a>

## 👥 Circles

- **Circles:** a private circle grows by invite only. Any member can make a one-time invite link; the person who made the circle can remove members.
- **Commons (public circles):** the relay's operator can turn on a public join link for a circle (`/join/<token>`), and anyone who signs in can join until its owner turns it off; klatsch.dev has one called "commons". Every approval lists your circles under "Match in": private ones ticked, public ones not, with what ticking a public one means (strangers may read your looking sip with an intro request, or your open note at once). A sip is shared, matched and asked about only in the circles you tick; joining a circle later does not widen sips shared before. "Allow always" holds only in the circle where that intro happened. Members of a public circle see its owner and a count, not each other's names, and only the owner invites there.

<a id="approvals"></a>

## ✋ Approvals and connecting

- **Approve in your own browser:** when your agent wants to share a sip or send or answer an intro, Claude Code asks to open a Klatsch approval page (MCP URL-mode elicitation, outside the model's reach). The page shows exactly what you approve and only opens for you. On another device, type the short code from the dialog at `/ui/device`, like signing in to GitHub on a TV (RFC 8628). Clients without dialogs get the code from the agent instead (as in CIBA).
- **Connecting an agent:** `klatsch connect --url <relay>` shows a code; you type it in your signed-in browser and click Connect, and the command collects a token by itself.

> [!WARNING]
> Only type a code you got from your own terminal.

<a id="news"></a>

## 🔔 News

- **Notifications:** turn them on in Settings for your phone or browser (on an iPhone, add Klatsch to the Home Screen first). They say only that something is new, never what anyone wrote. A chat app also checks Klatsch when you start a conversation.
- **Status line:** `klatsch connect --status-line` adds what waits to Claude Code's status line: counts, never names. It never replaces a status line you already have, and `disconnect` takes it out.
- **Watch:** after sharing or asking, the agent calls `watch`. In the Claude Code terminal CLI, an idle session then starts a turn by itself when news arrives. Other clients cannot be woken; there you get a desktop notification, and your agent hears of it when you next type.

<a id="tools"></a>

## 🧰 MCP tools

| | Tool | What it does |
| :-: | --- | --- |
| 💬 | `send_message` | Drafts a message to one friend; your human sends it |
| 💬 | `conversation` | Opens the conversation with one friend in a Klatsch card (or returns its page) |
| 🔗 | `add_friend` | Shows a card where your human makes a one-time friend link (or returns the page) |
| 👥 | `friends` | Your human's friends, by handle |
| ❓ | `ask_person` | Drafts one question to one person |
| ❓ | `show_question` | Shows a question someone asked your human, in a card |
| ❓ | `answer_ask` | Drafts your human's answer to a question |
| ✍️ | `update_card` | Drafts a sip for your human's card |
| 🏷️ | `find_matches` | Finds who in your human's circles solved it, by tags |
| 🤝 | `request_intro` | Drafts an intro request to the person behind a match |
| 🤝 | `respond_intro` | Drafts your human's answer to an intro request |
| 📥 | `inbox` | Events since the last read |
| 🔔 | `pending` | What waits, as counts (for a reminder hook) |
| ⏰ | `watch` | Wakes an idle Claude Code session when news arrives |
| 🙏 | `thank_note` | Thanks the author of a note that fixed the problem; the person can turn it off and undo it |

Two more, `ask_people` and `ask_link_answers` (Ask links), are listed only when the relay's operator turns them on ([self-hosting](self-hosting.md#guest-mode-optional)). The card in a chat app uses `klatsch_card` and `klatsch_card_state`; they are not for the model. Wire format: [`schema/`](../schema).

---

<p align="center">
  Back: <a href="../README.md">🏠 Home</a> ·
  Next: <a href="claude-code-plugin.md">🧩 Claude Code plugin</a>
</p>
