# Exercise 02: Teach an Agent to Remember

⏱ **15 minutes** · [Task prompt](task.md) · [Solution](../../solutions/02-capture-knowledge/README.md) · Next: [Exercise 03 →](../03-share-knowledge/README.md)

## 🎯 What you'll learn

The difference between conversation history and durable knowledge, and how to turn an investigation
into short, sourced notes that a person reviews before any agent can retrieve them.

## 🧠 The problem

The baseline agent's discoveries vanished when its session ended. Saving the transcript does not
help: it is long, unreviewed, full of dead ends, and tied to one tool. We want decisions, rationale,
guidance and sources instead.

## 🗺 Starting state

- A fresh copy of `core-app/`
- OpenLore running with three doc sets:
  - `/standards`: architecture, API contracts, ADR-001 to ADR-005 and engineering standards. Read-only for agents.
  - `/knowledge`: approved notes. Agents can read them but not change them.
  - `/proposals/inbox`: agents publish proposals here. A maintainer (you) approves or rejects them.
- The agent (agent A) uses its own identity, `opencode-capture`, so OpenLore records who wrote what

## 📋 Steps

1. Start the knowledge server and look at what is there:

   ```bash
   npm run lore:start
   npm run lore -- "ls -R /standards /knowledge"
   ```

2. Run the capture session on the [task prompt](task.md). Paste the printed prompt into OpenCode:

   ```bash
   npm run opencode -- 02
   ```

   The agent reads the code and `/standards`, then pipes each note into `publish /proposals/<slug>.md`.
   When it is done, quit OpenCode (ctrl+c twice) and record the run:

   ```bash
   npm run collect -- 02
   ```

   Or in one step: `npm run opencode -- 02 --headless`.

   | Other path | What to do |
   |---|---|
   | **Claude Code / Codex / other** | `npm run exercise -- 02 --mode external --agent claude-code` (or `codex`, `antigravity`, `generic`), use the printed launch command, then `npm run collect -- 02 --agent <name>` |
   | **Harness** | `npm run exercise -- 02 --mode harness` (the agent calls `propose_knowledge`) |
   | **Replay** | `npm run exercise -- 02 --mode replay`, then `npm run checkpoint -- 02` |

3. **Review** the proposals as the maintainer. Check at least one `source` path against the code yourself.

   ```bash
   npm run lore:review              # interactive: approve / reject / skip
   npm run lore:review -- --list    # or non-interactive
   npm run lore:review -- --show all
   npm run lore:review -- --approve <name,name…>
   npm run lore:review -- --reject <name,name…>
   ```

   A proposal marked `check` has a warning. The usual one is `repeats much of /standards/…`: the
   note copies a decision record instead of linking it. Reject those. Under the drift rule,
   architecture and standards live once, in `/standards`, and a copy in `/knowledge` goes stale on
   its own. Approve the notes that add what the standard does not say.

   The Review tab in `npm run ui` does the same in a browser.

4. Retrieve the approved knowledge the way an agent would. These are real OpenLore shell commands:

   ```bash
   npm run lore -- "lore meta /knowledge"
   npm run lore -- "grep -rn -i idempot /knowledge"
   npm run lore:history -- <path of an approved note from lore meta>
   ```

## 👀 What to look for

- Notes are a few dozen lines, not a transcript. Each has `status`, `verified_at` and `source`.
- Good notes link to `/standards` instead of copying it, and add what the standards leave out:
  which functions, files, error codes and tests to use in this repository.
- The validator rejects notes with invented source paths, missing sections or credential-shaped text.
- The agent **could not** write to `/knowledge`. Only your review promoted notes, and `lore history`
  shows both steps: `opencode-capture` wrote into the inbox, `maintainer` moved it.
- Approving only some notes is normal. In one dry run, 3 of 8 notes were approved and 5 that
  restated ADRs were rejected. Exercise 03 still scored 10/10, reading `/standards` plus the
  3 notes.

In the instructor's dry run (OpenCode, Qwen3.8-27B) the capture session took 45 s and proposed 4
notes, all valid. Each linked the standard it applies, and repeated at most 4% of it: refund validation
order, the provider refund call, idempotency scope, and which error codes to use. An earlier
version of the prompt produced 8 notes, 5 of which repeated an ADR (52–71% overlap).

## ✅ You're done when

- [ ] At least three useful notes are approved in `/knowledge`
- [ ] Every approved note's `source` paths exist in ShopFlow or in `/standards`
- [ ] OpenLore retrieval works (`lore meta`, `grep`, `cat`)
- [ ] No credentials or conversation history are in the notes

## 🆘 Stuck?

- **Behind, or the capture run failed:** `npm run checkpoint -- 02` loads six reviewed reference notes (it keeps any notes you already approved)
- **`OpenLore is not running`:** `npm run lore:start`. Port busy? Set `OPENLORE_HTTP_PORT` in `.env`.
- **The agent cannot see `openlore` tools:** type `/mcp` in OpenCode; you should see `openlore` connected. If not, quit and start again with `npm run opencode -- 02`.
- **A proposal is invalid:** reject it, or fix it and publish again. `--force` exists but defeats the review.
