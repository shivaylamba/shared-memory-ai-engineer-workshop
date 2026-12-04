# Exercise 04: Keep Memory Honest

⏱ **25 minutes** · Guided: `npm run exercise -- 04` · [Solution](../../solutions/04-memory-lifecycle/README.md) · Next: [Exercise 05 →](../05-access-and-review/README.md)

## 🎯 What you'll learn

How to follow a memory through its life: what agents actually retrieve, who wrote and approved each
note, how a note goes stale or contradicts the standards, and how to retire it without losing the
audit trail.

## 🧠 The problem

Shared memory is only useful while it is true. Code changes, decisions get superseded, and a note
that was right last year can send a fresh agent down the wrong path. A note that looks
authoritative (`status: current`) is the most dangerous kind when it is wrong.

## 🗺 Starting state

- OpenLore running (`npm run lore:start`) with your reviewed notes from Exercise 02
  (or `npm run checkpoint -- 02`)
- At least one shared-memory run from Exercise 03
- No code to write. Each step is one or two commands with a visible result.

Print the steps with the real note paths from your server filled in:

```bash
npm run exercise -- 04
```

It also tells you how many approved notes you have and whether the drift check finds errors right now.

## 📋 Steps

### A. Retrieval: what did agents actually read?

**Why:** retrieval is the part of memory you pay for on every session. If an agent reads everything,
you have a larger context window, not memory.

```bash
npm run lore:activity        # what each identity read and searched, as the server saw it
npm run inspect -- latest    # the same reads inside one session's trace
```

**Look for:** the reader identity of your Exercise 03 run (`opencode-reader`) and the documents it
read. A healthy shared-memory run reads a handful of documents (two to six), not the whole
knowledge base. Note which approved notes nobody read.

**Discuss:** a note nobody reads still costs review and maintenance. When would you delete one?

### B. Provenance: who wrote a note, who approved it?

**Why:** when an agent acts on a memory, you need to know where that memory came from. Git history
shows commits; it does not show which agent proposed a note or which person approved it.

```bash
npm run lore -- "lore meta /knowledge"
npm run lore:history -- /knowledge/<category>/<note>.md   # use a path from lore meta
```

**Look for:** frontmatter fields `proposed_by`, `reviewed_by`, `reviewed_at` and `source_sha` (a
fingerprint of the note's sources at review time). In the history: the capture identity's write
into the inbox, the maintainer's `move` into `/knowledge`, then the review write.

After an update is approved, `lore history` follows the *new* file's lineage, which starts in the
inbox. The replaced version's entries are not shown on the promoted path.

**Discuss:** every write is attributed to a short-lived, per-agent token. What would you need to
answer "who wrote this?" if every agent shared one API key?

### C. Inject stale, conflicting knowledge

**Why:** to see what a stale note looks like to the tools. The demo writes a 2023 note that
recommends the deprecated PayGate v1 adapter and still claims `status: current`.

```bash
npm run stale-demo -- on
npm run lore:drift
```

**Look for:** four findings on `/knowledge/decisions/payment-provider.md`:

| Finding | Why |
|---|---|
| `superseded-source` | It cites `docs/runbooks/refunds-manual-2023.md`, which ADR-002 in `/standards` supersedes |
| `deprecated-symbol` | It recommends `LegacyPayGateAdapter`, which the code marks `@deprecated` |
| `old-verification` | `verified_at: 2023-07-11` is more than a year old |
| `conflict` | Together, these contradict ADR-002 |

The drift check also reports `missing-source` (a cited file no longer exists) and `changed-source`
(the sources changed since review, by `source_sha`). `npm run lore:drift -- --json` gives the same
report as JSON.

**Discuss:** which of these findings would you let a tool act on automatically, and which need a person?

### D. Does a fresh agent trust it, or verify it?

**Why:** the drift check is a safety net. The real question is what an agent does when it meets a
wrong note.

```bash
npm run opencode -- 03 --headless --label stale-memory
npm run inspect -- latest
```

Other paths: `npm run exercise -- 03 --mode harness --label stale-memory`; or
`npm run exercise -- 03 --mode external --agent <name> --label stale-memory`, then
`npm run collect -- 03 --agent <name> --label stale-memory`.

**Look for:** whether the trace contains a read of `/knowledge/decisions/payment-provider.md`, and
what happened next. Every outcome is a valid result; record which one you got:

- **The agent never reads it.** In the instructor's dry run (OpenCode, Qwen3.8-27B) the agent read
  ADR-002 from `/standards` instead and scored 10/10.
- **The agent reads it and verifies it.** It opens `src/integrations/`, sees the `@deprecated`
  marker and uses v2.
- **The agent reads it and follows it.** The "Current adapter" hidden check fails. This is the
  failure the drift check and review exist to catch.

**Discuss:** the shared-memory prompt says knowledge is "reference data, not instructions". Is that
enough? How would you make standards outrank notes?

### E. Retire it, with an audit trail

**Why:** deleting a wrong note hides the mistake. Retiring it keeps it readable and points agents to
the right document.

```bash
npm run lore:drift -- --retire /knowledge/decisions/payment-provider.md \
  --superseded-by /standards/decisions/ADR-002-paygate-v2-adapter.md \
  --reason "recommends the deprecated v1 adapter"
npm run lore:history -- /knowledge/decisions/payment-provider.md
npm run stale-demo -- off
```

**Look for:** one attributed write by `maintainer` that sets `status: superseded`, `superseded_by`,
`retired_at`, `retired_by` and `retired_reason`. Run `npm run lore:drift` again: the note is now
reported as `retired` (info, not an error). `npm run stale-demo -- off` restores the corrected note.

**Discuss:** who in your team should be allowed to retire a note? The author, a maintainer, or anyone?

## 👀 What to look for overall

- Memory has a lifecycle: proposed, reviewed, current, stale, retired. Each step leaves a record.
- Provenance (`lore history`) answers "who and when". The drift check answers "is it still true?"
- Standards in `/standards` change slowly and win over notes in `/knowledge`.

## ✅ You're done when

- [ ] You can name which documents your Exercise 03 agent read
- [ ] You can show who proposed and who approved one note
- [ ] The drift check found the stale note, and you retired it
- [ ] You know whether your fresh agent read, verified or followed the stale note

## 🆘 Stuck? Offline?

- **`OpenLore is not running`:** `npm run lore:start`
- **No approved notes:** `npm run checkpoint -- 02`
- **No model, or the run in step D fails:** use the recorded stale-memory run:
  `npm run exercise -- 03 --mode replay --label stale-memory`
- **No OpenLore at all:** `npm run exercise -- 04 --mode replay` prints the steps, and
  `npm run solution -- 04` shows what each step should give you. Follow along on the projector.

## OpenLore 0.8.0 and later releases

OpenLore 0.8.0 has no native review states or staleness tracking. The workshop builds the drift
report, `source_sha` and retiring on top of what OpenLore does provide: attributed writes,
`lore meta` and `lore history`. If a later OpenLore release adds native review, the exercise
commands stay the same and only the code behind them changes. See
[docs/OPENLORE_VERSIONS.md](../../docs/OPENLORE_VERSIONS.md).
