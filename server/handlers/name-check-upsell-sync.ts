// // POST/GET /api/admin/name-check-upsell-sync  — manual or scheduled refresh of the "Name Check Upsell" tab.
// import { getUserFromAuthHeader, hasModuleAccess } from '../lib/auth-api.js';
// import { syncNameCheckUpsellSheet } from '../lib/name-check-upsell-sheet.js';

// type Req = { method?: string; headers?: { authorization?: string; Authorization?: string; 'x-sync-key'?: string }; query?: { days?: string } };
// type Res = { status: (n: number) => { json: (o: unknown) => void; end: () => void } };

// export default async function handler(req: Req, res: Res) {
//   const syncKey = process.env.ABANDONED_SYNC_KEY;
//   const isScheduler = !!syncKey && req.headers?.['x-sync-key'] === syncKey;
//   if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).end();
//   if (!isScheduler) {
//     const user = await getUserFromAuthHeader(req.headers?.authorization || req.headers?.Authorization);
//     if (!user || !(await hasModuleAccess(user.id, 'crm'))) return res.status(403).json({ error: 'Admin access required' });
//   }
//   const days = Math.min(Math.max(Number(req.query?.days) || 14, 1), 90);
//   const result = await syncNameCheckUpsellSheet(days);
//   return res.status(result.ok ? 200 : 502).json(result);
// }


// POST/GET /api/admin/name-check-upsell-sync  — manual or scheduled refresh of the "Name Check Upsell" tab.
import { getUserFromAuthHeader, hasModuleAccess } from '../lib/auth-api.js';
import { syncNameCheckUpsellSheet } from '../lib/name-check-upsell-sheet.js';

type Req = { method?: string; headers?: { authorization?: string; Authorization?: string; 'x-sync-key'?: string }; query?: { days?: string } };
type Res = { status: (n: number) => { json: (o: unknown) => void; end: () => void } };

export default async function handler(req: Req, res: Res) {
  const syncKey = process.env.ABANDONED_SYNC_KEY;
  const cronSecret = process.env.CRON_SECRET;
  const authHdr = req.headers?.authorization || req.headers?.Authorization;
  // Automatic sync: x-sync-key header OR "Authorization: Bearer <CRON_SECRET>" (Apps Script / cron-job.org)
  const isScheduler =
    (!!syncKey && req.headers?.['x-sync-key'] === syncKey) ||
    (!!cronSecret && authHdr === `Bearer ${cronSecret}`);
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).end();
  if (!isScheduler) {
    const user = await getUserFromAuthHeader(req.headers?.authorization || req.headers?.Authorization);
    if (!user || !(await hasModuleAccess(user.id, 'crm'))) return res.status(403).json({ error: 'Admin access required' });
  }
  const days = Math.min(Math.max(Number(req.query?.days) || 14, 1), 90);
  const result = await syncNameCheckUpsellSheet(days);
  return res.status(result.ok ? 200 : 502).json(result);
}
