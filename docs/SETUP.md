# Setup guide

> **Send this to attendees before the day.** Setup takes 10–15 minutes on a normal connection.
> Doing it at home leaves the 2:05 setup block for the UI checkpoint and Exercise 01, not for
> downloads over conference Wi-Fi. If you get stuck, come anyway: there is an offline path and
> help in the break.

The primary path is **OpenCode with an open-weight model on Nebius Token Factory**. Claude Code,
Codex, the workshop harness and offline replay are alternates (see
[CHOOSE_YOUR_PATH.md](CHOOSE_YOUR_PATH.md)).

## 1. Install the basics

- **Node.js 22.18+** (`node --version`). With nvm: `nvm install && nvm use` (reads `.nvmrc`).
  Node 22.18 is the first 22.x release that runs TypeScript without flags (type stripping); ShopFlow
  and every workshop script rely on that.
- **Git**, a terminal and an editor

## 2. Install OpenCode

```bash
npm install -g opencode-ai
opencode --version            # the workshop was rehearsed with 1.19.6
```

Other installers: `curl -fsSL https://opencode.ai/install | bash`, `brew install sst/tap/opencode`,
or `scoop install opencode` on Windows. Open a new terminal afterwards so `opencode` is on your `PATH`.

## 3. Get a Nebius Token Factory key

