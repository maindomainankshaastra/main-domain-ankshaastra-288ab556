
// import { getUserFromAuthHeader, hasModuleAccess } from '../lib/auth-api.js';
// import { getSupabaseAdmin } from '../lib/supabase-admin.js';
// import {
//   canonicalServiceName, sheetStatus, normalizeMobile, splitDateTimeIST, buildSyncKey,
// } from '../lib/abandoned-sheet-format.js';
// import { syncNameCheckUpsellSheet } from '../lib/name-check-upsell-sheet.js';
// import { getSheetSyncUrl } from '../lib/sheet-sync-config.js';

// type Req = {
//   method?: string;
//   headers?: { authorization?: string; Authorization?: string; 'x-sync-key'?: string };
//   query?: { site?: string };
// };
// type Res = {
//   status: (n: number) => { json: (o: unknown) => void; end: () => void };
// };

// const EMPOWER_ORDERS_URL = 'https://empower.ankshaastra.com/api/admin/orders';

// /** Fixed, simple export shape — same 8 columns for every site. */
// type AbandonedRow = {
//   service_name: string;
//   full_name: string;
//   email: string;
//   mobile: string;
//   address: string;
//   website: string;
//   status: string;
//   started_at: string;
//   raw_service: string; // original service_title / package_type, used for the sheet's Sync Key
// };

// function buildAddress(city?: unknown, pinCode?: unknown): string {
//   const parts = [city, pinCode].map((v) => String(v || '').trim()).filter(Boolean);
//   return parts.join(' - ');
// }

// /**
//  * "Abandoned cart" = a customer filled the order form (so their full
//  * details were saved) but never completed payment. Where that data lives
//  * differs per site:
//  *
//  *  - empower.ankshaastra.com runs its own separate database entirely
//  *    (Empower only syncs an order to the hub CRM once payment SUCCEEDS —
//  *    see Empower's server/handlers/payment-webhook.js). So its abandoned
//  *    carts are fetched live from Empower's own existing admin orders API,
//  *    which already returns every order regardless of status.
//  *  - ankshaastra.com and miraclebaby.ankshaastra.com both call THIS hub's
//  *    own /api/create-order directly (server/handlers/create-order.ts),
//  *    which writes the order row here with status "pending" immediately,
//  *    before Razorpay checkout even opens. So their abandoned carts already
//  *    live right here in the hub's own `orders` table — anything that never
//  *    reached status "paid".
//  *
//  * Every row is normalized to a fixed, simple set of columns (Service Name,
//  * Full Name, Email, Mobile, Address, Website, Status, Started At) so the
//  * export is consistent and predictable regardless of which site it came
//  * from. Nothing new is stored by this endpoint — it's a read-only
//  * aggregation across both sources, refreshed on every call.
//  */
// export default async function handler(req: Req, res: Res) {
//   // Scheduled / webhook sync: allowed with the secret key instead of an admin login.
//   const syncKey = process.env.ABANDONED_SYNC_KEY;
//   const cronSecret = process.env.CRON_SECRET;
//   const authHeader = req.headers?.authorization || req.headers?.Authorization;
//   // Automatic sync: (a) x-sync-key header, or (b) "Authorization: Bearer <CRON_SECRET>" —
//   // the form Vercel Cron and external schedulers (cron-job.org) can send with a plain GET.
//   const isScheduler =
//     (!!syncKey && req.headers?.['x-sync-key'] === syncKey) ||
//     (!!cronSecret && authHeader === `Bearer ${cronSecret}`);

//   if (req.method !== 'GET' && !(req.method === 'POST' && isScheduler)) return res.status(405).end();

//   if (!isScheduler) {
//     const user = await getUserFromAuthHeader(authHeader);
//     if (!user || !(await hasModuleAccess(user.id, 'crm'))) {
//       return res.status(403).json({ error: 'Admin access required' });
//     }
//   }

//   const rows: AbandonedRow[] = [];
//   const errors: string[] = [];

//   // People who paid AFTER an abandoned attempt (same email or mobile) are not abandoned any more.
//   // identity -> time of their latest paid order
//   const paidAt = new Map<string, number>();
//   const idKeys = (email: unknown, mobile: unknown): string[] => {
//     const e = String(email || '').trim().toLowerCase();
//     const m = String(mobile || '').replace(/\D/g, '').slice(-10);
//     return [e ? `e:${e}` : '', m.length === 10 ? `m:${m}` : ''].filter(Boolean);
//   };
//   const markPaid = (email: unknown, mobile: unknown, when: unknown) => {
//     const t = new Date(String(when || '')).getTime();
//     if (Number.isNaN(t)) return;
//     for (const k of idKeys(email, mobile)) paidAt.set(k, Math.max(paidAt.get(k) || 0, t));
//   };

