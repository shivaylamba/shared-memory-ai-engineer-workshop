# Exercise 03: Share Knowledge Across Agents

⏱ **15 minutes** · [Task prompt](task.md) · [Solution](../../solutions/03-share-knowledge/README.md) · Next: [Exercise 04 →](../04-memory-lifecycle/README.md)

## 🎯 What you'll learn

How knowledge outlives a conversation: a brand-new session, possibly in a different agent or model,
retrieves the team's standards and reviewed notes on demand instead of re-investigating.

## 🧠 The problem

Exercise 01's agent learned the project the hard way. Exercise 02 saved the durable parts. Now a new
session (agent B), with no shared conversation history and no access to the baseline's code
changes, gets the **same task**.

## 🗺 Starting state

- A **new** copy of `core-app/`, with the same snapshot hash as Exercise 01. The runner checks this.
- A new session. Nothing from earlier conversations is passed in.
- **Read-only** OpenLore access as `opencode-reader`: `/standards` and approved `/knowledge`.
  Unreviewed proposals are invisible.

## 📋 Steps

1. Run the same prompt in a fresh OpenCode session. Paste the printed prompt:

   ```bash
   npm run opencode -- 03
   ```

   Type `/mcp` in OpenCode to check that `openlore` is connected. When the agent is done, quit
   (ctrl+c twice) and grade the session:

   ```bash
   npm run collect -- 03
   ```

   Or in one step: `npm run opencode -- 03 --headless`.

2. Other paths:

   | Path | What to do |
   |---|---|
   | **Claude Code** | `npm run exercise -- 03 --mode external --agent claude-code`, then run the printed `OPENLORE_TOKEN="$(…lore:token -- claude-code read)" claude` in the workspace; afterwards `npm run collect -- 03 --agent claude-code --model "<model>"` |
   | **Codex / Antigravity / other** | `npm run exercise -- 03 --mode external --agent codex` (or `antigravity`, `generic`) and follow the printed steps |
   | **Harness** | `npm run exercise -- 03 --mode harness` |
   | **Replay** | `npm run exercise -- 03 --mode replay` |

   For agents other than OpenCode, knowledge reads come from OpenLore's own event log for that
   agent's identity.

3. Inspect retrieval:

   ```bash
   npm run inspect -- latest          # which documents were read, which files were still read
   npm run lore:activity              # the same reads, as the OpenLore server saw them
   ```

## 👀 What to look for

- Search, then read selected documents, then verify against the source, then implement. Did the
  agent check the code, or trust the note blindly?
- Did it read the ADRs in `/standards`, the notes in `/knowledge`, or both?
- Which notes were never used? Unused knowledge is not free: it costs review and maintenance.
- In pairs: Developer A captures with one agent (say OpenCode), Developer B consumes with another
  (say Claude Code). Neither sees the other's conversation.

In the instructor's dry run (OpenCode, Qwen3.8-27B) this session read 6 knowledge documents and 25
files (the baseline read 57), passed 10/10 hidden checks, and took 24.2 s.

## ✅ You're done when

- [ ] The session started with no previous conversation and no baseline code changes
- [ ] It retrieved real knowledge (document paths appear in the run)
- [ ] The implementation and test results are saved as a separate run
- [ ] Both a baseline run and a shared-memory run exist (`npm run inspect -- --list`)

## 🆘 Stuck?

- **`/knowledge is nearly empty`:** finish the review (`npm run lore:review`) or run `npm run checkpoint -- 02`
- **`openlore` missing in `/mcp`:** start OpenCode with `npm run opencode -- 03` (it passes the token), and check `npm run lore:start` is running
- **Live run fails:** `npm run exercise -- 03 --mode replay` or `npm run checkpoint -- 03`
