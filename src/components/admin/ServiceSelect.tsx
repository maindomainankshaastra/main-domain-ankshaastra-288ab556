import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { titleCase, type ReportType } from "@/components/admin/ManualOrderDetails";
import { legacyDatabase as supabase } from "@/lib/legacy-database-client";

const OTHER = "__other__";
const MAIN = "ankshaastra.com";
const EMPOWER = "empower.ankshaastra.com";
const MIRACLE = "miraclebaby.ankshaastra.com";

export type PickedService = { title: string; site?: string; price?: number; reportType?: ReportType };

/** Partner sites keep their services on their own website, so they are listed here. */
const PARTNER: PickedService[] = [
  { site: EMPOWER, title: "Name Check" },
  { site: EMPOWER, title: "Perfect Baby Name Report", reportType: "swar" },
  { site: EMPOWER, title: "Complete Baby Name Blueprint", reportType: "swar" },
     { site: EMPOWER, title: "Name Correction Report", reportType: "name_correction", price: 2987 },
  { site: EMPOWER, title: "Complete Blueprint + Video Consultation", reportType: "swar", price: 11000 },
  { site: MIRACLE, title: "Essentials Package", reportType: "c_section" },
  { site: MIRACLE, title: "Complete Package", reportType: "c_section" },
];

const keyOf = (site: string, title: string) => `${site}::${title.trim().toLowerCase()}`;

/** Pick a website service, or type a custom one. */
export function ServiceSelect({ value, onChange }: { value: string; onChange: (s: PickedService) => void }) {
  const [services, setServices] = useState<PickedService[]>(PARTNER);
  const [other, setOther] = useState(false);

  useEffect(() => {
    (async () => {
      const main: PickedService[] = await fetch("/api/services")
        .then((r) => r.json())
        .then((d) => (d.services || []).map((s: { title: string; price: number }) => ({ site: MAIN, title: s.title, price: Number(s.price) || undefined })))
        .catch(() => []);

      // Partner price = the amount most often charged in recent invoices.
      const { data } = await supabase
        .from("invoices")
        .select("source_website, service_title, total_amount")
        .in("source_website", [EMPOWER, MIRACLE])
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(500);
      const counts = new Map<string, Map<number, number>>();
      for (const row of data || []) {
        const key = keyOf(String(row.source_website), String(row.service_title || ""));
        const amounts = counts.get(key) || new Map<number, number>();
        const amount = Number(row.total_amount);
        if (amount > 1) amounts.set(amount, (amounts.get(amount) || 0) + 1);
        counts.set(key, amounts);
      }
      const partner = PARTNER.map((p) => ({
        ...p,
        price: [...(counts.get(keyOf(p.site!, p.title)) || [])].sort((a, b) => b[1] - a[1])[0]?.[0],
      }));

      setServices([...main.sort((a, b) => a.title.localeCompare(b.title)), ...partner]);
    })();
  }, []);

  const selected = services.find((s) => s.title === value);
  const custom = other || (!!value && !selected);

  return (
    <div className="space-y-2">
      <select
        id="inv-service"
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        value={custom ? OTHER : selected ? keyOf(selected.site!, selected.title) : ""}
        onChange={(e) => {
          const isOther = e.target.value === OTHER;
          setOther(isOther);
          const picked = services.find((s) => keyOf(s.site!, s.title) === e.target.value);
          onChange(picked ?? { title: "" });
        }}
      >
        <option value="">Select service</option>
        {[MAIN, EMPOWER, MIRACLE].map((site) => (
          <optgroup key={site} label={site}>
            {services.filter((s) => s.site === site).map((s) => (
              <option key={s.title} value={keyOf(site, s.title)}>{s.title}</option>
            ))}
          </optgroup>
        ))}
        <option value={OTHER}>Other (type your own)</option>
      </select>
      {custom && (
        <Input value={value} onChange={(e) => onChange({ title: titleCase(e.target.value) })} placeholder="Type service name" />
      )}
    </div>
  );
}
