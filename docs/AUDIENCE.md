# Knowing the room

Three small things that help tailor the session to the people in it: a few show-of-hands questions
at the start, an optional "who am I" note, and a reminder about the feedback form at the end.
None of this is required to run the workshop.

## Show-of-hands questions

**When:** in the first two minutes of the 1:30 block, before the memory-loss demo.

**How:** ask naturally, one question at a time, and keep it quick. Give the options out loud so
people only raise a hand. Do not ask anyone to say their company. Count roughly; "about a third"
is enough.

1. "How big is the team you work in? Just you… two to ten… ten to fifty… more than fifty?"
2. "What do you mostly use coding agents for? Writing features… reviews and tests… migrations or
   refactors… docs and onboarding… something else?"
3. "Anyone working in a regulated industry: finance, health, government?"
4. Optional: "Which agent do you use most days? OpenCode… Claude Code… Codex… Cursor… something else?"

**How to use the answers:**

| If most of the room… | Then |
|---|---|
| works alone or in small teams | Spend a little longer on "When you don't need it" in the concept block |
| works in large teams | Spend longer on doc sets and the ownership rule |
| is in a regulated industry | Give Exercise 05 (access, review, refused writes, history) its full 30 minutes |
| uses agents for reviews and tests | Point to the hidden checks and the evaluation in Exercise 06 |
| uses another agent daily | Mention the external-agent path (`--mode external`) during setup |

**Notes table** (copy into your own notes on the day):

| Question | Rough count | Notes |
|---|---|---|
| Team size | | |
| Main use case | | |
| Regulated industry | | |
| Daily agent (optional) | | |

Keep only aggregate counts. Do not record names.

## Optional: "who am I" doc

A short note each attendee writes as their first OpenLore write: their role, company (optional)
and the kind of project they work on. It doubles as a setup smoke test: if the write works, the
attendee's token, MCP connection and server are working.

It is only useful on a **shared server you can see**, for example during the optional
shared-server demo when attendees have joined with `npm run lore:pair -- join …`. On each
attendee's own local server, nobody else sees the note, so skip it.

**Tell attendees before they write it** (say this out loud, or put it on a slide):

> This note is optional. It goes onto a shared server that the instructor can read, and we use it
> only to tailor today's session. Write only what you are happy to share. You can leave out your
> company, or write "prefer not to say". We delete the shared server's notes after the workshop.

How an attendee writes it (it lands in the review inbox; it is never promoted to `/knowledge`):

```bash
npm run lore -- --as opencode-capture "printf 'role: Backend engineer\nproject: payments API\n' | publish /proposals/whoami-<your-first-name>.md"
```

On a paired server, `opencode-capture` maps to the shared `partner-capture` identity, which can
only publish into the inbox.

How the instructor reads them:

```bash
npm run lore:review -- --list                 # whoami-* notes show as "invalid": they have no frontmatter; that is expected
npm run lore:review -- --show whoami-<name>
npm run lore:review -- --reject whoami-<name> # removes it from the inbox when you are done
```

Never approve these notes. Remove them after the session.

## Feedback-form reminder

**When:** at the start of the 4:45 wrap-up, before Q&A, so people do not leave first. Show it on the
last slide too.

**What to say:**

> Before questions: AI Engineer sends a short feedback form after each session. Please fill it in.
> It takes a couple of minutes, and it is the main way we find out what to change for the next run
> of this workshop. Thank you.
