---
title: Money is integer paise end to end
status: current
category: architecture
source: [src/utils/money.ts, src/orders/order.ts, src/integrations/payment-provider.ts, /standards/decisions/ADR-001-integer-paise.md]
verified_at: 2026-12-04
tags: [money, paise, validation, adr-001]
---
# Money is integer paise end to end

## Decision
Every monetary amount in ShopFlow is an integer number of paise (1 INR = 100 paise), typed as
`Paise` in `src/utils/money.ts`. This holds in the domain model (`Order.amount`,
`Order.refundedAmount`), in API requests and responses, and in calls to the payment provider.
Client-supplied amounts are validated with `parsePositivePaise()`, which rejects fractions, zero,
negatives and non-numbers with `VALIDATION_FAILED`. Conversion to rupees is only allowed for
display (`formatInr`) and for reading legacy v1 reports (`paiseToRupees`, deprecated).

## Rationale
Floating-point rupee arithmetic produced off-by-one-paisa errors in partial refunds and settlement
reports (ADR-001). Integer paise is exact and matches the PayGate v2 API, which takes
`amount_paise`.

## Implementation guidance
- Type amounts as `Paise` (`import type { Paise } from '../utils/money.ts'`).
- Validate client input with `parsePositivePaise(value, field)`; it throws `VALIDATION_FAILED`
  with a `field` detail.
- Never convert to rupees in domain code. `paiseToRupees` is for legacy v1 report reading only.
- The PayGate v2 adapter (`src/integrations/paygate-v2-adapter.ts`) sends `amount_paise` directly;
  the mock gateway asserts integer paise and rejects non-integers with `INVALID_AMOUNT`.
- Tests: `tests/utils.test.ts` covers `parsePositivePaise` and `formatInr`;
  `tests/orders.test.ts` asserts order views are in paise.

## Source
- `src/utils/money.ts` — `Paise`, `parsePositivePaise`, `formatInr`, `paiseToRupees`
- `src/orders/order.ts` — `Order.amount`, `Order.refundedAmount` in paise
- `src/integrations/payment-provider.ts` — `ChargeRequest.amount`, `RefundRequest.amount` in paise
- `src/integrations/paygate-v2-adapter.ts` — sends `amount_paise`
- `/standards/decisions/ADR-001-integer-paise.md`
