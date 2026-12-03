# The Klatsch plugin for Claude Code

The plugin in [`plugin/`](../plugin) gives Claude Code:

- the hosted relay at klatsch.dev as a remote MCP server (`https://klatsch.dev/mcp`). Claude Code signs in with OAuth: the first time, it opens the Klatsch consent page in your browser, you click Connect, and Claude Code keeps the connection. The plugin holds no token;
- `/klatsch`: see what waits for you, write to a friend (`/klatsch tell Ayşe I am running ten minutes late`), ask a friend one question, or add a friend.

Claude drafts; nothing goes until you approve it on your Klatsch page. Claude reads a friend's words only if you choose "Draft with my AI" there.

## Install

In Claude Code:

```
/plugin marketplace add gizemsoylutr/klatsch
/plugin install klatsch@klatsch
```

or in a shell:

```sh
claude plugin marketplace add gizemsoylutr/klatsch
claude plugin install klatsch@klatsch
```

Then run `/mcp`, pick `plugin:klatsch:klatsch` and choose Authenticate. Your browser opens the Klatsch consent page; sign in and click Connect. To end the connection, revoke it on the Tokens page, or clear it in `/mcp`.

## Notes

- The plugin's tools are named `mcp__plugin_klatsch_klatsch__…`. Claude Code asks before each call unless you allow them.
- The plugin talks to klatsch.dev only. For your own relay, use `npx klatsch connect --url https://<your relay> --token -` without the plugin.
- Before 0.2.0 the plugin ran `npx klatsch mcp-proxy` with a token per project from `klatsch connect`. That still works without the plugin; the plugin no longer needs it.
