# Task: propose an update to approved knowledge (Exercise 05)

The exact prompt for the update session. It runs in your Exercise 03 workspace, where refunds are
now implemented, as a **capture** identity: the agent can read `/standards` and `/knowledge` and can
only publish into the review inbox.

```prompt
Refunds are now implemented in this repository (src/refunds/). Compare the approved knowledge about refunds in /knowledge with the code as it is now. If a note is incomplete or out of date, publish a corrected version into the review inbox using the SAME file name as the approved note (for example /proposals/refund-workflow.md for /knowledge/runbooks/refund-workflow.md), so a reviewer can see exactly what changed. Keep every unchanged part of the note as it is, and set verified_at to today's date. If nothing needs to change, say so and publish nothing. Do not change any code.
```

A human reviewer then sees the proposal **as a diff against the approved note** and approves or
rejects it (`npm run lore:review`, or the Review tab in `npm run ui`).
