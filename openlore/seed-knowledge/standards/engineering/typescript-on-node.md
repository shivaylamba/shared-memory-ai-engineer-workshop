# TypeScript on Node.js (all ShopFlow services)

_Owner: architecture group · Last reviewed: 2026-11-02_

ShopFlow services run TypeScript directly on Node.js 22.18+ through type stripping. There is no
build step and no transpiler.

- Relative imports use explicit `.ts` extensions: `import { x } from './money.ts'`.
- Type-only imports use `import type`.
- Only erasable syntax: no `enum`, `namespace` or constructor parameter properties.
- Tests use `node:test` and `node:assert/strict`, run with `node --test "tests/**/*.test.ts"`.
- Services are wired by plain constructor injection in `src/app.ts`; there is no DI container.
