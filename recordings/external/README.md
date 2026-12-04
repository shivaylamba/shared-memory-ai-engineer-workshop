# External-agent runs (evidence, not replayable)

Runs collected with `npm run collect` (or `npm run opencode -- NN --headless`) from real external
agents. Correctness is graded the same way as every other run. For OpenCode, the model, token counts
and tool calls come from the OpenCode session export, and a run is "controlled" when the workshop prompt
was its only message. For other agents, token usage is unavailable and knowledge reads come from
OpenLore's own log.

- `opencode-01/`, `opencode-02/`, `opencode-03/`, `opencode-03-stale-memory/`: the instructor's dry run
  for AI Engineer Sydney, 4 December 2026. OpenCode 1.19.6 with `Qwen/Qwen3.8-27B` on Nebius Token
  Factory, current snapshot. Baseline 10/10 (57 file reads, 741,047 input tokens); capture proposed
  seven notes, all approved; shared memory 10/10 (25 file reads, 556,509 input tokens, six documents
  read); the stale-memory run listed the stale note's folder but read ADR-002 instead, and scored 10/10.

- `claude-code-03/`: Claude Code (Opus 5.5) in print mode, Exercise 03, 27 November 2026. A fresh
  workspace with read-only OpenLore access. It read four notes (three written by the Gemini
  harness in the `capture` recording, after review) and scored 10/10 on the hidden checks. Recorded on
  the Gemini Day snapshot, before architecture and ADRs moved to `/standards`.
