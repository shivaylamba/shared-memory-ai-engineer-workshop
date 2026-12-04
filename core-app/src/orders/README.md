# orders

Order model, in-memory repository and the read endpoint.

| File | What it holds |
|---|---|
| `order.ts` | `Order`, `OrderStatus`, `refundableAmountOf(order)`, `toOrderView(order)` |
| `order-repository.ts` | `OrderRepository`: `get`, `require` (throws `ORDER_NOT_FOUND`), `save` |
| `order-routes.ts` | `GET /api/orders/:orderId` |

Tests: `tests/orders.test.ts`. Demo data: `fixtures/orders.ts`.
