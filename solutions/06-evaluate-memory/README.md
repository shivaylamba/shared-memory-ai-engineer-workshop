# Solution 06: How to read the comparison

`npm run evaluate` prints measured values only. There is no "expected" result to copy. Read it in this order:

1. **Is the pair controlled?** Same interface (OpenCode or the harness), provider, model, snapshot,
   task prompt, budgets and agent version. An OpenCode run counts as controlled only when the
   workshop prompt was the session's only message. If not, say so and use the portability report instead.
2. **Correctness:** hidden checks (of 10), regression failures, constraints respected (of 5). A
   memory setup that makes runs cheaper but less correct is a regression.
3. **Context:** sum of input tokens across requests (each request resends the history), the largest
   single request, and the number of model requests.
4. **Exploration:** file reads, unique files, bytes read, searches.
5. **Knowledge:** notes read and bytes retrieved. Did the agent use the knowledge, or read everything anyway?
6. **Upfront cost:** the capture run's tokens plus your review time. Savings on one run rarely repay
   that; savings across many sessions and agents might.
7. **Uncertainty:** one pair of runs; model outputs vary. Run each condition several times before
   claiming an effect (see [docs/POST_WORKSHOP.md](../../docs/POST_WORKSHOP.md)).

Valid conclusions include "both correct; shared memory read fewer files", "no measurable difference",
and "shared memory was worse because note X was stale". All three are useful.

Stale-knowledge discussion (`npm run stale-demo -- on`): the stale note claims `status: current`
but has `verified_at: 2023-07-11` and cites a 2023 runbook. Mitigations: show provenance and freshness
in notes, tell agents to verify claims against code, review notes when the cited source changes, and
keep history (`lore history`) to see who changed what.

## Example: the instructor's dry run (4 December 2026)

OpenCode 1.19.6, `tokenfactory/Qwen/Qwen3.8-27B`, one run per condition. Your numbers will differ.

| Metric | Baseline (01) | Shared memory (03) |
|---|---|---|
| Hidden checks | 10/10 | 10/10 |
| File reads | 57 | 25 (-56%) |
| Input tokens (sum) | 741,047 | 556,509 (-25%) |
| Model requests | 23 | 20 |
| Knowledge documents read | 0 | 6 |
| Elapsed | 30.8 s | 24.2 s |

The capture run that produced the knowledge cost 763,064 input tokens, about four times the saving.
It pays back only if many sessions reuse the notes.