The workshop hands out keys. You can also create your own at
[tokenfactory.nebius.com](https://tokenfactory.nebius.com/). The key goes into `.env` as
`NEBIUS_API_KEY`; `npm run setup` asks for it and writes it there. `.env` is gitignored. Never
commit the key or paste it into a chat.

No key yet? Press Enter when setup asks, finish everything else, and add the key on the day with
`npm run setup -- --path opencode` (or by editing `.env`).

## 4. Clone and install

```bash
git clone https://github.com/shivaylamba/shared-memory-ai-engineer-workshop.git
cd shared-memory-ai-engineer-workshop
npm ci
```

## 5. Run the setup wizard

```bash
npm run setup
```

```text
Welcome to the Shared Agent Memory Workshop!

How would you like to participate?

  1. OpenCode with open-weight models (recommended: Nebius Token Factory key from the workshop)
  2. Workshop harness (small built-in agent; Nebius, Gemini, OpenAI, Anthropic, OpenRouter, Ollama, …)
  3. Another coding agent (Claude Code, Codex, Antigravity, or any MCP-capable agent)
  4. Offline replay mode (no model, no key, no network)
```

| Choice | What setup does |
|---|---|
| 1. OpenCode | Checks `opencode` is on `PATH`, asks which model (default `Qwen/Qwen3.8-27B`), asks for `NEBIUS_API_KEY`. Each exercise workspace later gets its own `opencode.json` ([integrations/opencode](../integrations/opencode/README.md)). |
| 2. Harness | Asks for one provider (Nebius by default), a model (Enter = default) and that provider's key only |
| 3. Another agent | Asks which agent (OpenCode with your own provider, Claude Code, Codex, Antigravity, other), checks it is on `PATH`, links its guide |
| 4. Replay | Skips model and OpenLore setup |

Your choice is stored in `.workshop/config.json`; `WORKSHOP_MODE` in `.env` overrides it.

For every live path, setup also downloads **OpenLore 0.8.0** for your platform from the official
GitHub release, **verifies its SHA-256** against `openlore/openlore.lock.json`, installs it into
`.workshop/bin/`, and writes the server configuration to `.workshop/openlore/`.

Non-interactive variants:

```bash
npm run setup -- --path opencode --model moonshotai/Kimi-K3
npm run setup -- --path harness --provider nebius
npm run setup -- --path external --agent claude-code
npm run setup -- --path replay
```

Models offered on the OpenCode path: `Qwen/Qwen3.8-27B` (default: fast and correct in the dry run),
`moonshotai/Kimi-K3` (the stronger alternate), `zai-org/GLM-5.4` and
`deepseek-ai/DeepSeek-V4.1-Flash-1017`. Change it later with `OPENCODE_MODEL` in `.env`. Measured
timings are in [VERIFICATION.md](VERIFICATION.md#instructor-dry-run-4-december-2026).

## 6. Check readiness

```bash
npm run doctor
```

```text
Workshop readiness

  Node.js                    PASS         v22.x
  Dependencies               PASS         npm packages installed
  Application tests          PASS         11 passed; 3 refund tests pending (expected: refunds are the task)
  Participation mode         INFO         OpenCode + open-weight models (Nebius) (opencode)
  OpenCode                   PASS         1.19.6; model tokenfactory/Qwen/Qwen3.8-27B
  Model provider             PASS         Nebius Token Factory (open-weight models): Qwen/Qwen3.8-27B
  OpenLore binary            PASS         0.8.0 (workshop)
  OpenLore connection        WARN         not running; needed from Exercise 02
  …
You are ready to begin Exercise 01.
```

- `npm run doctor -- --live` makes **one tiny real model call** with a tool, to confirm your key,
  model and quota. It costs a few hundred tokens.
- "Application tests PASS" also proves the sandboxed test runner works on your machine.

## 7. UI checkpoint: open the OpenLore dashboard

Everyone does this in the setup block. It proves OpenLore runs on your laptop and shows you the
doc sets you will work with all afternoon.

```bash
npm run lore:start   # OpenLore on http://localhost:7420
npm run lore:ui      # registers a passkey for this laptop and opens the browser
```

1. **Register:** `npm run lore:ui` prints a one-time registration link (valid for 5 minutes) and
   opens it. Click "Register Passkey" and confirm with Touch ID, Windows Hello or a security key.
2. **Sign in:** open http://localhost:7420/dashboard/ and click "Login with Passkey". Use
   `localhost`, not `127.0.0.1`: a passkey only works on the address it was registered for.
3. **Check:** under Files you see `/standards`, `/knowledge` and `/proposals`. You are signed in as
   `maintainer`, so you do not see `/teams/payments` (that is on purpose: Exercise 05).
4. **Prove it:** open Files → standards → decisions → ADR-002. In which year is PayGate v1 switched
   off? Tell your neighbour or the instructor. That answer is the checkpoint.

The other tabs: **Analytics** shows which identity read what (it fills up from Exercise 02).
**Sources** lists Git data sources, repositories OpenLore pulls from on a schedule. None are set up
in the workshop: the ShopFlow repository stays local, and its package READMEs stay in the repository
(the drift rule).

Useful variants: `npm run lore:ui -- --status` (is a passkey registered?), `npm run lore:ui -- --new`
(a new link for another browser or device), `npm run lore:ui -- --no-open` (print the link only).
`npm run doctor` reports the dashboard as PASS once a passkey is registered.

The OpenLore dashboard is read-only. The separate workshop dashboard, `npm run ui`
(http://localhost:7430), shows exercises, run traces, review and comparisons.

## 8. Try Exercise 01

```bash
npm run opencode -- 01
```

If OpenCode starts in `~/shopflow-workshop/01-baseline/` and shows the `tokenfactory` model, you are
ready. You can quit without running the task (ctrl+c twice).

## Alternates

### Claude Code or Codex

Use your own subscription or key; the workshop does not need a Nebius key for these.

```bash
npm run setup -- --path external --agent claude-code     # or codex
npm run exercise -- 01 --mode external --agent claude-code
```

The exercise command prepares a clean workspace with the agent's project MCP configuration and
prints the launch command. Guides: [Claude Code](../integrations/claude-code/README.md),
[Codex](../integrations/codex/README.md), [Antigravity](../integrations/antigravity/README.md),
[any MCP agent](../integrations/generic-mcp/README.md). Token usage is not observable for these
agents, so their runs are graded but labelled *not controlled*.

### Workshop harness

A small built-in agent on the Vercel AI SDK with any provider: `nebius` (default), `google`,
`openai`, `anthropic`, `openrouter`, `openai-compatible` or `ollama`.

```bash
npm run setup -- --path harness --provider nebius
npm run exercise -- 01 --mode harness
```

With Nebius the harness sends temperature 0.6 (`AGENT_TEMPERATURE` overrides; `default` sends none).
Provider details: [PROVIDERS.md](PROVIDERS.md).

### Offline replay

No model, no key, no network. Replay re-plays genuine recorded runs and re-grades them locally.

```bash
npm run setup -- --path replay
npm run exercise -- 01 --mode replay
```

Exercises 04 and 05 need a running OpenLore server for most steps. To install it on the replay path:
`npm run setup -- --path replay --with-openlore`.

## Installing OpenLore on its own

`npm run setup` installs OpenLore for you. If that fails, or you only want the server:

| Command | Platform |
|---|---|
| `npm run lore:install` | Any (needs Node) |
| `sh scripts/install-openlore.sh` | macOS and Linux, no Node needed. Tested on Linux. |
| `powershell -ExecutionPolicy Bypass -File scripts\install-openlore.ps1` | Windows x64. Not yet tested on real Windows. |

All three verify the SHA-256 against `openlore/openlore.lock.json` (darwin-arm64, darwin-x64,
linux-x64, linux-arm64, win32-x64) and install into `.workshop/bin/`.

Offline or behind a proxy? Download the asset yourself, then
`OPENLORE_ARCHIVE=/path/to/openlore_<os>_<arch>.tar.gz npm run lore:install` (or pass the file to
`install-openlore.sh` / `-Archive` to the PowerShell script). The checksum is still verified. Or point
`OPENLORE_BIN` at an existing `openlore` 0.8.0 binary.

## Windows

- OpenCode installs with npm or `scoop install opencode`.
- OpenLore publishes a Windows x64 build; Windows on ARM uses the x64 build. Install it with
  `npm run setup` or `scripts\install-openlore.ps1`.
- The permission-model test sandbox is a Node feature and works on Windows.

**This repository has not been tested on real Windows.** If anything fails, use WSL 2 (Ubuntu) and
follow the Linux steps, or use replay mode.

## What gets created

| Path | Contents | Committed? |
|---|---|---|
| `.env` | Your path, model and key (`NEBIUS_API_KEY`) | No (gitignored) |
| `.workshop/` | OpenLore binary, config, served doc sets, tokens, harness workspaces | No |
| `runs/` | Your run artifacts | No |
| `~/shopflow-workshop/` | Workspaces for OpenCode and other agents (outside the repo), each with its own agent config. Change with `WORKSHOP_EXTERNAL_DIR`. | n/a |
