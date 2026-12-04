# Solution 05: Who Can Remember What

```bash
npm run solution -- 05
```

## A. Access matrix

`npm run lore:access` makes a real request for every cell:

| Identity | read /standards | read /knowledge | see inbox | read team notes | write team notes | write /knowledge | publish proposal |
|---|---|---|---|---|---|---|---|
| opencode-reader | yes | yes | no | no | no | no | no |
| opencode-capture | yes | yes | yes | no | no | no | yes |
| opencode-payments | yes | yes | no | yes | no | no | no |
| payments-dev | yes | yes | no | yes | yes | no | no |
| maintainer | yes | yes | yes | no | no | yes | yes |

The maintainer cannot read the payments team's notes. Team privacy is a doc-set grant, not a role
hierarchy.

## B. Private notes

- `payments-dev` reads `/teams/payments/paygate-v1-shutdown.md`.
- `opencode-reader` gets `/teams: No such file or directory`. The doc set does not exist for that
  identity, so its name does not leak either.
- `npm run opencode -- notes --identity opencode-payments` asks an agent about PayGate v1 with
  access to the private notes; `--identity opencode-reader` asks the same question without it.
  Only the first answer can mention the shutdown date. Neither agent can publish.

## C. Agents propose, people approve

`npm run opencode -- 05 --headless` asks a capture agent to compare the approved refund notes with
the implemented code. In the dry run it proposed updates to two notes under the same file names.
`npm run lore:review -- --list` marks them `update`, and `--show <name>` prints the diff against the
approved note:

```diff
@@ -45,3 +45,4 @@
 - src/orders/order.ts (`refundableAmountOf`, `OrderStatus`, `refundedAmount`)
 - src/payments/transaction-ledger.ts (`record`, `TransactionType`)
-- src/refunds/refund-service.ts (planned service)
+- src/refunds/refund-service.ts (implemented service)
+- tests/refunds.test.ts (acceptance tests)
```

Approve the change that is right; reject the one that only rewords. Nothing reaches `/knowledge`
without a person.

## D. Refused writes

```text
openlore (opencode-capture)$ echo hacked > /knowledge/...
redirect: ...: read-only filesystem: grants (ro) do not permit write on ...
```

`lore history` on the note shows only attributed writes: the capture agent's write to the inbox and
the maintainer's move and review write.
