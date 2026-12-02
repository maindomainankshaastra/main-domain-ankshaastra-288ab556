import { getSupabaseAdmin } from './supabase-admin.js';
import { calculateGst, round2 } from './gst.js';
import { CONNECTED_SITES } from './connected-sites.js';
import { normalizeProductKey } from './shop-line-items.js';
import { processInvoiceJob, istDateString } from './invoice-engine.js';
import { resolveBusinessStateCode } from './build-invoice-template.js';
import { stateCodeFromName } from './indian-states.js';

/**
 * Held Shopify orders.
 *
 * When a Shopify order contains a product that is missing from `product_catalog`, the webhook
 * (see shop-line-items.ts) saves the order but does NOT create an invoice, and flags it with
 * metadata.taxReview.required = true. Once the catalog is fixed, this module re-matches those orders
 * and generates the invoice with the correct HSN + GST rate.
 *
 * - The invoice is dated on the ORDER date (IST), so a November order lands in the November GSTR.
 * - Nothing is guessed: any line that still has no catalog match keeps the order on hold.
 * - Orders whose lines fall into different GST rates are not auto-split here (listed as "needs manual").
 */

type Obj = Record<string, any>;
type CatalogRow = { sku: string | null; title: string; gst_rate: number | string; hsn_sac_code: string | null };

const SHOP = CONNECTED_SITES.SHOP;
const HSN_RE = /^(\d{4}|\d{6}|\d{8})$/;

export type HeldOrderStatus =
  | 'ready' // every line matches the catalog now -> can be re-processed
  | 'still_unmatched' // at least one product is still missing from the catalog
  | 'mixed_rates' // lines fall into different GST rates (needs a manual split)
  | 'needs_manual'; // unusual data (no lines, negative remainder, other hold reason ...)

export type HeldOrderInfo = {
  orderId: string;
  createdAt: string;
  invoiceDate: string;
  customerName: string;
  paymentId: string | null;
  totalAmount: number;
  status: HeldOrderStatus;
  products: string[];
  unmatched: string[];
  gstRate?: number;
  hsn?: string;
  note?: string;
};

type Resolved = {
  info: HeldOrderInfo;
  /** Patch for orders.metadata + service_title; only present for 'ready' orders. */
  patch?: { metadata: Obj; serviceTitle: string; subtotal: number; gstTotal: number; grandTotal: number };
};

async function loadCatalog() {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('product_catalog')
    .select('sku, title, gst_rate, hsn_sac_code')
    .eq('is_active', true)
    .contains('source_websites', [SHOP]);
  if (error) throw new Error(`Catalog lookup failed: ${error.message}`);
  return buildCatalog((data || []) as CatalogRow[]);
}

/** Pure (no DB): builds the lookup maps from catalog rows. Exported for tests. */
export function buildCatalog(rows: CatalogRow[]) {
  const valid = rows.filter((r) => HSN_RE.test(String(r.hsn_sac_code || '').trim()) && Number.isFinite(Number(r.gst_rate)));
  const byTitle = new Map<string, CatalogRow>();
  const bySku = new Map<string, CatalogRow>();
  for (const r of valid) {
    byTitle.set(normalizeProductKey(r.title), r);
    if (r.sku) bySku.set(String(r.sku).trim().toLowerCase(), r);
  }
  // Longest title first, so "Foo Bar" wins over "Foo" when matching "Foo Bar - 12 x 17 / Rolled Canvas".
  const titlesLongestFirst = [...byTitle.keys()].sort((a, b) => b.length - a.length);
  return { byTitle, bySku, titlesLongestFirst };
}

type Catalog = ReturnType<typeof buildCatalog>;

/**
 * A held order only kept each line's final display name ("<product title> - <variant>"), not the
 * separate title/variant/sku. So: exact name -> sku -> catalog title that the name starts with
 * (followed by the " - variant" part). Ambiguity is avoided by taking the longest matching title.
 */
function matchLine(line: Obj, cat: Catalog): CatalogRow | undefined {
  const name = normalizeProductKey(String(line.name || line.title || ''));
  if (line.sku) {
    const bySku = cat.bySku.get(String(line.sku).trim().toLowerCase());
    if (bySku) return bySku;
  }
  if (!name) return undefined;
  const exact = cat.byTitle.get(name);
  if (exact) return exact;
  const prefix = cat.titlesLongestFirst.find((t) => name.startsWith(`${t}-`));
  return prefix ? cat.byTitle.get(prefix) : undefined;
}

