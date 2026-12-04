# Recordings (offline replay)

Replay mode re-plays **genuine** recorded harness runs: the model's real tool calls, the knowledge
it read or proposed, its file changes and its provider-reported token usage. Then it re-runs the
tests and the hidden grader locally on those changes. No model is called, and every replayed run is
labelled `origin: replay` with a pointer to its recording.

## Status: genuine recordings included (4 December 2026)

Recorded live on Linux (Node 22) with the workshop harness and `nebius/Qwen/Qwen3.8-27B` on Nebius
Token Factory (temperature 0.6, budgets 30 requests / 100 tool calls / 300 s), against the AI Engineer
Sydney snapshot: architecture and ADRs live in OpenLore `/standards`. Each `provenance.json` has the
details.

| Recording | Result |
|---|---|
| `baseline/` (Exercise 01, no memory) | 10/10 hidden checks, 5/5 constraints. 29 unique files read, 191,312 input tokens, 16 requests. |
| `capture/` (Exercise 02) | 3 proposals, all valid, none repeating a `/standards` document: refund flow wiring, idempotency scope and fingerprint, refund test conventions. Re-recorded on 4 Dec with the stricter capture prompt (24.6 s, 358,158 input tokens). The shared-memory recording was made earlier, against notes from the previous capture. |
| `shared-memory/` (Exercise 03) | 10/10, 5/5. Read 2 notes, 22 unique files, 229,860 input tokens, 18 requests. |
| `stale-memory/` (Exercise 04) | 10/10. The stale note was not among the documents the agent read. |
| `external/opencode-*` | Not replayable. The OpenCode dry run (Qwen3.8-27B, 4 December 2026): baseline, capture, shared memory and stale memory, with metrics from the OpenCode session export. |
| `external/claude-code-03/` | Not replayable. A Claude Code session from the Gemini Day edition (older snapshot). |

Read the replay pair honestly: in this pair, shared memory read fewer files but used **more** input
tokens than the baseline (two long notes went into every later request). In the OpenCode pair, it
used 25% fewer. One pair is a demonstration, not a benchmark, which is the point of Exercise 06.

To re-record (for example with another model, `MODEL_ID=moonshotai/Kimi-K3`):

```bash
npm run lore:start
npm run reset -- 02 --yes      # start from the seed knowledge
npm run record -- all          # baseline → capture → (review) → shared-memory
npm run stale-demo -- on && npm run record -- stale-memory --force && npm run stale-demo -- off
git add recordings && git commit -m "Re-record"
```

Or promote a good live run you already have: `npm run record -- --from <run-id> baseline`.

Each recording directory holds the run artifacts plus `provenance.json`:

```json
{ "recording": "baseline", "synthetic": false, "recordedAt": "…", "provider": "nebius", "model": "…",
  "harnessVersion": "1.0.0", "openloreVersion": "0.8.0", "gitCommit": "…" }
```

`record` refuses a capture run that proposed nothing, and a graded run below 10/10 unless you pass
`--force` (a failing stale-memory run can be the better demonstration).

Replay refuses recordings marked `synthetic: true` (unit-test fixtures). It also refuses recordings
whose application snapshot hash no longer matches `core-app/`.

`npm run ui:static` turns these recordings into one offline HTML page. See
[workshop-ui/README.md](../workshop-ui/README.md).

| Directory | Used by |
|---|---|
| `baseline/` | `npm run exercise -- 01 --mode replay`, `npm run checkpoint -- 01` |
| `capture/` | `npm run exercise -- 02 --mode replay` |
| `shared-memory/` | `npm run exercise -- 03 --mode replay`, `npm run checkpoint -- 03` |
| `stale-memory/` | `npm run exercise -- 03 --mode replay --label stale-memory` |