//   // ── ankshaastra.com + miraclebaby.ankshaastra.com — already in our own DB ──
//   try {
//     const supabase = getSupabaseAdmin();
//     // Any status that means "customer actually paid" (not just 'paid'), and page through
//     // ALL rows — Supabase returns max 1000 per request, so older paid customers were
//     // being missed and showed up as abandoned.
//     // orders.status is a Postgres ENUM (pending, paid, failed, refunded, cancelled): asking for any other value
//     // (e.g. 'generating', 'completed') makes the WHOLE query fail, so only real enum values may be listed here.
//     const PAID_STATUSES = ['paid', 'refunded'];
//     const PAGE = 1000;
//     for (let from = 0; ; from += PAGE) {
//       const { data: paidHub, error: paidErr } = await supabase
//         .from('orders')
//         .select('customer_email, customer_phone, created_at')
//         .in('source_website', ['ankshaastra.com', 'miraclebaby.ankshaastra.com'])
//         .in('status', PAID_STATUSES)
//         .order('created_at', { ascending: false })
//         .range(from, from + PAGE - 1);
//       if (paidErr) { errors.push(`hub paid orders: ${paidErr.message}`); break; }
//       for (const p of paidHub || []) markPaid(p.customer_email, p.customer_phone, p.created_at);
//       if (!paidHub || paidHub.length < PAGE) break;
//     }

//     const { data: hubOrders, error } = await supabase
//       .from('orders')
//       .select('id, status, source_website, customer_name, customer_email, customer_phone, service_title, metadata, created_at')
//       .in('source_website', ['ankshaastra.com', 'miraclebaby.ankshaastra.com'])
//       // Only genuine "never completed" leads: still pending, or a payment
//       // attempt that failed. Explicitly excludes 'refunded' (they DID pay —
//       // not a missed lead) and 'cancelled' (already closed, no follow-up
//       // needed) so those don't pollute the abandoned-cart list.
//       .in('status', ['pending', 'failed'])
//       .order('created_at', { ascending: false });

//     if (error) {
//       errors.push(`hub orders: ${error.message}`);
//     } else {
//       for (const o of hubOrders || []) {
//         const meta = (o.metadata as Record<string, unknown>) || {};
//         rows.push({
//           service_name: canonicalServiceName(o.service_title),
//           raw_service: String(o.service_title || ''),
//           full_name: String(o.customer_name || ''),
//           email: String(o.customer_email || ''),
//           mobile: String(o.customer_phone || ''),
//           address: buildAddress(meta.city || meta.customerCity, meta.pinCode || meta.pin_code),
//           website: String(o.source_website || ''),
//           status: String(o.status || ''),
//           started_at: String(o.created_at || ''),
//         });
//       }
//     }
//   } catch (e: unknown) {
//     errors.push(`hub orders: ${e instanceof Error ? e.message : String(e)}`);
//   }

//   // ── empower.ankshaastra.com — separate DB, fetched live from its own API ──
//   try {
//     const upstream = await fetch(EMPOWER_ORDERS_URL);
//     if (!upstream.ok) {
//       errors.push(`Empower orders API returned ${upstream.status}`);
//     } else {
//       const body = (await upstream.json()) as { orders?: Array<Record<string, unknown>> };
//       for (const o of body.orders || []) {
//         if (String(o.order_status || '').toUpperCase() === 'SUCCESS') {
//           markPaid(o.email, o.mobile, o.order_created_at);
//           continue;
//         }
//         rows.push({
//           service_name: canonicalServiceName(o.package_type),
//           raw_service: String(o.package_type || ''),
//           full_name: String(o.name || ''),
//           email: String(o.email || ''),
//           mobile: String(o.mobile || ''),
//           address: buildAddress(o.city, o.pin_code),
//           website: 'empower.ankshaastra.com',
//           status: String(o.order_status || ''),
//           started_at: String(o.order_created_at || ''),
//         });
//       }
//     }
//   } catch (e: unknown) {
//     errors.push(`Empower: ${e instanceof Error ? e.message : String(e)}`);
//   }

//   // Two sources are merged above (hub orders were sorted, Empower's were
//   // not), so re-sort the combined list here — newest first — before it
//   // goes anywhere (CSV export or the sheet sync below).
//   // Drop abandoned attempts that were followed (or accompanied) by a successful payment.
//   // Rows dropped here are also sent to the Apps Script as `remove_rows`, so it can DELETE
//   // them from the sheet if they were added earlier (before the customer paid).
//   const PAID_GRACE_MS = 30 * 60 * 1000;
//   const paidRemoved: AbandonedRow[] = [];
//   for (let i = rows.length - 1; i >= 0; i--) {
//     const started = new Date(rows[i].started_at).getTime();
//     const paid = Math.max(0, ...idKeys(rows[i].email, rows[i].mobile).map((k) => paidAt.get(k) || 0));
//     // The paid order's time is its CREATION time, which can be earlier than the abandoned retry (customer opens checkout,
//     // starts a second attempt a few minutes later, then finishes paying on the first). So a payment up to
//     // PAID_GRACE_MS BEFORE the abandoned attempt also counts as "this customer paid".
//     if (paid && paid >= started - PAID_GRACE_MS) paidRemoved.push(...rows.splice(i, 1));
//   }

//   // Orders with no name, email or mobile at all are empty records (they show up as blank grey rows
//   // in the sheet with only "Name Check" + website) — nothing to follow up, so skip them.
//   for (let i = rows.length - 1; i >= 0; i--) {
//     const r = rows[i];
//     const hasMobile = r.mobile.replace(/\D/g, '').replace(/^91/, '').length > 0;
//     if (!r.full_name.trim() && !r.email.trim() && !hasMobile) rows.splice(i, 1);
//   }

//   rows.sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());

