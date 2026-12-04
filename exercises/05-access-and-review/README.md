# Exercise 05: Who Can Remember What

⏱ **30 minutes** · [Task prompt](task.md) · [Solution](../../solutions/05-access-and-review/README.md) · Next: [Exercise 06 →](../06-evaluate-memory/README.md)

## 🎯 What you'll learn

How to control who reads and writes shared memory: one OpenLore server with several doc sets,
private engineering notes for one team, per-agent identities, and a person reviewing every change
an agent proposes to approved knowledge.

## 🧠 The problem

A knowledge base that every agent can read and write is a liability. Some notes are private to a
team. Agents should be able to suggest changes, but not make them. And when something goes wrong,
you need to know who wrote what.

## 🗺 Starting state

- OpenLore running (`npm run lore:start`) with four doc sets:

  | Doc set | Contents | Who can write |
  |---|---|---|
  | `/standards` | Architecture, API contracts, ADRs, engineering standards | `maintainer` |
  | `/knowledge` | Reviewed notes | `maintainer` |
  | `/proposals` | The review inbox | Capture agents can only `publish` into it |
  | `/teams/payments` | The payments team's private notes | `payments-dev` |

- Your Exercise 03 workspace (`~/shopflow-workshop/03-shared-memory/`), where refunds are now implemented
- One company, one OpenLore instance, several doc sets. Different companies would run separate instances.

Print the steps with a real note path from your server filled in:

```bash
npm run exercise -- 05
```

## 📋 Steps

### A. One server, several doc sets: what each identity can see and do

**Why:** access rules you have not tested are guesses. This command makes a real request for every
cell, as that identity.

```bash
npm run lore:access
```

**Look for:**

| Identity | read /standards | read /knowledge | see inbox | read team notes | write team notes | write /knowledge | publish proposal |
|---|---|---|---|---|---|---|---|
| opencode-reader | yes | yes | no | no | no | no | no |
| opencode-capture | yes | yes | yes | no | no | no | yes |
| opencode-payments | yes | yes | no | yes | no | no | no |
| payments-dev | yes | yes | no | yes | yes | no | no |
| maintainer | yes | yes | yes | no | no | yes | yes |

The maintainer cannot read the payments team's notes. Team privacy is a doc-set grant, not a
role hierarchy.

**Discuss:** in your company, which notes should only one team see? Who should hold the maintainer role?

### B. Private engineering notes

**Why:** teams keep working notes (incident timelines, vendor details, half-finished
investigations) that are useful to their own agents but not ready, or not meant, to be shared.

```bash
npm run lore -- --as payments-dev "cat /teams/payments/paygate-v1-shutdown.md"
npm run lore -- --as opencode-reader "grep -rn -i paygate /teams"
npm run opencode -- notes --identity opencode-reader --headless
npm run opencode -- notes --identity opencode-payments --headless
```

**Look for:**

- `payments-dev` reads the note.
- `opencode-reader` gets `/teams: No such file or directory`. The doc set does not exist for that
  identity, so even its name does not leak.
- The last two commands ask an agent the same question ([private-notes.md](private-notes.md)) as
  each identity, in your Exercise 03 workspace. Only `opencode-payments` can mention the v1
  shutdown date. Both can find that reconciliation still reads v1 settlements, because that is in
  the code. Neither agent can publish. Drop `--headless` to ask it yourself in OpenCode.
- Not on the OpenCode path? Compare `npm run lore -- --as payments-dev "lore docsets"` with the
  same command `--as opencode-reader`.

**Discuss:** an agent with access to private notes can repeat them anywhere it writes. Where should
its output go?

### C. Agents propose, people approve: an update to approved knowledge

**Why:** approved notes go stale when the code changes. Refunds now exist in your Exercise 03
workspace, so the refund notes may be out of date. A capture agent compares them with the code and
proposes corrected versions under the **same file names**, so a reviewer sees a diff.

```bash
npm run opencode -- 05 --headless
npm run lore:review -- --list
```

