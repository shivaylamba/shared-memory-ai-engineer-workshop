# Verification record

What was verified while building this repository, how, and what still needs live verification
during instructor preparation. The repository started as an earlier, shorter edition (November 2026);
the sections from "Upstream checks" onwards record that work. The Sydney edition's dry run comes
first. Nothing below is a benchmark: every model result is one run.

## Instructor dry run (4 December 2026)

Linux x64, Node 22, OpenLore 0.8.0, OpenCode 1.19.6, Nebius Token Factory.

### Model choice: Exercise 01 baseline, one run each

All runs passed 10/10 hidden checks with the restricted OpenCode shell (tests, git, `ls`, `head`, `tail`).

| Model | Time | Input tokens | Requests |
|---|---|---|---|
| `Qwen/Qwen3.8-27B` | 30.8 s | 741,047 | 23 |
| `moonshotai/Kimi-K3` | 87.2 s | 734,197 | 26 |
| `deepseek-ai/DeepSeek-V4.1-Flash-1017` | 254.4 s | 782,334 | 20 |
| `zai-org/GLM-5.4` (earlier run, unrestricted shell) | 405.8 s | 1,190,128 | 25 |

Result: `Qwen/Qwen3.8-27B` is the default (fast, correct, cheap); `moonshotai/Kimi-K3` is the
stronger alternate.

### Full OpenCode flow (`Qwen/Qwen3.8-27B`)

| Step | Result |
|---|---|
| 02 Capture | 45 s; 4 notes proposed, all valid, 0–4% overlap with the ADR each one cites (earlier prompt: 8 notes, 5 restating an ADR at 52–71%, now flagged by `lore:review`) |
| 03 Shared memory | 10/10 hidden checks; 24.2 s |
| 06 Comparison (controlled pair, 01 vs 03) | File reads 57 → 25 (−56%); input tokens 741,047 → 556,509 (−25%); requests 23 → 20; knowledge documents read 0 → 6; elapsed 30.8 s → 24.2 s |
| Capture cost | 763,064 input tokens (more than the saving on one session) |
| 04 Keep memory honest | `lore:drift` reported `superseded-source`, `deprecated-symbol`, `old-verification` and `conflict` for the stale note. A fresh OpenCode agent read ADR-002 instead of the stale note (10/10). Retiring was one attributed write. |
| 05 Who can remember what | `lore:access` matrix as in [solutions/05](../solutions/05-access-and-review/README.md). The capture agent proposed updates to 2 refund notes; reviewed as diffs; one approved, one rejected. The direct write was refused with `read-only filesystem: grants (ro) do not permit write`. |

### Workshop harness (Nebius `Qwen/Qwen3.8-27B`, temperature 0.6)

| Exercise | Result |
|---|---|
| 01 | 10/10 (13.6–17.1 s) |
| 02 | Two valid proposals (22.5 s) |
| 03 | 10/10 (16.4 s) |

The replay recordings in `recordings/` were made with this harness configuration; see
[recordings/README.md](../recordings/README.md).

### UI checkpoint

`npm run lore:ui` registered a passkey through MCP as `maintainer` and the dashboard sign-in worked
end to end, driven by Playwright with a virtual authenticator. `npm run doctor` reports the
dashboard as PASS once a passkey exists.

### Still to check before 9 December

| Gap | How to close it |
|---|---|
| OpenCode on macOS and Windows | One `npm run opencode -- 01 --headless` on each |
| `scripts/install-openlore.ps1` on real Windows | Run it once on a Windows x64 laptop; otherwise point people to `npm run lore:install` or WSL |
| Passkey registration with real Touch ID / Windows Hello | `npm run lore:ui` on the presenter laptop and one Windows laptop |
| Claude Code and Codex as alternates against the Sydney snapshot | One `--mode external` run each for Exercises 01 and 03 |
| Full 3.5-hour timing | A rehearsal with the fallbacks |
| Host `lore` CLI: `lore login`, Git data sources, importing Claude memory | `lore login` waits for a browser flow and could not be completed headless here. Try it on the presenter laptop before mentioning Git sources or the Claude-memory import on stage |

