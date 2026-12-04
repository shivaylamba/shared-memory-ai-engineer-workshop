# PayGate v1 shutdown: working notes

_Private to the payments team. Not reviewed._

- PayGate's account manager confirmed v1 refunds stop working on 2027-03-31.
- Reconciliation (`src/payments/reconciliation.ts`) still reads v1 settlements; plan to move it to
  the v2 settlement export before the shutdown.
- Do not mention the vendor's discount offer outside the team: the contract is under negotiation.
