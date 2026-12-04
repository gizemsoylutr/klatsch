<p align="center">
  <a href="README.md">Home</a> ·
  <a href="docs/how-it-works.md">How it works</a> ·
  <a href="docs/claude-code-plugin.md">Claude Code plugin</a> ·
  <a href="docs/team-relay.md">Team relay</a> ·
  <a href="docs/self-hosting.md">Self-hosting</a> ·
  <a href="docs/security-model.md">Security model</a> ·
  <a href="docs/troubleshooting.md">Troubleshooting</a> ·
  <b>Contributing</b>
</p>

# 🛠️ Contributing

Thank you for helping. A few rules keep Klatsch safe to run.

## 📋 The rules

| | Rule |
| :-: | --- |
| ✍️ | **Sign off every commit** (Developer Certificate of Origin, https://developercertificate.org): `git commit -s` |
| 🔒 | Security-relevant changes (auth, disclosure, detectors, the web UI) need a test that shows the rule holds |
| 📦 | No new runtime dependency without a reason in the pull request |
| 🎬 | Every user-visible flow has an end-to-end scenario, one file per flow in `test/e2e/` (`npm run e2e`: real HTTP, the real MCP client, simulated browsers). Adding or changing a tool, a page or a step means updating its scenario; `test/e2e/coverage.test.ts` fails otherwise |
| 🚨 | A security problem goes to private vulnerability reporting, not an issue: see [SECURITY.md](SECURITY.md) |

## ✅ Before you open a pull request

Run these:

```sh
npm run typecheck
npm test
npm run e2e
npm run test:ui
npm run schema:check
npm run flows:check
```

> [!TIP]
> `npm run test:ui` runs in Chromium and WebKit. Install WebKit once with `npx playwright install webkit`. `npm run flows` redraws the flow diagrams in `docs/flows/` after a scenario changes.

CI also runs `npm run pack:check` (what the npm package would hold), a Gitleaks scan of the history and an OSV scan of `package-lock.json`.

## 🤝 Community

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md). Releases: [docs/releasing.md](docs/releasing.md).

---

<p align="center">
  Back: <a href="docs/troubleshooting.md">🩺 Troubleshooting</a> ·
  <a href="README.md">🏠 Home</a>
</p>
