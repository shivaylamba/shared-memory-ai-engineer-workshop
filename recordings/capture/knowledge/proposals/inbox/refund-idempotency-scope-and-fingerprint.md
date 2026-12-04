---
title: Refund idempotency scope and fingerprint
status: current
category: decisions
source: [src/refunds/refund-service.ts, src/utils/idempotency.ts, src/payments/payment-service.ts, /standards/decisions/ADR-003-idempotent-requests.md, /standards/architecture/api.md]
verified_at: 2026-12-09
tags: [refunds, idempotency, scope, fingerprint, duplicate-prevention]
---
# Refund idempotency scope and fingerprint

## Decision
Applies ADR-003. A refund runs inside `IdempotencyStore.run` with a refund-specific scope and a fingerprint that includes the amount, so reusing a key with a different amount is detected.

## Rationale
ADR-003 requires a distinct scope per operation and a fingerprint of the request-defining fields, but does not name the refund values. The API contract (`/standards/architecture/api.md`) pins the behaviour: `409 IDEMPOTENCY_KEY_REUSED` when "the key was already used with a different amount". `RefundService` already declares `idempotency: IdempotencyStore` in its deps (`src/refunds/refund-service.ts`), so the store is available; only the scope/fingerprint choice is missing.

## Implementation guidance
- Use scope `refund:<orderId>` (parallel to `payment:<orderId>` in `PaymentService.pay`, `src/payments/payment-service.ts`).
- Compute the fingerprint with `fingerprintOf({ orderId, amount })` — `amount` MUST be in the fingerprint so a same-key/different-amount replay throws `IDEMPOTENCY_KEY_REUSED` instead of silently returning the stored refund.
- Forward the client's `idempotencyKey` to `provider.refund` and reuse it on every `withRetry` attempt.
- On a successful refund the result is stored; on any thrown error the key is released so the client may retry with the same key (ADR-003).

## Source
- src/refunds/refund-service.ts (idempotency dep, RefundInput)
- src/utils/idempotency.ts (IdempotencyStore.run, fingerprintOf)
- src/payments/payment-service.ts (payment scope reference)
- /standards/decisions/ADR-003-idempotent-requests.md, /standards/architecture/api.md
