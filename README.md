# Beyond the Context Window: Shared Memory for Coding Agents

A 3.5-hour hands-on workshop at **AI Engineer Sydney**, Tuesday 9 December 2026, 1:30–5:00 PM AEDT.

You run a coding agent with no memory and watch it re-explore a project. Then you capture what it
should have remembered as short, reviewed notes in [OpenLore](https://github.com/aakarim/OpenLore),
reuse those notes from a fresh session, keep them honest as the code changes, control who can read
and write them, and **measure** whether any of it helped.

> Durable project knowledge belongs to the project and its team, not to one model, agent or conversation.

The primary path is [OpenCode](https://opencode.ai) with open-weight models on
[Nebius Token Factory](https://tokenfactory.nebius.com/). Claude Code, Codex, the built-in workshop
harness and an offline replay mode also work. Every path uses the same ShopFlow app, the same task
prompts, the same tests and hidden checks, and the same OpenLore server.

This material grew out of a shorter Gemini Day edition. This repository is the Sydney edition.

## What you'll learn

- Why conversation history, agent instructions (`AGENTS.md`) and durable project knowledge are different things
- How to turn an agent's investigation into short, sourced notes that a person reviews before they are shared
- How several agents and models retrieve the same knowledge over MCP, with per-agent identities and short-lived tokens
- How to keep memory honest: provenance, stale notes, conflicts with the standards, and retiring notes with an audit trail
- How to control access: doc sets, private team notes, and human review of proposed updates
- How to evaluate memory with measured values: correctness first, then tokens and exploration, with the upfront cost in view

## Agenda

| Time (AEDT) | Block | You do |
|---|---|---|
| 1:30–1:45 | Memory loss across coding sessions | Watch two fresh OpenCode sessions re-explore the same project |
| 1:45–2:05 | Concepts | History vs instructions vs durable knowledge; `AGENTS.md` vs OpenLore; doc sets; the drift rule ([docs/CONCEPTS.md](docs/CONCEPTS.md)) |
| 2:05–2:35 | Setup and UI checkpoint | `npm run setup`, `npm run doctor`, open the OpenLore UI, then [Exercise 01](exercises/01-amnesiac-agent/README.md) as the setup check |
| 2:35–3:05 | Connect two agents to shared knowledge | [Exercise 02](exercises/02-capture-knowledge/README.md) and [Exercise 03](exercises/03-share-knowledge/README.md) |
| 3:05–3:20 | Break | Setup help for anyone still blocked |
| 3:20–3:45 | Memory lifecycle | [Exercise 04](exercises/04-memory-lifecycle/README.md): retrieval, provenance, stale and conflicting knowledge |
| 3:45–4:15 | Access and review | [Exercise 05](exercises/05-access-and-review/README.md): doc sets, private notes, reviewing proposed updates |
| 4:15–4:45 | Evaluation | [Exercise 06](exercises/06-evaluate-memory/README.md): fresh sessions with and without memory |
| 4:45–5:00 | Wrap-up | Q&A and the feedback form |

The minute-by-minute run sheet is in [WORKSHOP.md](WORKSHOP.md).

## Prerequisites

- **Node.js 22.18 or newer** (see `.nvmrc`), npm, Git, a terminal and an editor
- macOS or Linux. Windows: see [docs/SETUP.md](docs/SETUP.md#windows).
- For the primary path: **OpenCode** (`npm install -g opencode-ai`) and a **Nebius Token Factory
  API key**. Keys are handed out at the workshop; you can also create your own.
- No other paid subscription is needed. Offline replay needs no key at all.

## Quick start (do this before the day)

```bash
git clone https://github.com/shivaylamba/shared-memory-ai-engineer-workshop.git
cd shared-memory-ai-engineer-workshop
npm ci
npm install -g opencode-ai   # OpenCode CLI (primary path)
npm run setup                # choose a path; asks for NEBIUS_API_KEY; installs OpenLore 0.8.0 (checksum verified)
npm run doctor               # checks only what your path needs
```

`npm run doctor` ends with **"You are ready to begin Exercise 01."** The full guide, including the
alternates, is [docs/SETUP.md](docs/SETUP.md).

### Paths

| Path | You need | Start an exercise with |
|---|---|---|
| **OpenCode** (primary) | OpenCode + `NEBIUS_API_KEY` | `npm run opencode -- 01` |
| **Claude Code / Codex / other MCP agent** | The agent and its own model access | `npm run exercise -- 01 --mode external --agent claude-code` (or `codex`, `antigravity`, `generic`) |
| **Workshop harness** | One provider key (Nebius by default; also Google, OpenAI, Anthropic, OpenRouter, any OpenAI-compatible endpoint, Ollama) | `npm run exercise -- 01 --mode harness` |
| **Offline replay** | Nothing extra | `npm run exercise -- 01 --mode replay` |

Not sure? See [docs/CHOOSE_YOUR_PATH.md](docs/CHOOSE_YOUR_PATH.md).

### UI checkpoint

During setup everyone opens OpenLore's own web UI on localhost:

```bash
npm run lore:start   # OpenLore on http://localhost:7420
npm run lore:ui      # registers a passkey for this laptop and opens the dashboard
```

Register the passkey, sign in with "Login with Passkey", and check that you can see the doc sets
`/standards`, `/knowledge` and `/proposals`. `npm run lore:ui -- --status` tells you whether a
passkey is registered.

## Exercises

| # | Exercise | Time | Command (OpenCode path) | What you learn |
|---|---|---|---|---|
| 01 | [The Amnesiac Agent](exercises/01-amnesiac-agent/README.md) | 15 min | `npm run opencode -- 01`, then `npm run collect -- 01` | What a fresh session must rediscover, and what that costs |
| 02 | [Teach an Agent to Remember](exercises/02-capture-knowledge/README.md) | 15 min | `npm run opencode -- 02`, then `npm run lore:review` | Turn an investigation into sourced notes; a person approves them |
| 03 | [Share Knowledge Across Agents](exercises/03-share-knowledge/README.md) | 15 min | `npm run opencode -- 03`, then `npm run collect -- 03` | A new session reads `/standards` and approved `/knowledge` instead of re-exploring |
| 04 | [Keep Memory Honest](exercises/04-memory-lifecycle/README.md) | 25 min | `npm run exercise -- 04` | Retrieval, provenance, stale and conflicting notes, retiring with an audit trail |
| 05 | [Who Can Remember What](exercises/05-access-and-review/README.md) | 30 min | `npm run exercise -- 05` | Doc sets, private team notes, reviewing an agent's proposed update as a diff |
| 06 | [Does Memory Actually Help?](exercises/06-evaluate-memory/README.md) | 30 min | `npm run exercise -- 06` | Compare runs with and without memory using measured values only |

`npm run exercise -- NN` works on every path. It uses the path you chose in `npm run setup`; override
it per command with `--mode harness|external|replay` and `--agent <name>`. On the OpenCode path,
`npm run opencode -- NN --headless` sends the prompt for you and grades the result.

Exercises 04 and 05 are guided: `npm run exercise -- 04` prints one command per step, and the
README walks through each step.

## Solutions, checkpoints and resets

| Command | What it does |
|---|---|
| `npm run solution -- 01` … `06` | Reference solution in its own workspace (never touches yours), graded with the same checks |
| `npm run checkpoint -- 02` | Load reviewed reference notes into OpenLore if you are behind |
| `npm run checkpoint -- 01` / `03` | Add a recorded run to `runs/` |
| `npm run reset -- 03` | Fresh workspace for one exercise (asks first; keeps `runs/`) |
| `npm run inspect -- latest` | What the agent read, wrote and retrieved; hidden checks |
| `npm run lore -- "lore meta /knowledge"` | Run a command in OpenLore's shell (default identity is read-only) |
| `npm run lore:review` | Review proposals as the maintainer: approve or reject |
| `npm run ui` | Optional workshop dashboard on http://localhost:7430 ([workshop-ui/README.md](workshop-ui/README.md)) |

## Repository layout

```text
core-app/       ShopFlow, a small TypeScript payments backend. Refunds are the task.
                Package READMEs and runbooks live here; architecture and ADRs do not (see the drift rule).
openlore/       Pinned OpenLore 0.8.0, server config, seed doc sets (standards/, knowledge/, proposals/, teams/payments/)
exercises/      Six exercises, each with a README and (for agent exercises) the exact task prompt
solutions/      Reference solutions and expected results
agent-harness/  The built-in workshop agent (Vercel AI SDK), one alternate path
integrations/   OpenCode, Claude Code, Codex, Antigravity and generic MCP guides with copyable prompts
evaluation/     Hidden grader, metrics, Experiment A (controlled) and Experiment B (portability)
recordings/     Genuine recorded runs for offline replay
scripts/        Every npm run command
workshop-ui/    Optional local dashboard and offline replay page
docs/           Setup, concepts, troubleshooting, architecture
```

**The drift rule.** A document lives next to whatever it must change with. Package READMEs
(`core-app/src/*/README.md`) and runbooks change with the code, so they stay in the repository.
The architecture overview, API contracts, decision records (ADR-001 to ADR-005) and engineering
standards change slowly and are shared across repositories, so they live in OpenLore under
`/standards`. [core-app/docs/README.md](core-app/docs/README.md) explains this to the agent, too.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [openlore/README.md](openlore/README.md).

## Troubleshooting

- **Not ready after `doctor`?** Fix the FAIL lines, or switch to replay (`npm run setup -- --path replay`) and pair up.
- **OpenCode says "model not found":** start it with `npm run opencode -- NN`, not plain `opencode`.
- **`NEBIUS_API_KEY is not set`:** `npm run setup -- --path opencode`, or add it to `.env`.
- **`OpenLore is not running`:** `npm run lore:start`. Port busy? Set `OPENLORE_HTTP_PORT` in `.env`.
- More: [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)

## Documentation

- [docs/SETUP.md](docs/SETUP.md): setup for every path, the UI checkpoint, offline replay
- [docs/PARTICIPANT_GUIDE.md](docs/PARTICIPANT_GUIDE.md): the workshop on one page
- [docs/CONCEPTS.md](docs/CONCEPTS.md): history, instructions and durable knowledge; doc sets; the drift rule
- [docs/QA.md](docs/QA.md): common questions (`AGENTS.md`, solo developers, Mem0 and others)
- [docs/OPENLORE_VERSIONS.md](docs/OPENLORE_VERSIONS.md): what OpenLore 0.8.0 does and what the workshop adds on top
- [docs/POST_WORKSHOP.md](docs/POST_WORKSHOP.md): what to try afterwards
- [integrations/opencode/README.md](integrations/opencode/README.md): how the workshop configures OpenCode
- Instructors: [WORKSHOP.md](WORKSHOP.md), [docs/INSTRUCTOR_GUIDE.md](docs/INSTRUCTOR_GUIDE.md),
  [docs/AUDIENCE.md](docs/AUDIENCE.md), [docs/SLIDES.md](docs/SLIDES.md),
  [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md), [docs/VERIFICATION.md](docs/VERIFICATION.md)
- [OpenLore documentation](https://openlore.sh/docs/)

The repository structure and exercise style follow Faris Aziz's
[nextjs-architecture-workshop](https://github.com/farisaziz12/nextjs-architecture-workshop).
