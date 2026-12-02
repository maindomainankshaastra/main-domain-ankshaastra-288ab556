import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, AlertTriangle, RefreshCw, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

type HeldOrder = {
  orderId: string;
  createdAt: string;
  invoiceDate: string;
  customerName: string;
  totalAmount: number;
  status: "ready" | "still_unmatched" | "mixed_rates" | "needs_manual";
  products: string[];
  unmatched: string[];
  gstRate?: number;
  hsn?: string;
  note?: string;
};

type Result = { orderId: string; ok: boolean; invoiceNumber?: string; invoiceDate?: string; skipped?: string; error?: string };

async function call(body: Record<string, unknown>) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Not signed in");
  const res = await fetch("/api/admin/shop-held-orders", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

const STATUS_TEXT: Record<HeldOrder["status"], string> = {
  ready: "Ready",
  still_unmatched: "Product missing in catalog",
  mixed_rates: "Mixed GST rates",
  needs_manual: "Needs manual review",
};

/**
 * Shop Invoices > held orders. Orders whose products were missing from the tax catalog have no invoice (so they
 * are also missing from the Shop GSTR). After the catalog is fixed, this creates those invoices, dated on the
 * order date, with the right HSN + GST rate.
 */
export default function ShopHeldOrdersPanel({ onDone }: { onDone?: () => void }) {
  const [orders, setOrders] = useState<HeldOrder[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [sendEmail, setSendEmail] = useState(true);
  const [results, setResults] = useState<Result[] | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const json = await call({ action: "list" });
      setOrders(json.orders as HeldOrder[]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load held orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const ready = (orders || []).filter((o) => o.status === "ready");

  const run = async () => {
    if (!ready.length) return;
    const msg =
      `Create ${ready.length} invoice(s) now?\n\n` +
      `Each invoice is dated on its order date. ` +
      (sendEmail ? "The invoice email WILL be sent to the customer." : "No email will be sent.");
    if (!window.confirm(msg)) return;
    setRunning(true);
    try {
      const out: Result[] = [];
      // small batches keep each request well inside the serverless time limit
      for (let i = 0; i < ready.length; i += 3) {
        const batch = ready.slice(i, i + 3).map((o) => o.orderId);
        const json = await call({ action: "reprocess", orderIds: batch, sendEmail });
        out.push(...(json.results as Result[]));
      }
      setResults(out);
      const okCount = out.filter((r) => r.ok).length;
      toast[okCount === out.length ? "success" : "warning"](`${okCount} of ${out.length} invoices created`);
      await load();
      onDone?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Re-process failed");
    } finally {
      setRunning(false);
    }
  };

  if (orders === null && loading) return null;
  if (!orders?.length && !results) return null;

  return (
    <Alert className="mb-4 border-amber-300 bg-amber-50 text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>
        {orders?.length || 0} Shopify order(s) on hold: no invoice yet, so also missing from the GSTR
      </AlertTitle>
      <AlertDescription>
        <p className="mb-3 text-sm">
          These orders contain a product that was not in the tax catalog. After adding the product (HSN + GST) to the catalog, create
          their invoices here. The invoice date is the order date.
        </p>

        <div className="mb-3 overflow-x-auto rounded border bg-background/70 text-foreground">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="p-2">Order date</th>
                <th className="p-2">Customer</th>
                <th className="p-2">Product</th>
                <th className="p-2 text-right">Amount</th>
                <th className="p-2">Tax</th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {(orders || []).map((o) => (
                <tr key={o.orderId} className="border-t align-top">
                  <td className="p-2 whitespace-nowrap">{o.invoiceDate}</td>
                  <td className="p-2">{o.customerName || "-"}</td>
                  <td className="p-2">{o.products.join(", ")}</td>
                  <td className="p-2 text-right whitespace-nowrap">₹{o.totalAmount.toLocaleString("en-IN")}</td>
                  <td className="p-2 whitespace-nowrap">{o.status === "ready" ? `HSN ${o.hsn} @ ${o.gstRate}%` : "-"}</td>
                  <td className="p-2">
                    <span className={o.status === "ready" ? "text-green-700" : "text-red-700"}>{STATUS_TEXT[o.status]}</span>
                    {o.unmatched.length > 0 && <div className="text-xs text-muted-foreground">{o.unmatched.join(" | ")}</div>}
                    {o.status !== "ready" && o.note && <div className="text-xs text-muted-foreground">{o.note}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={run} disabled={running || !ready.length}>
            {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Create {ready.length} invoice{ready.length === 1 ? "" : "s"}
          </Button>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />
            Email the invoice to the customer
          </label>
          <Button size="sm" variant="outline" onClick={load} disabled={loading || running}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        {results && (
          <ul className="mt-3 space-y-1 text-sm">
            {results.map((r) => (
              <li key={r.orderId} className="flex items-start gap-2">
                {r.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-green-700" /> : <AlertTriangle className="mt-0.5 h-4 w-4 text-red-700" />}
                <span>
                  {r.ok ? `${r.invoiceNumber} (dated ${r.invoiceDate})` : r.error || r.skipped || "Failed"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </AlertDescription>
    </Alert>
  );
}
