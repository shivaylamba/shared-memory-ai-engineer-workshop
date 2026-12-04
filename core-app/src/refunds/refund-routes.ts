import type { Router } from '../utils/router.ts';
import type { RefundService } from './refund-service.ts';

export interface RefundRouteDeps {
  refunds: RefundService;
}

export function registerRefundRoutes(router: Router, deps: RefundRouteDeps): void {
  // TODO(workshop): register POST /api/orders/:orderId/refund (contract: /standards/architecture/api.md in OpenLore).
  void router;
  void deps;
}
