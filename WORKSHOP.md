# Run sheet (3.5 hours)

**AI Engineer Sydney · Beyond the Context Window** · Tuesday 9 December 2026, 1:30–5:00 PM AEDT ·
25–30 participants, mostly engineers.

| Time | Block | What participants do | Command |
|---|---|---|---|
| 1:30–1:45 | Memory loss across coding sessions | Answer two or three show-of-hands questions (team size, main use for coding agents, regulated industry). Watch the instructor run two fresh OpenCode sessions on the same task: both re-explore everything. | Instructor: `npm run opencode -- 01`, twice |
| 1:45–2:05 | Concepts | Conversation history vs agent instructions (`AGENTS.md`) vs durable project knowledge. `AGENTS.md` vs OpenLore. When a solo developer in one repo does not need this. Doc sets. The drift rule. | [docs/CONCEPTS.md](docs/CONCEPTS.md) |
| 2:05–2:35 | Setup + UI checkpoint | Choose a path, check readiness, start OpenLore, open its localhost UI with a passkey, then run Exercise 01 as the setup check. | `npm run setup` · `npm run doctor` · `npm run lore:start` · `npm run lore:ui` · [Exercise 01](exercises/01-amnesiac-agent/README.md) (15 min): `npm run opencode -- 01` |
| 2:35–3:05 | Connect two agents to shared project knowledge | Agent A captures notes into the review inbox; you approve them. Agent B, a fresh session, reads them. | [Exercise 02](exercises/02-capture-knowledge/README.md) (15 min): `npm run opencode -- 02` → `npm run lore:review` · [Exercise 03](exercises/03-share-knowledge/README.md) (15 min): `npm run opencode -- 03` |
| 3:05–3:20 | Break | Setup stragglers get help; everyone else is free. | `npm run doctor` |
| 3:20–3:45 | Memory lifecycle | Trace what agents read and who wrote each note. Inject a stale, conflicting note, find it with the drift check, see whether a fresh agent trusts it, retire it. | [Exercise 04](exercises/04-memory-lifecycle/README.md) (25 min): `npm run exercise -- 04` |
| 3:45–4:15 | Access controls and review | Compare what each identity can do. Read private team notes. Review an agent's proposed update as a diff; approve one, reject one. Optional instructor demo of a shared team server. | [Exercise 05](exercises/05-access-and-review/README.md) (30 min): `npm run exercise -- 05` |
| 4:15–4:45 | Evaluation | Compare a fresh session with memory against one without, using measured values only. | [Exercise 06](exercises/06-evaluate-memory/README.md) (30 min): `npm run exercise -- 06` |
| 4:45–5:00 | Wrap-up | Takeaways, Q&A, and a reminder to fill in the AI Engineer feedback form. | |

## Learning flow

```text
forget (01) → capture and review (02) → reuse in a fresh session (03)
           → keep it honest (04) → control who reads and writes (05) → measure (06)
```

## Fallbacks

- Every agent exercise has an offline route: `npm run exercise -- NN --mode replay`.
- Behind on Exercise 02? `npm run checkpoint -- 02` loads reviewed reference notes.
- Exercises 04 and 05 are guided commands against the local OpenLore server. Anyone without a
  working model can still do them.
- If setup is not working after two minutes, pair with a neighbour and fix it in the break.

The setup guide, [docs/SETUP.md](docs/SETUP.md), goes to participants before the day. Nebius keys are
handed out in the room.

The instructor's minute-by-minute notes are in [docs/INSTRUCTOR_GUIDE.md](docs/INSTRUCTOR_GUIDE.md).