//   // WhatsApp-button clicks from Empower go to the "Whatsapp Leads" tab, NOT Abandon Cart.
//   const isWhatsApp = (r: AbandonedRow) => String(r.status).toUpperCase() === 'WHATSAPP_CLICK';
//   const whatsappRows = rows.filter(isWhatsApp).map((r) => {
//     const { date, time } = splitDateTimeIST(r.started_at);
//     const ref = /Ref\s+(WA-[A-Z0-9]+)/i.exec(r.full_name)?.[1] || `${r.full_name}|${date}|${time}`;
//     return { ref, full_name: r.full_name, mobile: normalizeMobile(r.mobile), status: 'WHATSAPP_CLICK', date, time };
//   });
//   const cartRows = rows.filter((r) => !isWhatsApp(r));

//   // Push the current list straight into the Google Sheet.
//   // Sheet layout (Abandon Cart tab): Service Name | Full Name | Email | Mobile | Address |
//   // Website | Status | Date | Time | Comments | Sync Key | ...manual columns.
//   // Newest first; the Apps Script puts new rows at the top and only updates Status on
//   // existing ones, so the team's manual columns are never touched.
//   const sheetRows = cartRows.map((r) => {
//     const { date, time } = splitDateTimeIST(r.started_at);
//     return {
//       service_name: r.service_name,
//       full_name: r.full_name,
//       email: r.email,
//       mobile: normalizeMobile(r.mobile),
//       address: r.address,
//       website: r.website,
//       status: sheetStatus(r.status),
//       date,
//       time,
//       sync_key: buildSyncKey(r.website, r.email, r.mobile, r.raw_service, r.started_at),
//     };
//   });

//   // Every paying customer (key = 'e:email' or 'm:last10digits') + time of their latest payment.
//   // The Apps Script removes sheet rows of these customers that were started before they paid.
//   const paidContacts = [...paidAt.entries()].map(([key, paid_at]) => ({ key, paid_at }));

//   const removeRows = paidRemoved.map((r) => {
//     const { date, time } = splitDateTimeIST(r.started_at);
//     return {
//       email: r.email,
//       mobile: normalizeMobile(r.mobile),
//       service_name: r.service_name,
//       website: r.website,
//       date,
//       time,
//       sync_key: buildSyncKey(r.website, r.email, r.mobile, r.raw_service, r.started_at),
//     };
//   });

//   // Same click / same trigger also refreshes the "Name Check Upsell" tab (runs in parallel).
//   const upsellPromise = syncNameCheckUpsellSheet();

//   let sheetSynced = false;
//   try {
//     const sheetRes = await fetch(getSheetSyncUrl(), {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({
//         secret: process.env.SHEET_SYNC_SECRET || '',
//         rows: sheetRows,
//         whatsapp_rows: whatsappRows,
//         remove_rows: removeRows,
//         paid_contacts: paidContacts,
//         paid_grace_ms: PAID_GRACE_MS,
//         server_errors: errors,
//       }),
//     });
//     const sheetBody = await sheetRes.json().catch(() => ({}));
//     sheetSynced = sheetRes.ok && sheetBody.ok !== false;
//     if (!sheetSynced) errors.push(`Google Sheet sync failed: ${sheetBody.error || sheetRes.status}`);
//   } catch (e: unknown) {
//     errors.push(`Google Sheet sync: ${e instanceof Error ? e.message : String(e)}`);
//   }

//   const upsell = await upsellPromise;
//   if (!upsell.ok) errors.push(`Name Check Upsell sync failed: ${upsell.error || 'unknown'}`);

//   return res.status(200).json({ count: cartRows.length, orders: cartRows, whatsappCount: whatsappRows.length, errors, sheetSynced });
// }


// import { getUserFromAuthHeader, hasModuleAccess } from '../lib/auth-api.js';
// import { getSupabaseAdmin } from '../lib/supabase-admin.js';
// import {
//   canonicalServiceName, sheetStatus, normalizeMobile, splitDateTimeIST,
// } from '../lib/abandoned-sheet-format.js';
// import { syncNameCheckUpsellSheet } from '../lib/name-check-upsell-sheet.js';

// type Req = {
//   method?: string;
//   headers?: { authorization?: string; Authorization?: string; 'x-sync-key'?: string };
//   query?: { site?: string };
// };
// type Res = {
//   status: (n: number) => { json: (o: unknown) => void; end: () => void };
// };

// const EMPOWER_ORDERS_URL = 'https://empower.ankshaastra.com/api/admin/orders';

// // Google Apps Script Web App — receives { rows: [...] } via POST and
// // writes them into the connected Google Sheet (replacing old rows each
// // time so the sheet always reflects the current abandoned-cart list).
// // Set GOOGLE_SHEET_SYNC_URL (and optional SHEET_SYNC_SECRET) in env after deploying the new Apps Script.
// const GOOGLE_SHEET_SYNC_URL =
//   process.env.GOOGLE_SHEET_SYNC_URL ||
//   'https://script.google.com/macros/s/AKfycby0uRIP3IG_dAwULieBsGNxv74g3ffOr4IQdmU2F2_qIVJadWZAAaBmak40AIWn_y2x/exec';

// /** Fixed, simple export shape — same 8 columns for every site. */
// type AbandonedRow = {
//   service_name: string;
//   full_name: string;
//   email: string;
//   mobile: string;
//   address: string;
//   website: string;
//   status: string;
//   started_at: string;
// };

