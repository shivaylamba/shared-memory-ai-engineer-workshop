# PRD: Beyond the Context Window (AI Engineer Sydney edition)

Requirements for the workshop. Status columns reflect what is implemented and verified in this
repository (details: [docs/VERIFICATION.md](docs/VERIFICATION.md)).

## 1. Context

- **Event:** AI Engineer Sydney. Tuesday 9 December 2026, 1:30–5:00 PM AEDT. **3.5 hours**, paid
  session, 25–30 attendees.
- **History:** imported from a 75-minute edition (Gemini and Antigravity) and extended: two new
  guided exercises (memory lifecycle; access and review), a concept block, and an open-weight model
  path.
- **Primary path:** OpenCode with open-weight models on Nebius Token Factory. Claude Code, Codex,
  other MCP agents, the built-in harness and offline replay are alternates.
- **Core message:** durable project knowledge belongs to the project and its team, not to one model,
  agent or conversation. OpenLore makes it shareable across agents, with access control,
  provenance and review.
- **Pedagogy:** README-driven, numbered exercises with solutions and simple commands, in the style
  of [nextjs-architecture-workshop](https://github.com/farisaziz12/nextjs-architecture-workshop).

## 2. Audience

- Mostly working engineers sent by their companies. Comfortable with a terminal, Git and Node.js.
- Many already use a coding agent; fewer have run shared agent memory.
- Team sizes and industries vary; the session opens with show-of-hands questions to tailor
  examples ([docs/AUDIENCE.md](docs/AUDIENCE.md)).
- Some work in regulated industries, where access control and provenance matter most.

## 3. Public abstract (working copy)

Your coding agent learns how a project works, only for the next session to repeat the same
investigation. Another agent misses an architectural decision, follows outdated instructions or
cannot reach knowledge held in a different tool. A larger context window alone does not solve
these problems.

In this 3.5-hour hands-on workshop you will connect coding agents to shared project knowledge with
OpenLore, an open-source knowledge server for AI agents, using OpenCode and open-weight models.
Starting from a small TypeScript payments app, you will run a task without shared memory, capture
project knowledge with one agent, review it, and reuse it from a fresh agent. You will then keep
that knowledge honest (provenance, stale and conflicting notes), control who can read and write
what, and measure whether shared memory helped.

**What you'll need:** a laptop with Node.js 22.18+, Git and a terminal. A Nebius Token Factory API
key for the main path; other providers, your own MCP coding agent, or offline replay also work.

The event page text is authoritative; this copy is for planning.

## 4. Participation paths

| Path | Interface | Model access | OpenLore | Status |
|---|---|---|---|---|
| `opencode` (default) | OpenCode CLI (`npm install -g opencode-ai`) | Nebius Token Factory (`NEBIUS_API_KEY`), default `Qwen/Qwen3.8-27B` | Remote MCP in a generated `opencode.json`; token from the environment | ✅ Verified end to end with OpenCode 1.19.6 (dry run, 4 Dec 2026) |
| `harness` | Built-in workshop agent (Vercel AI SDK) | `nebius` (default), `google`, `openai`, `anthropic`, `openrouter`, `openai-compatible`, `ollama` | Built-in MCP client | ✅ Nebius live (Qwen3.8-27B, temperature 0.6) · Google live (earlier edition) · others: mock-API or config tests |
| `external` | Claude Code, Codex, Antigravity, any MCP agent | The agent's own | Agent-specific MCP config per workspace | ✅ Claude Code live (Exercise 03, 10/10) · ⏳ Codex, Antigravity live runs |
| `replay` | Recorded runs, no model calls | None | Recorded snapshots | ✅ Works offline · recordings made with Nebius (Qwen3.8-27B) |

`npm run setup` asks for the path and stores it in `.workshop/config.json`; `WORKSHOP_MODE` in
`.env` overrides it. All paths use the same app snapshot, prompts, tests, hidden grader and run
artifacts. See [docs/CHOOSE_YOUR_PATH.md](docs/CHOOSE_YOUR_PATH.md) and
[docs/PROVIDERS.md](docs/PROVIDERS.md).

## 5. Architecture

1. **Participant interfaces:** OpenCode · harness · external MCP agents · replay.
2. **Model providers:** Nebius Token Factory first; the harness provider registry
   (`agent-harness/src/providers/`) covers the others. Only the selected provider needs a key.
3. **Shared knowledge:** OpenLore 0.8.0 (pinned, SHA-256 verified), real MCP over Streamable HTTP.
   Doc sets `/standards`, `/knowledge`, `/proposals` (inbox), `/teams/payments`. Per-identity,
   short-lived tokens. Review and lifecycle are workshop code on OpenLore primitives
   ([docs/OPENLORE_VERSIONS.md](docs/OPENLORE_VERSIONS.md)).
4. **Common app and evaluation:** `core-app/` snapshot → fresh workspace → visible tests + hidden
   grader → `runs/<id>/`.

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Concepts: [docs/CONCEPTS.md](docs/CONCEPTS.md).

## 6. Sample application: ShopFlow

A TypeScript payments backend with in-memory data and a deterministic mock payment provider (PayGate
v2 current, v1 deprecated). Five constraints are discoverable in code and standards in every
condition:

1. integer paise (ADR-001)
2. refunds never exceed the refundable amount (ADR-005)
3. idempotent requests (ADR-003)
4. current adapter only (ADR-002)
5. standardized errors (ADR-004)

The app follows the drift rule: package READMEs and runbooks are in the repo; architecture, ADRs
and engineering standards are in OpenLore `/standards`. A 2023 runbook recommends the deprecated
adapter, for realism.

Task: `POST /api/orders/:orderId/refund` with `{"amount":15000,"idempotencyKey":"refund-request-001"}`.
Ten hidden checks, plus regression tests from the original visible suite.

## 7. Agenda and exercises

| Time | Block | Exercise | Minutes |
|---|---|---|---|
| 1:30–1:45 | Memory loss across coding sessions (instructor demo in OpenCode); show of hands | | |
| 1:45–2:05 | Concepts | | |
| 2:05–2:35 | Setup, UI checkpoint | 01 The Amnesiac Agent | 15 |
| 2:35–3:05 | Connect two agents to shared project knowledge | 02 Teach an Agent to Remember · 03 Share Knowledge Across Agents | 15 + 15 |
| 3:05–3:20 | Break (unblock setup) | | |
| 3:20–3:45 | Memory lifecycle: retrieval, provenance, stale and conflicting knowledge | 04 Keep Memory Honest (guided) | 25 |
| 3:45–4:15 | Access controls, private notes, review of proposed updates | 05 Who Can Remember What (guided) | 30 |
| 4:15–4:45 | Evaluate fresh sessions with and without memory | 06 Does Memory Actually Help? | 30 |
| 4:45–5:00 | Wrap-up, Q&A, feedback reminder | | |

Commands: `npm run opencode -- 01|02|03|05 [--headless]`, `npm run exercise -- NN [--mode …]`,
`npm run collect -- NN`, `npm run solution -- NN`, `npm run checkpoint -- NN`, `npm run reset -- NN`.

## 8. Evaluation

- **Controlled comparison (primary):** the same interface, provider, model, snapshot, task prompt,
  budgets and agent version, with and without OpenLore. An OpenCode run counts as controlled only
  when the workshop prompt was the session's only message. Anything else is labelled *not
  controlled*.
- **Measures:** correctness (hidden checks, regressions, constraints), input and output tokens,
  model requests, exploration (file reads, bytes, searches), knowledge read, elapsed time, and the
  capture run's cost.
- **Portability:** producers from OpenLore provenance, consumers of any agent or model. No
  performance attribution.
- One pair of runs is a demonstration, not a benchmark.

Instructor dry run (OpenCode, Qwen3.8-27B): file reads 57 → 25, input tokens 741,047 → 556,509,
10/10 in both conditions; capture cost 763,064 input tokens.

## 9. Non-goals

- A custom vector database or an OpenLore replacement
- A production agent platform or multi-tenant hosting
- A benchmark of models or memory products
- Comparisons with other memory tools beyond a fair, qualitative description
- Product roadmap content
- Duplicating the workshop per provider or agent

## 10. Success measures

| Measure | Target |
|---|---|
| UI checkpoint | Nearly everyone has the OpenLore dashboard open by 2:35; the rest are on replay |
| Live completion | Most attendees complete Exercises 01–03 live; everyone completes them live or by replay |
| Guided exercises | Everyone sees a drift report, a retire, the access matrix and a diff review (live or on the projector) |
| Evaluation | Each attendee can state a result from measured values only, and whether the pair was controlled |
| Blocked time | No one blocked for more than 10 minutes without a fallback |
| Timing | Each block ends within its slot in rehearsal and on the day |
| Feedback | AI Engineer post-session feedback form; read it before the next run |

## 11. Priorities and status

| Priority | Feature | Status |
|---|---|---|
| P0 | Six exercises with READMEs and solutions | ✅ |
| P0 | OpenCode path with Nebius models | ✅ |
| P0 | Real OpenLore integration (integration tests against the pinned binary) | ✅ |
| P0 | Review (inbox → maintainer → `/knowledge`), diff review of updates | ✅ workshop code on OpenLore 0.8.0 |
| P0 | Drift check and retire | ✅ workshop code on OpenLore 0.8.0 |
| P0 | Doc sets and identities, access matrix | ✅ |
| P0 | UI checkpoint (`npm run lore:ui`) | ✅ verified with a virtual authenticator |
| P0 | Offline replay and static replay page | ✅ · ⏳ re-record with Nebius, rebuild with `npm run ui:static` |
| P0 | Installers | ✅ Linux · ⏳ test on Mac and real Windows (`install-openlore.ps1` untested) |
| P1 | Claude Code and Codex guides | ✅ Claude Code live · ⏳ Codex live |
| P1 | Shared server (`npm run lore:pair`) | ✅ tested on one host · ⏳ hosted server for the demo |
| P1 | Workshop dashboard (`npm run ui`) | ✅ |
| P2 | Ollama and other providers in the harness | Config tests only |

## 12. Open decisions

| Decision | Options | Default if not decided |
|---|---|---|
| OpenLore version | 0.8.0 (pinned) or a 0.10 release candidate with native review; decide by about 6 December | Stay on 0.8.0 |
| Shared-server team exercise | (a) team exercise on a hosted server, (b) skip, (c) short instructor-led demo on a hosted server | (c), see [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md#optional-shared-server-team-demo) |
| Roadmap content | Whether any roadmap can be shown publicly | Show none |
| "Who am I" doc | Use it on the shared server, or skip | Skip unless the shared-server demo runs |
| Nebius access for attendees | Own keys, or keys provided for the session; rate limits for 30 concurrent users | Own keys; replay as the fallback |
