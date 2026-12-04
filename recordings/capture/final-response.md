I investigated the payment/refund architecture and published six concise knowledge notes to the review inbox. Here's a summary:

## What I found

The repo implements charging end to end (`PaymentService.pay` is the reference implementation) while refunds are a deliberate workshop stub: `RefundService.refund` and `registerRefundRoutes` are TODOs, and `RefundServiceDeps` is missing the provider. The architecture group's standards live in `/standards` (OpenLore) — I did not copy them, only linked to them where the code references them.

## Notes published (all to `/proposals/inbox/`)

1. **integer-paise-money** (architecture) — all money is integer paise; validate with `parsePositivePaise`; rupee conversion only at the legacy reconciliation boundary.
2. **payment-provider-v2-only** (architecture) — use `createPaymentProvider()` → `PayGateV2Adapter`; `LegacyPayGateAdapter` is deprecated; v2 refunds need the order's `chargeId`; `MockPayGate.failNext`/`callsTo` for tests.
3. **idempotent-state-changing-operations** (architecture) — `IdempotencyStore.run` + `fingerprintOf` + `parseIdempotencyKey`; retries via `withRetry` must reuse the same key; failed keys are released.
4. **apperror-catalogue-and-envelope** (architecture) — throw `AppError` with catalogue codes; full code→status table including the reserved refund codes `ORDER_NOT_REFUNDABLE` (409) and `REFUND_EXCEEDS_REFUNDABLE` (422); `providerFailure` mapping.
5. **refund-accounting-and-order-lifecycle** (decisions) — status flow, `refundableAmountOf`, ledger recording, and the `Refund`/`RefundResult` shapes already defined in the stub.
6. **service-route-wiring-conventions** (architecture) — DI wiring in `createApp`, `register*Routes` pattern, body validation helpers, the type-stripping rules, and how to run tests.

Each note follows the required template (Decision / Rationale / Implementation guidance / Source) with only verified paths in `source`. I did not implement the refund endpoint or modify any code.

## Files I relied on

- `src/payments/payment-service.ts`, `src/payments/payment-routes.ts`, `src/payments/transaction-ledger.ts`, `src/payments/reconciliation.ts`, `src/payments/README.md`
- `src/refunds/refund-service.ts`, `src/refunds/refund-routes.ts`, `src/refunds/README.md`
- `src/orders/order.ts`, `src/orders/order-repository.ts`, `src/orders/order-routes.ts`
- `src/utils/idempotency.ts`, `src/utils/money.ts`, `src/utils/errors.ts`, `src/utils/retry.ts`, `src/utils/router.ts`
- `src/integrations/index.ts`, `src/integrations/payment-provider.ts`, `src/integrations/paygate-v2-adapter.ts`, `src/integrations/legacy-paygate-adapter.ts`, `src/integrations/mock-paygate.ts`
- `src/app.ts`, `src/middleware/error-handler.ts`, `src/middleware/json-body.ts`
- `tests/refunds.test.ts`, `tests/payments.test.ts`, `tests/orders.test.ts`, `tests/utils.test.ts`, `tests/helpers.ts`
- `fixtures/orders.ts`, `docs/runbooks/payment-incidents.md`, `docs/runbooks/refunds-manual-2023.md`, `docs/README.md`, `README.md`