## Upstream checks

| Item | Source checked | Result |
|---|---|---|
| OpenLore | GitHub `aakarim/OpenLore` source and docs at v0.8.0; release `checksums.txt` | v0.8.0 (2026-10-30), Apache-2.0, binaries for darwin/linux (amd64, arm64) and windows amd64. MCP tools `lore_bash` and `list_commands`; JSON API `/api/shell`; token mint; docsets with `ro`/`publish`/`rw`; inbox publishing; `lore history`; `lore meta`. No bind-address option; no built-in review queue. |
| Vercel AI SDK | npm `ai` 7.0.183 and provider packages; type definitions; ai-sdk.dev docs | `generateText` + `tool({ inputSchema })` + `stopWhen` (`isStepCount`) + `onStepEnd` usage; `MockLanguageModelV4` for tests |
| Providers | `@ai-sdk/google` 4.0.128, `@ai-sdk/openai` 4.0.125, `@ai-sdk/anthropic` 4.0.110, `@ai-sdk/openai-compatible` 3.0.96, `@openrouter/ai-sdk-provider` 3.1.0 (requires `ai` ^7) | Model ID lists checked for defaults |
| Gemini models and pricing | ai.google.dev pricing and rate-limit pages; AI Studio models page | `gemini-3.5-flash` listed with a free tier on the pricing page. The models page lists other stable Flash models. Free-tier limits are only shown in AI Studio. The pages disagree in places. |
| Antigravity | antigravity.google docs (install, MCP, FAQ) | Personal Google accounts work on the free plan. MCP via `mcpServers` with `serverUrl` + `headers` (Streamable HTTP only), global or `<workspace>/.agents/mcp_config.json`. CLI `agy` can use a Gemini API key. The docs do not cover localhost HTTP or header env expansion. |
| Claude Code | code.claude.com MCP docs | `claude mcp add --transport http … --header`; `.mcp.json` with `${VAR}` expansion in `headers` |
| Codex | Codex MCP docs; OpenLore's Codex guide | `[mcp_servers.x] url` + `bearer_token_env_var`; project `.codex/config.toml` for trusted projects only |
| Reference workshop | `farisaziz12/nextjs-architecture-workshop` | README structure, numbered exercises/solutions, `exercise`/`solution` commands |

## Automated tests (first edition, November 2026)

| Suite | Command | Result here |
|---|---|---|
| Typecheck | `npm run typecheck` | pass |
| Unit tests (Vitest) | `npm test` | all pass: workspace safety, redaction, providers against Google/OpenAI/Anthropic API-shaped mock servers (real SDK packages), scripted-model harness runs including budgets and session independence, prompts, note validation, MCP config writers, policy, Experiment A/B logic, replay (synthetic fixture explicitly allowed), grader mutation tests |
| App and grader | `npm run test:app` | starter: 11 regression pass, 3 refund tests fail, 0/10 hidden; reference: 10/10, 14/14 visible |
| OpenLore integration | `npm run test:integration` | pass against the real v0.8.0 binary: 401 without a token; grants enforced; harness capture → inbox → maintainer `mv` → history keeps the author; fresh reader session retrieves the note; reads appear in OpenLore's analytics log |

Synthetic test doubles (`agent-harness/tests/scripted-model.ts`) are clearly labelled, are only used
in tests, and are never written to `recordings/`.

## End-to-end CLI run (this environment, Linux x64, Node 22.23)

