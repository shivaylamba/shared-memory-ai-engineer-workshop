The README can't be modified by the tool (only `.ts` files), so I'll leave it as-is.

## Summary

Implemented the refund operation following the existing payment conventions (ADR-001…005) and the knowledge-base decision "Refund accounting and order lifecycle":

**`src/refunds/refund-service.ts`**
- Added `provider: PaymentProvider` to `RefundServiceDeps` (resolving the TODO) and imported `AppError`, `fingerprintOf`, `parsePositivePaise`, `withRetry`, `isRetryableProviderError`, `refundableAmountOf`, `toOrderView`.
- `RefundService.refund` now:
  1. Validates `amount` with `parsePositivePaise` (400 `VALIDATION_FAILED` for non-integer/zero/negative).
  2. Wraps the whole operation in `idempotency.run(scope: "refund:<orderId>", key, fingerprintOf({orderId, amount}), …)` — replays return the stored result; same key with a different amount → 409 `IDEMPOTENCY_KEY_REUSED`.
  3. Loads the order (404 `ORDER_NOT_FOUND` via `orders.get`), checks `refundableAmountOf(order) > 0` (409 `ORDER_NOT_REFUNDABLE`) and `amount ≤ refundable` (422 `REFUND_EXCEEDS_REFUNDABLE`).
  4. Calls `provider.refund({ chargeId, amount, reference, idempotencyKey })` through `withRetry` (3 attempts, retryable provider errors only), mapping failures to 502 `PAYMENT_PROVIDER_ERROR` via a `refundProviderFailure` helper (mirrors `providerFailure`).
  5. On success: increments `refundedAmount`, sets status to `refunded` (full) or `partially_refunded`, updates `updatedAt` via the injected clock, saves through `OrderRepository.save`, and records a `refund` transaction in the ledger.
  6. Returns `{ refund: { id: <ledger txn id>, orderId, amount, status: 'succeeded', providerRefundId, idempotencyKey, createdAt }, order: toOrderView(saved) }`.

**`src/refunds/refund-routes.ts`**
- Registered `POST /api/orders/:orderId/refund`: `requireJsonObject` body, `parseIdempotencyKey`, delegates to the service, responds 201 with the result.

**`src/app.ts`**
- Wired the shared `provider` into `new RefundService({ orders, provider, idempotency, ledger, clock })`.

## Files/documents relied on
- `src/payments/payment-service.ts`, `src/payments/payment-routes.ts` (reference conventions), `src/integrations/payment-provider.ts`, `src/integrations/paygate-v2-adapter.ts`, `src/integrations/mock-paygate.ts`, `src/orders/order.ts`, `src/orders/order-repository.ts`, `src/payments/transaction-ledger.ts`, `src/utils/{errors,idempotency,money,retry,router}.ts`, `src/middleware/json-body.ts`, `tests/refunds.test.ts`, `tests/helpers.ts`, `fixtures/orders.ts`
- Knowledge base: `/knowledge/decisions/refund-accounting-and-order-lifecycle.md`, `/standards/architecture/api.md` (endpoint contract)

**Tests:** 14 passed, 0 failed.