// function buildAddress(city?: unknown, pinCode?: unknown): string {
//   const parts = [city, pinCode].map((v) => String(v || '').trim()).filter(Boolean);
//   return parts.join(' - ');
// }

// /**
//  * "Abandoned cart" = a customer filled the order form (so their full
//  * details were saved) but never completed payment. Where that data lives
//  * differs per site:
//  *
//  *  - empower.ankshaastra.com runs its own separate database entirely
//  *    (Empower only syncs an order to the hub CRM once payment SUCCEEDS —
//  *    see Empower's server/handlers/payment-webhook.js). So its abandoned
//  *    carts are fetched live from Empower's own existing admin orders API,
//  *    which already returns every order regardless of status.
//  *  - ankshaastra.com and miraclebaby.ankshaastra.com both call THIS hub's
//  *    own /api/create-order directly (server/handlers/create-order.ts),
//  *    which writes the order row here with status "pending" immediately,
//  *    before Razorpay checkout even opens. So their abandoned carts already
//  *    live right here in the hub's own `orders` table — anything that never
//  *    reached status "paid".
//  *
//  * Every row is normalized to a fixed, simple set of columns (Service Name,
//  * Full Name, Email, Mobile, Address, Website, Status, Started At) so the
//  * export is consistent and predictable regardless of which site it came
//  * from. Nothing new is stored by this endpoint — it's a read-only
//  * aggregation across both sources, refreshed on every call.
//  */
// export default async function handler(req: Req, res: Res) {
//   // Scheduled / webhook sync: allowed with the secret key instead of an admin login.
//   const syncKey = process.env.ABANDONED_SYNC_KEY;
//   const isScheduler = !!syncKey && req.headers?.['x-sync-key'] === syncKey;

//   if (req.method !== 'GET' && !(req.method === 'POST' && isScheduler)) return res.status(405).end();

//   if (!isScheduler) {
//     const authHeader = req.headers?.authorization || req.headers?.Authorization;
//     const user = await getUserFromAuthHeader(authHeader);
//     if (!user || !(await hasModuleAccess(user.id, 'crm'))) {
//       return res.status(403).json({ error: 'Admin access required' });
//     }
//   }

//   const rows: AbandonedRow[] = [];
//   const errors: string[] = [];

//   // People who paid AFTER an abandoned attempt (same email or mobile) are not abandoned any more.
//   // identity -> time of their latest paid order
//   const paidAt = new Map<string, number>();
//   const idKeys = (email: unknown, mobile: unknown): string[] => {
//     const e = String(email || '').trim().toLowerCase();
//     const m = String(mobile || '').replace(/\D/g, '').slice(-10);
//     return [e ? `e:${e}` : '', m.length === 10 ? `m:${m}` : ''].filter(Boolean);
//   };
//   const markPaid = (email: unknown, mobile: unknown, when: unknown) => {
//     const t = new Date(String(when || '')).getTime();
//     if (Number.isNaN(t)) return;
//     for (const k of idKeys(email, mobile)) paidAt.set(k, Math.max(paidAt.get(k) || 0, t));
//   };

//   // ── ankshaastra.com + miraclebaby.ankshaastra.com — already in our own DB ──
//   try {
//     const supabase = getSupabaseAdmin();
//     // Any status that means "customer actually paid" (not just 'paid'), and page through
//     // ALL rows — Supabase returns max 1000 per request, so older paid customers were
//     // being missed and showed up as abandoned.
//     // orders.status is a Postgres ENUM (pending, paid, failed, refunded, cancelled): asking for any other value
//     // (e.g. 'generating', 'completed') makes the WHOLE query fail, so only real enum values may be listed here.
//     const PAID_STATUSES = ['paid', 'refunded'];
//     const PAGE = 1000;
//     for (let from = 0; ; from += PAGE) {
//       const { data: paidHub, error: paidErr } = await supabase
//         .from('orders')
//         .select('customer_email, customer_phone, created_at')
//         .in('source_website', ['ankshaastra.com', 'miraclebaby.ankshaastra.com'])
//         .in('status', PAID_STATUSES)
//         .order('created_at', { ascending: false })
//         .range(from, from + PAGE - 1);
//       if (paidErr) { errors.push(`hub paid orders: ${paidErr.message}`); break; }
//       for (const p of paidHub || []) markPaid(p.customer_email, p.customer_phone, p.created_at);
//       if (!paidHub || paidHub.length < PAGE) break;
//     }

//     const { data: hubOrders, error } = await supabase
//       .from('orders')
//       .select('id, status, source_website, customer_name, customer_email, customer_phone, service_title, metadata, created_at')
//       .in('source_website', ['ankshaastra.com', 'miraclebaby.ankshaastra.com'])
//       // Only genuine "never completed" leads: still pending, or a payment
//       // attempt that failed. Explicitly excludes 'refunded' (they DID pay —
//       // not a missed lead) and 'cancelled' (already closed, no follow-up
//       // needed) so those don't pollute the abandoned-cart list.
//       .in('status', ['pending', 'failed'])
//       .order('created_at', { ascending: false });

