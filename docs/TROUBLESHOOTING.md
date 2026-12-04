# Troubleshooting

**First rule during the workshop:** if something takes more than two minutes, switch to replay
(`--mode replay`) or pair with a neighbour, and fix it in the break (3:05–3:20).

## Setup

| Symptom | Fix |
|---|---|
| `Node.js … is too old` | Install Node 22.18+ (`nvm install && nvm use`) |
| `ERR_UNKNOWN_FILE_EXTENSION ".ts"` | Node < 22.18. Upgrade. |
| `Dependencies FAIL` | `npm ci` |
| `Download failed` / proxy | Download the release asset manually and run `OPENLORE_ARCHIVE=<file> npm run lore:install`. Or set `OPENLORE_BIN`. Or use replay. |
| `Checksum mismatch` | Do not use that archive. Re-download from the official release page. |
| `Application tests FAIL` | The Node permission model or test runner failed; check the message. On Windows, try WSL. |
| Windows: `install-openlore.ps1` fails | The PowerShell installer has not been tested on real Windows yet. Use `npm run lore:install`, or WSL 2 with `sh scripts/install-openlore.sh`, or replay. |

## OpenCode

| Symptom | Fix |
|---|---|
| `OpenCode is not installed (or not on PATH)` | `npm install -g opencode-ai`, open a **new** terminal, then `npm run doctor` |
| `NEBIUS_API_KEY is not set` | `npm run setup -- --path opencode` asks for it, or add `NEBIUS_API_KEY=…` to `.env`. Never paste the key into a chat or commit it. |
| "Model not found", or OpenCode shows its own default model | Start OpenCode with `npm run opencode -- NN`, not plain `opencode`. OpenCode finds the project (and its `opencode.json`) from `$PWD`; the workshop command sets `PWD` (and `--dir` for headless runs) to the exercise workspace. |
| "Model not found" after you edited `opencode.json` or `OPENCODE_MODEL` | The provider id is `tokenfactory`, not `nebius` (OpenCode's built-in `nebius` catalogue would hide the workshop's models). Use `OPENCODE_MODEL=Qwen/Qwen3.8-27B` or `tokenfactory/Qwen/Qwen3.8-27B`, then rerun `npm run opencode -- NN --fresh`. |
| HTTP 401/403 from the model | Wrong or expired `NEBIUS_API_KEY` |
| The agent says a shell command was refused | By design. The shell allows only the tests, `git status`, `git diff`, `ls`, `head` and `tail`. OpenCode's read, grep, glob and list tools cover exploration inside the workspace; a free shell could wander the machine and find the workshop solutions. Web fetch and search are denied too. |
| `/mcp` does not show `openlore` (Exercises 02, 03, 05) | Check `npm run lore:start` is running, then quit and start again with `npm run opencode -- NN`, which passes the token in `OPENLORE_TOKEN` |
| Baseline (01) shows an `openlore` server | It comes from your global OpenCode config. Disable it for Exercise 01; `opencode mcp list` in the workspace must not show it. |
| `npm run collect` cannot find the session | Run it after quitting OpenCode, for the same exercise number. Pass `--session <id>` if you ran several sessions. |
| Collect says "Not controlled" | You sent more than the workshop prompt in that session. The run is graded but Experiment A will not pair it. Rerun with `--headless` for a controlled run. |
| Headless run stops early | It hit `OPENCODE_TIMEOUT_SECONDS` (default 900). Raise it in `.env`, or switch to `--mode replay`. |
| `Exercise 05 builds on your Exercise 03 workspace` | Run `npm run opencode -- 03 --headless` first |

## OpenLore dashboard and passkeys (UI checkpoint)

| Symptom | Fix |
|---|---|
| `OpenLore is not running` | `npm run lore:start`, then `npm run lore:ui` |
| The browser did not open | Copy the printed link. `npm run lore:ui -- --no-open` only prints it. |
| Registration link expired | Links last 5 minutes. Run `npm run lore:ui` again (or `npm run lore:ui -- --new` if a passkey is already registered). |
| "Login with Passkey" finds no passkey | Open http://localhost:7420/dashboard/, not `127.0.0.1` or the laptop's network address: a passkey works only on the address it was registered on. Another browser or device needs `npm run lore:ui -- --new`. |
| No Touch ID / Windows Hello on this machine | Use a phone or security key if the browser offers it. If not, skip the dashboard: no exercise depends on it, and the instructor shows it on the projector. |
| `/teams/payments` is not shown | Expected: the dashboard signs you in as `maintainer`, who cannot see the payments team's notes (Exercise 05). |
| `doctor` shows `OpenLore dashboard WARN` | No passkey registered yet: `npm run lore:ui` |