/** Pure (no DB): decides what to do with one held order. Exported for tests. */
export function resolveOne(order: Obj, cat: Catalog, businessState: string): Resolved {
  const meta: Obj = (order.metadata as Obj) || {};
  const lines: Obj[] = (Array.isArray(meta.lineItems) ? meta.lineItems : []).filter((l: Obj) => Number(l?.amount) > 0);
  const total = round2(Number(order.total_amount || order.amount || 0));
  const orderDate = new Date(order.created_at);

  const base: HeldOrderInfo = {
    orderId: String(order.id),
    createdAt: String(order.created_at),
    invoiceDate: istDateString(orderDate),
    customerName: String(order.customer_name || ''),
    paymentId: order.razorpay_payment_id ? String(order.razorpay_payment_id) : null,
    totalAmount: total,
    status: 'needs_manual',
    products: lines.map((l) => String(l.name || l.title || '')),
    unmatched: [],
  };

  const reason = String(meta.taxReview?.reason || '');
  if (reason && reason !== 'unmatched_products') {
    return { info: { ...base, note: `Hold reason "${reason}" cannot be released automatically; review this order.` } };
  }
  if (!lines.length) {
    return { info: { ...base, note: 'Order has no product lines saved; create the invoice manually.' } };
  }

  const matched: Array<{ line: Obj; row: CatalogRow }> = [];
  const unmatched: string[] = [];
  for (const line of lines) {
    const row = matchLine(line, cat);
    if (row) matched.push({ line, row });
    else unmatched.push(String(line.name || line.title || 'Unnamed product'));
  }
  if (unmatched.length) {
    return { info: { ...base, status: 'still_unmatched', unmatched, note: 'Add these products to the catalog first.' } };
  }

  const rates = new Set(matched.map((m) => Number(m.row.gst_rate)));
  if (rates.size > 1) {
    return {
      info: {
        ...base,
        status: 'mixed_rates',
        note: `Lines have different GST rates (${[...rates].join('%, ')}%): this needs one invoice per rate; create them manually.`,
      },
    };
  }

  const rate = [...rates][0];
  const goodsSum = round2(matched.reduce((s, m) => s + Number(m.line.amount), 0));
  const remainder = round2(total - goodsSum);
  if (remainder < -1) {
    return { info: { ...base, note: 'Order total is lower than the sum of its lines; review this order.' } };
  }
  // The order total also carries shipping / COD. The split between the two is not stored on a held
  // order; both are taxed at the same rate and printed as one shipping line. Sub-rupee drift is
  // absorbed by the invoice builder.
  const shippingShare = remainder >= 1 ? remainder : 0;

  const enriched = matched.map(({ line, row }) => ({
    name: String(line.name || line.title || ''),
    quantity: Math.max(1, Number(line.quantity) || 1),
    amount: round2(Number(line.amount)),
    ...(Number(line.listAmount) > Number(line.amount) ? { listAmount: round2(Number(line.listAmount)) } : {}),
    hsn: String(row.hsn_sac_code).trim(),
    uom: String(line.uom || 'NOS').trim().toUpperCase() || 'NOS',
  }));

  const byHsn = new Map<string, number>();
  for (const l of enriched) byHsn.set(l.hsn, round2((byHsn.get(l.hsn) || 0) + l.amount));
  const principalHsn = [...byHsn.entries()].sort((a, b) => b[1] - a[1])[0][0];

  const customerStateCode =
    String(meta.customerStateCode || '') || stateCodeFromName(String(meta.customerState || '')) || businessState;
  const gst = calculateGst({
    amount: total,
    isGstInclusive: true,
    gstRate: rate,
    businessStateCode: businessState,
    customerStateCode,
  });

  const serviceTitle =
    enriched
      .map((l) => (l.quantity > 1 ? `${l.name} x${l.quantity}` : l.name))
      .join(', ')
      .slice(0, 250) || 'Shop order';

  return {
    info: { ...base, status: 'ready', gstRate: rate, hsn: principalHsn },
    patch: {
      serviceTitle,
      subtotal: gst.subtotal,
      gstTotal: gst.gstTotal,
      grandTotal: gst.grandTotal,
      metadata: {
        ...meta,
        gstRate: rate,
        hsnCode: principalHsn,
        lineItems: enriched,
        shippingShare,
        codShare: 0,
      },
    },
  };
}

