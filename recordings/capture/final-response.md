All three notes published to the review inbox. Here's a summary.

## What I did

I investigated ShopFlow's payment/refund architecture by reading the standards (`/standards/...`), the existing shared knowledge notes, and the source/tests to verify the current state. The refund endpoint is a scaffold: `RefundService.refund` and `registerRefundRoutes` are TODOs, and the tests in `tests/refunds.test.ts` fail until it's implemented.

I deliberately did **not** restate the six standards that already have matching notes (ADR-001 paise, ADR-002 v2 provider, ADR-003 idempotency, ADR-004 errors, ADR-005 refund accounting, plus the service/route wiring conventions). Instead I captured three repo-specific gaps that no standard or existing note covers:

1. **Refund flow wiring (provider dependency)** — `RefundServiceDeps` is missing the `provider` field (the explicit TODO) and `createApp` builds `RefundService` without one, so refunds can't reach PayGate yet. Names the concrete files/lines to change and the `PaymentService` pattern to mirror.
2. **Refund idempotency scope & fingerprint** — the concrete ADR-003 application for refunds: scope `refund:<orderId>` and a `fingerprintOf({ orderId, amount })` that must include `amount` (the API contract's `IDEMPOTENCY_KEY_REUSED` on "different amount" depends on it).
3. **Refund test conventions** — how to drive refund tests: `payOrder` helper, seeded `pending` fixtures, `callsTo('createRefund')` assertions, and `failNext('createRefund', …)` for retry/decline cases.

Each note names the standard it applies, links it in `source`, and stays within the decision/rationale/implementation-guidance/source format.

## Documents I relied on
- Standards: `overview.md`, `api.md`, `ADR-001`–`ADR-005`, decisions `README.md`
- Existing notes: all six `/knowledge/...` notes (to avoid duplication)
- Source: `src/refunds/*`, `src/payments/*`, `src/orders/*`, `src/integrations/*`, `src/utils/*`, `src/app.ts`, `src/middleware/*`, `fixtures/orders.ts`
- Tests: `tests/helpers.ts`, `tests/refunds.test.ts`, `tests/payments.test.ts`
- Runbooks: `docs/runbooks/payment-incidents.md`, `docs/runbooks/refunds-manual-2023.md`
