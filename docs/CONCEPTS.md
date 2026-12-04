# Concepts: what agents remember, and where it should live

This is the 1:45–2:05 concept block as a readable explainer. It sets up the vocabulary for the
exercises. Commands are in [WORKSHOP.md](../WORKSHOP.md); the instructor's notes are in
[INSTRUCTOR_GUIDE.md](INSTRUCTOR_GUIDE.md).

## Three kinds of agent context

A coding agent works from three kinds of context. They have different lifetimes and owners.

| Kind | Example | Lifetime | Owner |
|---|---|---|---|
| **Conversation history** | The messages, tool calls and file reads of this session | Ends with the session (or when it is compacted) | Nobody; it disappears |
| **Agent instructions** | `AGENTS.md`, `CLAUDE.md`, editor rules files | As long as the file exists in the repo | The repo's maintainers |
| **Durable project knowledge** | Architecture decisions, standards, what the team has learned and checked | Months or years | The team or company |

Exercise 01 shows the gap. Two fresh sessions on the same task each read about the same 50 to 60
files, because nothing the first one learned survives into the second. A larger context window
lets each session read more. It does not let the next session start from what the last one learned.

Agent instructions help, but they are written for one repository and one tool. Durable project
knowledge needs something else: a place outside any single conversation, with owners, access
rules, review and history.

## AGENTS.md vs OpenLore

They are not competitors. Most teams that use OpenLore still keep an `AGENTS.md`.

| | AGENTS.md (and similar files) | OpenLore |
|---|---|---|
| Where it lives | Inside one Git repository | Outside the repo; one server can serve many repos |
| Scope | That repository | Several repositories, teams and tools |
| Who can read it | Anyone with the repo | Anyone with a token for the right doc set, including people who never use Git (design, product, support) |
| Access control | Repository permissions, all or nothing | Per doc set and per identity: read-only, publish-only, read-write |
| Who wrote what | Git commits (who committed, not which agent) | Every write attributed to an identity, including each agent (`lore history`) |
| Review | Pull requests | Agents publish into a review inbox; a person promotes notes (in this workshop) |
| Good for | How to build, test and work in this repo | Architecture, standards, decisions and reviewed learnings shared across repos |
| Changes with the code | Yes, in the same commit | No; it changes more slowly |

In short: AGENTS.md assumes one Git repository. OpenLore sits outside the repo, can be referenced
from several repos, shares standards between them, and lets people without Git read it.

## "Laravel for your company brain"

The OpenLore team describes it as "Laravel for your company brain". The analogy is about
batteries-included frameworks.

Laravel does not invent HTTP or SQL. It packages the parts every web app needs (routing, auth,
database migrations, queues) with sensible defaults, so each team does not rebuild them.

OpenLore does the same for company knowledge. The parts it packages are:

| Battery | What it means here | Where you see it |
|---|---|---|
| **Doc sets** | Separate areas of knowledge with their own access rules | `/standards`, `/knowledge`, `/proposals`, `/teams/payments` |
| **Identities** | Each person and each agent has its own name and short-lived token | `opencode-reader`, `opencode-capture`, `maintainer`, `payments-dev` |
| **Review** | Agents propose; people decide what becomes shared | The inbox and `npm run lore:review` (Exercises 02 and 05) |
| **History** | Every write is attributed and kept | `npm run lore:history -- <path>` (Exercise 04) |
| **Standard interfaces** | Agents reach it over MCP; people through a dashboard; files are Markdown | OpenCode, Claude Code, Codex and the harness all use the same server |

The point of the analogy is the defaults. You can build all of this yourself on top of a vector
store and a Git repository. Most teams should not have to.

## When you do not need it

If you are one developer working in one repository, with no outside collaborators, you may not need
a shared knowledge server. A good `AGENTS.md` and well-kept READMEs are often enough. That is a fine
answer.

Shared knowledge starts to pay off when at least one of these is true:

- several agents or tools work on the same codebase
- several repositories share the same standards
- people outside Git (design, product, support) need the same knowledge
- you need to control who can read or write which knowledge
- you need to know who wrote something and who approved it

## Doc sets and the ownership rule

A doc set is a folder with its own access rules. In this workshop, one OpenLore server has four:

| Doc set | Contents | Who can read | Who can write |
|---|---|---|---|
| `/standards` | Architecture overview, API contracts, ADR-001 to ADR-005, engineering standards | Every identity | `maintainer` |
| `/knowledge` | Reviewed notes that agents and people learned | Every identity | `maintainer` |
| `/proposals` | The review inbox | `maintainer` and capture identities (inbox only) | Capture identities can only `publish` |
| `/teams/payments` | The payments team's private engineering notes | `payments-dev`, `opencode-payments` | `payments-dev` |

