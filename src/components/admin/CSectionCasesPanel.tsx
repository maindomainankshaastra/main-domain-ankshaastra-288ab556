// import { useCallback, useEffect, useState } from "react";
// import { Loader2, RefreshCw, Trash2 } from "lucide-react";
// import { supabase } from "@/integrations/supabase/client";
// import { Badge } from "@/components/ui/badge";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { useToast } from "@/hooks/use-toast";
// import { CS_STATUS_META, CS_STATUS_ORDER, syncCsOrders, type CsCaseRow, type CsStatus } from "@/lib/c-section/cases";

// export function CSectionCasesPanel({ onOpen, refreshKey }: { onOpen: (row: CsCaseRow) => void; refreshKey: number }) {
//   const { toast } = useToast();
//   const [rows, setRows] = useState<CsCaseRow[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [q, setQ] = useState("");
//   const [filter, setFilter] = useState<CsStatus | "all">("all");
//   const db = supabase as any;

//   const load = useCallback(async () => {
//     setLoading(true);
//     try {
//       const added = await syncCsOrders(db);
//       if (added > 0) toast({ title: `${added} new order${added === 1 ? "" : "s"} added` });
//     } catch (e: any) {
//       toast({ title: "Could not read new orders", description: e?.message, variant: "destructive" });
//     }
//     const { data, error } = await db.from("c_section_cases").select("*").eq("hidden", false).order("updated_at", { ascending: false }).limit(500);
//     if (error) toast({ title: "Could not load cases", description: `${error.message}. Run the c_section_cases SQL migration first.`, variant: "destructive" });
//     else setRows(data as CsCaseRow[]);
//     setLoading(false);
//   }, [db, toast]);

//   useEffect(() => { void load(); }, [load, refreshKey]);

//   const update = async (row: CsCaseRow, fields: Record<string, unknown>) => {
//     const { error } = await db.from("c_section_cases").update(fields).eq("id", row.id);
//     if (error) toast({ title: "Could not update case", description: error.message, variant: "destructive" });
//     else void load();
//   };

//   const needle = q.trim().toLowerCase();
//   const shown = rows.filter((r) => (filter === "all" || r.status === filter)
//     && `${r.customer_name ?? ""} ${r.phone ?? ""} ${r.data?.father ?? ""} ${r.data?.hospital ?? ""}`.toLowerCase().includes(needle));

//   return (
//     <div className="space-y-4">
//       <div className="flex flex-wrap items-center gap-2">
//         <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>All ({rows.length})</Button>
//         {CS_STATUS_ORDER.map((s) => (
//           <button key={s} type="button" onClick={() => setFilter(filter === s ? "all" : s)}
//             className={`rounded-full border px-3 py-1 text-xs font-medium ${CS_STATUS_META[s].badge} ${filter === s ? "ring-2 ring-offset-1 ring-foreground/40" : ""}`}>
//             {CS_STATUS_META[s].label} ({rows.filter((r) => r.status === s).length})
//           </button>
//         ))}
//         <div className="ml-auto flex items-center gap-2">
//           <Input className="w-64" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, hospital" />
//           <Button size="icon" variant="outline" onClick={load} disabled={loading} title="Refresh">
//             {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
//           </Button>
//         </div>
//       </div>
//       <div className="overflow-x-auto rounded-md border">
//         <table className="w-full text-left text-sm">
//           <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
//             <tr>{["Customer", "Father", "Hospital", "Status", "Updated", ""].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
//           </thead>
//           <tbody>
//             {shown.map((r) => (
//               <tr key={r.id} className="border-t">
//                 <td className="px-3 py-2"><div className="font-medium">{r.customer_name || "-"}</div><div className="text-xs text-muted-foreground">{r.phone}</div></td>
//                 <td className="px-3 py-2">{r.data?.father || "-"}</td>
//                 <td className="px-3 py-2">{[r.data?.hospital, r.data?.placeText].filter(Boolean).join(", ") || "-"}</td>
//                 <td className="px-3 py-2">
//                   <select value={r.status} onChange={(e) => update(r, { status: e.target.value })} aria-label="Change status" className="rounded-md border bg-background px-2 py-1 text-xs">
//                     {CS_STATUS_ORDER.map((s) => <option key={s} value={s}>{CS_STATUS_META[s].label}</option>)}
//                   </select>
//                   {r.order_id && <Badge variant="outline" className="ml-2">Order</Badge>}
//                 </td>
//                 <td className="px-3 py-2 text-xs text-muted-foreground">{new Date(r.updated_at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
//                 <td className="whitespace-nowrap px-3 py-2 text-right">
//                   <Button size="sm" variant="outline" onClick={() => onOpen(r)}>Open</Button>
//                   <Button size="icon" variant="ghost" className="ml-1 h-8 w-8 text-destructive" title="Delete case"
//                     onClick={() => { if (window.confirm(`Delete the case of ${r.customer_name || r.phone || "this customer"}?`)) void update(r, { hidden: true }); }}>
//                     <Trash2 className="h-4 w-4" />
//                   </Button>
//                 </td>
//               </tr>
//             ))}
//             {!shown.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">{loading ? "Loading..." : "No cases yet. Paid C-Section orders appear here automatically."}</td></tr>}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }


import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { CS_STATUS_META, CS_STATUS_ORDER, syncCsOrders, type CsCaseRow, type CsStatus } from "@/lib/c-section/cases";

export function CSectionCasesPanel({ onOpen, refreshKey }: { onOpen: (row: CsCaseRow) => void; refreshKey: number }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<CsCaseRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<CsStatus | "all">("all");
  const db = supabase as any;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const added = await syncCsOrders(db);
      if (added > 0) toast({ title: `${added} new order${added === 1 ? "" : "s"} added` });
    } catch (e: any) {
      toast({ title: "Could not read new orders", description: e?.message, variant: "destructive" });
    }
    const { data, error } = await db.from("c_section_cases").select("*").eq("hidden", false).order("updated_at", { ascending: false }).limit(500);
    if (error) toast({ title: "Could not load cases", description: `${error.message}. Run the c_section_cases SQL migration first.`, variant: "destructive" });
    else setRows(data as CsCaseRow[]);
    setLoading(false);
  }, [db, toast]);

  useEffect(() => { void load(); }, [load, refreshKey]);

  const update = async (row: CsCaseRow, fields: Record<string, unknown>) => {
    const { error } = await db.from("c_section_cases").update(fields).eq("id", row.id);
    if (error) toast({ title: "Could not update case", description: error.message, variant: "destructive" });
    else void load();
  };

  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => (filter === "all" || r.status === filter)
    && `${r.customer_name ?? ""} ${r.phone ?? ""} ${r.data?.father ?? ""} ${r.data?.hospital ?? ""}`.toLowerCase().includes(needle));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>All ({rows.length})</Button>
        {CS_STATUS_ORDER.map((s) => (
          <button key={s} type="button" onClick={() => setFilter(filter === s ? "all" : s)}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${CS_STATUS_META[s].badge} ${filter === s ? "ring-2 ring-offset-1 ring-foreground/40" : ""}`}>
            {CS_STATUS_META[s].label} ({rows.filter((r) => r.status === s).length})
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <Input className="w-64" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, hospital" />
          <Button size="icon" variant="outline" onClick={load} disabled={loading} title="Refresh">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>{["Customer", "Father", "Hospital", "Status", "Updated", ""].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-3 py-2"><div className="font-medium">{r.customer_name || "-"}</div><div className="text-xs text-muted-foreground">{r.phone}</div></td>
                <td className="px-3 py-2">{r.data?.father || "-"}</td>
                <td className="px-3 py-2">{[r.data?.hospital, r.data?.placeText].filter(Boolean).join(", ") || "-"}</td>
                <td className="px-3 py-2">
                  <select value={r.status} onChange={(e) => update(r, { status: e.target.value })} aria-label="Change status" className="rounded-md border bg-background px-2 py-1 text-xs">
                    {CS_STATUS_ORDER.map((s) => <option key={s} value={s}>{CS_STATUS_META[s].label}</option>)}
                  </select>
                  {r.order_id && <Badge variant="outline" className="ml-2">Order</Badge>}
                </td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{new Date(r.updated_at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <Button size="sm" variant="outline" onClick={() => onOpen(r)}>Open</Button>
                  <Button size="icon" variant="ghost" className="ml-1 h-8 w-8 text-destructive" title="Delete case"
                    onClick={() => { if (window.confirm(`Delete the case of ${r.customer_name || r.phone || "this customer"}?`)) void update(r, { hidden: true }); }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">{loading ? "Loading..." : "No cases yet. Paid C-Section orders appear here automatically."}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