`setup` (checksum-verified install from the official archive) → `lore:start` → `doctor` (harness and
Antigravity paths) → external Claude Code baseline → `collect` → external Antigravity capture (a
scripted MCP client used the exact `.agents/mcp_config.json` written for Antigravity) →
`lore:review --approve all` → `collect` (proposals attributed to `antigravity-capture` via
`lore history`) → `checkpoint 02` → external Claude Code shared-memory run (a scripted MCP client
used the `.mcp.json` + `OPENLORE_TOKEN` launch command) → `collect` (knowledge reads measured from
OpenLore's event log) → `evaluate` (correctly reported *not controlled*) → `evaluate --portability`
(producer `antigravity-capture`, consumer `claude-code`) → `inspect`, `solution 01–04`, `reset`,
`stale-demo on/off`, `lore:pair invite/join/leave`.

The interactive `npm run setup` wizard was exercised through a pseudo-terminal (harness → Anthropic → default model → key).

A second end-to-end run on a **fresh clone** covered:

- `npm ci`
- `npm run setup`: a real download of the OpenLore release from GitHub, with its SHA-256 verified
- `doctor`, `test:all`, `solution 01`
- the **harness path through the CLI**: `exercise 01` → `exercise 02` → `lore:review` → `checkpoint 02` → `exercise 03` → `evaluate`

For the harness path, `MODEL_PROVIDER=openai-compatible` pointed at a local, scripted chat-completions
server. That server is a test double, not a model. Its results are not shipped, and its token counts
are not real model usage.

**The scripted MCP clients stood in for the real agents.** This verifies the workshop and OpenLore
side of the cross-agent flow, not Antigravity or Claude Code themselves.

## Dashboard and replay page

Built after the CLI was complete, as the brief required.

| Check | How | Result |
|---|---|---|
| Server security | `workshop-ui/tests/server.test.ts` | Non-localhost `Host` → 421; POST without or with a wrong token → 403; non-JSON → 415; path traversal → 404; no CORS headers; a provider key set in the environment never appears in any response; one job at a time; synthetic recordings refused for replay |
| Replay page build | `workshop-ui/tests/static.test.ts` | Refuses synthetic recordings without `--allow-synthetic` and says so with a banner when allowed; no token, external script, stylesheet or font URL; CSP hashes match the inline script and style; recorded `</script>` text stays inert; credential-shaped data blocks the build; home directory scrubbed |
| Note rendering and charts | `workshop-ui/tests/browser-modules.test.ts` | Raw HTML escaped; `javascript:`, `data:`, `vbscript:` and protocol-relative links dropped; attribute break-out blocked; unavailable values stay "unavailable" |
| Live dashboard in a real browser | Playwright driving headless Chrome against `npm run ui` | Exercise 01 and 02 harness runs streamed and graded, publishing a proposal through the confirmation dialog (history shows the capture identity, then the maintainer's move), external-agent folder preparation, both comparison tabs, mobile width (390 px), dark mode; no console errors |
| Replay page in a real browser | Playwright, page opened from `file://` with the browser offline | All views render; a recording plays back and shows its graded result; no network requests; no console errors (so no CSP violations) |

As in the CLI run, the harness runs behind these browser checks used the scripted
chat-completions test double, and the replay page was built from scripted runs marked
`"synthetic": true`, so it showed the synthetic banner. No page built from synthetic data is
shipped. `workshop-ui/dist/` is ignored by git.

## Live run on macOS (27 November 2026)

| Check | Result |
|---|---|
| Setup on macOS arm64, Node 24 | Checksum-verified OpenLore 0.8.0 darwin_arm64 download. All suites pass: typecheck, unit, app/grader, OpenLore integration. |
| Bugs found and fixed by this run | (1) The hidden grader scored correct code 0/10 on macOS because of the `/var` → `/private/var` symlink. (2) 20 commands ignored `.env`. (3) Free-tier rate limits: requests are now paced, waits are honoured, and daily quotas stop the run at once. (4) The grader rejected one valid reading of ADR-005. Each fix has a test, and the macOS symlink case also runs on Linux. |
| Gemini key format | New AI Studio keys start with `AQ.`. They work with the native API; redaction and checks cover them. |
| Gemini free tier | `gemini-3.6-flash`: 5 requests/minute and about 20/day (not enough for one session). `gemini-3.8-flash`: 503 "high demand". `gemini-3.5-flash-lite`: works, now the default. |
| Genuine recordings | See `recordings/README.md`. Baseline 3/10 against shared memory 10/10, controlled pair, same model and budget. Input tokens 306,347 against 272,031. |
| Human review step | Three captured notes checked claim by claim against the code before approval. |
| Real cross-agent demo | Claude Code (Opus 5.5, `claude -p`, headless) in a fresh workspace read 4 notes over MCP, 3 of them written by the Gemini harness, and implemented refunds: 10/10, all 19 visible tests. |
| Codex | `codex exec` started but the account's configured default model was not available to its ChatGPT plan, and it loaded unrelated personal MCP servers. An isolated retry (`--ignore-user-config`, only the OpenLore MCP server) is prepared but not yet run. |
| Offline replay | `npm run exercise -- 01/03 --mode replay` and the replay page work from the recordings with no model call. |

## Not verified in the first edition

| Gap | Why | How to close it |
|---|---|---|
| Live model calls for OpenAI and Anthropic (Google: done) | No keys provided | `npm run smoke` with `MODEL_PROVIDER=openai` / `anthropic` |
| Default model IDs available to your keys | As above | `npm run smoke`; set `MODEL_ID` if needed |
| Antigravity end to end (sign-in, MCP to `http://localhost`, token in `headers`) | Antigravity not available | Presenter checklist in `integrations/antigravity/README.md` |
| Codex end to end (Claude Code: done) | Model not available on the ChatGPT plan; see above | `.workshop/agents-retry.sh` or one `--mode external` run |
| Genuine replay recordings | Done with Nebius (Qwen3.8-27B): baseline, capture, shared-memory, stale-memory | `npm run record -- all` after any change to the app or prompts |
| Replay page from genuine recordings | Needs the recordings above | `npm run ui:static`, open it offline |
| Dashboard on macOS and Windows browsers | Only headless Chrome on Linux here | Open `npm run ui` in your projector browser during rehearsal |
| Cross-agent demo in the room | Done once headless (Gemini harness → Claude Code); rehearse it live | `docs/DEMO_SCRIPT.md` |
| macOS and Windows | Built on Linux only | CI runs unit tests on macOS; try Windows or use WSL |
| Node 24 | Only Node 22.23 was available | CI matrix includes Node 24 |
| Full timing | Needs a rehearsal | See "Still to check before 9 December" above |

### Attendee walk-through (fresh clone, fresh HOME, OpenCode + Qwen3.8-27B, 4 Dec)

Every step run as a participant would, in order. What it found and what changed:

| Step | Result | Fixed |
|---|---|---|
| Setup, doctor | Ready, but "Next" skipped `lore:start` and the `lore:ui` checkpoint, and pointed OpenCode users at `npm run exercise` | Setup and doctor list the checkpoint before Exercise 01 and print `npm run opencode -- 01` |
| UI checkpoint | Nothing to verify; the Sources tab was unexplained | `lore:ui` and SETUP ask "in which year is PayGate v1 switched off?" (ADR-002) and explain the tabs |
| 01 | 10/10; 37 file reads, 628,932 input tokens | Memory-loss step added; interactive runs warn when they reuse a changed workspace |
| 02 | 8 proposals; 5 restated an ADR. A later capture filed 5 notes under `/proposals/inbox/inbox/`, which the review did not list | Restatement warning, stricter capture prompt (re-run: 4 notes, 0–4% overlap), recursive inbox listing, publish path in the prompt |
| 03 | 10/10 with 3 approved notes + `/standards`; 26 file reads, 520,249 input tokens | "Next" pointed to 06 instead of 04 |
| 04 | Drift found the stale note four ways; the fresh agent never opened it (10/10) | Stale runs now print whether the note was read and the adapter used; `stale-demo off` no longer installs an unreviewed note |
| 05 | Access matrix as documented. Private-notes question: only `opencode-payments` named the 2027-03-31 shutdown; neither leaked the discount line. Update run proposed 3 diffs; one inserted a line mid-sentence (rejected) | Dedicated `notes` question; `checkpoint -- 05` for other paths; update approvals keep the note's history |
| 06 | Shared memory: −17% input tokens, −30% file reads, same 10/10 | |
| Replay, static page | Work offline | Stale replay prints the verdict |