//     if (error) {
//       errors.push(`hub orders: ${error.message}`);
//     } else {
//       for (const o of hubOrders || []) {
//         const meta = (o.metadata as Record<string, unknown>) || {};
//         rows.push({
//           service_name: canonicalServiceName(o.service_title),
//           full_name: String(o.customer_name || ''),
//           email: String(o.customer_email || ''),
//           mobile: String(o.customer_phone || ''),
//           address: buildAddress(meta.city || meta.customerCity, meta.pinCode || meta.pin_code),
//           website: String(o.source_website || ''),
//           status: String(o.status || ''),
//           started_at: String(o.created_at || ''),
//         });
//       }
//     }
//   } catch (e: unknown) {
//     errors.push(`hub orders: ${e instanceof Error ? e.message : String(e)}`);
//   }

//   // ── empower.ankshaastra.com — separate DB, fetched live from its own API ──
//   try {
//     const upstream = await fetch(EMPOWER_ORDERS_URL);
//     if (!upstream.ok) {
//       errors.push(`Empower orders API returned ${upstream.status}`);
//     } else {
//       const body = (await upstream.json()) as { orders?: Array<Record<string, unknown>> };
//       for (const o of body.orders || []) {
//         if (String(o.order_status || '').toUpperCase() === 'SUCCESS') {
//           markPaid(o.email, o.mobile, o.order_created_at);
//           continue;
//         }
//         rows.push({
//           service_name: canonicalServiceName(o.package_type),
//           full_name: String(o.name || ''),
//           email: String(o.email || ''),
//           mobile: String(o.mobile || ''),
//           address: buildAddress(o.city, o.pin_code),
//           website: 'empower.ankshaastra.com',
//           status: String(o.order_status || ''),
//           started_at: String(o.order_created_at || ''),
//         });
//       }
//     }
//   } catch (e: unknown) {
//     errors.push(`Empower: ${e instanceof Error ? e.message : String(e)}`);
//   }

//   // Two sources are merged above (hub orders were sorted, Empower's were
//   // not), so re-sort the combined list here — newest first — before it
//   // goes anywhere (CSV export or the sheet sync below).
//   // Drop abandoned attempts that were followed (or accompanied) by a successful payment.
//   // Rows dropped here are also sent to the Apps Script as `remove_rows`, so it can DELETE
//   // them from the sheet if they were added earlier (before the customer paid).
//   const PAID_GRACE_MS = 30 * 60 * 1000;
//   const paidRemoved: AbandonedRow[] = [];
//   for (let i = rows.length - 1; i >= 0; i--) {
//     const started = new Date(rows[i].started_at).getTime();
//     const paid = Math.max(0, ...idKeys(rows[i].email, rows[i].mobile).map((k) => paidAt.get(k) || 0));
//     // The paid order's time is its CREATION time, which can be earlier than the abandoned retry (customer opens checkout,
//     // starts a second attempt a few minutes later, then finishes paying on the first). So a payment up to
//     // PAID_GRACE_MS BEFORE the abandoned attempt also counts as "this customer paid".
//     if (paid && paid >= started - PAID_GRACE_MS) paidRemoved.push(...rows.splice(i, 1));
//   }

//   // Orders with no name, email or mobile at all are empty records (they show up as blank grey rows
//   // in the sheet with only "Name Check" + website) — nothing to follow up, so skip them.
//   for (let i = rows.length - 1; i >= 0; i--) {
//     const r = rows[i];
//     const hasMobile = r.mobile.replace(/\D/g, '').replace(/^91/, '').length > 0;
//     if (!r.full_name.trim() && !r.email.trim() && !hasMobile) rows.splice(i, 1);
//   }

//   rows.sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());

//   // WhatsApp-button clicks from Empower go to the "Whatsapp Leads" tab, NOT Abandon Cart.
//   const isWhatsApp = (r: AbandonedRow) => String(r.status).toUpperCase() === 'WHATSAPP_CLICK';
//   const whatsappRows = rows.filter(isWhatsApp).map((r) => {
//     const { date, time } = splitDateTimeIST(r.started_at);
//     const ref = /Ref\s+(WA-[A-Z0-9]+)/i.exec(r.full_name)?.[1] || `${r.full_name}|${date}|${time}`;
//     return { ref, full_name: r.full_name, mobile: normalizeMobile(r.mobile), status: 'WHATSAPP_CLICK', date, time };
//   });
//   const cartRows = rows.filter((r) => !isWhatsApp(r));

//   // Push the current list straight into the Google Sheet — replaces the
//   // sheet's old rows each time, so it always shows exactly today's
//   // abandoned-cart list (no CSV download needed).
//   // Sheet layout (Abandon Cart tab): Service Name | Full Name | Email | Mobile | Address |
//   // Website | Status | Date | Time.  Newest first; the Apps Script inserts new rows at the top
//   // and only updates Status on existing ones, so the team's manual columns are never touched.
//   const sheetRows = cartRows.map((r) => {
//     const { date, time } = splitDateTimeIST(r.started_at);
//     return {
//       service_name: r.service_name,
//       full_name: r.full_name,
//       email: r.email,
//       mobile: normalizeMobile(r.mobile),
//       address: r.address,
//       website: r.website,
//       status: sheetStatus(r.status),
//       date,
//       time,
//     };
//   });

//   // Every paying customer (key = 'e:email' or 'm:last10digits') + time of their latest payment.
//   // The Apps Script deletes sheet rows of these customers that were started before they paid.
//   const paidContacts = [...paidAt.entries()].map(([key, paid_at]) => ({ key, paid_at }));

