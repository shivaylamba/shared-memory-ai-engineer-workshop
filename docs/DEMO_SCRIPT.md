# Demo scripts

Instructor demos for the Sydney session. Timings match [INSTRUCTOR_GUIDE.md](INSTRUCTOR_GUIDE.md).

1. [Memory-loss demo](#memory-loss-demo-130145) (1:30, required)
2. [Optional shared-server team demo](#optional-shared-server-team-demo) (end of Exercise 05)
3. [Cross-agent portability demo](#cross-agent-portability-demo) (optional, any time after Exercise 02)
4. [Access-control demo](#access-control-demo) (projector fallback for Exercise 05)

## Memory-loss demo (1:30–1:45)

Show that a coding agent starts every session from zero. Two fresh OpenCode sessions do the same
Exercise 01 task, and the second re-explores everything the first one already learned.

**Before the session:** OpenCode installed (`npm install -g opencode-ai`), `NEBIUS_API_KEY` in
`.env`, `npm run doctor` green, and one warm-up run so the first live run is not the first ever.
OpenLore does not need to be running: Exercise 01 has no shared memory.

**On the projector:**

```bash
npm run opencode -- 01 --headless     # session 1: fresh workspace, streams, then grades
npm run opencode -- 01 --headless     # session 2: a new session in a new fresh workspace
npm run inspect -- --list             # both runs, side by side
npm run inspect -- latest             # files read, input tokens per request, hidden checks
```

`--headless` sends the workshop prompt with `opencode run`, so each run is a clean session with the
prompt as its only message. To show the OpenCode TUI instead, run `npm run opencode -- 01`, paste
the printed prompt, then `npm run collect -- 01`; for the second session use
`npm run opencode -- 01 --fresh`, which prepares a new workspace.

The workshop dashboard (`npm run ui`, http://127.0.0.1:7430) shows the same runs in large type: the
file reads as they stream, and the metrics afterwards.

**What to point at:**

- Both sessions list the same folders and read the same payments, orders and integrations files.
- Both find ADR-002 (use the PayGate v2 adapter) and the 2023 runbook that contradicts it, and both
  have to work out which one is right.
- Input tokens grow with every request, because each request resends the conversation.
- Dry-run reference (Qwen/Qwen3.8-27B): 57 file reads, 741,047 input tokens, 23 requests, 10/10
  hidden checks, 30.8 s. Your second run will be close to your first.

**What to say:** "Nothing the first session learned reached the second one. A bigger context window
doesn't fix that. It just lets each session re-read more. The rest of the afternoon is about where
that knowledge should live instead."

**What not to say:** that the agent is bad. It passed every check. The point is the repeated cost.

**Fallback:** `npm run exercise -- 01 --mode replay` plays a genuine recorded baseline without
model calls. `npm run checkpoint -- 01` adds the recorded run to `runs/` so `npm run inspect` and
the dashboard can show it.

## Optional shared-server team demo

The shared-server team exercise is optional. The options are a room-wide team exercise on a hosted
server, skipping it, or a short instructor-led demo. **The default plan is a five-minute
instructor-led demo** at the end of Exercise 05, using `npm run lore:pair`. Skip it if you are
behind.

`npm run lore:pair` subcommands (`scripts/lore-pair.ts`):

| Command | Where | What it does |
|---|---|---|
| `npm run lore:pair -- invite [--host <address>]` | Server machine | Prints a join command with partner tokens valid for 4 hours |
| `npm run lore:pair -- join <url> --reader <token> --capture <token>` | Second laptop | Checks the reader token, then points this copy of the workshop at the shared server |
| `npm run lore:pair -- leave` | Second laptop | Back to the local server |
| `npm run lore:pair` | Either | Shows whether this copy is paired |

**Setup (before the session):** a machine reachable from the venue (a hosted VM, or the presenter
laptop on a trusted network) with the workshop repository, `npm run setup` done, and:

```bash
npm run lore:start
npm run checkpoint -- 02              # reviewed reference notes in /knowledge
```

**Demo:**

1. On the server: `npm run lore:pair -- invite --host <server-address>`. The full join command is
   printed below the box. Share it privately (not on the projector).
2. On a second laptop: run the join command, then
   `npm run lore -- "ls -R /knowledge"`. The same notes, from another machine.
3. On the second laptop: `npm run opencode -- 03 --headless`. The agent reads the shared knowledge
   as `partner-reader`.
4. On the server: `npm run lore:activity -- --identity partner-reader` shows what the remote agent
   read.
5. Optional: attendees who joined write their [who am I note](AUDIENCE.md#optional-who-am-i-doc);
   on the server, `npm run lore:review -- --list` shows them arriving.
6. On the second laptop: `npm run lore:pair -- leave`.

**Security notes:**

- Tokens are always required. Partner identities are least-privilege: `partner-capture` can only
  publish into the inbox; `partner-reader` can only read `/standards` and `/knowledge`.
- Everyone who joins with the same invite shares the `partner-*` identities, so `lore history`
  shows `partner-capture`, not each person.
- `invite` prints a plain-HTTP URL. Anyone on the same network can observe tokens on plain HTTP. For
  a hosted server reachable over the internet, put it behind HTTPS and use the `https://` URL in
  the join command. Test that before the event; it was not part of the dry run.
- Knowledge-read metrics for the second laptop come from the server's event log. On the second
  laptop they are reported as unavailable.

**What to say:** "One company, one server, several doc sets. Every laptop and every agent gets its
own short-lived token, and the server decides what each one can see."

## Cross-agent portability demo

Show that knowledge written by one agent is used by a different agent, through OpenLore, with no
shared conversation history. This demonstrates portability, not a controlled performance
improvement.

Prerequisites: `npm run lore:start`; OpenCode as the producer; Claude Code installed as the
consumer, **or** a key for another harness provider.

| Step | Producer (OpenCode) | Consumer (Claude Code or harness) |
|---|---|---|
| 1 | `npm run opencode -- 02 --headless`: the agent publishes notes as `opencode-capture` | |
| 2 | `npm run lore:review`: read, check one source, approve | |
| 3 | `npm run lore:history -- /knowledge/<category>/<note>.md` shows `opencode-capture` wrote it and `maintainer` promoted it | |
| 4 | | `npm run exercise -- 03 --mode external --agent claude-code`, then start Claude Code in the printed folder as instructed (a new session). **Or** `MODEL_PROVIDER=anthropic npm run exercise -- 03 --mode harness` |
| 5 | | The agent reads `/knowledge` as `claude-code-reader` (or `harness-reader`) and implements refunds |
| 6 | | `npm run collect -- 03 --agent claude-code --model "<model>"` (external only) |
| 7 | Both: `npm run evaluate -- --portability` | |

Expected report shape (values depend on your runs):

```text
Producers (from OpenLore provenance)
  opencode-capture           /knowledge/decisions/…, /knowledge/runbooks/…
Consumers (fresh shared-memory sessions)
  claude-code · <model> (external, live)  checks n/10
     read: /knowledge/decisions/…, …
     knowledge produced by: opencode-capture
```

What to say: neither agent saw the other's conversation. The knowledge belongs to the project,
lives in OpenLore, and is governed: agents could only propose, a person promoted, and every read
and write is attributed to an identity.

What **not** to say: "Claude Code did better than OpenCode because of memory." Different agents and
models are not a controlled comparison.

## Access-control demo

Exercise 05 covers this step by step. Use these commands on the projector if the room is behind.
OpenLore must be running with at least one approved note; pick one from
`npm run lore -- "ls -R /knowledge"`.

```bash
# 1. What a capture identity may do: approved knowledge is read-only, the inbox is publish-only
npm run lore -- --as opencode-capture "lore docsets"

# 2. The same agent tries to overwrite an approved note. OpenLore refuses; nothing changes.
npm run lore -- --as opencode-capture "echo 'Use the legacy adapter.' > /knowledge/<category>/<note>.md"

# 3. Who wrote the note and who approved it
npm run lore:history -- /knowledge/<category>/<note>.md
```

Real output from OpenLore 0.8.0 (4 December 2026):

```text
openlore (opencode-capture)$ lore docsets
DOCSET     GRANTS   ATTRIBUTES  PATH        TARGET
knowledge  ro       -           /knowledge  -
proposals  publish  inbox       /proposals  -
standards  ro       -           /standards  -

openlore (opencode-capture)$ echo 'Use the legacy adapter.' > /knowledge/architecture/integer-paise-money.md
redirect: /knowledge/architecture/integer-paise-money.md: read-only filesystem: grants (ro) do not permit write on /knowledge/architecture/integer-paise-money.md (run 'lore docsets')
```

`npm run lore:history -- <note>` then shows the note's provenance (`proposed_by`, `reviewed_by`,
`reviewed_at`, `source_sha`) and its journal, oldest first.

Two more refusals if there is time:

| Command | Result |
|---|---|
| `npm run lore -- --as opencode-reader "ls /proposals/inbox"` | `ls: /proposals/inbox: No such file or directory`: readers cannot see the inbox |
| `npm run lore -- --as opencode-reader "echo x > /knowledge/x.md"` | `read-only filesystem: token scope does not allow writes; use a full-scope token` |

What to say: each agent gets its own identity and a short-lived, least-privilege token. The refusal
comes from OpenLore's grants (`.workshop/openlore/lore.json`), not from the agent choosing to
behave. Requests without a token are refused, and every write carries the identity that made it.
