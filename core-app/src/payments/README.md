# payments

Charging orders and recording money movements.

| File | What it holds |
|---|---|
| `payment-service.ts` | `PaymentService.pay(...)` and `providerFailure(error, orderId)` |
| `payment-routes.ts` | `POST /api/orders/:orderId/pay` |
| `transaction-ledger.ts` | `TransactionLedger`: append-only record of charges and refunds |
| `reconciliation.ts` | Read-only reconciliation of historical PayGate v1 settlements |

Tests: `tests/payments.test.ts`.