async function loadHeldOrders(orderIds?: string[]): Promise<Obj[]> {
  const supabase = getSupabaseAdmin();
  let q = supabase
    .from('orders')
    .select('*')
    .eq('source_website', SHOP)
    .filter('metadata->taxReview->>required', 'eq', 'true')
    .order('created_at', { ascending: true })
    .limit(200);
  if (orderIds?.length) q = q.in('id', orderIds);
  const { data, error } = await q;
  if (error) throw new Error(`Could not load held orders: ${error.message}`);
  const orders = (data || []) as Obj[];
  if (!orders.length) return [];

  // Only orders that still have NO (non-deleted) invoice are "held".
  const { data: invs } = await supabase
    .from('invoices')
    .select('order_id')
    .in('order_id', orders.map((o) => o.id))
    .is('deleted_at', null);
  const withInvoice = new Set((invs || []).map((i: Obj) => String(i.order_id)));
  return orders.filter((o) => !withInvoice.has(String(o.id)));
}

async function businessStateCode(): Promise<string> {
  const { data } = await getSupabaseAdmin().from('gst_config').select('*').limit(1).single();
  return resolveBusinessStateCode(data as Record<string, unknown>);
}

/** Held orders with a dry-run of what would happen to each. Nothing is written. */
export async function listHeldOrders(): Promise<HeldOrderInfo[]> {
  const [orders, cat, biz] = await Promise.all([loadHeldOrders(), loadCatalog(), businessStateCode()]);
  return orders.map((o) => resolveOne(o, cat, biz).info);
}

export type ReprocessResult = {
  orderId: string;
  ok: boolean;
  invoiceNumber?: string;
  invoiceDate?: string;
  skipped?: string;
  error?: string;
};

/** Generates the missing invoices for the given held orders (only those that are 'ready'). */
export async function reprocessHeldOrders(orderIds: string[], opts: { sendEmail: boolean }): Promise<ReprocessResult[]> {
  const supabase = getSupabaseAdmin();
  const [orders, cat, biz] = await Promise.all([loadHeldOrders(orderIds), loadCatalog(), businessStateCode()]);
  const results: ReprocessResult[] = [];

  // Oldest first, so invoice numbers follow the order dates as closely as possible.
  for (const order of orders) {
    const { info, patch } = resolveOne(order, cat, biz);
    if (info.status !== 'ready' || !patch) {
      results.push({ orderId: info.orderId, ok: false, skipped: info.note || `Status: ${info.status}` });
      continue;
    }
    try {
      // 1) write the resolved tax data onto the order (taxReview stays "required" until the invoice exists)
      const { error: upErr } = await supabase
        .from('orders')
        .update({
          metadata: patch.metadata,
          service_title: patch.serviceTitle,
          amount: patch.subtotal,
          gst_amount: patch.gstTotal,
          total_amount: patch.grandTotal,
        })
        .eq('id', info.orderId);
      if (upErr) throw new Error(upErr.message);

      // 2) generate the invoice, dated on the order date
      const out = (await processInvoiceJob(info.orderId, {
        paymentId: info.paymentId || undefined,
        invoiceDate: info.invoiceDate,
        skipDelivery: !opts.sendEmail,
      })) as { invoiceId?: string; invoiceNumber?: string };
      if (!out.invoiceId) throw new Error('Invoice was not created (another generation may be in progress); try again.');

      // 3) release the hold
      await supabase
        .from('orders')
        .update({
          metadata: {
            ...patch.metadata,
            taxReview: {
              ...((order.metadata as Obj)?.taxReview || {}),
              required: false,
              resolvedAt: new Date().toISOString(),
              resolvedBy: 'reprocess-held-orders',
            },
          },
        })
        .eq('id', info.orderId);

      results.push({ orderId: info.orderId, ok: true, invoiceNumber: out.invoiceNumber, invoiceDate: info.invoiceDate });
    } catch (e) {
      results.push({ orderId: info.orderId, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return results;
}
