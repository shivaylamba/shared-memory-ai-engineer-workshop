---
title: Service, route and wiring conventions
status: current
category: architecture
source: [src/app.ts, src/utils/router.ts, src/middleware/json-body.ts, src/payments/payment-routes.ts, src/refunds/refund-routes.ts, tests/helpers.ts]
verified_at: 2026-12-09
tags: [router, wiring, dependencies, conventions, typescript]
proposed_by: harness-capture
reviewed_by: maintainer
reviewed_at: 2026-12-04
source_sha: 74f3452e058b
---
# Service, route and wiring conventions

## Decision
The app is wired in `src/app.ts` (`createApp`): repositories, ledger, idempotency store and provider are constructed once and passed into services as a deps object; each service exposes one operation; each package has a `register*Routes(router, deps)` function that attaches handlers to the framework-free `Router` (`src/utils/router.ts`). Routes validate the body, call the service, and return `{ status, body }`; errors are thrown as `AppError` and handled by the `errorHandler` middleware.

## Rationale
Dependency injection with plain objects keeps services testable (tests inject `MockPayGate`, a fixed clock and seeded orders via `createApp` options) and keeps wiring in one place.

## Implementation guidance
- TypeScript runs on Node 22.18+ via type stripping: use explicit `.ts` extensions in relative imports, `import type` for type-only imports, and only erasable syntax (no enums, namespaces or constructor parameter properties).
- Route handlers: get the body with `requireJsonObject(request.body)` (`src/middleware/json-body.ts`), validate fields (`parseIdempotencyKey`, `parsePositivePaise`), call the service, return e.g. `{ status: 201, body: result }`. Path params are available as `request.params.orderId`.
- New routes register inside the existing `registerRefundRoutes` / `registerPaymentRoutes` functions; the refund endpoint is `POST /api/orders/:orderId/refund` (see `src/refunds/refund-routes.ts` TODO).
- Tests build the app with `createTestApp()` from `tests/helpers.ts` (seeded orders, fixed clock) and drive it through `post`/`get` helpers; run with `node --test "tests/**/*.test.ts"`.

## Source
- src/app.ts, src/utils/router.ts, src/middleware/json-body.ts, src/middleware/error-handler.ts
- src/payments/payment-routes.ts, src/refunds/refund-routes.ts
- tests/helpers.ts, README.md
