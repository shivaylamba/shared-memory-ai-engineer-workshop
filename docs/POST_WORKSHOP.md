# After the workshop

Ideas to take further. None of these are needed during the 3.5 hours.

## 1. Repeated-run benchmark

One pair of runs is a demonstration. Model outputs vary, so to say anything about an effect, repeat
each condition. Headless OpenCode runs are controlled, so they pair up in Experiment A:

```bash
for i in 1 2 3 4 5; do npm run opencode -- 01 --headless; npm run opencode -- 03 --headless; done
```

The harness works the same way (`npm run exercise -- 01 --mode harness`, then `03`). Compare
distributions, not single values: median and spread of input tokens, files read and checks passed.
Keep the model, budgets and snapshot fixed. Report the capture cost separately and spread it over
the number of sessions that reuse the notes. Do not claim net savings from one session.

Try the other models too (`OPENCODE_MODEL=moonshotai/Kimi-K3`, `zai-org/GLM-5.4`,
`deepseek-ai/DeepSeek-V4.1-Flash-1017`). Does shared memory help a smaller model more than a larger one?

## 2. Access-control experiments

`npm run lore:start` generates `.workshop/openlore/lore.json`; its source is `buildLoreJson()` in
`scripts/lib/openlore.ts`. Things to try:

- A second private team doc set (for example `/teams/platform`) with its own engineer and agent
  identities. Check with `npm run lore:access` that neither team can see the other's notes.
- A per-agent restriction: a reader that cannot see `/knowledge/runbooks`
- OpenLore folder rules (`size/kilobytes`, `okf`) to reject oversized or malformed notes at write
  time (see OpenLore `docs/concepts/folder-rules.md`)

## 3. Stale-knowledge drills

- `npm run stale-demo -- on`, then run Exercise 03 several times
  (`npm run opencode -- 03 --headless --label stale-memory`). How often does the agent read the
  stale note, and how often does it follow it?
- Change a file that an approved note cites, then run `npm run lore:drift`. The `changed-source`
  warning comes from the `source_sha` recorded at review.
- Decide on a review rule for your team: who re-verifies a note when the drift check flags it?

## 4. Other agents

- Connect the same OpenLore server to Claude Code, Codex or Cursor and run Exercise 03 with each.
  `npm run evaluate -- --portability` shows who produced and who consumed each note.
- Import an existing Claude Code project memory into OpenLore with OpenLore's `lore` client
  (`lore agent import claude`, OpenLore 0.8.0).

## 5. Hosted OpenLore for a team

For a team, follow OpenLore's [production checklist](https://openlore.sh/docs/): HTTPS, a pinned
image on a persistent volume, passkeys or OAuth instead of minted tokens, and no anonymous access.
Within one company, one instance with several doc sets is usually enough; separate companies need
separate instances. What OpenLore 0.8.0 provides and what this workshop adds on top is in
[OPENLORE_VERSIONS.md](OPENLORE_VERSIONS.md).
