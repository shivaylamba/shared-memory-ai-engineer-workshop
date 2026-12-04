# Exercise 01: The Amnesiac Agent

⏱ **15 minutes** · [Task prompt](task.md) · [Solution](../../solutions/01-amnesiac-agent/README.md) · Next: [Exercise 02 →](../02-capture-knowledge/README.md)

This exercise is also the setup check: if it runs and grades, your laptop is ready for the afternoon.

## 🎯 What you'll learn

What a coding agent does when it starts a session knowing nothing about your project, and what that
investigation costs.

## 🧠 The problem

ShopFlow is a small payments backend. Refunds are not implemented. The team has already settled how
money, provider calls, retries and errors must work. Those decisions are recorded in the team's
knowledge base, not in this repository, and a fresh agent session has to rediscover them from the
code every time.

## 🗺 Starting state

- A fresh copy of `core-app/` (refunds unimplemented in `src/refunds/`)
- Package READMEs and runbooks, including a 2023 runbook that recommends the deprecated adapter
- Architecture and decision records live in OpenLore under `/standards` (the drift rule,
  [core-app/docs/README.md](../../core-app/docs/README.md)). **This session cannot reach OpenLore.**

## 📋 Steps

1. Start OpenCode in a clean workspace. The command prints the prompt; paste it as your first message:

   ```bash
   npm run opencode -- 01
   ```

   The workspace is `~/shopflow-workshop/01-baseline/`, outside this repository. OpenCode uses
   `tokenfactory/Qwen/Qwen3.8-27B` unless you chose another model in `npm run setup`.

2. Let the agent work and run the tests. When it is done, quit OpenCode (ctrl+c twice) and grade the session:

   ```bash
   npm run collect -- 01
   ```

   Prefer to watch? `npm run opencode -- 01 --headless` sends the prompt, streams the tool calls
   and grades the result in one step.

3. Other paths:

   | Path | What to do |
   |---|---|
   | **Claude Code / Codex / other** | `npm run exercise -- 01 --mode external --agent claude-code` (or `codex`, `antigravity`, `generic`), follow the printed launch command, then `npm run collect -- 01 --agent <name> --model "<model>"` |
   | **Harness** | `npm run exercise -- 01 --mode harness` runs a fresh session and streams every tool call |
   | **Replay** (no key) | `npm run exercise -- 01 --mode replay` |

4. Inspect what happened:

   ```bash
   npm run inspect -- latest            # files read, checks, constraints
   npm run inspect -- latest --trace    # every tool call
   ```

5. Optional, if you have time: see the memory loss for yourself. Start a second fresh session on the
   same task and compare the two runs:

   ```bash
   npm run opencode -- 01 --headless    # always a fresh workspace and a new session
   npm run inspect -- --list
   ```

   The second session reads most of the same files again, because nothing from the first one carried
   over. Running it interactively again? Add `--fresh`. Without it OpenCode reopens the workspace
   the first session already edited, which hides the effect.

## 👀 What to look for

- How many files the agent read before writing code, and which ones
- Whether it noticed that `LegacyPayGateAdapter` is `@deprecated`, or followed the 2023 runbook
- Input tokens summed over requests. The full history is resent on every request.
- The hidden checks. A baseline that passes everything is a valid result: the cost is in the exploration.

In the instructor's dry run (OpenCode, Qwen3.8-27B) the baseline passed 10/10 hidden checks but read
57 files and used 741,047 input tokens over 23 requests. Your numbers will differ.

## ✅ You're done when

- [ ] A fresh session ran and finished, and the run was graded
- [ ] A baseline run exists in `runs/` (`npm run inspect -- --list`)
- [ ] No OpenLore calls happened (`Knowledge 0 searches · 0 docs read`)

Ask yourself: if another developer starts a new session tomorrow, how does their agent benefit from
everything this one just learned?

## 🆘 Stuck?

- **"Model not found" in OpenCode:** start it with `npm run opencode -- 01`, not plain `opencode`. See [TROUBLESHOOTING](../../docs/TROUBLESHOOTING.md#opencode).
- **The agent says a shell command was refused:** expected. The workspace only allows tests, `git status`/`git diff`, `ls`, `head` and `tail`; OpenCode's own read and search tools cover the rest.
- **No key, quota error or 429:** `npm run exercise -- 01 --mode replay`
- **Run takes longer than the timebox:** stop it (ctrl+c) and load the recorded baseline: `npm run checkpoint -- 01`