## Harness and providers

| Symptom | Fix |
|---|---|
| `Model provider not configured` | `npm run setup` or edit `.env`. Only the chosen provider's key is needed. |
| HTTP 401/403 | Wrong key for `MODEL_PROVIDER` |
| HTTP 404 | `MODEL_ID` not available to your key. Try the provider default (empty `MODEL_ID`). |
| The model repeats the same tool call | The loop guard nudges it after three identical calls. With Nebius, keep the default temperature (0.6); greedy decoding made Qwen loop. |
| HTTP 429 | The harness waits out rate limits by itself (shown as `wait` lines). For a hard daily quota, switch provider, use OpenCode, or `--mode replay`. |
| Run stops with `budget_exhausted` | The model used up `AGENT_MAX_MODEL_REQUESTS` or `AGENT_MAX_TOOL_CALLS`. The partial result is still graded. Raise budgets for **both** conditions if you change them. |
| Run is slow | ctrl+c, then `npm run checkpoint -- 01` (or `03`) |

More on providers: [PROVIDERS.md](PROVIDERS.md).

## OpenLore

| Symptom | Fix |
|---|---|
| `OpenLore is not running` | `npm run lore:start` |
| `Port 7420 is already in use` | Stop the other process, or set `OPENLORE_HTTP_PORT` / `OPENLORE_SSH_PORT` in `.env`, then `npm run lore:start` |
| `OpenLore exited during start-up` | See `.workshop/openlore/server.log` |
| 401 Unauthorized | Token expired (12 h). Rerun the exercise command; it mints a new one. |
| `read-only filesystem` when publishing | You used a reader token, or wrote outside `/proposals/<slug>.md`. Agents publish with `cat <<'EOF' \| publish /proposals/<slug>.md`. |
| `read-only filesystem` in Exercise 05, step D | Expected: that is the refused write |
| `/teams: No such file or directory` | Expected for identities outside the payments team (Exercise 05) |
| `/knowledge is nearly empty` | `npm run lore:review` (approve proposals) or `npm run checkpoint -- 02` |
| Proposal rejected by the validator | Fix the frontmatter, sections or `source` paths, then publish again |
| `lore:drift` exits with an error code | It found drift errors. That is the point of Exercise 04. |

## Other external agents

| Symptom | Fix |
|---|---|
| Agent does not show `openlore` | Open the **prepared folder itself**; reload MCP; see the agent's guide in [integrations/](../integrations) |
| Claude Code: `${OPENLORE_TOKEN}` sent literally | Launch with `OPENLORE_TOKEN="$(npm run -s --prefix <workshop> lore:token -- claude-code read)" claude` |
| Codex ignores `.codex/config.toml` | Trust the project when Codex asks |
| Baseline agent can see OpenLore | Remove the global or user-scope `openlore` server for Exercise 01 |
| `No prepared workspace` on collect | Run `npm run exercise -- NN --mode external --agent <name>` first |

## Replay

| Symptom | Fix |
|---|---|
| `No genuine "…" recording` | This copy has no recordings. Ask the instructor, or pair. |
| `The application snapshot changed since this recording` | `core-app/` was edited. `git checkout core-app`, or re-record. |

## Workshop dashboard and replay page

| Symptom | Fix |
|---|---|
| `Port 7430 is busy` | Set `WORKSHOP_UI_PORT` in `.env`, or stop the other process. |
| `Misdirected request` | Open `http://localhost:7430`, not the laptop's network address. The dashboard only answers on localhost. |
| `Missing or invalid dashboard token` | The server restarted. Reload the page. |
| `A run is already in progress` | One run at a time per laptop. Wait for it, or watch it on its exercise page. |
| `npm run ui:static`: `No recordings were found` | Record first (`npm run record -- all`), or build from your own runs with `--include-runs`. |
| `npm run ui:static`: `looks like … key` | A run contains something shaped like a credential. Find it in `runs/<id>/` or `recordings/`, remove the run, and build again. |
