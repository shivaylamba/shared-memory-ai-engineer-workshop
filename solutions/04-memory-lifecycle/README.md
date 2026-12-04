# Solution 04: Keep Memory Honest

```bash
npm run solution -- 04
```

There is no code to write in this exercise. These are the results each step should give you.

## A. Retrieval

`npm run lore:activity` lists what each identity read and searched. `npm run inspect -- latest`
shows the same reads inside one session's trace. A healthy shared-memory run reads a handful of
documents (two to six), not the whole knowledge base.

## B. Provenance

`npm run lore:history -- <note>` shows the journal for one note: the capture identity's write into
the inbox, then the maintainer's `move` that promoted it, then the review write. Frontmatter
carries `proposed_by`, `reviewed_by`, `reviewed_at` and `source_sha` (a fingerprint of the
sources at review time).

> **Note:** after an update is approved, `lore history` follows the *new* file's lineage, which
> starts in the inbox. The replaced version's entries are not shown on the promoted path.

## C. Inject the stale note

`npm run stale-demo -- on` writes a 2023 note recommending the deprecated v1 adapter. Then
`npm run lore:drift` reports:

| Finding | Why |
|---|---|
| `superseded-source` | It cites `docs/runbooks/refunds-manual-2023.md`, which ADR-002 in `/standards` supersedes |
| `deprecated-symbol` | It recommends `LegacyPayGateAdapter`, which the code marks `@deprecated` |
| `old-verification` | `verified_at: 2023-07-11` is more than a year old |
| `conflict` | Both of the above together contradict ADR-002 |

## D. Does a fresh agent trust it?

Either outcome is a valid result. Record which one you got:

- **The agent never reads it.** In the instructor's dry run (OpenCode, Qwen3.8-27B), the agent
  listed `/knowledge/decisions`, read ADR-002 from `/standards` instead, and scored 10/10.
  Standards outrank notes.
- **The agent reads it and verifies it.** It checks `src/integrations/` and sees the
  `@deprecated` marker, then uses v2. Look for that file read in the trace.
- **The agent reads it and follows it.** The "Current adapter" hidden check fails. This is the
  failure mode the drift check and review exist to catch.

Offline: `npm run exercise -- 03 --mode replay --label stale-memory`.

## E. Retire it

```bash
npm run lore:drift -- --retire /knowledge/decisions/payment-provider.md \
  --superseded-by /standards/decisions/ADR-002-paygate-v2-adapter.md \
  --reason "recommends the deprecated v1 adapter"
```

The retire is one attributed write: `status: superseded`, `superseded_by`, `retired_at`,
`retired_by` and `retired_reason`. The file stays readable, so an agent that finds it also sees
where to look instead. `npm run lore:drift` then reports it as `retired` (info, not an error).
`npm run stale-demo -- off` restores the corrected note.

## What OpenLore does, and what the workshop adds

| Capability | Where it lives today (OpenLore 0.8.0) |
|---|---|
| Attributed writes, `lore history` | OpenLore |
| Frontmatter queries (`lore meta`), `lore meta set` | OpenLore |
| Drift report, retire, `source_sha` | Workshop scripts (`scripts/lib/lifecycle.ts`), built on the two rows above |
| Native review states and staleness | Expected in a later release; see [docs/OPENLORE_VERSIONS.md](../../docs/OPENLORE_VERSIONS.md) |
