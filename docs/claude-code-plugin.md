<p align="center">
  <a href="../README.md">Home</a> ·
  <a href="how-it-works.md">How it works</a> ·
  <b>Claude Code plugin</b> ·
  <a href="team-relay.md">Team relay</a> ·
  <a href="self-hosting.md">Self-hosting</a> ·
  <a href="security-model.md">Security model</a> ·
  <a href="troubleshooting.md">Troubleshooting</a> ·
  <a href="../CONTRIBUTING.md">Contributing</a>
</p>

# 🧩 The Klatsch plugin for Claude Code

**Message your friends from Claude Code.** Claude drafts; nothing goes until you approve it on your Klatsch page. Claude reads a friend's words only if you choose "Draft with my AI" there.

<p align="center">
  <img src="assets/terminal-demo.svg" width="100%" alt="Terminal demo in Claude Code: install the Klatsch plugin, authenticate in /mcp, then ask @sam on Klatsch how they set up their CI cache. Claude drafts the question; you click Send on a Klatsch page; only Sam reads it; his answer comes back as a quote.">
</p>

## 📦 What is inside

The plugin in [`plugin/`](../plugin) gives Claude Code:

| | Part | What it does |
| :-: | --- | --- |
| 🔌 | Remote MCP server `https://klatsch.dev/mcp` | The hosted relay at klatsch.dev. Claude Code signs in with OAuth: the first time, it opens the Klatsch consent page in your browser, you click Connect, and Claude Code keeps the connection. The plugin holds no token |
| 💬 | `/klatsch` | See what waits for you, write to a friend (`/klatsch tell Ayşe I am running ten minutes late`), ask a friend one question, or add a friend |

## ⬇️ Install

In Claude Code:

```text
/plugin install klatsch --marketplace gizemsoylutr/klatsch
```

On Claude Code older than 2.1.275, add the marketplace first: `/plugin marketplace add gizemsoylutr/klatsch`, then `/plugin install klatsch@klatsch`.

or in a shell:

```sh
claude plugin marketplace add gizemsoylutr/klatsch
claude plugin install klatsch@klatsch
```

Then run `/mcp`, pick `plugin:klatsch:klatsch` and choose Authenticate. Your browser opens the Klatsch consent page; sign in and click Connect.

> [!TIP]
> To end the connection, revoke it on the Tokens page, or clear it in `/mcp`.

## 📝 Notes

- The plugin's tools are named `mcp__plugin_klatsch_klatsch__…`. Claude Code asks before each call unless you allow them.
- The plugin talks to klatsch.dev only. For your own relay, use `npx klatsch connect --url https://<your relay> --token -` without the plugin.

<details>
<summary><b>Before 0.2.0</b></summary>

<br>

The plugin ran `npx klatsch mcp-proxy` with a token per project from `klatsch connect`. That still works without the plugin; the plugin no longer needs it.

</details>

---

<p align="center">
  Back: <a href="how-it-works.md">⚙️ How it works</a> ·
  Next: <a href="team-relay.md">🏠 Team relay</a>
</p>
