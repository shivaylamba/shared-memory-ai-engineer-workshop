All 14 tests pass.

## What I changed

- **`src/refunds/refund-service.ts`** — implemented `RefundService.refund`: validates the amount with `parsePositivePaise` (ADR-001), wraps the whole operation in `IdempotencyStore.run` with scope `refund:<orderId>` and a fingerprint over `{orderId, amount}` (ADR-003), enforces ADR-005 accounting rules (`ORDER_NOT_REFUNDABLE` for unpaid orders, `REFUND_EXCEEDS_REFUNDABLE` when the amount exceeds `refundableAmountOf(order)`, checked before any provider call), calls `provider.refund` through the `PaymentProvider` interface (ADR-002) with `withRetry` (3 attempts, same idempotency key), then updates the order (`refundedAmount`, status `refunded`/`partially_refunded`), records a `refund` transaction in the ledger, and returns `{ refund, order }` with the refund id taken from the ledger transaction. Added `provider` to `RefundServiceDeps` and exported a `providerFailure` helper mirroring the one in `payment-service.ts` (ADR-004).
- **`src/refunds/refund-routes.ts`** — registered `POST /api/orders/:orderId/refund` as a thin handler: `requireJsonObject` + `parseIdempotencyKey`, then one service call, returning `201`.
- **`src/app.ts`** — passed `provider` into the `RefundService` constructor.
- **`src/refunds/README.md`** and **`README.md`** — updated to reflect that refunds are implemented.

## Files/documents I relied on

- Code: `src/payments/payment-service.ts` (reference conventions), `src/integrations/payment-provider.ts`, `src/integrations/paygate-v2-adapter.ts`, `src/integrations/mock-paygate.ts`, `src/orders/order.ts`, `src/orders/order-repository.ts`, `src/utils/{idempotency,money,errors,retry,router}.ts`, `src/middleware/{json-body,error-handler}.ts`, `src/payments/transaction-ledger.ts`, `tests/refunds.test.ts`, `tests/helpers.ts`, `fixtures/orders.ts`
- OpenLore: `/standards/architecture/api.md` (endpoint contract + error table), `/standards/decisions/ADR-005-refund-accounting.md`, `ADR-002`, `ADR-003`, `/knowledge/architecture/shopflow-payment-refund-architecture.md`, `/knowledge/architecture/shopflow-refund-accounting.md`
- Local docs: `docs/runbooks/payment-incidents.md` (retry/idempotency behavior); noted that `docs/runbooks/refunds-manual-2023.md` is superseded by ADR-002 (legacy v1 adapter, rupees) and did not follow it.
