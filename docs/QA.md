# Q&A: backup answers

Answers to questions that are likely to come up. Each has a one-line answer, a longer answer, and
where the workshop shows it. Background: [CONCEPTS.md](CONCEPTS.md). Slides:
[SLIDES.md](SLIDES.md#backup-slides).

Answer from what the workshop measured or demonstrated. If you do not know, say so and offer to
follow up.

## Concepts

### How is this different from AGENTS.md?

**Short:** AGENTS.md lives in one repo; OpenLore sits outside the repo and is shared across repos,
tools and people.

**Longer:** AGENTS.md assumes one Git repository and is great for "how to build and test this
repo". OpenLore sits outside any single repository. It can be referenced from several repos,
shares standards between them, and lets people who never open Git (design, business, requirements)
read and reference the same knowledge. It adds per-identity access, attributed writes and review.
Most teams keep both.

**Shown in:** concept block (the AGENTS.md vs OpenLore table); Exercise 03 (a fresh agent reads
`/standards` and `/knowledge`, with no AGENTS.md in the workspace).

### Do I need this as a solo developer?

**Short:** Maybe not, and that is fine.

**Longer:** One developer, one repository, no outside collaborators: a good AGENTS.md and
well-kept READMEs are often enough. Shared knowledge pays off with several agents or tools,
several repos sharing standards, people outside Git, access control, or a need to know who wrote
and approved what.

**Shown in:** concept block ("When you do not need it").

### One instance with doc sets, or separate instances?

**Short:** Decide by ownership: one company, one instance with several doc sets; different
companies, separate instances.

**Longer:** Doc sets give each area its own grants inside one instance. In the workshop,
`/teams/payments` is invisible even to the `maintainer`. When the owners are different
organisations (an agency and its clients, for example), use separate instances so nothing depends
on a grant being right.

**Shown in:** Exercise 05 step A (`npm run lore:access`) and step B (private notes).

### What goes in OpenLore, and what stays in the repo?

**Short:** The drift rule: a document lives next to whatever it must change with.

**Longer:** Docs that change with the code, such as package READMEs and runbooks, stay in the repo
and change in the same commit. Slower-changing docs that apply across repos, such as architecture,
API contracts, ADRs and engineering standards, go in OpenLore `/standards`. Reviewed learnings go
in `/knowledge`.

**Shown in:** concept block (drift rule); `core-app/docs/README.md`; the `/standards` doc set in
every exercise.

## Memory lifecycle and provenance

### What happens when a referenced file changes?

**Short:** Git data sources keep references working; in this workshop a drift check flags notes
whose sources changed.

**Longer:** OpenLore's Git data sources pull a repository's commits, so knowledge can still
reference files after they change. Tagging commits to individual files is not in the current
release. In the workshop, each note records `source_sha`, a fingerprint of its sources at review
time. `npm run lore:drift` reports `changed-source` when the fingerprint no longer matches, and
`missing-source` when a cited file is gone.

**Shown in:** Exercise 04 steps B and C.

### How is staleness detected?

**Short:** The workshop's drift check compares each note with the code and the standards.

**Longer:** `npm run lore:drift` flags a note when a cited source is missing or superseded by a
`/standards` decision, when sources changed since review (`source_sha`), when it recommends a symbol
the code marks `@deprecated`, when `verified_at` is more than a year old, or when it conflicts with
another note or a standard. This is workshop code (`scripts/lib/lifecycle.ts`) on top of OpenLore
0.8.0, which has no native staleness. Retiring a note is one attributed write.

**Shown in:** Exercise 04 steps C and E.

### How do you know who wrote a memory?

**Short:** Short-lived per-agent tokens plus attributed writes.

**Longer:** Each agent has its own identity and a token that expires (12 hours here). Every write
records the identity that made it, and `lore history` shows the chain: `opencode-capture` wrote the
note into the inbox, `maintainer` moved it into `/knowledge`. Git history alone shows who committed,
not which agent or person wrote each change.

**Shown in:** Exercise 04 step B (`npm run lore:history -- <note>`); Exercise 05 step D.

### Can an agent write bad knowledge straight into the shared base?

**Short:** Not in this setup. Agents can only publish into a review inbox.

**Longer:** Capture identities have `publish` access to `/proposals` and read-only access to
`/knowledge`. A person reviews each proposal (`npm run lore:review`) and approves or rejects it.
Updates to existing notes show as a diff. A direct write is refused by OpenLore's grants:
"read-only filesystem: grants (ro) do not permit write".

**Shown in:** Exercise 02 (review), Exercise 05 steps C and D.

### What if the agent ignores the knowledge?

**Short:** Then you see it in the metrics, and that is a valid result.

**Longer:** Exercise 06 reports how many knowledge documents each run read. In the instructor's
dry run the shared-memory run read 6 documents and 25 files, against 0 and 57 for the baseline.
If an agent reads nothing from OpenLore, check the trace (`npm run inspect -- latest`): was the
MCP server connected, did the prompt mention it, did the model try? Some models use tools less
eagerly than others. Do not present a run where memory was not used as a memory result.

**Shown in:** Exercise 03 (trace), Exercise 04 step A (`npm run lore:activity`), Exercise 06.

### What about prompt injection through stored knowledge?

**Short:** Treat knowledge as data, review it before it is shared, and keep it attributed.

**Longer:** A note can contain instructions, just like any file an agent reads. The controls here
are review before notes enter `/knowledge`, least-privilege identities (readers cannot write), and
history to trace where a note came from. Agents should still verify claims against the code.

**Shown in:** Exercise 04 step D (a stale note; the agent read ADR-002 instead).

## Security

### How secure are the tokens?

**Short:** Per identity, short-lived, least-privilege, and never written to the workspace.

**Longer:** The workshop mints a token per identity with a 12-hour lifetime (4 hours for pairing
tokens). Reader tokens cannot write, whatever the identity's grants. OpenCode's `opencode.json`
only references `{env:OPENLORE_TOKEN}`; the token is passed in the environment. Requests without a
token are refused. Caveats: OpenLore 0.8.0 listens on all interfaces, and the pairing demo uses
plain HTTP on the local network, so use a network you trust.

**Shown in:** Exercise 05 (`npm run lore:access`, refused writes); `npm run lore:token -- --identity <name>`.

## Models and cost

### Which model and why?

**Short:** Qwen/Qwen3.8-27B on Nebius Token Factory: fastest in our test and correct. Kimi-K3 is
the stronger alternate.

**Longer:** The instructor's dry run (4 December 2026, OpenCode 1.19.6, Exercise 01 baseline, one
run each) gave:

