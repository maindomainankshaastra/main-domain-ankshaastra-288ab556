import { getSupabaseAdmin } from './supabase-admin.js';
import { sendEmail } from './email-engine.js';

const SHOP = 'shop.ankshaastra.com';

/** Email admins when a person has to act (the month is already filed). */
async function alertAdmins(invoiceNumber: string, orderName: string) {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.from('user_roles').select('user_id').in('role', ['admin', 'super_admin']);
  const ids = [...new Set(((data || []) as Array<{ user_id: string }>).map((r) => r.user_id))];
  for (const id of ids) {
    try {
      const { data: u } = await supabase.auth.admin.getUserById(id);
      if (!u?.user?.email) continue;
      await sendEmail({
        to: u.user.email,
        subject: `Credit note may be needed: ${invoiceNumber}`,
        html: `<p>Shopify order ${orderName.replace(/[<>&]/g, '')} was cancelled, but the GSTR-1 for invoice ${invoiceNumber} is already filed.</p><p>The invoice was <b>not</b> changed. Please ask your CA about a credit note.</p>`,
        sourceWebsite: SHOP,
      });
    } catch (e) {
      console.warn('[cancel-shop-invoice] alert email failed:', e);
    }
  }
}

/**
 * Shopify "orders/cancelled": mark the order's invoice "cancelled". The invoice and its number are kept;
 * GST reports only load "paid" and "generating" invoices, so it drops out of their totals.
 * An invoice in a month already marked filed is left as it is.
 */
export async function cancelShopInvoice(shopifyOrder: { id?: unknown; name?: unknown }): Promise<void> {
  const supabase = getSupabaseAdmin();
  // Same key the webhook uses when it creates the order.
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select('id')
    .eq('razorpay_payment_id', `shopify_${shopifyOrder.id}`)
    .maybeSingle();
  if (orderError) throw orderError;
  if (!order) return; // never invoiced (for example a COD order still on hold)

  const { data: invoices, error } = await supabase
    .from('invoices')
    .select('id, invoice_number, invoice_date, status')
    .eq('order_id', order.id);
  if (error) throw error;

  for (const invoice of invoices || []) {
    if (invoice.status === 'cancelled') continue;
    const period = String(invoice.invoice_date).slice(0, 7); // YYYY-MM
    const { data: filed, error: filedError } = await supabase
      .from('gstr_export_runs')
      .select('status')
      .in('filing_period', [period, `${period}|${SHOP}`])
      .eq('status', 'filed')
      .limit(1);
    if (filedError) throw filedError; // unknown filing state: change nothing, Shopify retries
    if (filed?.length) {
      await alertAdmins(invoice.invoice_number, String(shopifyOrder.name || shopifyOrder.id));
      continue;
    }
    const { error: updateError } = await supabase.from('invoices').update({ status: 'cancelled' }).eq('id', invoice.id);
    if (updateError) throw updateError;
  }
}
