# Exercises

| # | Exercise | Time | Kind |
|---|---|---|---|
| 01 | [The Amnesiac Agent](01-amnesiac-agent/README.md) | 15 min | Agent session, no memory |
| 02 | [Teach an Agent to Remember](02-capture-knowledge/README.md) | 15 min | Agent session that proposes notes; you review |
| 03 | [Share Knowledge Across Agents](03-share-knowledge/README.md) | 15 min | Fresh agent session with read access to the notes |
| 04 | [Keep Memory Honest](04-memory-lifecycle/README.md) | 25 min | Guided: retrieval, provenance, stale knowledge |
| 05 | [Who Can Remember What](05-access-and-review/README.md) | 30 min | Guided: doc sets, private notes, reviewing updates |
| 06 | [Does Memory Actually Help?](06-evaluate-memory/README.md) | 30 min | Compare measured runs |

Start any exercise with `npm run exercise -- NN`. On the OpenCode path, Exercises 01–03 also run
with `npm run opencode -- NN`.

`shared/` holds the prompt fragments every participation path uses, so OpenCode, the harness,
Claude Code, Codex, Antigravity and replay all see the same words.
