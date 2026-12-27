import { getUserFromAuthHeader, hasModuleAccess } from '../lib/auth-api.js';
import { getSupabaseAdmin } from '../lib/supabase-admin.js';
import { MODULE_KEY } from '../lib/painting-orders.js';
import { orderCost } from '../lib/painting-prices.js';

/** Extra access: see the customer's amount and mark vendor invoices paid. The vendor must not get this one. */
const PAYMENTS_KEY = 'painting-payments';
const BUCKET = 'painting-invoices';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

type Req = {
  method?: string;
  headers?: { authorization?: string; Authorization?: string };
  body?: Record<string, unknown>;
};
type Res = { status: (n: number) => { json: (o: unknown) => void; end: () => void } };

/**
 * POST /api/admin/painting-orders
 *   { action: "list" }
 *   { action: "expected", id, date: "YYYY-MM-DD" | "" }  -> team sets the expected delivery date
 *   { action: "upload-url", id, ext }                    -> one-time link to upload the invoice file
 *   { action: "save-invoice", id, path, number, date, amount, dueDate }
 *   { action: "invoice-url", id }                        -> short-lived link to open the file
 *   { action: "payment", id, paidOn: "YYYY-MM-DD" | "", ref }   (payments access only)
 */
export default async function handler(req: Req, res: Res) {
  const user = await getUserFromAuthHeader(req.headers?.authorization || req.headers?.Authorization);
  if (!user || !(await hasModuleAccess(user.id, MODULE_KEY))) {
    return res.status(403).json({ error: 'You do not have access to painting orders' });
  }
  if (req.method !== 'POST') return res.status(405).end();

  const supabase = getSupabaseAdmin();
  const body = req.body || {};

  if (body.action === 'expected') {
    const date = String(body.date || '');
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'Invalid date' });
    const { error } = await supabase
      .from('painting_orders')
      .update({ expected_at: date || null, updated_at: new Date().toISOString() })
      .eq('shopify_order_id', String(body.id || ''));
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  const canPay = await hasModuleAccess(user.id, PAYMENTS_KEY);

  if (['upload-url', 'save-invoice', 'invoice-url', 'payment'].includes(String(body.action))) {
    const id = String(body.id || '');
    const { data: order } = await supabase
      .from('painting_orders')
      .select('invoice_path, paid_on')
      .eq('shopify_order_id', id)
      .maybeSingle();
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const save = async (patch: Record<string, unknown>) => {
      const { error } = await supabase
        .from('painting_orders')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('shopify_order_id', id);
      return error ? res.status(500).json({ error: error.message }) : res.status(200).json({ ok: true });
    };

    if (body.action === 'invoice-url') {
      if (!order.invoice_path) return res.status(404).json({ error: 'No invoice uploaded' });
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(order.invoice_path, 300);
      return error ? res.status(500).json({ error: error.message }) : res.status(200).json({ url: data.signedUrl });
    }

    if (body.action === 'payment') {
      if (!canPay) return res.status(403).json({ error: 'Only payments access can mark an invoice paid' });
      const paidOn = String(body.paidOn || '');
      if (paidOn && !DATE.test(paidOn)) return res.status(400).json({ error: 'Invalid date' });
      if (paidOn && !order.invoice_path) return res.status(400).json({ error: 'Upload the invoice first' });
      return save({ paid_on: paidOn || null, payment_ref: paidOn ? String(body.ref || '').slice(0, 100) : null });
    }

    if (order.paid_on && !canPay) return res.status(400).json({ error: 'This invoice is already paid' });

    if (body.action === 'upload-url') {
      const ext = String(body.ext || '').toLowerCase();
      if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) return res.status(400).json({ error: 'Upload a PDF, JPG or PNG' });
      const path = `${id}/${Date.now()}.${ext}`;
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
      return error ? res.status(500).json({ error: error.message }) : res.status(200).json({ path, token: data.token });
    }

    const path = String(body.path || order.invoice_path || '');
    const amount = Number(body.amount);
    const date = String(body.date || '');
    const dueDate = String(body.dueDate || '');
    if (!path.startsWith(`${id}/`)) return res.status(400).json({ error: 'Choose the invoice file' });
    if (!(amount > 0) || !DATE.test(date) || !DATE.test(dueDate)) {
      return res.status(400).json({ error: 'Fill amount, invoice date and due date' });
    }
    return save({
      invoice_path: path,
      invoice_number: String(body.number || '').slice(0, 60),
      invoice_date: date,
      invoice_amount: amount,
      invoice_due_date: dueDate,
    });
  }

  const { data, error } = await supabase
    .from('painting_orders')
    .select('*')
    .order('ordered_at', { ascending: false })
    .limit(1000);
  if (error) return res.status(500).json({ error: error.message });
  const orders = (data || []).map((o: any) => ({
    ...o,
    amount: canPay ? o.amount : null,
    expected_cost: orderCost(o.items),
  }));
  return res.status(200).json({ ok: true, orders, canPay });
}