Interactive instead: `npm run opencode -- 05` and paste the printed prompt (it is in [task.md](task.md)).
Not on the OpenCode path, short of time, or the agent found nothing to change?
`npm run checkpoint -- 05` publishes the update the instructor's agent proposed for the refund
workflow note, so you can still review a diff.

Useful review commands:

```bash
npm run lore:review -- --list               # updates are marked "update"
npm run lore:review -- --show <slug>        # the proposal as a diff against the approved note
npm run lore:review -- --approve <slug>     # several: --approve a,b
npm run lore:review -- --reject <slug>      # several: --reject a,b
```

**Look for:** proposals marked `update`, and a diff like this one from the dry run:

```diff
-- src/refunds/refund-service.ts (planned service)
+- src/refunds/refund-service.ts (implemented service)
+- tests/refunds.test.ts (acceptance tests)
```

In the instructor's dry run the agent proposed updates to two refund notes. Approve the change that
is right; reject the one that only rewords. Nothing reaches `/knowledge` without a person.

**Discuss:** what would you check before approving an agent's edit to shared knowledge? How long
would you spend on it?

### D. Refused writes and the audit trail

**Why:** to see the boundary hold. A capture agent tries to overwrite an approved note directly.

```bash
npm run lore -- --as opencode-capture "echo hacked > /knowledge/<category>/<note>.md"
npm run lore:history -- /knowledge/<category>/<note>.md
```

`npm run exercise -- 05` prints these two commands with a real note path.

**Look for:** the write is refused with `read-only filesystem: grants (ro) do not permit write`.
`lore history` shows only attributed writes: the capture agent's write to the inbox, then the
maintainer's move and review write.

**Discuss:** short-lived, per-agent tokens and attributed writes answer "who wrote this?". What
would you lose if all your agents shared one long-lived key?

### Optional: a shared team server (instructor demo)

The instructor may show two laptops sharing one OpenLore server with `npm run lore:pair -- invite`.
Partner tokens are short-lived and least-privilege. See [docs/DEMO_SCRIPT.md](../../docs/DEMO_SCRIPT.md).

## 👀 What to look for overall

- Access is decided per doc set and per identity, and checked by the server on every request.
- Agents publish only into the inbox. Approved knowledge changes only through review.
- Every write has an author in `lore history`.

## ✅ You're done when

- [ ] You can explain one cell of the access matrix and why it is set that way
- [ ] You saw a private note from the team's side and a "No such file" from outside
- [ ] You reviewed an agent's proposed update as a diff, and approved or rejected it
- [ ] You saw a refused write and the history that explains who wrote what

## 🆘 Stuck? Offline?

- **`Exercise 05 builds on your Exercise 03 workspace`:** run `npm run opencode -- 03 --headless` first
- **`OpenLore is not running`:** `npm run lore:start`
- **No model, or step C fails:** steps A, B (first two commands) and D need only OpenLore. For C,
  `npm run checkpoint -- 05` publishes a prepared update to review; `npm run solution -- 05` shows
  the expected access matrix and diff.
- **Not on the OpenCode path:** `npm run checkpoint -- 05` publishes a prepared update for step C. The agent step was rehearsed with OpenCode only. With another MCP agent,
  paste the prompt from [task.md](task.md) into a session in the Exercise 03 workspace that uses the
  agent's capture token (`npm run -s lore:token -- <agent> capture`).
- **No OpenLore at all:** `npm run exercise -- 05 --mode replay` prints the steps; follow along on the projector.

## OpenLore 0.8.0 and later releases

OpenLore 0.8.0 has no native review queue. The workshop implements review on top of OpenLore's
doc-set grants and attributed writes: agents `publish` into the inbox, and `npm run lore:review`
moves a proposal into `/knowledge` as the maintainer or deletes it. If a later OpenLore release adds
native review, the exercise commands stay the same and only the code behind them changes. See
[docs/OPENLORE_VERSIONS.md](../../docs/OPENLORE_VERSIONS.md).
