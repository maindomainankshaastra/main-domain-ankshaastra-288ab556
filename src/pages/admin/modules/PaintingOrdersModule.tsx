import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type PaintingOrder = {
  shopify_order_id: string;
  order_name: string;
  ordered_at: string;
  customer_name: string;
  phone: string;
  address: string;
  payment_mode: string;
  amount: number;
  items: Array<{ name: string; quantity: number; image: string; options: Array<{ name: string; value: string }> }>;
  status: string;
  courier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  dispatched_at: string | null;
  expected_at: string | null;
  delivered_at: string | null;
  expected_cost: number | null;
  invoice_path: string | null;
  invoice_number: string | null;
  invoice_date: string | null;
  invoice_amount: number | null;
  invoice_due_date: string | null;
  paid_on: string | null;
  payment_ref: string | null;
};

const rupees = (n: number) => `₹${Number(n).toLocaleString("en-IN")}`;
const today = () => new Date().toLocaleDateString("en-CA");
const monthOf = (v: string) => new Date(v).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

const STATUS: Record<string, string> = {
  all: "All",
  new: "New",
  dispatched: "Dispatched",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const day = (v: string | null) =>
  v ? new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-";

async function api(body: Record<string, unknown>) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/admin/painting-orders", {
    method: "POST",
    headers: { Authorization: `Bearer ${data.session?.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

/** Month by month (by order date): price list cost, invoices received, paid and still due. */
function MonthSummary({ orders }: { orders: PaintingOrder[] }) {
  const months = new Map<string, { cost: number; invoiced: number; paid: number; due: number; overdue: number; missing: number }>();
  for (const o of orders) {
    if (o.status === "cancelled" && !o.invoice_path) continue;
    const key = monthOf(o.ordered_at);
    const m = months.get(key) ?? { cost: 0, invoiced: 0, paid: 0, due: 0, overdue: 0, missing: 0 };
    m.cost += o.expected_cost ?? 0;
    if (o.invoice_path) {
      const amount = Number(o.invoice_amount) || 0;
      m.invoiced += amount;
      if (o.paid_on) m.paid += amount;
      else {
        m.due += amount;
        if (o.invoice_due_date && o.invoice_due_date < today()) m.overdue += amount;
      }
    } else m.missing += 1;
    months.set(key, m);
  }
  if (!months.size) return null;
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            {["Month", "As per price list", "Invoiced", "Paid", "Due", "Overdue", "Invoice not received"].map((h) => (
              <th key={h} className="p-2 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...months].map(([month, m]) => (
            <tr key={month} className="border-b border-border last:border-0">
              <td className="p-2">{month}</td>
              <td className="p-2">{rupees(m.cost)}</td>
              <td className="p-2">{rupees(m.invoiced)}</td>
              <td className="p-2">{rupees(m.paid)}</td>
              <td className="p-2">{rupees(m.due)}</td>
              <td className="p-2">{rupees(m.overdue)}</td>
              <td className="p-2">{m.missing} order(s)</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Invoice upload for the vendor; payment marking for people with payments access. */
function VendorInvoice({ order: o, canPay, reload }: { order: PaintingOrder; canPay: boolean; reload: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    number: o.invoice_number ?? "",
    amount: String(o.invoice_amount ?? o.expected_cost ?? ""),
    date: o.invoice_date ?? "",
    dueDate: o.invoice_due_date ?? "",
  });
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);
  const id = o.shopify_order_id;
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const upload = () =>
    run(async () => {
      let path = o.invoice_path ?? "";
      if (file) {
        const target = await api({ action: "upload-url", id, ext: file.name.split(".").pop() });
        const { error } = await supabase.storage.from("painting-invoices").uploadToSignedUrl(target.path, target.token, file);
        if (error) throw error;
        path = target.path;
      }
      await api({ action: "save-invoice", id, path, ...form });
      toast.success("Invoice saved");
      setFile(null);
      reload();
    });

  const open = () => run(async () => {
    const { url } = await api({ action: "invoice-url", id });
    window.location.assign(url);
  });

  const pay = (paidOn: string) => run(async () => {
    await api({ action: "payment", id, paidOn, ref });
    reload();
  });

  const state = !o.invoice_path
    ? "Invoice not received"
    : o.paid_on
      ? `Paid on ${day(o.paid_on)}${o.payment_ref ? ` (${o.payment_ref})` : ""}`
      : `${o.invoice_due_date && o.invoice_due_date < today() ? "Overdue" : "Payment due"}: ${day(o.invoice_due_date)}`;
  const differs = o.invoice_path && o.expected_cost !== null && Number(o.invoice_amount) !== o.expected_cost;

  return (
    <div className="border-t border-border pt-3 space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">
          Vendor cost: {o.expected_cost === null ? "price not found (check size and type)" : rupees(o.expected_cost)}
        </span>
        <Badge variant={o.invoice_path ? "outline" : "secondary"}>{state}</Badge>
        {o.invoice_path && <Button size="sm" variant="outline" disabled={busy} onClick={open}>View invoice</Button>}
      </div>
      {differs && <p className="text-destructive">Invoice amount {rupees(Number(o.invoice_amount))} does not match the price list.</p>}

      {(!o.paid_on || canPay) && (
        <div className="flex flex-wrap items-end gap-2">
          <label>Invoice file<Input type="file" accept=".pdf,.jpg,.jpeg,.png" className="h-9 w-56" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <label>Invoice no.<Input className="h-9 w-32" value={form.number} onChange={set("number")} /></label>
          <label>Amount (₹)<Input type="number" className="h-9 w-28" value={form.amount} onChange={set("amount")} /></label>
          <label>Invoice date<Input type="date" className="h-9 w-40" value={form.date} onChange={set("date")} /></label>
          <label>Due date<Input type="date" className="h-9 w-40" value={form.dueDate} onChange={set("dueDate")} /></label>
          <Button size="sm" disabled={busy || (!file && !o.invoice_path)} onClick={upload}>
            {o.invoice_path ? "Update invoice" : "Upload invoice"}
          </Button>
        </div>
      )}

      {canPay && o.invoice_path && (
        <div className="flex flex-wrap items-center gap-2">
          {o.paid_on ? (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => pay("")}>Mark as not paid</Button>
          ) : (
            <>
              <Input className="h-9 w-48" placeholder="UTR / reference" value={ref} onChange={(e) => setRef(e.target.value)} />
              <Button size="sm" disabled={busy} onClick={() => pay(today())}>Mark as paid</Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function PaintingOrdersModule() {
  const [orders, setOrders] = useState<PaintingOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [canPay, setCanPay] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  const load = useCallback(async () => {
    try {
      const { orders: list, canPay: pay } = (await api({ action: "list" })) as { orders: PaintingOrder[]; canPay: boolean };
      setCanPay(pay);
      if (seen.current) {
        const fresh = list.filter((o) => !seen.current!.has(o.shopify_order_id));
        if (fresh.length) toast.success(`🔔 New painting order: ${fresh.map((o) => o.order_name).join(", ")}`);
      }
      seen.current = new Set(list.map((o) => o.shopify_order_id));
      setOrders(list);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [load]);

  const saveExpected = async (id: string, date: string) => {
    try {
      await api({ action: "expected", id, date });
      toast.success("Expected delivery date saved");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  };

  const shown = orders.filter((o) => filter === "all" || o.status === filter);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Vastu Painting Orders</h2>
        <p className="text-sm text-muted-foreground">Orders from the Shopify store. The list refreshes every minute.</p>
      </div>

      <MonthSummary orders={orders} />

      <div className="flex flex-wrap gap-2">
        {Object.entries(STATUS).map(([key, label]) => (
          <Button key={key} size="sm" variant={filter === key ? "default" : "outline"} onClick={() => setFilter(key)}>
            {label} ({key === "all" ? orders.length : orders.filter((o) => o.status === key).length})
          </Button>
        ))}
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && !shown.length && <p className="text-sm text-muted-foreground">No orders here yet.</p>}

      {shown.map((o) => (
        <div key={o.shopify_order_id} className="rounded-lg border border-border p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">{o.order_name}</span>
            <Badge variant="outline">{STATUS[o.status] ?? o.status}</Badge>
          </div>

          {o.items.map((item, i) => (
            <div key={i} className="flex gap-3">
              {item.image ? (
                <a href={item.image} target="_blank" rel="noreferrer">
                  <img src={item.image} alt={item.name} className="h-24 w-24 rounded-md border border-border object-cover" />
                </a>
              ) : (
                <div className="h-24 w-24 rounded-md border border-border flex items-center justify-center text-xs text-muted-foreground">
                  No image
                </div>
              )}
              <div className="text-sm">
                <p className="font-medium">{item.name} × {item.quantity}</p>
                {item.options.map((opt, j) => (
                  <p key={j}><span className="text-muted-foreground">{opt.name}:</span> {opt.value}</p>
                ))}
              </div>
            </div>
          ))}

          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p>{o.customer_name} · {o.phone}</p>
              <p className="text-muted-foreground">{o.address}</p>
              <p>{canPay ? `${rupees(o.amount)} · ` : ""}{o.payment_mode}</p>
            </div>
            <div>
              <p>Ordered: {day(o.ordered_at)}</p>
              <p>Dispatched: {day(o.dispatched_at)}</p>
              <p>Delivered: {day(o.delivered_at)}</p>
              <p>
                Courier: {o.courier || "-"}{" "}
                {o.tracking_url ? (
                  <a className="underline" href={o.tracking_url} target="_blank" rel="noreferrer">
                    {o.tracking_number || "Track"}
                  </a>
                ) : o.tracking_number}
              </p>
              <label className="flex items-center gap-2 pt-1">
                Expected delivery:
                <Input
                  key={o.expected_at ?? ""}
                  type="date"
                  className="h-8 w-40"
                  defaultValue={o.expected_at ?? ""}
                  onBlur={(e) => e.target.value !== (o.expected_at ?? "") && saveExpected(o.shopify_order_id, e.target.value)}
                />
              </label>
            </div>
          </div>

          <VendorInvoice order={o} canPay={canPay} reload={load} />
        </div>
      ))}
    </div>
  );
}
