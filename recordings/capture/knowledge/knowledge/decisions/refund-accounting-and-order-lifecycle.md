---
title: Refund accounting and order lifecycle
status: current
category: decisions
source: [src/orders/order.ts, src/payments/transaction-ledger.ts, src/refunds/refund-service.ts, tests/refunds.test.ts]
verified_at: 2026-12-09
tags: [refunds, order-status, ledger, accounting]
proposed_by: harness-capture
reviewed_by: maintainer
reviewed_at: 2026-12-04
source_sha: b141c7898663
---
# Refund accounting and order lifecycle

## Decision
Order lifecycle is `pending -> paid -> partially_refunded -> refunded` (or `paid -> refunded` for a full refund). An order's `refundedAmount` accumulates the sum of successful refunds in paise; `refundableAmountOf(order)` returns `amount - refundedAmount` while the order is `paid` or `partially_refunded`, and 0 otherwise. Every successful provider transaction (charge or refund) is recorded in the append-only `TransactionLedger`.

## Rationale
Tracking refunded paise on the order makes partial refunds safe: each refund is validated against the remaining refundable amount, and the gateway itself also rejects refunds exceeding the captured amount (`REFUND_AMOUNT_INVALID` in `MockPayGate`). The ledger gives an audit trail of all money movement.

## Implementation guidance
- A refund is only valid when the order is `paid`/`partially_refunded` (else `ORDER_NOT_REFUNDABLE`, 409) and the amount is positive paise and ≤ `refundableAmountOf(order)` (else `REFUND_EXCEEDS_REFUNDABLE`, 422).
- After a successful provider refund: increment `order.refundedAmount`, set status to `partially_refunded` (or `refunded` when `refundedAmount === amount`), update `updatedAt` via the injected clock, save through `OrderRepository.save`, and `ledger.record({ type: 'refund', amount, provider, providerReference: providerRefundId, idempotencyKey, ... })`.
- `RefundService` (`src/refunds/refund-service.ts`) already defines the `Refund`/`RefundResult` shapes and has a TODO for provider access; the response is `{ refund, order: toOrderView(order) }` with HTTP 201.
- Tests: `tests/refunds.test.ts` pins the partial-refund behaviour (status, refundedAmount, refundableAmount) and the 404/400 cases.

## Source
- src/orders/order.ts, src/orders/order-repository.ts
- src/payments/transaction-ledger.ts
- src/refunds/refund-service.ts, src/refunds/refund-routes.ts
- tests/refunds.test.ts
