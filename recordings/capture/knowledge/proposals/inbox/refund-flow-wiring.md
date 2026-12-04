---
title: Refund flow wiring (provider dependency)
status: current
category: architecture
source: [src/refunds/refund-service.ts, src/app.ts, src/integrations/index.ts, src/integrations/payment-provider.ts, src/payments/payment-service.ts]
verified_at: 2026-12-09
tags: [refunds, wiring, provider, dependency-injection]
---
# Refund flow wiring (provider dependency)

## Decision
Applies ADR-002 (PayGate v2) and the service/route wiring conventions. `RefundService` must receive the same `PaymentProvider` instance that `PaymentService` uses, and `createApp` (`src/app.ts`) must pass it in.

## Rationale
The standards say refunds go through `PaymentProvider.refund()`, but the code today does not: `RefundServiceDeps` in `src/refunds/refund-service.ts` has a `// TODO(workshop): refunds also need access to the payment provider` and `createApp` builds `new RefundService({ orders, idempotency, ledger, clock })` with no `provider`. Until that dependency is added, refund code cannot reach PayGate. This is repo-specific wiring state, not covered by any standard.

## Implementation guidance
- Add `provider: PaymentProvider` to `RefundServiceDeps` (`src/refunds/refund-service.ts`) and to the `new RefundService({...})` call in `src/app.ts`, reusing the `provider` variable that `createApp` already creates via `createPaymentProvider(gateway)` — do not construct a second provider.
- Mirror `PaymentService` (`src/payments/payment-service.ts`) for the provider call: `await provider.refund({ chargeId: order.chargeId, amount, reference: order.id, idempotencyKey })`, wrapped in `withRetry` and mapped to `AppError` via `providerFailure(error, orderId)` on failure.
- The v2 refund call requires `order.chargeId`, which is only set once the order is paid; this is why refunds are gated on `paid`/`partially_refunded` status (ADR-005).

## Source
- src/refunds/refund-service.ts (TODO + RefundServiceDeps)
- src/app.ts (createApp wiring)
- src/integrations/index.ts (createPaymentProvider)
- src/integrations/payment-provider.ts (RefundRequest)
- src/payments/payment-service.ts (reference pattern)
