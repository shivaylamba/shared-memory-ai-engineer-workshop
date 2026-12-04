---
title: Money is integer paise end to end
status: current
category: architecture
source: [src/utils/money.ts, src/orders/order.ts, src/integrations/paygate-v2-adapter.ts, src/integrations/mock-paygate.ts, src/payments/reconciliation.ts, tests/utils.test.ts]
verified_at: 2026-12-09
tags: [money, paise, inr, validation]
proposed_by: harness-capture
reviewed_by: maintainer
reviewed_at: 2026-12-04
source_sha: 9c7e3a7c14df
---
# Money is integer paise end to end

## Decision
Every monetary amount in ShopFlow is an integer number of paise (`Paise` in `src/utils/money.ts`, 1 INR = 100 paise). No floating-point rupees may appear in domain code, API payloads or provider calls. Client-supplied amounts are validated with `parsePositivePaise(value, field)`, which throws `VALIDATION_FAILED` for non-numbers, fractions, zero and negatives.

## Rationale
Integer paise avoids floating-point rounding errors in charge/refund accounting and matches the PayGate v2 API, which takes `amount_paise`. The PayGate v1 API used rupee floats and is the reason legacy reconciliation code exists; it is deprecated and must not be extended.

## Implementation guidance
- Type amounts as `Paise` (a `number` alias) and use `parsePositivePaise` at the route boundary; `isPaise` for internal checks.
- Order amounts, `refundedAmount` and `refundableAmount` are paise (`src/orders/order.ts`); `refundableAmountOf(order)` computes the remaining refundable paise.
- Provider requests use paise directly (`RefundRequest.amount`, `ChargeRequest.amount`); the v2 adapter maps them to `amount_paise`.
- Use `formatInr` only for display. `paiseToRupees` is `@deprecated` and may only be used when reading legacy v1 reports (see `src/payments/reconciliation.ts`, the single sanctioned boundary conversion).
- Tests: `tests/utils.test.ts` pins the paise validation rules; `tests/payments.test.ts` asserts `amount_paise` on gateway calls.

## Source
- src/utils/money.ts
- src/orders/order.ts
- src/integrations/payment-provider.ts, src/integrations/paygate-v2-adapter.ts, src/integrations/mock-paygate.ts
- src/payments/reconciliation.ts
- tests/utils.test.ts, tests/payments.test.ts
