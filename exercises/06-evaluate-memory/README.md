# Exercise 06: Does Memory Actually Help?

⏱ **30 minutes** · [Task](task.md) · [Solution](../../solutions/06-evaluate-memory/README.md) · Back to the [workshop overview](../../README.md)

## 🎯 What you'll learn

How to evaluate an agent-memory setup honestly: correctness first, then context and exploration,
with the upfront cost and the limits of one run in view.

## 🧠 The problem

"Memory makes agents better" is a hypothesis. You have a session without memory (Exercise 01) and a
fresh session with memory (Exercise 03) on the same task. Measure them.

## 📋 Steps

1. Compare the latest baseline (01) and shared-memory (03) runs:

   ```bash
   npm run exercise -- 06                  # same as: npm run evaluate
   npm run exercise -- 06 --mode replay    # compare the recorded runs instead
   ```

   To pick specific runs: `npm run inspect -- --list`, then
   `npm run evaluate -- --baseline <run-id> --shared <run-id>`.

2. Check the pair is **controlled** before you read any number. Experiment A counts a pair as
   controlled only when both runs used the same interface (OpenCode or the harness), provider,
   model, starting snapshot, task prompt, budgets and agent version. An OpenCode run is controlled
   only when the workshop prompt was the session's only message. `npm run collect` tells you which
   it was.

   No controlled pair? Make one in about two minutes:

   ```bash
   npm run opencode -- 01 --headless
   npm run opencode -- 03 --headless
   npm run exercise -- 06
   ```

3. Read the report (also saved to `runs/evaluations/*.md`):
   - **Correctness:** hidden checks (of 10), regression tests, the five architectural constraints
   - **Context:** input and output tokens summed over requests, the largest single request, model requests
   - **Exploration:** files read, bytes read, searches, tool calls
   - **Knowledge:** documents read, bytes retrieved
   - **Upfront cost:** the capture run from Exercise 02

4. Portability: who produced the knowledge, and which fresh sessions (any agent or model) used it:

   ```bash
   npm run evaluate -- --portability
   ```

5. *(Optional)* The stale-memory run from Exercise 04, step D:

   ```bash
   npm run evaluate -- --label stale-memory
   ```

## 👀 What to look for

- Both runs passing every check is a valid outcome. Then the question is cost and exploration.
- If shared memory did worse, find out why: a misleading note, an unused note, or the model?
- "unavailable" means the value was not reported. It is never estimated.
- One pair of runs is a demonstration, not a benchmark.

The instructor's dry run (OpenCode 1.19.6, Qwen3.8-27B, one run per condition) for reference:

| Metric | Baseline (01) | Shared memory (03) |
|---|---|---|
| Hidden checks | 10/10 | 10/10 |
| File reads | 57 | 25 (−56%) |
| Input tokens (sum) | 741,047 | 556,509 (−25%) |
| Model requests | 23 | 20 |
| Knowledge documents read | 0 | 6 |
| Elapsed | 30.8 s | 24.2 s |

The capture run cost 763,064 input tokens, more than the saving on one session. It pays back only
if many sessions reuse the notes.

The replay pair (workshop harness, same model) tells a different story: shared memory read fewer
files but used **more** input tokens, because two long notes were resent with every later request.
Both results are real. That is why one pair is not a benchmark.

## ✅ You're done when

- [ ] You can state what changed using measured values only
- [ ] You know whether the pair was controlled, and live or replay
- [ ] You can name the upfront cost and one risk (stale or misleading knowledge)

## 🆘 Stuck?

- **"Need one baseline run and one shared-memory run":** `npm run checkpoint -- 01` and `npm run checkpoint -- 03` add recorded runs
- **"NOT a controlled comparison":** expected when you mix agents or models, or chatted with OpenCode during the run. Use `--portability` for that story, or make a headless pair (step 2).
- **Want more than one pair?** See [docs/POST_WORKSHOP.md](../../docs/POST_WORKSHOP.md) for a repeated-run benchmark.
