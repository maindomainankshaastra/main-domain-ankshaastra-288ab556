import { getSupabaseAdmin } from './supabase-admin.js';
import { sendEmail } from './email-engine.js';

type Obj = Record<string, any>;

/**
 * Which products count as a painting: the title contains "painting", or it is in this list.
 * Add painting names here exactly as they appear in Shopify.
 */
const PAINTING_NAMES: string[] = [];

export const MODULE_KEY = 'painting-orders';

const RANK: Record<string, number> = { new: 0, dispatched: 1, out_for_delivery: 2, delivered: 3, cancelled: 4 };
const str = (v: unknown) => String(v ?? '').trim();
const esc = (s: unknown) => str(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const isPainting = (title: string) =>
  /painting|पेंटिंग/i.test(title) || PAINTING_NAMES.some((n) => n.trim().toLowerCase() === title.toLowerCase());

/** Topics that exist only for tracking. They must never reach the invoice code. */
export const TRACKING_ONLY_TOPICS = [
  'orders/updated',
  'orders/cancelled',
  'fulfillments/create',
  'fulfillments/update',
  'fulfillment_events/create',
];

function statusFromShipment(shipment: string): string {
  if (shipment === 'delivered') return 'delivered';
  if (shipment === 'out_for_delivery') return 'out_for_delivery';
  return 'dispatched';
}

/** Tracking columns from a Shopify fulfilment or fulfilment event. */
function trackingPatch(f: Obj, isEvent: boolean): Obj {
  const shipment = str(isEvent ? f.status : f.shipment_status);
  if (str(f.status) === 'cancelled' || str(f.status) === 'failure') return {};
  const patch: Obj = { status: statusFromShipment(shipment) };
  if (!isEvent) {
    const courier = str(f.tracking_company);
    const number = str(f.tracking_number) || str(f.tracking_numbers?.[0]);
    const url = str(f.tracking_url) || str(f.tracking_urls?.[0]);
    if (courier) patch.courier = courier;
    if (number) patch.tracking_number = number;
    if (/^https:\/\//i.test(url)) patch.tracking_url = url;
    if (f.created_at) patch.dispatched_at = f.created_at;
  }
  if (f.estimated_delivery_at) patch.expected_at = str(f.estimated_delivery_at).slice(0, 10);
  if (patch.status === 'delivered') patch.delivered_at = f.happened_at || f.updated_at || new Date().toISOString();
  return patch;
}

/** Product image and option names (Size, Type) from the store's public product list. */
async function shopProducts(shopDomain: string, ids: Set<string>): Promise<Map<string, Obj>> {
  const found = new Map<string, Obj>();
  try {
    for (let page = 1; page <= 5 && found.size < ids.size; page++) {
      const res = await fetch(`https://${shopDomain}/products.json?limit=250&page=${page}`, {
        signal: AbortSignal.timeout(4000),
      });
      const products: Obj[] = res.ok ? ((await res.json()) as Obj).products || [] : [];
      for (const p of products) if (ids.has(str(p.id))) found.set(str(p.id), p);
      if (products.length < 250) break;
    }
  } catch (e) {
    console.warn('[painting-orders] product details not loaded:', e);
  }
  return found;
}

async function buildItems(lines: Obj[], shopDomain: string) {
  const products = await shopProducts(shopDomain, new Set(lines.map((l) => str(l.product_id))));
  return lines.map((l) => {
    const product = products.get(str(l.product_id));
    const variant = product?.variants?.find((v: Obj) => str(v.id) === str(l.variant_id));
    const options: Array<{ name: string; value: string }> = [];
    (product?.options || []).forEach((o: Obj, i: number) => {
      const value = str(variant?.[`option${i + 1}`]);
      if (value && value !== 'Default Title') options.push({ name: str(o.name), value });
    });
    if (!options.length && str(l.variant_title)) options.push({ name: 'Variant', value: str(l.variant_title) });
    for (const p of l.properties || []) {
      if (str(p.name) && !str(p.name).startsWith('_')) options.push({ name: str(p.name), value: str(p.value) });
    }
    return {
      name: str(l.title),
      quantity: Number(l.quantity) || 1,
      image: str(variant?.featured_image?.src) || str(product?.images?.[0]?.src),
      options,
    };
  });
}

/** Email everyone who has this module. A mail problem never fails the webhook. */
async function notify(row: Obj, what: string) {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('admin_module_permissions')
      .select('user_id')
      .eq('module', MODULE_KEY)
      .eq('can_view', true);
    const names = (row.items || []).map((i: Obj) => i.name).join(', ');
    for (const { user_id } of (data || []) as Array<{ user_id: string }>) {
      const { data: u } = await supabase.auth.admin.getUserById(user_id);
      if (!u?.user?.email) continue;
      await sendEmail({
        to: u.user.email,
        subject: `Painting order ${row.order_name}: ${what}`,
        html: `<p><b>${esc(what)}</b></p><p>Order: ${esc(row.order_name)}<br>Customer: ${esc(row.customer_name)}<br>Painting: ${esc(names)}<br>Courier: ${esc(row.courier) || '-'} ${esc(row.tracking_number)}</p>`,
        sourceWebsite: 'shop.ankshaastra.com',
      });
    }
  } catch (e) {
    console.warn('[painting-orders] notification email failed:', e);
  }
}

/** Save what a Shopify webhook says about a painting order. Orders without a painting are ignored. */
export async function trackPaintingOrder(topic: string, payload: Obj, shopDomain: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  const isOrder = topic.startsWith('orders/');
  const orderId = str(isOrder ? payload.id : payload.order_id);
  if (!orderId) return;

  const { data: existing } = await supabase
    .from('painting_orders')
    .select('*')
    .eq('shopify_order_id', orderId)
    .maybeSingle();

  let patch: Obj = {};
  if (isOrder) {
    const lines = (payload.line_items || []).filter((l: Obj) => isPainting(str(l.title)));
    if (!lines.length) return;
    for (const f of payload.fulfillments || []) Object.assign(patch, trackingPatch(f, false));
    if (payload.cancelled_at) Object.assign(patch, { status: 'cancelled', cancelled_at: payload.cancelled_at });

    if (!existing) {
      const a = payload.shipping_address || payload.billing_address || {};
      const row = {
        shopify_order_id: orderId,
        order_name: str(payload.name),
        ordered_at: payload.created_at || new Date().toISOString(),
        customer_name: str(a.name) || [str(payload.customer?.first_name), str(payload.customer?.last_name)].join(' ').trim(),
        phone: str(payload.phone) || str(a.phone) || str(payload.customer?.phone),
        email: str(payload.email),
        address: [a.address1, a.address2, a.city, a.province, a.zip].map(str).filter(Boolean).join(', '),
        payment_mode: /cod|cash on delivery/i.test((payload.payment_gateway_names || []).join(' ')) ? 'COD' : 'Prepaid',
        amount: Number(payload.total_price) || 0,
        items: await buildItems(lines, shopDomain),
        ...patch,
      };
      const { error } = await supabase.from('painting_orders').insert(row);
      if (!error) return notify(row, 'New order');
      if (error.code !== '23505') throw error; // 23505: another webhook added it a moment ago
      return;
    }
  } else {
    if (!existing) return;
    patch = trackingPatch(payload, topic === 'fulfillment_events/create');
  }
  if (!existing) return;

  // A late or repeated webhook must not move the status backwards.
  if (patch.status && RANK[patch.status] <= RANK[existing.status]) delete patch.status;
  if (existing.dispatched_at) delete patch.dispatched_at;
  if (existing.delivered_at) delete patch.delivered_at;
  if (existing.cancelled_at) delete patch.cancelled_at;
  if (!Object.keys(patch).length) return;

  const { error } = await supabase
    .from('painting_orders')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('shopify_order_id', orderId);
  if (error) throw error;

  if (patch.status) {
    const what: Record<string, string> = {
      dispatched: 'Dispatched',
      out_for_delivery: 'Out for delivery',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
    };
    await notify({ ...existing, ...patch }, what[patch.status]);
  }
}
