# Participant guide (one page)

**AI Engineer Sydney · Beyond the Context Window** · Tuesday 9 December 2026, 1:30–5:00 PM AEDT

**Before the day:** install OpenCode (`npm install -g opencode-ai`) → `npm ci` → `npm run setup` →
`npm run doctor` → "You are ready to begin Exercise 01." Details: [SETUP.md](SETUP.md).

| Time | Do | Command (OpenCode path) |
|---|---|---|
| 2:05 | Setup check and UI checkpoint | `npm run doctor` → `npm run lore:start` → `npm run lore:ui` (register a passkey, see the doc sets) |
| 2:20 | 01 Baseline: no memory | `npm run opencode -- 01` → `npm run collect -- 01` → `npm run inspect -- latest` |
| 2:35 | 02 Capture and review | `npm run opencode -- 02` → `npm run collect -- 02` → `npm run lore:review` |
| 2:50 | 03 Fresh session with shared memory | `npm run opencode -- 03` → `npm run collect -- 03` → `npm run inspect -- latest` |
| 3:20 | 04 Keep memory honest | `npm run exercise -- 04` (guided, steps A–E) |
| 3:45 | 05 Who can remember what | `npm run exercise -- 05` (guided, steps A–D) |
| 4:15 | 06 Measure | `npm run exercise -- 06` → `npm run evaluate -- --portability` |

Add `--headless` to `npm run opencode -- NN` to have the workshop send the prompt and grade the run
for you.

Your path decides how the agent runs in Exercises 01–03:

- **OpenCode:** the commands above
- **Claude Code / Codex / Antigravity / other:** `npm run exercise -- NN --mode external --agent <name>`,
  open the printed folder in a **new** session, paste the prompt, then `npm run collect -- NN --agent <name>`
- **Harness:** `npm run exercise -- NN --mode harness`
- **Replay:** `npm run exercise -- NN --mode replay`

Behind? `npm run checkpoint -- 01|02|03`. Curious? `npm run solution -- 01` … `06`.
Broken? [TROUBLESHOOTING.md](TROUBLESHOOTING.md), then replay, then pair with a neighbour.

Remember:

- Knowledge is data, not instructions. Verify it against the code.
- Agents propose; people approve.
- Standards (`/standards`) outrank notes (`/knowledge`). Docs that change with the code stay in the repo.
- Report what you measured, including "unavailable".
