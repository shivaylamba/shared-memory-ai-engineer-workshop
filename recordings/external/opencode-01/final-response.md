All 14 tests pass (3 refund tests that previously failed now succeed).

## What I changed

**`src/refunds/refund-service.ts`** — Implemented `RefundService.refund(input)`:
- Added `provider: PaymentProvider` to `RefundServiceDeps` (resolving the TODO)
- Validates the amount with `parsePositivePaise` (ADR-001: integer paise)
- Wraps the whole operation in `IdempotencyStore.run` with scope `refund:<orderId>` and a fingerprint of `{orderId, amount}` (ADR-003)
- Throws `ORDER_NOT_REFUNDABLE` (409) if the order is not `paid`/`partially_refunded`
- Throws `REFUND_EXCEEDS_REFUNDABLE` (422) if the amount exceeds `refundableAmountOf(order)`
- Calls `provider.refund` via `withRetry` (3 attempts, retryable-only) with the same idempotency key, mapping failures through a new `refundProviderFailure` helper to `PAYMENT_PROVIDER_ERROR` (502) / `INTERNAL_ERROR` (500) (ADR-004)
- Updates the order's `refundedAmount` and status (`partially_refunded` or `refunded` when fully refunded) and records a `refund` transaction in the ledger (ADR-005)

**`src/refunds/refund-routes.ts`** — Registered `POST /api/orders/:orderId/refund`, mirroring the payment route: `requireJsonObject` + `parseIdempotencyKey`, returns 201 with `{ refund, order }`.

**`src/app.ts`** — Passed the shared `provider` into `RefundService` (one line).

**`src/refunds/README.md`** — Updated to reflect the implementation (removed "not implemented yet").

## Files I relied on

- `src/payments/payment-service.ts` — the reference implementation of ShopFlow's payment conventions (ADR-001…005)
- `src/payments/payment-routes.ts` — route registration pattern
- `src/integrations/payment-provider.ts` — `PaymentProvider.refund`, `ProviderError`, `isRetryableProviderError`
- `src/integrations/paygate-v2-adapter.ts` — how the v2 adapter maps to the gateway
- `src/integrations/mock-paygate.ts` — gateway refund semantics (amount validation, charge lookup)
- `src/orders/order.ts` — `refundableAmountOf`, `toOrderView`, `OrderStatus`
- `src/orders/order-repository.ts` — `get`/`save`
- `src/payments/transaction-ledger.ts` — `record` with `type: 'refund'`
- `src/utils/{money,idempotency,retry,errors,router}.ts` — shared helpers
- `src/middleware/{json-body,error-handler}.ts` — body parsing and error envelope
- `tests/refunds.test.ts` + `tests/helpers.ts` — acceptance criteria
- `docs/runbooks/payment-incidents.md` — retry/idempotency behaviour
- `README.md` — project layout and conventions