| Model | Time | Input tokens | Requests | Hidden checks |
|---|---|---|---|---|
| Qwen/Qwen3.8-27B | 30.8 s | 741,047 | 23 | 10/10 |
| moonshotai/Kimi-K3 | 87.2 s | 734,197 | 26 | 10/10 |
| deepseek-ai/DeepSeek-V4.1-Flash-1017 | 254.4 s | 782,334 | 20 | 10/10 |
| zai-org/GLM-5.4 (earlier run, unrestricted shell) | 405.8 s | 1,190,128 | 25 | 10/10 |

One run per model is not a benchmark. Switch with `OPENCODE_MODEL`. Details:
[PROVIDERS.md](PROVIDERS.md).

**Shown in:** setup block; Exercise 06 (the model is recorded with every run).

### What does it cost in tokens?

**Short:** In the dry run, shared memory cut input tokens by 25% on one task, but capturing the
knowledge cost more than that.

**Longer:** Baseline 741,047 input tokens; shared memory 556,509. Every model request resends the
conversation, so input tokens add up quickly. The capture run cost 763,064 input tokens, about four
times the saving. It pays back only when many sessions and agents reuse the notes. Add the time
people spend reviewing.

**Shown in:** Exercise 06 (`npm run evaluate`).

### Local or hosted models?

**Short:** The primary path is hosted open-weight models; local models work through the harness but
were not tested live.

**Longer:** OpenCode in this workshop uses Nebius Token Factory. `NEBIUS_BASE_URL` can point at
another OpenAI-compatible endpoint that serves the same model IDs. The harness also supports
`ollama` and `openai-compatible` providers, configuration-tested only. The refund task needs
reliable multi-step tool calling; small local models may struggle. Open-weight models mean you can
choose where they run.

**Shown in:** setup block; [PROVIDERS.md](PROVIDERS.md).

## Agents and tools

### Does it work with Claude Code, Codex or Cursor?

**Short:** Anything that speaks MCP over Streamable HTTP with a bearer header can connect.

**Longer:** `npm run exercise -- NN --mode external --agent claude-code|codex|antigravity|generic`
prepares a workspace with that agent's MCP config, and `npm run collect -- NN` grades it. Claude
Code completed Exercise 03 live (10/10) reading notes another agent wrote. Codex config is generated
from its documentation; a live end-to-end run is still pending. Cursor has not been tested in this
workshop; use the generic MCP config (`--agent generic`) and Cursor's own MCP settings.

**Shown in:** setup block (alternate paths); [DEMO_SCRIPT.md](DEMO_SCRIPT.md).

### Why not just a vector database and RAG?

**Short:** Retrieval is one part. Shared knowledge also needs owners, access rules, review and
history.

**Longer:** In this workshop retrieval is plain files: agents list, grep and read Markdown through
MCP. The harder problems were who may write, who approved a note, which team can see it, and when a
note went stale. Those are what the exercises cover.

**Shown in:** Exercises 04 and 05.

## Other tools

### I already use Mem0 or Letta. Can I switch?

**Short:** There is no direct migration path today. You can import Claude memory.

**Longer:** Notes are Markdown with YAML frontmatter, so exported text can be rewritten as notes and
published for review, but that is manual. Do not promise more.

**Shown in:** not demonstrated.

### How does it compare to Mem0 or Supermemory?

**Short:** Different jobs: they are known for personal and assistant memory; OpenLore emphasises
provenance and security for shared team knowledge.

**Longer:** Credit their strengths: retrieval quality and hosted APIs that are quick to add to an
app. The difference OpenLore emphasises is short-lived per-agent tokens, attributed writes, and
user approval before memories enter the shared base. This workshop has not tested those tools, so
do not make claims about their features.

**Shown in:** concept block; Exercise 05.

### What is coming next in OpenLore?

**Short:** This workshop covers released versions only.

**Longer:** The workshop pins OpenLore 0.8.0. Review and lifecycle features in the exercises are
workshop code; [OPENLORE_VERSIONS.md](OPENLORE_VERSIONS.md) explains what changes if a newer release
is used. For anything else, point people to OpenLore's public releases.

**Shown in:** not demonstrated.
