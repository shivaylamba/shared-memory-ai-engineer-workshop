All 14 tests pass. I implemented the refund operation following the existing conventions (mirroring `PaymentService`, which is the reference example of ShopFlow's payment patterns).

## What I changed

**`src/refunds/refund-service.ts`** — implemented `RefundService.refund(input)`:
- Added `provider: PaymentProvider` to `RefundServiceDeps` (resolving the TODO note).
- Wrapped the whole operation in `IdempotencyStore.run` scoped to `refund:<orderId>`, with a fingerprint over `{orderId, amount}` (ADR-003) — so replays return the stored result and a key reused with a different amount fails with `IDEMPOTENCY_KEY_REUSED`.
- Validation: `orders.get` throws `ORDER_NOT_FOUND` for unknown orders; `parsePositivePaise` rejects non-integer/zero/negative amounts with `VALIDATION_FAILED` (ADR-001); unpaid orders throw `ORDER_NOT_REFUNDABLE`; amounts above the remaining balance throw `REFUND_EXCEEDS_REFUNDABLE` (ADR-005).
- Called `provider.refund` (v2, paise, idempotency key forwarded) via `withRetry` (3 attempts, retryable errors only), mapping failures to `PAYMENT_PROVIDER_ERROR`/`INTERNAL_ERROR` (ADR-004), with a `providerFailure` helper mirroring the payments one.
- On success: updated the order's `refundedAmount` and status (`refunded` when fully refunded, else `partially_refunded`), recorded a `refund` transaction in the ledger, and returned `{ refund, order }` with the order as an `OrderView`.

**`src/refunds/refund-routes.ts`** — registered `POST /api/orders/:orderId/refund`: parses the JSON body, validates the idempotency key, calls the service, returns `201` with the result.

**`src/app.ts`** — passed `provider` into `new RefundService(...)`.

I attempted to update `src/refunds/README.md` (drift rule: package READMEs stay in sync with the code), but the workspace only permits writing `.ts` files, so it still says "not implemented yet" — worth updating manually.

## Files I relied on
- `src/payments/payment-service.ts` (conventions reference), `src/integrations/payment-provider.ts`, `src/integrations/paygate-v2-adapter.ts`, `src/integrations/mock-paygate.ts`
- `src/orders/order.ts`, `src/orders/order-repository.ts` (refundable amount, status transitions)
- `src/utils/idempotency.ts`, `src/utils/money.ts`, `src/utils/errors.ts`, `src/utils/retry.ts`, `src/middleware/json-body.ts`
- `tests/refunds.test.ts`, `tests/helpers.ts`, `fixtures/orders.ts`
- `docs/runbooks/payment-incidents.md`, `docs/README.md`
