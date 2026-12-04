# Slide outline

Instructor slide outline for the 3.5-hour session. Each slide has a title, one to three bullets, and
speaker notes. Timings match [INSTRUCTOR_GUIDE.md](INSTRUCTOR_GUIDE.md). Keep slides sparse: the
terminal and the dashboards carry most of the session.

## Opening (1:30–1:45)

### 1. Beyond the Context Window

- Shared project knowledge for coding agents
- AI Engineer Sydney · 9 December 2026
- Repository link and QR code

**Notes:** Introduce yourself in one sentence. Say what people will build: two agents sharing
reviewed project knowledge, with access control and an honest evaluation.

### 2. Quick show of hands

- How big is your team?
- What do you mostly use coding agents for?
- Anyone in a regulated industry?

**Notes:** See [AUDIENCE.md](AUDIENCE.md). Note the rough counts in the instructor guide table. Use
them to pick examples: regulated industries care about Exercise 05; large teams about doc sets.

### 3. Every session starts from zero

- Same task, two fresh OpenCode sessions
- Watch what the second one reads

**Notes:** Live demo ([DEMO_SCRIPT.md](DEMO_SCRIPT.md#memory-loss-demo-130145)). Narrate the first
run briefly; let the second run speak for itself.

### 4. What the second session learned from the first

- Nothing: it re-read the same files
- Each run: about 57 file reads, about 740,000 input tokens (dry run, Qwen3.8-27B)

**Notes:** Show both runs with `npm run inspect` or the workshop dashboard. Use your own numbers if
they differ. "A bigger context window lets each session re-read more. It doesn't carry anything
over."

## Concepts (1:45–2:05)

### 5. Three kinds of agent context

- Conversation history: gone when the session ends
- Agent instructions (AGENTS.md): one repo, one tool
- Durable project knowledge: owned by the team, lasts years

**Notes:** [CONCEPTS.md](CONCEPTS.md#three-kinds-of-agent-context). The workshop is about the third
kind.

### 6. AGENTS.md vs OpenLore

- Table: where it lives, scope, who can read, access control, who wrote what, review
- Most teams keep both

**Notes:** Use the table from [CONCEPTS.md](CONCEPTS.md#agentsmd-vs-openlore). Key line: AGENTS.md
assumes one Git repo; OpenLore sits outside it, spans repos, and people without Git can read it.

### 7. "Laravel for your company brain"

- The OpenLore team's framing
- Batteries included: doc sets, identities, review, history
- You could build it yourself; most teams shouldn't have to

**Notes:** Laravel packages routing, auth and migrations with defaults. OpenLore does the same for
company knowledge. Credit the phrase to the OpenLore team.

### 8. When you don't need this

- One developer, one repo, no outside collaborators
- A good AGENTS.md may be enough

**Notes:** Say it plainly. It builds trust for the rest of the session.

### 9. Doc sets and the ownership rule

- `/standards` · `/knowledge` · `/proposals` · `/teams/payments`
- One company: one instance, several doc sets
- Different companies: separate instances

**Notes:** Privacy is a doc-set grant, not a hierarchy. The maintainer cannot read the payments
team's notes (Exercise 05).

### 10. The drift rule

- A document lives next to whatever it must change with
- Package READMEs and runbooks: in the repo
- Architecture, ADRs, standards: in OpenLore `/standards`

**Notes:** Show `core-app/docs/README.md`. Copies of standards in each repo drift apart.

### 11. Provenance and review

- Short-lived token per agent; every write attributed
- Agents publish into an inbox; a person approves
- Git data sources pull repo commits; commit-to-file tagging is not in the current release

**Notes:** Review and drift checks in this workshop are workshop code on OpenLore 0.8.0
([OPENLORE_VERSIONS.md](OPENLORE_VERSIONS.md)). **Roadmap:** use the private instructor notes;
confirm what can be shown publicly first.

## Setup (2:05–2:35)

### 12. Choose your path

- OpenCode + Nebius open-weight model (default)
- Harness with any provider · Claude Code / Codex / other MCP agent · offline replay
- `npm run setup` → `npm run doctor`

**Notes:** Default model Qwen/Qwen3.8-27B. Anyone red after two minutes goes to replay; fix live
setup at the break.

### 13. UI checkpoint

- `npm run lore:start`
- `npm run lore:ui` → passkey → dashboard
- Hand up when you see the OpenLore dashboard (by 2:35)

**Notes:** `npm run lore:ui -- --status` checks; `--new` gives a new link. Count hands. Note who
is stuck.

### 14. Exercise 01: The Amnesiac Agent (15 min)

- `npm run opencode -- 01` (paste the prompt) → `npm run collect -- 01`
- Or `npm run opencode -- 01 --headless`
- No memory. Count the file reads.

**Notes:** This doubles as the setup check. Replay: `npm run exercise -- 01 --mode replay`.

## Connect two agents (2:35–3:05)

### 15. Exercise 02: Teach an Agent to Remember (15 min)

- A capture agent publishes notes into the inbox
- You review: `npm run lore:review`
- Behind? `npm run checkpoint -- 02`

**Notes:** Have the room check one `source` path in the code before approving. Dry run: 7 valid
notes in 35.6 s.

### 16. Exercise 03: Share Knowledge Across Agents (15 min)

- A fresh agent, read-only identity, same prompt as 01
- `npm run opencode -- 03`
- Which notes did it read? Did it verify them?

**Notes:** Dry run: 10/10 in 24.2 s. Replay: `npm run exercise -- 03 --mode replay`.

### 17. Break (15 min)

- Back at 3:20
- Setup still red? Come to the front

**Notes:** Use the break to unblock stragglers.

## Lifecycle and access (3:20–4:15)

### 18. Exercise 04: Keep Memory Honest (25 min)

- Retrieval: what did agents read? Provenance: who wrote and approved it?
- Inject a stale note → `npm run lore:drift`
- Does a fresh agent trust it? Retire it with an audit trail

**Notes:** Guided: `npm run exercise -- 04`. Four findings on the stale note: superseded-source,
deprecated-symbol, old-verification, conflict. In the dry run the agent read ADR-002 instead and
scored 10/10. Any outcome is a result.

### 19. Exercise 05: Who Can Remember What (30 min)

- `npm run lore:access`: identity × action matrix, every cell a real request
- Private team notes; agents propose updates, people approve as a diff
- Refused write: "read-only filesystem: grants (ro) do not permit write"

**Notes:** Guided: `npm run exercise -- 05`. Approve one update, reject one that only rewords.

### 20. Optional: one server, a whole team

- Hosted OpenLore server; `npm run lore:pair -- invite`
- A second laptop joins and reads the same knowledge

**Notes:** Five-minute instructor-led demo ([DEMO_SCRIPT.md](DEMO_SCRIPT.md#optional-shared-server-team-demo)).
Skip it if behind.

## Evaluation (4:15–4:45)

### 21. Exercise 06: Does Memory Actually Help? (30 min)

- `npm run exercise -- 06` (same as `npm run evaluate`)
- Controlled pair? Correctness first, then context and exploration
- Count the capture cost

**Notes:** Then ask the room for their results by show of hands.

### 22. Evaluation results

Example: instructor's dry run, 4 December 2026, OpenCode 1.19.6, Qwen/Qwen3.8-27B, one run each.

| Metric | Baseline (01) | Shared memory (03) |
|---|---|---|
| Hidden checks | 10/10 | 10/10 |
| File reads | 57 | 25 (−56%) |
| Input tokens | 741,047 | 556,509 (−25%) |
| Model requests | 23 | 20 |
| Knowledge docs read | 0 | 6 |
| Elapsed | 30.8 s | 24.2 s |

Capture cost: 763,064 input tokens.

**Notes:** One pair of runs; outputs vary. The capture cost is about four times the saving, so it
pays back only across many sessions. Ask: "Who got a different result?"

### 23. Reading results honestly

- "Both correct, fewer reads" is a result
- "No difference" is a result
- "Worse, because a note was stale" is a result

**Notes:** Never claim more than one pair shows. Run each condition several times before claiming
an effect ([POST_WORKSHOP.md](POST_WORKSHOP.md)).

## Wrap-up (4:45–5:00)

### 24. Takeaways

- Knowledge belongs to the project, not to a model or a conversation
- Keep docs next to what they change with (drift rule)
- Agents propose, people approve; every write attributed

**Notes:** When is AGENTS.md enough? When do you need more? Risks: stale notes, misleading notes,
prompt injection through knowledge, privacy.

### 25. Thank you and feedback

- Please fill in the AI Engineer feedback form
- Repository link and [POST_WORKSHOP.md](POST_WORKSHOP.md)
- Questions

**Notes:** Read the reminder in [AUDIENCE.md](AUDIENCE.md#feedback-form-reminder). Then Q&A.

## Backup slides

One slide per likely question. Each maps to a section of [QA.md](QA.md).

| Backup slide | Content | QA.md section |
|---|---|---|
| B1. AGENTS.md or OpenLore? | The comparison table | [How is this different from AGENTS.md?](QA.md#how-is-this-different-from-agentsmd) |
| B2. Solo developer? | "Maybe not, and that's fine" | [Do I need this as a solo developer?](QA.md#do-i-need-this-as-a-solo-developer) |
| B3. One instance or many? | Ownership rule diagram | [One instance with doc sets, or separate instances?](QA.md#one-instance-with-doc-sets-or-separate-instances) |
| B4. Repo or OpenLore? | Drift rule table | [What goes in OpenLore, and what stays in the repo?](QA.md#what-goes-in-openlore-and-what-stays-in-the-repo) |
| B5. Referenced file changed | `source_sha`, drift findings; Git data sources; commit-to-file tagging not in the current release | [What happens when a referenced file changes?](QA.md#what-happens-when-a-referenced-file-changes) |
| B6. Staleness | The five drift checks | [How is staleness detected?](QA.md#how-is-staleness-detected) |
| B7. Who wrote this? | `lore history` output | [How do you know who wrote a memory?](QA.md#how-do-you-know-who-wrote-a-memory) |
| B8. Token security | Identity, scope, TTL; env-only tokens | [How secure are the tokens?](QA.md#how-secure-are-the-tokens) |
| B9. Model choice | The bake-off table | [Which model and why?](QA.md#which-model-and-why) |
| B10. Token cost | Baseline, shared, capture | [What does it cost in tokens?](QA.md#what-does-it-cost-in-tokens) |
| B11. Local models | Paths and caveats | [Local or hosted models?](QA.md#local-or-hosted-models) |
| B12. Agent ignored the knowledge | Knowledge docs read; trace | [What if the agent ignores the knowledge?](QA.md#what-if-the-agent-ignores-the-knowledge) |
| B13. Other agents | Claude Code, Codex, Cursor over MCP | [Does it work with Claude Code, Codex or Cursor?](QA.md#does-it-work-with-claude-code-codex-or-cursor) |
| B14. Mem0, Letta, Supermemory | Fair comparison; no direct migration today | [I already use Mem0 or Letta](QA.md#i-already-use-mem0-or-letta-can-i-switch), [How does it compare](QA.md#how-does-it-compare-to-mem0-or-supermemory) |
| B15. Live demo failed | Screenshots of each demo: memory-loss runs, drift report, access matrix, evaluation report | — |
