---
title: Use the v2 payment provider only
status: current
category: architecture
source: [src/integrations/index.ts, src/integrations/payment-provider.ts, src/integrations/paygate-v2-adapter.ts, src/integrations/legacy-paygate-adapter.ts, src/integrations/mock-paygate.ts, src/app.ts]
verified_at: 2026-12-09
tags: [paygate, provider, adapter, deprecation]
proposed_by: harness-capture
reviewed_by: maintainer
reviewed_at: 2026-12-04
source_sha: a3d1e1b5524c
---
# Use the v2 payment provider only

## Decision
All new charge and refund flows must go through the `PaymentProvider` interface (`src/integrations/payment-provider.ts`) obtained from `createPaymentProvider(gateway)` (`src/integrations/index.ts`), which returns the `PayGateV2Adapter`. The `LegacyPayGateAdapter` (PayGate v1, rupee floats, no idempotency) is deprecated and must not be used for new money movement.

## Rationale
PayGate v1 has no idempotency support, so a blind retry can refund or charge twice (see `docs/runbooks/refunds-manual-2023.md`). The v2 API takes integer paise and an idempotency key, which is what makes safe retries possible.

## Implementation guidance
- Obtain the provider once in `src/app.ts` via `createPaymentProvider(gateway)` and pass it to services; never construct `PayGateV2Adapter` or `LegacyPayGateAdapter` directly in new code.
- Call `provider.charge({ amount, reference, idempotencyKey })` and `provider.refund({ chargeId, amount, reference, idempotencyKey })`; amounts are paise.
- The v2 refund call needs the order's `chargeId` (set on the order when it was paid).
- `LegacyPayGateAdapter` is kept only for read-only historical reconciliation in `src/payments/reconciliation.ts`.
- Tests may use `MockPayGate.failNext(operation, { code, retryable })` to inject failures and inspect `app.gateway.callsTo('createRefund')` / `callsTo('createCharge')`.

## Source
- src/integrations/index.ts, src/integrations/payment-provider.ts
- src/integrations/paygate-v2-adapter.ts, src/integrations/legacy-paygate-adapter.ts, src/integrations/mock-paygate.ts
- src/app.ts, src/payments/reconciliation.ts
- docs/runbooks/refunds-manual-2023.md
