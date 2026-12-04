# Instructor guide

**Beyond the Context Window** · AI Engineer Sydney · Tuesday 9 December 2026, 1:30–5:00 PM AEDT ·
3.5 hours · 25–30 attendees

This is the runbook for delivering the workshop. Read it with [WORKSHOP.md](../WORKSHOP.md) (the
participant agenda), [CONCEPTS.md](CONCEPTS.md) (the concept block), [SLIDES.md](SLIDES.md) (the
slide outline), [QA.md](QA.md) (backup answers) and [AUDIENCE.md](AUDIENCE.md) (show-of-hands
questions and the feedback reminder).

## The message

Durable project knowledge belongs to the project and its team, not to one model, agent or
conversation. The primary path is OpenCode with open-weight models on Nebius Token Factory.
OpenLore holds the shared knowledge, and any MCP agent can use it. The workshop is an experiment,
not a product pitch: report what you measure, including results that do not favour shared memory.

## Agenda at a glance

| Time | Block | Exercise / command | Fallback |
|---|---|---|---|
| 1:30–1:45 | Memory loss across sessions (demo) + show of hands | Instructor: two fresh OpenCode runs of Exercise 01 | Recorded baseline: `npm run exercise -- 01 --mode replay` |
| 1:45–2:05 | Concepts | [CONCEPTS.md](CONCEPTS.md) | Slides only |
| 2:05–2:35 | Setup + **UI checkpoint** + Exercise 01 (15 min) | `npm run setup`, `npm run doctor`, `npm run lore:start`, `npm run lore:ui`, `npm run opencode -- 01` | Harness path, replay path, or pair with a neighbour |
| 2:35–3:05 | Connect two agents to shared knowledge | Exercise 02 (15) + Exercise 03 (15) | `npm run checkpoint -- 02`, replay |
| 3:05–3:20 | Break: unblock setup stragglers | | |
| 3:20–3:45 | Memory lifecycle | Exercise 04 Keep Memory Honest (25) | `npm run exercise -- 03 --mode replay --label stale-memory` |
| 3:45–4:15 | Access, private notes, review; optional shared-server demo | Exercise 05 Who Can Remember What (30) | Projector only; [solution 05](../solutions/05-access-and-review/README.md) |
| 4:15–4:45 | Evaluate fresh sessions with and without memory | Exercise 06 Does Memory Actually Help? (30) | `npm run exercise -- 06 --mode replay` |
| 4:45–5:00 | Wrap-up, Q&A, feedback-form reminder | | [QA.md](QA.md) |

Rules for the room:

- Enforce timeboxes. Never debug one person's setup in front of the room. Note the name and
  seat, and fix it at the break.
- Every exercise has a way to catch up: a checkpoint, a replay, or the solution README.
- Keep the projector terminal at 18 pt or larger.

## Block by block

### 1:30–1:45 Memory loss across coding sessions

**Open with two or three show-of-hands questions** (see [AUDIENCE.md](AUDIENCE.md) for wording).
Write the answers in the table below during the session; they tell you which examples to use later.

| Question | Answer (rough count) |
|---|---|
| Team size: just you / 2–10 / 10–50 / 50+ | |
| Main use case for coding agents: writing features / reviews and tests / migrations / docs and onboarding / other | |
| Regulated industry (finance, health, government)? | |
| Optional: which agent do you use daily? | |

