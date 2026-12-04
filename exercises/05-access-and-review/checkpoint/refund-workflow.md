---
title: Refund workflow and accounting
status: current
category: runbooks
source: [/standards/decisions/ADR-005-refund-accounting.md, /standards/architecture/api.md, src/orders/order.ts, src/refunds/refund-service.ts, src/refunds/refund-routes.ts]
verified_at: 2026-12-09
tags: [refunds, accounting, api, orders]
---
# Refund workflow and accounting

## Decision
`POST /api/orders/:orderId/refund` with `{ amount, idempotencyKey }` refunds part or all of a paid
order and returns `201 { refund, order }` (contract in `/standards/architecture/api.md`).

## Rationale
Support needs partial and multi-step refunds without ever refunding more than was charged.

## Implementation guidance
- Only `paid` or `partially_refunded` orders can be refunded; `pending` → `ORDER_NOT_REFUNDABLE`.
- Reject amounts above `refundableAmountOf(order)` (`amount - refundedAmount`) with
  `REFUND_EXCEEDS_REFUNDABLE` before calling the provider.
- On success: add to `refundedAmount`, set status `refunded` when nothing remains, else
  `partially_refunded`, record a `refund` entry in `TransactionLedger`, return `toOrderView(order)`.
- On provider failure change nothing.
- Implemented in `RefundService.refund()` (`src/refunds/refund-service.ts`); the route is
  registered in `src/refunds/refund-routes.ts` and the provider is wired in `src/app.ts`.
- Pass the client's `idempotencyKey` through to `provider.refund()` so a retried request does not
  refund twice.

## Source
- `/standards/decisions/ADR-005-refund-accounting.md`
- `/standards/architecture/api.md`
- `src/orders/order.ts`
- `src/refunds/refund-service.ts`
- `src/refunds/refund-routes.ts`
