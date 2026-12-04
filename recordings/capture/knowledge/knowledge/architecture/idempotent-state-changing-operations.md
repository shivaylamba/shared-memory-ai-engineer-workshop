---
title: Idempotent state-changing operations
status: current
category: architecture
source: [src/utils/idempotency.ts, src/payments/payment-service.ts, src/payments/payment-routes.ts, src/utils/retry.ts, tests/utils.test.ts, tests/payments.test.ts]
verified_at: 2026-12-09
tags: [idempotency, retry, provider, duplicate-prevention]
proposed_by: harness-capture
reviewed_by: maintainer
reviewed_at: 2026-12-04
source_sha: 83e65a9a68f0
---
# Idempotent state-changing operations

## Decision
Every state-changing request carries a client-supplied idempotency key. The whole operation runs inside `IdempotencyStore.run(scope, key, fingerprint, operation)`: a replay with the same key and same request fingerprint returns the stored result without repeating side effects; the same key with a different request fails with `IDEMPOTENCY_KEY_REUSED` (409). Only successful outcomes are stored — if the operation throws, the key is released so the client can retry with the same key.

## Rationale
Retries against a payment provider must never create duplicate charges or refunds. Scoping the key per operation (e.g. `payment:<orderId>`) lets one key be reused across different operations safely, and releasing failed keys means a client retry after a provider outage is safe.

## Implementation guidance
- At the route: parse the key with `parseIdempotencyKey(body.idempotencyKey)` (8–128 chars of `[A-Za-z0-9._:-]`, else `VALIDATION_FAILED`) — see `src/payments/payment-routes.ts`.
- In the service: wrap the operation in `idempotency.run(scope, key, fingerprintOf(input), async () => {...})` and compute the fingerprint with `fingerprintOf` (stable, key-order-insensitive) — see `PaymentService.pay` as the reference example.
- Retry provider calls with `withRetry(op, { attempts: 3, isRetryable: isRetryableProviderError })` and ALWAYS pass the same idempotency key on every attempt (see `docs/runbooks/payment-incidents.md`).
- On provider failure, throw via `providerFailure(error, orderId)` so nothing is recorded and the key is released.
- Tests: `tests/utils.test.ts` covers store semantics; `tests/payments.test.ts` covers replay and retry-with-same-key behaviour.

## Source
- src/utils/idempotency.ts, src/utils/retry.ts
- src/payments/payment-service.ts, src/payments/payment-routes.ts
- tests/utils.test.ts, tests/payments.test.ts
- docs/runbooks/payment-incidents.md
