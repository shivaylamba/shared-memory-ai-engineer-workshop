---
title: AppError catalogue and standard error envelope
status: current
category: architecture
source: [src/utils/errors.ts, src/middleware/error-handler.ts, src/payments/payment-service.ts, src/orders/order-repository.ts, tests/orders.test.ts]
verified_at: 2026-12-09
tags: [errors, apperror, http, envelope]
proposed_by: harness-capture
reviewed_by: maintainer
reviewed_at: 2026-12-04
source_sha: 79b52bc7211a
---
# AppError catalogue and standard error envelope

## Decision
Handlers never build error bodies by hand. They throw an `AppError` with a code from the fixed catalogue in `src/utils/errors.ts`; the `errorHandler` middleware (`src/middleware/error-handler.ts`, registered first in `src/app.ts`) converts it to `{ "error": { "code", "message", "details?" } }` with the catalogue's HTTP status. Unknown errors become `INTERNAL_ERROR` (500) without leaking stack traces.

## Rationale
A single error catalogue keeps status codes and messages consistent across every ShopFlow service and makes API responses predictable for clients.

## Implementation guidance
Catalogue codes and statuses: `VALIDATION_FAILED` 400 (use the `validationError(message, details)` helper), `ROUTE_NOT_FOUND` 404, `ORDER_NOT_FOUND` 404 (thrown by `OrderRepository.get`), `ORDER_ALREADY_PAID` 409, `ORDER_NOT_REFUNDABLE` 409, `IDEMPOTENCY_KEY_REUSED` 409, `REFUND_EXCEEDS_REFUNDABLE` 422, `PAYMENT_PROVIDER_ERROR` 502 (use `providerFailure(error, orderId)` from `src/payments/payment-service.ts` to map `ProviderError` → this code with `details.providerCode`), `INTERNAL_ERROR` 500.
- Refund-specific codes already reserved: `ORDER_NOT_REFUNDABLE` (order not paid) and `REFUND_EXCEEDS_REFUNDABLE` (amount > `refundableAmountOf(order)`).
- Include useful context in `details` (e.g. `{ orderId }`, `{ field }`).
- Tests: `tests/orders.test.ts` asserts the exact envelope shape for `ORDER_NOT_FOUND`.

## Source
- src/utils/errors.ts, src/middleware/error-handler.ts
- src/payments/payment-service.ts, src/orders/order-repository.ts
- src/orders/order.ts (refundableAmountOf)
- tests/orders.test.ts
