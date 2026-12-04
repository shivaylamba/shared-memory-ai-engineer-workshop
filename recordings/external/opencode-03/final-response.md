All 14 tests pass. The refund operation is implemented.

## What I changed

**`src/refunds/refund-service.ts`** — implemented `RefundService.refund`, mirroring the `PaymentService.pay` reference:
- Added `provider: PaymentProvider` to `RefundServiceDeps` (resolving the TODO).
- Wrapped the whole operation in `idempotency.run` with scope `refund:<orderId>` and a fingerprint over `{ orderId, amount }` (ADR-003), so a replay returns the stored result and the same key with a different amount fails with `IDEMPOTENCY_KEY_REUSED`.
- Guards: `ORDER_NOT_REFUNDABLE` (409) unless the order is `paid`/`partially_refunded`; `REFUND_EXCEEDS_REFUNDABLE` (422) when the amount exceeds `refundableAmountOf(order)`, both thrown **before** any provider call (ADR-005).
- Calls `provider.refund` via `withRetry` (3 attempts, retryable-only) forwarding the same idempotency key; failures map to `PAYMENT_PROVIDER_ERROR` (502) through the shared `providerFailure` helper and leave state unchanged.
- On success: updates `refundedAmount`, sets status to `refunded` (nothing left) or `partially_refunded`, saves the order, records a `refund` transaction in the ledger, and returns `{ refund, order }` with the refund `id` taken from the ledger transaction.

**`src/refunds/refund-routes.ts`** — registered `POST /api/orders/:orderId/refund` as a thin handler: `requireJsonObject` → `parsePositivePaise(body.amount)` → `parseIdempotencyKey(body.idempotencyKey)` → one service call → `201`.

**`src/app.ts`** — passed `provider` into the `RefundService` constructor.

## Files / documents I relied on
- Source: `src/payments/payment-service.ts` (reference pattern), `src/orders/order.ts` (`refundableAmountOf`, `toOrderView`), `src/utils/{idempotency,money,errors,retry,router}.ts`, `src/integrations/payment-provider.ts`, `src/payments/transaction-ledger.ts`, `src/middleware/{json-body,error-handler}.ts`, `tests/refunds.test.ts`, `tests/helpers.ts`.
- OpenLore: `/standards/architecture/api.md` (refund endpoint contract + error table), `/standards/decisions/ADR-005-refund-accounting.md`, and the `/knowledge/architecture/` notes on refund accounting, idempotent requests, and the standard error envelope.