//   const removeRows = paidRemoved.map((r) => {
//     const { date, time } = splitDateTimeIST(r.started_at);
//     return { email: r.email, mobile: normalizeMobile(r.mobile), service_name: r.service_name, website: r.website, date, time };
//   });

//   // Same click / same trigger also refreshes the "Name Check Upsell" tab (runs in parallel).
//   const upsellPromise = syncNameCheckUpsellSheet();

//   let sheetSynced = false;
//   try {
//     const sheetRes = await fetch(GOOGLE_SHEET_SYNC_URL, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ secret: process.env.SHEET_SYNC_SECRET || '', rows: sheetRows, whatsapp_rows: whatsappRows, remove_rows: removeRows, paid_contacts: paidContacts, paid_grace_ms: PAID_GRACE_MS, server_errors: errors }),
//     });
//     const sheetBody = await sheetRes.json().catch(() => ({}));
//     sheetSynced = sheetRes.ok && sheetBody.ok !== false;
//     if (!sheetSynced) errors.push(`Google Sheet sync failed: ${sheetBody.error || sheetRes.status}`);
//   } catch (e: unknown) {
//     errors.push(`Google Sheet sync: ${e instanceof Error ? e.message : String(e)}`);
//   }

//   const upsell = await upsellPromise;
//   if (!upsell.ok) errors.push(`Name Check Upsell sync failed: ${upsell.error || 'unknown'}`);

//   return res.status(200).json({ count: cartRows.length, orders: cartRows, whatsappCount: whatsappRows.length, errors, sheetSynced });
// }

import { getUserFromAuthHeader, hasModuleAccess } from '../lib/auth-api.js';
import { getSupabaseAdmin } from '../lib/supabase-admin.js';
import {
  canonicalServiceName, sheetStatus, normalizeMobile, splitDateTimeIST, buildSyncKey,
} from '../lib/abandoned-sheet-format.js';
import { syncNameCheckUpsellSheet } from '../lib/name-check-upsell-sheet.js';
import { getSheetSyncUrl } from '../lib/sheet-sync-config.js';

type Req = {
  method?: string;
  headers?: { authorization?: string; Authorization?: string; 'x-sync-key'?: string };
  query?: { site?: string };
};
type Res = {
  status: (n: number) => { json: (o: unknown) => void; end: () => void };
};

const EMPOWER_ORDERS_URL = 'https://empower.ankshaastra.com/api/admin/orders';

/** Fixed, simple export shape — same 8 columns for every site. */
type AbandonedRow = {
  service_name: string;
  full_name: string;
  email: string;
  mobile: string;
  address: string;
  website: string;
  status: string;
  started_at: string;
  raw_service: string; // original service_title / package_type, used for the sheet's Sync Key
};

function buildAddress(city?: unknown, pinCode?: unknown): string {
  const parts = [city, pinCode].map((v) => String(v || '').trim()).filter(Boolean);
  return parts.join(' - ');
}

/**
 * "Abandoned cart" = a customer filled the order form (so their full
 * details were saved) but never completed payment. Where that data lives
 * differs per site:
 *
 *  - empower.ankshaastra.com runs its own separate database entirely
 *    (Empower only syncs an order to the hub CRM once payment SUCCEEDS —
 *    see Empower's server/handlers/payment-webhook.js). So its abandoned
 *    carts are fetched live from Empower's own existing admin orders API,
 *    which already returns every order regardless of status.
 *  - ankshaastra.com and miraclebaby.ankshaastra.com both call THIS hub's
 *    own /api/create-order directly (server/handlers/create-order.ts),
 *    which writes the order row here with status "pending" immediately,
 *    before Razorpay checkout even opens. So their abandoned carts already
 *    live right here in the hub's own `orders` table — anything that never
 *    reached status "paid".
 *
 * Every row is normalized to a fixed, simple set of columns (Service Name,
 * Full Name, Email, Mobile, Address, Website, Status, Started At) so the
 * export is consistent and predictable regardless of which site it came
 * from. Nothing new is stored by this endpoint — it's a read-only
 * aggregation across both sources, refreshed on every call.
 */
