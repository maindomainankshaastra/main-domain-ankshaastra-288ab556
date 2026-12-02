import { getUserFromAuthHeader, hasModuleAccess } from '../lib/auth-api.js';
import { logAuditForUser } from '../lib/audit-log.js';
import { listHeldOrders, reprocessHeldOrders } from '../lib/shop-held-orders.js';
import { CONNECTED_SITES } from '../lib/connected-sites.js';

type Req = {
  method?: string;
  headers?: { authorization?: string; Authorization?: string };
  body?: Record<string, unknown>;
};
type Res = { status: (n: number) => { json: (o: unknown) => void; end: () => void } };

/**
 * POST /api/admin/shop-held-orders
 *   { action: "list" }                                   -> held Shopify orders + what would happen to each (dry run)
 *   { action: "reprocess", orderIds: string[], sendEmail?: boolean }
 *                                                        -> creates the missing invoices (dated on the order date)
 *
 * "Held" = order saved from the Shopify webhook but invoice skipped because a product was not in product_catalog.
 */
export default async function handler(req: Req, res: Res) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  const user = await getUserFromAuthHeader(authHeader);
  if (!user || !(await hasModuleAccess(user.id, 'invoices'))) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  if (req.method !== 'POST') return res.status(405).end();

  const body = req.body || {};
  const action = String(body.action || 'list');

  try {
    if (action === 'list') {
      const orders = await listHeldOrders();
      return res.status(200).json({ ok: true, orders });
    }

    if (action === 'reprocess') {
      const orderIds = Array.isArray(body.orderIds) ? body.orderIds.map(String).filter(Boolean) : [];
      if (!orderIds.length) return res.status(400).json({ error: 'orderIds is required' });
      if (orderIds.length > 20) return res.status(400).json({ error: 'Process at most 20 orders at a time' });

      const results = await reprocessHeldOrders(orderIds, { sendEmail: body.sendEmail !== false });
      await logAuditForUser(user, {
        actionType: 'invoice_generated',
        module: 'shop-held-orders',
        sourceWebsite: CONNECTED_SITES.SHOP,
        newValue: {
          requested: orderIds.length,
          created: results.filter((r) => r.ok).length,
          sendEmail: body.sendEmail !== false,
          results,
        },
      });
      return res.status(200).json({ ok: true, results });
    }

    return res.status(400).json({ error: `Unknown action: ${action}` });
  } catch (e: unknown) {
    return res.status(500).json({ error: e instanceof Error ? e.message : 'Request failed' });
  }
}