Then the demo (details in [DEMO_SCRIPT.md](DEMO_SCRIPT.md#memory-loss-demo-130145)):

1. Run `npm run opencode -- 01 --headless` and narrate the stream: listing folders, reading the
   payments code, finding ADR-002 and the 2023 runbook.
2. Run it again. It starts a new session in a fresh workspace and explores the same files again.
3. `npm run inspect -- --list`, then `npm run inspect -- latest`: file reads, input tokens, model
   requests, hidden checks. Or show both runs in the workshop dashboard (`npm run ui`).

What to say: "Nothing the first session learned reached the second one. A bigger context window
does not fix that; it only lets each session re-read more."

Fallback: if the network or the model is slow, play `npm run exercise -- 01 --mode replay`.

### 1:45–2:05 Concepts

Talk through [CONCEPTS.md](CONCEPTS.md) with the slides in [SLIDES.md](SLIDES.md):

- Three kinds of agent context: conversation history, agent instructions (AGENTS.md), durable
  project knowledge.
- AGENTS.md vs OpenLore (table slide).
- "Laravel for your company brain": the OpenLore team's framing, a batteries-included framework
  for company knowledge.
- When you do **not** need it: one developer, one repository, no outside collaborators.
- Doc sets and the ownership rule; the drift rule and how ShopFlow follows it
  (`core-app/docs/README.md`).

Keep it to 20 minutes. Questions that need longer answers go to the parking lot for 4:45.

**Roadmap:** use the private instructor notes; confirm what can be shown publicly first.

### 2:05–2:35 Setup, UI checkpoint, Exercise 01

Most people should have run setup before the day ([docs/SETUP.md](SETUP.md) was sent ahead).
This block makes everyone ready.

On the projector, in order:

```bash
npm run setup          # choose a path; opencode is the default
npm run doctor         # every line green for your path
npm run lore:start     # OpenLore on http://127.0.0.1:7420
npm run lore:ui        # registers a passkey, opens http://127.0.0.1:7420/dashboard/
```

**UI checkpoint (by 2:35):** everyone has the OpenLore dashboard open in a browser. Ask people to
raise a hand when they see it. `npm run lore:ui -- --status` checks the passkey; `--new` prints a
new registration link; `--no-open` only prints the URLs.

Then Exercise 01 is the setup check (15 minutes):

- OpenCode: `npm run opencode -- 01` opens the TUI and prints the prompt to paste. Afterwards
  `npm run collect -- 01` grades the session. `npm run opencode -- 01 --headless` does all of it in
  one command.
- Harness: `npm run exercise -- 01 --mode harness`.
- Claude Code, Codex or another MCP agent: `npm run exercise -- 01 --mode external --agent claude-code`
  (or `codex`, `antigravity`, `generic`), then `npm run collect -- 01`.
- No key or no install: `npm run exercise -- 01 --mode replay`.

Optional: the "who am I" doc as the first OpenLore write. Only use it on a shared server you can
see; see [AUDIENCE.md](AUDIENCE.md#optional-who-am-i-doc).

People who are still red at 2:35: put them on replay now and fix the live setup at the break.

### 2:35–3:05 Connect two agents to shared project knowledge

**Exercise 02, Teach an Agent to Remember (2:35–2:50)**

- `npm run opencode -- 02` (or `--headless`). The capture agent reads `/standards` and the code and
  publishes notes into `/proposals/inbox`. It cannot write `/knowledge`.
- `npm run lore:review`: open one note on the projector and have the room check one `source` path
  in the code before approving. Updates show as a diff (`--show <name>`).
- Retrieval is just files: `npm run lore -- "lore meta /knowledge"`.
- Behind: `npm run checkpoint -- 02` loads reviewed reference notes.

Dry-run reference: with the current prompt the capture run took 45 s and proposed 4 valid notes,
each linking the ADR it applies and repeating at most 4% of it. With an earlier prompt, 5 of 8 notes
restated ADRs. `lore:review` now marks those `check` ("repeats much of /standards/…"): show one on the
projector, reject it, and explain the drift rule.

**Exercise 03, Share Knowledge Across Agents (2:50–3:05)**

- `npm run opencode -- 03` (or `--headless`): a fresh agent with a read-only identity, the same
  prompt as Exercise 01.
- Watch for: search → read a few notes → verify in code → implement → tests.
- Ask: which notes did it read? Did it check them against the code?
- Fallback: `npm run exercise -- 03 --mode replay`.

Dry-run reference: 10/10 hidden checks in 24.2 s.

### 3:05–3:20 Break

Use it. Walk the room with the list of people who were not green at 2:35. Typical fixes are in
[TROUBLESHOOTING.md](TROUBLESHOOTING.md). Anyone still blocked continues on replay; they can follow
Exercises 04 and 05 on the projector.

### 3:20–3:45 Exercise 04, Keep Memory Honest

Guided: `npm run exercise -- 04` prints each step. Follow
[exercises/04-memory-lifecycle/README.md](../exercises/04-memory-lifecycle/README.md); expected
results are in [solutions/04](../solutions/04-memory-lifecycle/README.md).

| Step | Projector | Point to make |
|---|---|---|
| A. Retrieval | `npm run lore:activity`, `npm run inspect -- latest` | A good run reads a handful of notes, not the whole base |
| B. Provenance | `npm run lore -- "lore meta /knowledge"`, `npm run lore:history -- <note>` | Who proposed it, who approved it, `source_sha` at review |
| C. Stale note | `npm run stale-demo -- on`, `npm run lore:drift` | Four findings: superseded-source, deprecated-symbol, old-verification, conflict |
| D. Fresh agent | `npm run opencode -- 03 --headless --label stale-memory` | In the dry run the agent read ADR-002 instead and scored 10/10. Any outcome is a result |
| E. Retire | `npm run lore:drift -- --retire … --superseded-by … --reason "…"`, then `npm run stale-demo -- off` | One attributed write; the note stays readable and points to its replacement |

The drift check and retire are implemented in the workshop on top of OpenLore 0.8.0. See
[OPENLORE_VERSIONS.md](OPENLORE_VERSIONS.md).

### 3:45–4:15 Exercise 05, Who Can Remember What

Guided: `npm run exercise -- 05`. Follow
[exercises/05-access-and-review/README.md](../exercises/05-access-and-review/README.md); expected
results are in [solutions/05](../solutions/05-access-and-review/README.md).

- A. `npm run lore:access`: every cell is a real request. Point out that the maintainer cannot read
  the payments team's notes. Privacy is a doc-set grant, not a hierarchy.
- B. Private notes: `payments-dev` reads `/teams/payments`; `opencode-reader` gets
  "No such file or directory".
- C. `npm run opencode -- 05 --headless`, then `npm run lore:review -- --list` and
  `--show <name>`. Approve one change, reject one that only rewords.
- D. A refused write and `lore history`.

**Optional shared-server team demo (last 5 minutes).** Recommended default: a short
instructor-led demo on a hosted server with `npm run lore:pair`. Do not run it as a room-wide
exercise. Script: [DEMO_SCRIPT.md](DEMO_SCRIPT.md#optional-shared-server-team-demo). Skip it if
you are behind.

### 4:15–4:45 Exercise 06, Does Memory Actually Help?

- `npm run exercise -- 06` (same as `npm run evaluate`). Read the report top-down: is the pair
  controlled, correctness, context, exploration, knowledge read, capture cost.
- Show the dry-run numbers as one example ([SLIDES.md](SLIDES.md#22-evaluation-results)), then ask
  the room for theirs. Collect a few by show of hands: who saw fewer file reads? who saw no
  difference? who saw a worse result?
- With spare time: run each condition once more (`npm run opencode -- 01 --headless`,
  `npm run opencode -- 03 --headless`) and compare. Outputs vary between runs.
- `npm run evaluate -- --portability`: who produced the knowledge, who used it.
- Behind: `npm run exercise -- 06 --mode replay`, or `npm run checkpoint -- 01` and
  `npm run checkpoint -- 03` to add the recorded runs.

Both runs passing every check is a valid result. If shared memory did worse, look at why live.
Do not hide it.

### 4:45–5:00 Wrap-up

- When is AGENTS.md enough? One agent, one repo. When do you need shared knowledge? Several agents,
  tools, repos or people; access control; provenance; review.
- Risks: stale notes, misleading notes, prompt injection through knowledge (treat it as data),
  privacy of engineering notes.
- Point to [POST_WORKSHOP.md](POST_WORKSHOP.md) and the repository link.
- **Feedback reminder:** read the text in [AUDIENCE.md](AUDIENCE.md#feedback-form-reminder).
- Q&A. Backup answers: [QA.md](QA.md).

## Preparation checklist (before 9 December)

Materials:

- [ ] **Starter repo** on `main`: a fresh clone passes `npm ci && npm run setup && npm run doctor`.
- [ ] **Reference implementation**: `npm run solution -- 01` … `06` print, and `npm test`,
  `npm run test:app` pass.
- [x] **Recordings re-recorded with Nebius** (Qwen/Qwen3.8-27B, 4 Dec): baseline, capture,
  shared-memory and stale-memory, all genuine (`recordings/*/provenance.json`). To re-record after
  a change to the app or the prompts: `npm run record -- all`, review the proposals when prompted,
  then `npm run stale-demo -- on && npm run record -- stale-memory && npm run stale-demo -- off`,
  and commit `recordings/`.
- [ ] **Setup guide sent ahead**: [docs/SETUP.md](SETUP.md) and the participant message below, at
  least three days before the event.
- [ ] **Instructor slides** built from [SLIDES.md](SLIDES.md), including the backup slides.
- [ ] **Offline replay packaged**: `npm run ui:static`, open
  `workshop-ui/dist/workshop-replay.html` with Wi-Fi off, copy it to a USB stick. Rebuild it after
  re-recording.
- [ ] **Backup slides** for every live demo (screenshots of the memory-loss runs, the drift report,
  the access matrix, the evaluation report).
- [ ] **Private instructor notes** for roadmap questions. Confirm what can be shown publicly.

Machines and installers:

- [ ] Test the installers on a clean **Mac** (Apple Silicon) and on **real Windows**.
  `scripts/install-openlore.ps1` has not been tested on real Windows yet. Also try
  `npm run lore:install` there. Linux: `scripts/install-openlore.sh` is tested.
- [ ] OpenCode: `npm install -g opencode-ai` (verified with 1.19.6), then
  `npm run opencode -- 01 --headless` with the default model.
- [ ] Nebius: check the key's rate limits for 30 people running at once; agree a plan if the
  shared limit is too low (stagger runs, fall back to replay).
- [ ] Harness: `npm run smoke` with `MODEL_PROVIDER=nebius`.
- [ ] Claude Code and Codex once each with `--mode external`, if you will mention them.
- [ ] OpenLore: `npm run test:integration`, `npm run lore:start`, `npm run lore:ui` end to end in
  the browser you will project.
- [ ] Exercises 04 and 05 end to end from a clean state; then `npm run stale-demo -- off`.
- [ ] Shared-server demo: a hosted server reachable from the venue, `npm run lore:pair -- invite`
  tested from a second laptop.
- [ ] Every checkpoint, reset and solution command.
- [ ] Decide which OpenLore version to use (see [OPENLORE_VERSIONS.md](OPENLORE_VERSIONS.md)).
- [ ] Rehearse the full 3.5 hours with the fallbacks, and check projector readability for both
  dashboards from the back of the room.

## Contingencies

| Problem | Immediate response |
|---|---|
| No Nebius key or quota exhausted | Harness with another provider, an external agent, replay, or pair |
| Nebius slow or rate-limited for the room | Stagger runs by table; switch to `OPENCODE_MODEL` alternates only if the default is down; otherwise replay |
| OpenCode will not install | Harness path (`npm run setup -- --path harness`) or replay |
| OpenLore install failure | `OPENLORE_ARCHIVE` from a USB copy, pair with someone, or replay |
| Passkey registration fails | `npm run lore:ui -- --new`; try another browser; the workshop dashboard (`npm run ui`) shows knowledge and review without a passkey |
| Baseline too slow | `npm run checkpoint -- 01` |
| Capture fails | `npm run checkpoint -- 02` |
| Shared run fails | `npm run checkpoint -- 03` or replay |
| Internet down | Replay and tests are fully local. The replay page works without the repository |
| A participant cannot install anything | Send them the replay page; they follow on the projector |
| Baseline scores higher | Explain it from the trace and notes. Never manipulate results |
| Running behind | Skip the shared-server demo and the repeat runs in Exercise 06; shorten Exercise 04 step A |

## Participant preparation message

> **Workshop: Beyond the Context Window (AI Engineer Sydney, 9 December, 1:30 PM)**
>
> Please prepare your laptop before the session. You need Node.js 22.18+ and npm, Git, a terminal
> and an editor. Clone the repository and run `npm ci`, `npm run setup` and `npm run doctor`.
> Full instructions: docs/SETUP.md.
>
> The main path uses OpenCode (`npm install -g opencode-ai`) with open-weight models on Nebius
> Token Factory. `npm run setup` asks for your Nebius API key and stores it in `.env`, which is
> never committed. You can also use the built-in harness with another provider key, your own
> coding agent (Claude Code, Codex or another MCP agent), or offline replay, which needs nothing.
>
> If `npm run doctor` shows red lines, come 10 minutes early or tell us at the start.

## Honest limitations to mention if asked

- One pair of runs is not a benchmark. See [POST_WORKSHOP.md](POST_WORKSHOP.md) for repeated runs.
- External-agent token usage is not visible to the workshop. Knowledge reads come from OpenLore's
  own event log. OpenCode sessions are graded from the session export.
- Review and drift checks are workshop code on top of OpenLore 0.8.0, not native OpenLore features.
- The test sandbox uses Node's permission model, not an OS sandbox, and does not restrict network
  access.
- OpenLore 0.8.0 listens on all interfaces. Tokens are required, but use trusted networks.
