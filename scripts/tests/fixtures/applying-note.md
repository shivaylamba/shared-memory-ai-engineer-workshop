---
title: Use the PayGate v2 adapter for all provider calls
status: current
category: architecture
source: [src/integrations/index.ts, src/integrations/payment-provider.ts, src/integrations/paygate-v2-adapter.ts, src/integrations/legacy-paygate-adapter.ts, src/payments/reconciliation.ts, /standards/decisions/ADR-002-paygate-v2-adapter.md]
verified_at: 2026-12-04
tags: [paygate, provider, adapter, adr-002]
---
# Use the PayGate v2 adapter for all provider calls

## Decision
New code obtains the payment provider with `createPaymentProvider(gateway)` from
`src/integrations/index.ts`, which returns `PayGateV2Adapter` implementing the `PaymentProvider`
interface (`charge`, `refund`). `LegacyPayGateAdapter` (PayGate v1) is deprecated; its only
remaining user is read-only reconciliation in `src/payments/reconciliation.ts`. Do not use it for
new charges or refunds. Provider failures surface as `ProviderError` with a `retryable` flag;
services convert them to `PAYMENT_PROVIDER_ERROR` (ADR-004).

## Rationale
PayGate v1 takes rupees as floating-point numbers and has no idempotency support, so a blind retry
can duplicate a refund (see `docs/runbooks/refunds-manual-2023.md`). PayGate v2 takes integer paise
and supports idempotency keys, so retries are safe (ADR-002).

## Implementation guidance
- Get the provider via `createPaymentProvider(gateway)`; never instantiate `PayGateV2Adapter` or
  `LegacyPayGateAdapter` directly in new code.
- The provider is wired in `src/app.ts` and passed to services through constructor injection
  (`PaymentServiceDeps.provider`, and `RefundServiceDeps` will need the same).
- Refund calls need the order's `chargeId` (set when the order is paid) and forward the client's
  idempotency key: `provider.refund({ chargeId, amount, reference, idempotencyKey })`.
- Convert provider failures with `providerFailure(error, orderId)` from
  `src/payments/payment-service.ts` (or an equivalent) so they become
  `PAYMENT_PROVIDER_ERROR` with `details.providerCode`.
- Tests: `tests/payments.test.ts` asserts charges go through `api: 'v2'` with `amount_paise`.

## Source
- `src/integrations/index.ts` — `createPaymentProvider`
- `src/integrations/payment-provider.ts` — `PaymentProvider`, `ProviderError`, `isRetryableProviderError`
- `src/integrations/paygate-v2-adapter.ts` — current adapter
- `src/integrations/legacy-paygate-adapter.ts` — deprecated v1 adapter
- `src/payments/reconciliation.ts` — only remaining v1 user
- `/standards/decisions/ADR-002-paygate-v2-adapter.md`
