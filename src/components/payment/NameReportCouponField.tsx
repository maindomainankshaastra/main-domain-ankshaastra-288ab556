import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NameReportCoupon, parseNameReportCoupon } from "@/lib/name-report-coupons";

export default function NameReportCouponField({ code, onChange }: { code: NameReportCoupon; onChange: (code: NameReportCoupon) => void }) {
  const [entry, setEntry] = useState("");
  const [error, setError] = useState("");
  const apply = () => {
    try {
      if (!entry.trim()) throw new Error("Please enter a coupon code.");
      onChange(parseNameReportCoupon(entry));
      setEntry("");
      setError("");
    } catch (e) { setError((e as Error).message); }
  };
  return <div style={{ "--background": "38 67% 96%", "--card": "0 0% 100%", "--foreground": "0 0% 17%", "--muted-foreground": "0 0% 40%", "--border": "38 30% 78%", "--primary": "0 0% 17%", "--primary-foreground": "0 0% 100%", "--destructive": "0 70% 40%" } as CSSProperties} className="mt-4 rounded-xl border border-border bg-card p-4 text-foreground">
    <p role="status" className="text-sm font-semibold">{code} applied · {code === "MAGIC50" ? "50" : "10"}% off</p>
    <p className="mt-1 text-xs text-muted-foreground">One coupon per order. Applying another replaces this offer.</p>
    <div className="mt-3 flex gap-2"><Input aria-label="Coupon code" placeholder="Enter coupon code" maxLength={30} value={entry} onChange={e => { setEntry(e.target.value); setError(""); }} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} className="min-w-0 flex-1" /><Button type="button" variant="outline" onClick={apply}>Apply</Button></div>
    {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    {code === "MAGIC50" && <Button type="button" variant="link" className="mt-1 h-auto px-0 text-xs" onClick={() => { onChange("NEWYEAR10"); setError(""); }}>Use NEWYEAR10 instead</Button>}
  </div>;
}
