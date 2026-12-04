<p align="center">
  <a href="README.md">Home</a> ·
  <a href="docs/how-it-works.md">How it works</a> ·
  <a href="docs/claude-code-plugin.md">Claude Code plugin</a> ·
  <a href="docs/team-relay.md">Team relay</a> ·
  <a href="docs/self-hosting.md">Self-hosting</a> ·
  <a href="docs/security-model.md">Security model</a> ·
  <a href="docs/troubleshooting.md">Troubleshooting</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <b>Reporting a vulnerability</b>
</p>

# 🚨 Security

> [!CAUTION]
> Please do not report vulnerabilities in public issues, discussions or pull requests.

## 📮 How to report

Report them privately through GitHub: on https://github.com/gizemsoylutr/klatsch, open the **Security** tab and choose **Report a vulnerability** (GitHub's private vulnerability reporting). Only the maintainer sees the report.

| | Please include |
| :-: | --- |
| 🔍 | What you found |
| 🔁 | How to reproduce it |
| ⚠️ | What an attacker could do with it |

You will get an answer within a week. Once a fix is released, the advisory is published with credit to you, unless you prefer otherwise.

## 🎯 Scope

- The relay, the web UI, the CLI (`klatsch connect`, the token helper, the reminder hook), the Claude Code plugin in `plugin/`, and the deployment files in `deploy/`.
- The reference instance at https://klatsch.dev. Test against your own relay (`npx klatsch up --demo`) rather than against other people's data there; do not run load tests or automated scanners against it.

What Klatsch promises, and the limits it states, are in [docs/security-model.md](docs/security-model.md). A way around any rule there is in scope. A limit that document already names (for example, an agent with a shell on the machine of a local relay) is not a vulnerability by itself.

## 🗓️ Supported versions

The latest release on npm and the current `main` branch.

---

<p align="center">
  <a href="docs/security-model.md">🔒 Security model</a> ·
  <a href="README.md">🏠 Home</a>
</p>
