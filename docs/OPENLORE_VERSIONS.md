# OpenLore versions: what is native, what the workshop adds

The workshop pins **OpenLore 0.8.0** (released 30 October 2026, Apache-2.0). OpenLore 0.8.0 has no
native review states and no staleness tracking. The workshop builds review (Exercises 02 and 05)
and the memory lifecycle (Exercise 04) on top of OpenLore's primitives.

A 0.10 release candidate with a native review system may be available before the Sydney session.
The exercises work on 0.8.0 either way. This page lists what would change if the release
candidate is used.

## Where the version is pinned

There is no `OPENLORE_VERSION` constant. The pin is the lock file
[`openlore/openlore.lock.json`](../openlore/openlore.lock.json): `version`, `tag`, `downloadBase`
and one entry per platform with its archive name and SHA-256. `scripts/lib/openlore.ts` reads it
into `LOCK`; the installer verifies each download against the checksum and refuses a binary whose
reported version is not `LOCK.version`.

Platforms in the lock file: darwin-arm64, darwin-x64, linux-x64, linux-arm64, win32-x64 (Windows on
ARM uses the x64 build). Installers: `npm run setup`, `npm run lore:install`,
`scripts/install-openlore.sh` (tested on Linux) and `scripts/install-openlore.ps1` (not yet tested
on real Windows).

## What runs on OpenLore 0.8.0 (native)

| Capability | Used for | Where in the workshop |
|---|---|---|
| MCP server over Streamable HTTP (`/mcp`), `lore_bash` restricted shell | Every agent's access to knowledge | All exercises; `npm run lore -- "<command>"` |
| Doc sets with grants (`ro`, `rw`, `publish`) and the `inbox` attribute | `/standards`, `/knowledge`, `/proposals`, `/teams/payments` | Policy in `lore.json`; Exercise 05 |
| Identities and roles in `lore.json`; unknown identities denied; no keyless access | Per-agent and per-person access | `buildLoreJson()` in `scripts/lib/openlore.ts` |
| `openlore token mint` with scope (`read`, `full`) and TTL | Short-lived tokens (12 h; 4 h for pairing) | `tokenFor()` in `scripts/lib/openlore.ts`; `npm run lore:token` |
| Attributed writes and `lore history` | Provenance | `npm run lore:history`; Exercises 04 and 05 |
| `lore meta`, `lore meta set` (frontmatter queries) | Listing notes with status and dates | Exercise 04 step B |
| `publish` | Agents propose into the inbox | Exercise 02; Exercise 05 step C |
| Event log | Which identity read or searched what | `npm run lore:activity`; knowledge metrics for external agents |
| Dashboard with passkey sign-in | The UI checkpoint | `npm run lore:ui` (registers the passkey through MCP) |

## What the workshop implements on top

| Feature | Implementation | Built from |
|---|---|---|
| Review: list, show as diff, approve, reject | `scripts/lib/review.ts` (`loadProposals`, `diffAgainstTarget`, `approveProposal`, `rejectProposal`); CLI `scripts/lore-review.ts` (`npm run lore:review`) | `mv` from the inbox into `/knowledge` as `maintainer`, then one write that adds `proposed_by`, `reviewed_by`, `reviewed_at`, `source_sha` |
| Dashboard review tab | `workshop-ui/server.ts` (`/api/knowledge/review`) and `workshop-ui/public/js/views/knowledge.js` (`npm run ui`) | The same functions in `review.ts` |
| Drift report | `driftReport()` in `scripts/lib/lifecycle.ts`; `npm run lore:drift` | Reads notes, `/standards` and the code; compares `source_sha` |
| Retire | `retireNote()` in `scripts/lib/lifecycle.ts`; `npm run lore:drift -- --retire … --superseded-by … --reason …` | One attributed write of frontmatter (`status: superseded`, `superseded_by`, `retired_at`, `retired_by`, `retired_reason`) |
| Access matrix | `scripts/lore-access.ts` (`npm run lore:access`) | A real request per cell |
| Stale-note demo | `scripts/stale-demo.ts` (`npm run stale-demo -- on`, `off`) | A maintainer write and a local backup |

## Swap points for a 0.10 release candidate with native review

If the release candidate is used, change these places. Everything else (agents, prompts, grader,
evaluation) is unaffected.

| Swap point | File | What to change |
|---|---|---|
| Version pin | `openlore/openlore.lock.json` | `version`, `tag`, `downloadBase`, and every platform's archive name and SHA-256 from the release's `checksums.txt` |
| Approve, reject, diff | `scripts/lib/review.ts` | Call the native review commands instead of `mv`/`rm`; keep `diffAgainstTarget` if the native system has no diff; keep writing `source_sha` at approval so the drift check still works |
| Review CLI | `scripts/lore-review.ts` | Flags can stay (`--list`, `--show`, `--approve`, `--reject`); only the calls into `review.ts` change |
| Dashboard review tab | `workshop-ui/server.ts`, `workshop-ui/public/js/views/knowledge.js` | Uses `review.ts`; change only if native review states should be shown |
| Drift and retire | `scripts/lib/lifecycle.ts` | Keeps working (it only reads notes and writes frontmatter). If the release has native staleness or retire, map `retireNote()` and the `retired` finding onto it |
| Policy | `buildLoreJson()` in `scripts/lib/openlore.ts` | Check doc-set grants, the `inbox` attribute and role names against the new schema; add any review roles the release requires |
| Server config | `openlore/config/openlore.yml.template` | Check for renamed or new settings |
| Docs | This page, [solutions/04](../solutions/04-memory-lifecycle/README.md), [solutions/05](../solutions/05-access-and-review/README.md) | Update "native" vs "workshop" rows and any changed output |

## How to test a swap

```bash
npm run lore:stop
npm run lore:install          # downloads and verifies the version in the lock file
npm run lore:start
npm run test:integration      # starts the real pinned binary
npm test
```

Then run Exercises 04 and 05 end to end from a clean state:

```bash
npm run checkpoint -- 02
npm run exercise -- 04        # follow every step, including stale-demo on/off and the retire
npm run exercise -- 05        # access matrix, private notes, a proposed update, approve and reject
npm run lore:review -- --list
npm run lore:drift
```

Compare the output with [solutions/04](../solutions/04-memory-lifecycle/README.md) and
[solutions/05](../solutions/05-access-and-review/README.md). Also check `npm run lore:ui` (the UI
checkpoint) and the review tab in `npm run ui`.

## Decision deadline

Decide which version to use by about **6 December 2026**. That leaves time to re-run the
integration tests, Exercises 04 and 05, the recordings (`npm run record`) and the offline replay
page (`npm run ui:static`) before 9 December. If the release candidate is not ready or not tested
by then, stay on 0.8.0.
