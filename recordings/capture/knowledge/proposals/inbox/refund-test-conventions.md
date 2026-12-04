---
title: Refund test conventions
status: current
category: runbooks
source: [tests/helpers.ts, tests/refunds.test.ts, tests/payments.test.ts, fixtures/orders.ts, src/integrations/mock-paygate.ts]
verified_at: 2026-12-09
tags: [refunds, testing, mock-paygate, fixtures]
---
# Refund test conventions

## Decision
Applies the service/route wiring conventions (tests drive the public API through `createApp`). Refund tests use the shared helpers and the `MockPayGate` to assert money movement.

## Rationale
No standard or existing note describes how to test refunds. The repo already fixes the conventions: `tests/helpers.ts` provides `createTestApp`, `post`, `get` and a `payOrder` helper; `fixtures/orders.ts` seeds `pending` orders (`ord_1001` = 50000 paise, `ord_1002` = 120000 paise) that must be paid before they can be refunded. `tests/refunds.test.ts` and `tests/payments.test.ts` show the exact assertion patterns.

## Implementation guidance
- Seed a `pending` order, then `await payOrder(app, 'ord_1001')` to make it refundable; assert the refund via `post(app, '/api/orders/ord_1001/refund', { amount, idempotencyKey })`.
- Assert the 201 body shape `{ refund, order }` and the resulting `order.status` / `order.refundedAmount` / `order.refundableAmount`.
- Inspect provider calls with `app.gateway.callsTo('createRefund')` (check `payload.amount_paise`, `payload.charge_id`, `payload.idempotency_key`).
- Inject failures with `app.gateway.failNext('createRefund', { code, retryable })` — retryable to prove same-key retries, non-retryable to prove `502 PAYMENT_PROVIDER_ERROR` and that nothing is recorded.
- Use a distinct `idempotencyKey` per test (e.g. `refund-request-001`); run with `node --test "tests/**/*.test.ts"`.

## Source
- tests/helpers.ts (createTestApp, payOrder, post, get)
- tests/refunds.test.ts, tests/payments.test.ts (assertion patterns)
- fixtures/orders.ts (seeded pending orders)
- src/integrations/mock-paygate.ts (failNext, callsTo, createRefund)
