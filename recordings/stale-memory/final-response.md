All 14 tests pass. Here's a summary of what I implemented.

## What I changed

**`src/refunds/refund-service.ts`** — Implemented `RefundService.refund`, mirroring the `PaymentService.pay` reference conventions:
- Added `provider: PaymentProvider` to `RefundServiceDeps` (resolving the workshop TODO).
- Wrapped the whole operation in `IdempotencyStore.run` scoped to `refund:<orderId>`, with a stable fingerprint over `{ orderId, amount }` (ADR-003) — replays return the stored result; a different request reusing the key fails with `IDEMPOTENCY_KEY_REUSED`.
- Fetched the order via `orders.get` (404 `ORDER_NOT_FOUND` if missing), rejected non-refundable states with `ORDER_NOT_REFUNDABLE` (409), and validated the amount against `refundableAmountOf(order)` with `REFUND_EXCEEDS_REFUNDABLE` (422).
- Called `provider.refund` through `withRetry` (3 attempts, `isRetryableProviderError`), always forwarding the same idempotency key; provider failures are normalised via a new `refundProviderFailure` helper to `PAYMENT_PROVIDER_ERROR` / `INTERNAL_ERROR` so nothing is recorded and the key is released.
- On success: incremented `refundedAmount`, set status to `refunded` (full) or `partially_refunded`, updated `updatedAt` from the injected clock, saved via `OrderRepository.save`, recorded a `refund` entry in the append-only `TransactionLedger`, and returned `{ refund, order: toOrderView(order) }`.

**`src/refunds/refund-routes.ts`** — Registered `POST /api/orders/:orderId/refund`: `requireJsonObject` → `parsePositivePaise(body.amount)` (rejects non-integers with `VALIDATION_FAILED`) → `parseIdempotencyKey` → service → `{ status: 201, body: result }`.

**`src/app.ts`** — Passed `provider` into the `RefundService` construction.

## Files / documents I relied on
- Source: `src/payments/payment-service.ts` (reference pattern), `src/orders/order.ts`, `src/orders/order-repository.ts`, `src/payments/transaction-ledger.ts`, `src/utils/{idempotency,money,errors,retry,router}.ts`, `src/middleware/json-body.ts`, `src/integrations/{payment-provider,paygate-v2-adapter,mock-paygate}.ts`, `tests/refunds.test.ts`, `tests/helpers.ts`, `fixtures/orders.ts`.
- Knowledge: `refund-accounting-and-order-lifecycle.md`, `idempotent-state-changing-operations.md`, `service-route-wiring-conventions.md` (I verified each against the source; I deliberately ignored the stale 2023 `payment-provider.md` decision pointing at legacy v1, consistent with the "v2 provider only" standard).

Note: I tried to update `src/refunds/README.md` but the write tool only permits `.ts` files, so it still says "not implemented."
