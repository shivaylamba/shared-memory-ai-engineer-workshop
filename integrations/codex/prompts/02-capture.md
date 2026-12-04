# Exercise 02: capture knowledge (OpenLore publish access)

Prepare a clean workspace first: `npm run exercise -- 02 --mode external --agent <agent>`.
Start a NEW session in that workspace and paste everything inside the block below.

```text
You are working in the ShopFlow repository, a small TypeScript order and payment backend.
Repository facts:
- TypeScript runs directly on Node.js through type stripping: use explicit `.ts` extensions in relative imports, `import type` for type-only imports, and only erasable syntax (no enums, namespaces or constructor parameter properties).
- Only change files under src/ and tests/.
- The test suite runs with: node --test "tests/**/*.test.ts"
When you finish, summarise what you changed and list the files or documents you relied on.

The knowledge base already holds the architecture group's standards and decision records under /standards (read-only). Do not restate them: a reviewer rejects notes that repeat a standard. Name the standard a note applies, link it in `source`, and capture only what the standard does not say: how to apply it in this repository (which functions, files, error codes and tests to use), and anything you found in the code that no standard covers.

Write each note in this format (one topic per note, at most about 60 lines):

---
title: <short title>
status: current
category: <architecture | decisions | runbooks>
source: [<repository paths or /standards documents that prove it, e.g. src/utils/idempotency.ts, /standards/decisions/ADR-003-idempotent-requests.md>]
verified_at: <today's date, YYYY-MM-DD>
tags: [<keywords>]
---
# <title>
## Decision
<one or two sentences: what this repository does, naming the standard it applies, e.g. "Applies ADR-001">
## Rationale
<why, in this repository; refer to the standard instead of repeating it>
## Implementation guidance
<how new code should follow it: which existing functions, files and error codes to use>
## Source
<bullet list of the files or ADRs that support this note>

Every `source` path must exist in the repository or in /standards. Never include credentials, conversation transcripts or speculative claims you did not verify in the code.

Use the "openlore" MCP server's lore_bash tool. It is a virtual filesystem, not your machine: read the standards with `ls -R /standards` and `cat /standards/<path>.md`. Publish each note by piping it into `publish`. The note lands in a review inbox, and a human maintainer decides what becomes shared knowledge:

cat <<'EOF_NOTE' | publish /proposals/<slug>.md
<the complete note>
EOF_NOTE

Always publish to /proposals/<slug>.md, never to /proposals/inbox/: OpenLore files the note into the inbox for you.

Investigate the existing application's payment and refund architecture. Identify reusable engineering constraints, current implementation conventions and relevant architectural decisions. Create concise Markdown knowledge documents containing the decision, rationale, implementation guidance and supporting source references. Do not copy the full conversation or create an implementation of the refund endpoint.
```
