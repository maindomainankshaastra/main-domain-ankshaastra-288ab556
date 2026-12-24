import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { titleCase } from "@/components/admin/ManualOrderDetails";

const OTHER = "__other__";

/** Pick a website service, or type a custom one. */
export function ServiceSelect({ value, onChange }: { value: string; onChange: (title: string) => void }) {
  const [titles, setTitles] = useState<string[]>([]);
  const [other, setOther] = useState(false);

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((d) => setTitles([...new Set<string>((d.services || []).map((s: { title: string }) => s.title))].sort()))
      .catch(() => setOther(true));
  }, []);

  const custom = other || (!!value && !titles.includes(value));

  return (
    <div className="space-y-2">
      <select
        id="inv-service"
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        value={custom ? OTHER : value}
        onChange={(e) => {
          const isOther = e.target.value === OTHER;
          setOther(isOther);
          onChange(isOther ? "" : e.target.value);
        }}
      >
        <option value="">Select service</option>
        {titles.map((t) => <option key={t} value={t}>{t}</option>)}
        <option value={OTHER}>Other (type your own)</option>
      </select>
      {custom && (
        <Input value={value} onChange={(e) => onChange(titleCase(e.target.value))} placeholder="Type service name" />
      )}
    </div>
  );
}