export default async function handler(req: Req, res: Res) {
  // Scheduled / webhook sync: allowed with the secret key instead of an admin login.
  const syncKey = process.env.ABANDONED_SYNC_KEY;
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  // Automatic sync: (a) x-sync-key header, or (b) "Authorization: Bearer <CRON_SECRET>" —
  // the form Vercel Cron and external schedulers (cron-job.org) can send with a plain GET.
  const isScheduler =
    (!!syncKey && req.headers?.['x-sync-key'] === syncKey) ||
    (!!cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (req.method !== 'GET' && !(req.method === 'POST' && isScheduler)) return res.status(405).end();

  if (!isScheduler) {
    const user = await getUserFromAuthHeader(authHeader);
    if (!user || !(await hasModuleAccess(user.id, 'crm'))) {
      return res.status(403).json({ error: 'Admin access required' });
    }
  }

  const rows: AbandonedRow[] = [];
  const errors: string[] = [];

  // People who paid AFTER an abandoned attempt (same email or mobile) are not abandoned any more.
  // identity -> time of their latest paid order
  const paidAt = new Map<string, number>();
  const idKeys = (email: unknown, mobile: unknown): string[] => {
    const e = String(email || '').trim().toLowerCase();
    const m = String(mobile || '').replace(/\D/g, '').slice(-10);
    return [e ? `e:${e}` : '', m.length === 10 ? `m:${m}` : ''].filter(Boolean);
  };
  const markPaid = (email: unknown, mobile: unknown, when: unknown) => {
    const t = new Date(String(when || '')).getTime();
    if (Number.isNaN(t)) return;
    for (const k of idKeys(email, mobile)) paidAt.set(k, Math.max(paidAt.get(k) || 0, t));
  };

  // ── ankshaastra.com + miraclebaby.ankshaastra.com — already in our own DB ──
  try {
    const supabase = getSupabaseAdmin();
    // Any status that means "customer actually paid" (not just 'paid'), and page through
    // ALL rows — Supabase returns max 1000 per request, so older paid customers were
    // being missed and showed up as abandoned.
    // orders.status is a Postgres ENUM (pending, paid, failed, refunded, cancelled): asking for any other value
    // (e.g. 'generating', 'completed') makes the WHOLE query fail, so only real enum values may be listed here.
    const PAID_STATUSES = ['paid', 'refunded'];
    const PAGE = 1000;
    for (let from = 0; ; from += PAGE) {
      const { data: paidHub, error: paidErr } = await supabase
        .from('orders')
        .select('customer_email, customer_phone, created_at')
        .in('source_website', ['ankshaastra.com', 'miraclebaby.ankshaastra.com'])
        .in('status', PAID_STATUSES)
        .order('created_at', { ascending: false })
        .range(from, from + PAGE - 1);
      if (paidErr) { errors.push(`hub paid orders: ${paidErr.message}`); break; }
      for (const p of paidHub || []) markPaid(p.customer_email, p.customer_phone, p.created_at);
      if (!paidHub || paidHub.length < PAGE) break;
    }

    const { data: hubOrders, error } = await supabase
      .from('orders')
      .select('id, status, source_website, customer_name, customer_email, customer_phone, service_title, metadata, created_at')
      .in('source_website', ['ankshaastra.com', 'miraclebaby.ankshaastra.com'])
      // Only genuine "never completed" leads: still pending, or a payment
      // attempt that failed. Explicitly excludes 'refunded' (they DID pay —
      // not a missed lead) and 'cancelled' (already closed, no follow-up
      // needed) so those don't pollute the abandoned-cart list.
      .in('status', ['pending', 'failed'])
      .order('created_at', { ascending: false });

    if (error) {
      errors.push(`hub orders: ${error.message}`);
    } else {
      for (const o of hubOrders || []) {
        const meta = (o.metadata as Record<string, unknown>) || {};
        rows.push({
          service_name: canonicalServiceName(o.service_title),
          raw_service: String(o.service_title || ''),
          full_name: String(o.customer_name || ''),
          email: String(o.customer_email || ''),
          mobile: String(o.customer_phone || ''),
          address: buildAddress(meta.city || meta.customerCity, meta.pinCode || meta.pin_code),
          website: String(o.source_website || ''),
          status: String(o.status || ''),
          started_at: String(o.created_at || ''),
        });
      }
    }
  } catch (e: unknown) {
    errors.push(`hub orders: ${e instanceof Error ? e.message : String(e)}`);
  }

  // ── empower.ankshaastra.com — separate DB, fetched live from its own API ──
  try {
    const upstream = await fetch(EMPOWER_ORDERS_URL);
    if (!upstream.ok) {
      errors.push(`Empower orders API returned ${upstream.status}`);
    } else {
      const body = (await upstream.json()) as { orders?: Array<Record<string, unknown>> };
      for (const o of body.orders || []) {
        if (String(o.order_status || '').toUpperCase() === 'SUCCESS') {
          markPaid(o.email, o.mobile, o.order_created_at);
          continue;
        }
        rows.push({
          service_name: canonicalServiceName(o.package_type),
          raw_service: String(o.package_type || ''),
          full_name: String(o.name || ''),
          email: String(o.email || ''),
          mobile: String(o.mobile || ''),
          address: buildAddress(o.city, o.pin_code),
          website: 'empower.ankshaastra.com',
          status: String(o.order_status || ''),
          started_at: String(o.order_created_at || ''),
        });
      }
    }
  } catch (e: unknown) {
    errors.push(`Empower: ${e instanceof Error ? e.message : String(e)}`);
  }

  // Two sources are merged above (hub orders were sorted, Empower's were
  // not), so re-sort the combined list here — newest first — before it
  // goes anywhere (CSV export or the sheet sync below).
  // Drop abandoned attempts that were followed (or accompanied) by a successful payment.
  // Rows dropped here are also sent to the Apps Script as `remove_rows`, so it can DELETE
  // them from the sheet if they were added earlier (before the customer paid).
  const PAID_GRACE_MS = 30 * 60 * 1000;
  const paidRemoved: AbandonedRow[] = [];
  for (let i = rows.length - 1; i >= 0; i--) {
    const started = new Date(rows[i].started_at).getTime();
    const paid = Math.max(0, ...idKeys(rows[i].email, rows[i].mobile).map((k) => paidAt.get(k) || 0));
    // The paid order's time is its CREATION time, which can be earlier than the abandoned retry (customer opens checkout,
    // starts a second attempt a few minutes later, then finishes paying on the first). So a payment up to
    // PAID_GRACE_MS BEFORE the abandoned attempt also counts as "this customer paid".
    if (paid && paid >= started - PAID_GRACE_MS) paidRemoved.push(...rows.splice(i, 1));
  }

  // Orders with no name, email or mobile at all are empty records (they show up as blank grey rows
  // in the sheet with only "Name Check" + website) — nothing to follow up, so skip them.
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    const hasMobile = r.mobile.replace(/\D/g, '').replace(/^91/, '').length > 0;
    if (!r.full_name.trim() && !r.email.trim() && !hasMobile) rows.splice(i, 1);
  }

  rows.sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());

  // WhatsApp-button clicks from Empower go to the "Whatsapp Leads" tab, NOT Abandon Cart.
  const isWhatsApp = (r: AbandonedRow) => String(r.status).toUpperCase() === 'WHATSAPP_CLICK';
  const whatsappRows = rows.filter(isWhatsApp).map((r) => {
    const { date, time } = splitDateTimeIST(r.started_at);
    const ref = /Ref\s+(WA-[A-Z0-9]+)/i.exec(r.full_name)?.[1] || `${r.full_name}|${date}|${time}`;
    return { ref, full_name: r.full_name, mobile: normalizeMobile(r.mobile), status: 'WHATSAPP_CLICK', date, time };
  });
  const cartRows = rows.filter((r) => !isWhatsApp(r));

  // Same person + same service filling the form again and again within 1 hour = ONE sheet entry:
  // only the NEWEST attempt of each such burst is sent (rows are newest-first). The Apps Script then
  // updates that person's existing row instead of adding another one. (`cartRows` itself stays
  // complete for CSV/CRM.)  A fresh attempt more than 1 hour later still gets its own row.
  const BURST_MS = 60 * 60 * 1000;
  const lastKept = new Map<string, number>();
  const sheetSourceRows = cartRows.filter((r) => {
    const m = String(r.mobile || '').replace(/\D/g, '').slice(-10);
    const e = String(r.email || '').trim().toLowerCase();
    const who = m.length === 10 ? `m:${m}` : e ? `e:${e}` : '';
    if (!who) return true;
    const k = `${String(r.website).toLowerCase()}|${who}|${String(r.service_name).trim().toLowerCase()}`;
    const t = new Date(r.started_at).getTime();
    const prev = lastKept.get(k);
    if (prev !== undefined && Number.isFinite(t) && prev - t < BURST_MS) return false;
    lastKept.set(k, Number.isFinite(t) ? t : 0);
    return true;
  });

  // Push the current list straight into the Google Sheet.
  // Sheet layout (Abandon Cart tab): Service Name | Full Name | Email | Mobile | Address |
  // Website | Status | Date | Time | Comments | Sync Key | ...manual columns.
  // Newest first; the Apps Script puts new rows at the top and only updates Status on
  // existing ones, so the team's manual columns are never touched.
  const sheetRows = sheetSourceRows.map((r) => {
    const { date, time } = splitDateTimeIST(r.started_at);
    return {
      service_name: r.service_name,
      full_name: r.full_name,
      email: r.email,
      mobile: normalizeMobile(r.mobile),
      address: r.address,
      website: r.website,
      status: sheetStatus(r.status),
      date,
      time,
      sync_key: buildSyncKey(r.website, r.email, r.mobile, r.raw_service, r.started_at),
    };
  });

  // Every paying customer (key = 'e:email' or 'm:last10digits') + time of their latest payment.
  // The Apps Script removes sheet rows of these customers that were started before they paid.
  const paidContacts = [...paidAt.entries()].map(([key, paid_at]) => ({ key, paid_at }));

  const removeRows = paidRemoved.map((r) => {
    const { date, time } = splitDateTimeIST(r.started_at);
    return {
      email: r.email,
      mobile: normalizeMobile(r.mobile),
      service_name: r.service_name,
      website: r.website,
      date,
      time,
      sync_key: buildSyncKey(r.website, r.email, r.mobile, r.raw_service, r.started_at),
    };
  });

  // Same click / same trigger also refreshes the "Name Check Upsell" tab (runs in parallel).
  const upsellPromise = syncNameCheckUpsellSheet();

  let sheetSynced = false;
  try {
    const sheetRes = await fetch(getSheetSyncUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: process.env.SHEET_SYNC_SECRET || '',
        rows: sheetRows,
        whatsapp_rows: whatsappRows,
        remove_rows: removeRows,
        paid_contacts: paidContacts,
        paid_grace_ms: PAID_GRACE_MS,
        server_errors: errors,
      }),
    });
    const sheetBody = await sheetRes.json().catch(() => ({}));
    sheetSynced = sheetRes.ok && sheetBody.ok !== false;
    if (!sheetSynced) errors.push(`Google Sheet sync failed: ${sheetBody.error || sheetRes.status}`);
  } catch (e: unknown) {
    errors.push(`Google Sheet sync: ${e instanceof Error ? e.message : String(e)}`);
  }

  const upsell = await upsellPromise;
  if (!upsell.ok) errors.push(`Name Check Upsell sync failed: ${upsell.error || 'unknown'}`);

  return res.status(200).json({ count: cartRows.length, orders: cartRows, whatsappCount: whatsappRows.length, errors, sheetSynced, upsellOk: upsell.ok, upsellReports: upsell.count });
}