The policy is generated in `scripts/lib/openlore.ts` (`buildLoreJson`) and written to
`.workshop/openlore/lore.json`. `npm run lore:access` shows the result as an identity × action
matrix, where every cell is a real request.

**The ownership rule: decide by who owns the knowledge.**

- Within one company: one OpenLore instance with several doc sets.
- Across companies (for example, an agency and its clients): separate instances.

Privacy inside an instance is a doc-set grant, not a role hierarchy. In Exercise 05 the
`maintainer` can approve knowledge but cannot read the payments team's notes.

## The drift rule

**A document lives next to whatever it must change with.**

| Kind of document | Changes when | Lives in |
|---|---|---|
| Package READMEs | The code in that package changes | The repository |
| Runbooks | Operations change | The repository |
| Architecture, API contracts, ADRs, engineering standards | The architecture group decides; they apply across services | OpenLore `/standards` |
| What engineers and agents learn while working | Someone learns something worth keeping | OpenLore `/knowledge`, after review |

If a document must change in the same commit as the code, keep it in the repo. If it changes more
slowly and applies to more than one repo, put it in shared knowledge. Copies of standards in each
repo drift apart.

How ShopFlow, the workshop app, follows the rule:

- In the repo: `core-app/README.md`, a README in each package under `core-app/src/` (orders,
  payments, refunds, integrations, utils, middleware), `core-app/docs/runbooks/`, and
  `core-app/docs/README.md`, which explains the rule.
- In OpenLore `/standards`: `architecture/overview.md`, `architecture/api.md`,
  `decisions/ADR-001` to `ADR-005`, and `engineering/typescript-on-node.md`. The seed files are in
  `openlore/seed-knowledge/standards/`.

## Keeping knowledge honest (drift and staleness)

Notes go stale when the code or the standards change. In this workshop the drift check
(`npm run lore:drift`, Exercise 04) flags a note when:

- a cited source no longer exists, or a `/standards` decision supersedes it
- the sources changed since review (`source_sha`, a fingerprint taken at review time)
- it recommends a symbol the code marks `@deprecated`
- its `verified_at` is more than a year old
- two current notes cover the same topic, or a note contradicts a standard

Retiring a note is one attributed write (`status: superseded`, `superseded_by`). The note stays
readable, so an agent that finds it also sees where to look instead.

The drift check and retire are workshop code built on OpenLore primitives, not native OpenLore
features. See [OPENLORE_VERSIONS.md](OPENLORE_VERSIONS.md).

**What about files referenced from Git?** OpenLore's Git data sources can pull a repository's
commits, so knowledge can still reference files after they change. Tagging commits to individual
files is not in the current release.

## Provenance: who wrote this, and can I trust it?

Three things together make knowledge traceable:

1. **Short-lived tokens per identity.** Each agent gets its own identity and a token that expires
   (12 hours in this workshop). A reader token cannot write, whatever the identity's grants.
2. **Attributed writes.** Every write records the identity that made it. `lore history` shows that
   `opencode-capture` wrote a note into the inbox and `maintainer` moved it into `/knowledge`.
   Git history alone shows who committed, not which agent or person wrote each change.
3. **Git data sources.** Knowledge can reference repository content that OpenLore pulls from Git.

Notes in this workshop also carry `proposed_by`, `reviewed_by`, `reviewed_at` and `source_sha`
in their frontmatter.

## Review before memories enter the shared base

Agents should not write directly into the knowledge every other agent relies on. In this workshop:

1. A capture agent publishes into `/proposals/inbox`. It has no write access to `/knowledge`.
2. A person reviews each proposal: `npm run lore:review`. Updates to existing notes show as a diff.
3. The maintainer approves (the note moves into `/knowledge`) or rejects it.

A refused write looks like this:

```text
read-only filesystem: grants (ro) do not permit write
```

The refusal comes from OpenLore's grants, not from the agent choosing to behave.

## Migrating from other memory tools

- There is no direct migration path from Mem0 or Letta today.
- You can import Claude memory into OpenLore. The workshop does not demonstrate this.
- Notes are Markdown files with YAML frontmatter, so anything you can export as text can be
  rewritten as notes and published for review. That is manual work, not a migration tool.

## Personal memory tools, compared fairly

Mem0, Letta and Supermemory are best known for personal and assistant memory: an assistant that
remembers its user across conversations. Credit their strengths: retrieval quality, and hosted APIs
that are quick to add to an app. This workshop has not tested them, so check their current
documentation before comparing features in detail.

The difference OpenLore emphasises is shared, governed knowledge for a team:

- provenance: short-lived per-agent tokens and attributed writes
- security: doc-set grants per identity
- review: a person approves before a memory enters the shared base

These are different jobs. A team can use a personal-memory tool inside one assistant and a shared
knowledge base for the project. Pick by the problem: "my assistant should remember me" is personal
memory; "every agent on this codebase should know our decisions" is shared project knowledge.
