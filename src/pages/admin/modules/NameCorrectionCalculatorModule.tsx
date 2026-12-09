import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoShuGrid } from "@/components/admin/LoShuGrid";
import { buildNameFinderProfile, type Gender } from "@/lib/swar/nameFinder";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { legacyDatabase } from "@/lib/legacy-database-client";
import { CHALDEAN } from "@/lib/swar/chaldean";
import { chaldeanRawSum } from "@/lib/name-check/numerology";
import { reduceToSingleDigit } from "@/lib/name-check/lo-shu";
import { parseNames } from "@/lib/swar/nameSteps";
import { summariseName, SUITABILITY, type NameSummary } from "@/lib/swar/nameCorrection";
import { isPaidLike } from "@/lib/swar/orderCases";
import { NAME_CORRECTION_PREFERENCE_OPTIONS, type NameCorrectionPreference } from "@/components/NameCorrectionReportGenerator";

/**
 * Name Correction calculator: the same idea as the Swar & Names page, but for people who already have a name.
 * There is no Swar and no "chosen alphabets" step. The customer's details come from the order, the customer's
 * own names are checked (no AI), and the two names picked become Option 1 / Option 2 of the Name Correction report.
 */

const toIso = (v: unknown): string => {
  const s = String(v ?? "").trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
};
const yes = (v: unknown) => /^(y|yes|true|1)/i.test(String(v ?? "").trim());
const capName = (n: string) => n.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
const generateReportId = () => `NCOR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

interface OrderRow { id: string; customer_name?: string; created_at?: string; metadata?: Record<string, any>; [k: string]: any }

export default function NameCorrectionCalculatorModule() {
  const { toast } = useToast();
  const navigate = useNavigate();

  // ---- Step 1: customer details (come from the order, every field can be edited) ----
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [ordersBusy, setOrdersBusy] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");
  const [orderId, setOrderId] = useState("");
  const [first, setFirst] = useState("");
  const [middle, setMiddle] = useState("");
  const [last, setLast] = useState("");
  const [middleIsFather, setMiddleIsFather] = useState(false);
  const [fatherName, setFatherName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const loadOrders = async () => {
    setOrdersBusy(true);
    try {
      const { data, error } = await (supabase as any)
        .from("orders").select("*").ilike("service_title", "name-correction%")
        .gte("created_at", new Date(Date.now() - 60 * 86400000).toISOString())
        .order("created_at", { ascending: false }).limit(150);
      if (error) throw error;
      setOrders((data ?? []).filter(isPaidLike));
    } catch (e: any) {
      toast({ title: "Could not load orders", description: e?.message, variant: "destructive" });
    } finally { setOrdersBusy(false); }
  };
  useEffect(() => { void loadOrders(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const pickOrder = (o: OrderRow) => {
    const meta = (o.metadata ?? {}) as Record<string, any>;
    const snap = (meta.formSnapshot ?? meta) as Record<string, any>;
    const s = (snap.person1 ?? snap) as Record<string, any>;   // couple orders: the first person
    const g = String(s.gender ?? "").toLowerCase();
    setOrderId(String(o.id));
    setFirst(String(s.firstName ?? "").trim());
    setMiddle(String(s.middleName ?? "").trim());
    setLast(String(s.lastName ?? "").trim());
    setMiddleIsFather(yes(s.middleIsFatherName));
    setFatherName(String(s.fatherName ?? "").trim());
    setDob(toIso(s.dob));
    setGender(/^(f|girl|female)/.test(g) ? "Female" : /^(m|boy|male)/.test(g) ? "Male" : "");
    setEmail(String(snap.email ?? s.email ?? "").trim());
    setPhone(String(snap.whatsapp ?? s.whatsapp ?? snap.mobile ?? o.customer_phone ?? "").trim());
    setResults([]); setEdits({}); setOpt1(""); setOpt2("");
    toast({ title: "Order loaded", description: o.customer_name || "Customer details filled from the order." });
  };

  const shownOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return (q ? orders.filter((o) => JSON.stringify(o).toLowerCase().includes(q)) : orders).slice(0, 8);
  }, [orders, orderSearch]);

  // ---- Step 2: Mulank / Bhagyank / Kua, surname block, combination table and Lo Shu grid (same engine as the Swar page) ----
  const currentFullName = [first, middle, last].map((x) => x.trim()).filter(Boolean).join(" ");
  const profile = useMemo(
    () => buildNameFinderProfile(dob, (gender === "Female" ? "girl" : "boy") as Gender, last, middle, !middleIsFather),
    [dob, gender, last, middle, middleIsFather],
  );
  const [number, setNumber] = useState("");
  const targetsKey = profile?.targets.join(",") ?? "";
  // Keep the number on a target the table allows (only when the targets change, never fights a manual choice).
  useEffect(() => {
    if (profile?.targets.length && !profile.targets.includes(Number(number))) setNumber(String(profile.targets[0]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetsKey]);
  const selectedRow = profile?.table?.find((r) => r.n === Number(number));
  /** First-name number picked with the "best numbers" buttons: corrected spellings are aimed at this number. */
  const targetNo = Number(number) || undefined;

  // ---- Step 3: the customer's own names are checked (no AI) ----
  const [namesRaw, setNamesRaw] = useState("");
  const [results, setResults] = useState<NameSummary[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [opt1, setOpt1] = useState("");
  const [opt2, setOpt2] = useState("");
  const [opt2Na, setOpt2Na] = useState(false);
  const [preference, setPreference] = useState<NameCorrectionPreference>("na");

  const surnameText = last.trim();
  const fullText = (name: string): string => {
    if (!surnameText || !name) return "–";
    const total = chaldeanRawSum(`${name} ${surnameText}`);
    return total ? `${total} → ${reduceToSingleDigit(total)}` : "–";
  };
  const chaldeanChart = Object.entries(CHALDEAN).reduce<Record<number, string[]>>((acc, [l, v]) => { (acc[v] ||= []).push(l); return acc; }, {});

  const checkNames = () => {
    const list = parseNames(namesRaw);
    if (!dob) { toast({ title: "Date of birth missing", description: "Fill Step 1 first.", variant: "destructive" }); return; }
    if (!list.length) { toast({ title: "Enter the customer's names first", variant: "destructive" }); return; }
    setEdits({});
    setResults(list.map((n) => summariseName(dob, n, surnameText, targetNo)));
  };
  const correctedOf = (r: NameSummary) => (r.name in edits ? edits[r.name].trim() : r.corrected?.name ?? "");

  /** Option boxes hold the full name in one box (new first name + middle + last name), as the report expects. */
  const fullOption = (firstName: string) => [firstName, middle, last].map((x) => x.trim()).filter(Boolean).join(" ");

  // ---- Step 4: create the report ----
  const [creating, setCreating] = useState(false);
  const createReport = async () => {
    if (!first.trim() || !email.trim() || !dob) { toast({ title: "Missing details", description: "First name, email and date of birth are required.", variant: "destructive" }); return; }
    if (!opt1.trim()) { toast({ title: "Option 1 name is required", variant: "destructive" }); return; }
    if (!opt2Na && !opt2.trim()) { toast({ title: "Enter the Option 2 name, or tick NA", variant: "destructive" }); return; }
    setCreating(true);
    try {
      const { data, error } = await (legacyDatabase as any).from("name_correction_reports").insert({
        report_id: generateReportId(),
        customer_name: currentFullName,
        first_name: first.trim(),
        middle_name: middle.trim() || null,
        last_name: last.trim() || null,
        is_middle_name_father_husband: middleIsFather,
        email: email.trim(),
        phone: phone.trim(),
        dob,
        gender,
        option1_name: opt1.trim(),
        option2_name: opt2Na ? null : opt2.trim(),
        preference: opt2Na ? "na" : preference,
        status: "draft",
        pdf_url: null,
      }).select("id, report_id").single();
      if (error) throw error;
      toast({ title: "Report created", description: `${data?.report_id ?? "Name Correction report"}: open it in Name Correction Reports and generate the PDF.` });
      navigate("/admin/reports/name-correction");
    } catch (e: any) {
      toast({ title: "Could not create report", description: e?.message, variant: "destructive" });
    } finally { setCreating(false); }
  };

  return (
    <div className="space-y-6">
      <AdminPage title="Step 1 · Customer details" description="Pick the Name Correction order; the details are filled from it. Every field can still be edited.">
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[240px] flex-1"><Label>Find order (name, phone, email)</Label><Input value={orderSearch} onChange={(e) => setOrderSearch(e.target.value)} placeholder="Search paid Name Correction orders" /></div>
            <Button variant="outline" onClick={loadOrders} disabled={ordersBusy}>{ordersBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}Refresh</Button>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {shownOrders.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
                <div>
                  <div className="font-medium">{o.customer_name || "—"}</div>
                  <div className="text-xs text-muted-foreground">{o.service_title} · {o.created_at ? new Date(o.created_at).toLocaleDateString("en-IN") : ""}</div>
                </div>
                <Button size="sm" variant={orderId === String(o.id) ? "default" : "outline"} onClick={() => pickOrder(o)}>{orderId === String(o.id) ? "Selected" : "Use"}</Button>
              </div>
            ))}
            {!shownOrders.length && <p className="text-xs text-muted-foreground">{ordersBusy ? "Loading orders…" : "No paid Name Correction order found in the last 60 days. You can also fill the details by hand."}</p>}
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <div><Label>First name</Label><Input value={first} onChange={(e) => setFirst(e.target.value)} /></div>
          <div><Label>Middle name (optional)</Label><Input value={middle} onChange={(e) => setMiddle(e.target.value)} /></div>
          <div><Label>Last name</Label><Input value={last} onChange={(e) => setLast(e.target.value)} /></div>
          <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={middleIsFather} onChange={(e) => setMiddleIsFather(e.target.checked)} />Middle name is father’s / husband’s name</label>
          <div><Label>Father’s name</Label><Input value={fatherName} onChange={(e) => setFatherName(e.target.value)} /></div>
          <div><Label>Date of birth</Label><Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
          <div>
            <Label>Gender</Label>
            <Select value={gender || "none"} onValueChange={(v) => setGender(v === "none" ? "" : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="none">Select</SelectItem><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label>Email</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><Label>WhatsApp / phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        </div>
      </AdminPage>

      <AdminPage title="Step 2 · Analysis and customer’s names" description="Numbers of the date of birth, then check the names the customer gave. No AI is used here.">
        {profile ? (
          <div className="mb-6 space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">Mulank {profile.mulank}</Badge>
              <Badge variant="outline">Bhagyank {profile.bhagyank}</Badge>
              <Badge variant="outline">Kua {profile.kua}</Badge>
              <Badge variant="outline">Lucky numbers: {profile.luckyPool.join(", ") || "-"}</Badge>
              {profile.surname && <Badge variant="secondary">Surname {profile.surname.text} = {profile.surname.display}</Badge>}
            </div>
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div className="space-y-3">
                {profile.table ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-muted-foreground">Best first-name numbers for this surname:</span>
                      {profile.targets.length ? profile.targets.map((n) => {
                        const row = profile.table!.find((r) => r.n === n)!;
                        return (
                          <Button key={n} size="sm" variant={number === String(n) ? "default" : "outline"} onClick={() => setNumber(String(n))}>
                            {row.star ? "★ " : ""}{n} → {row.total}
                          </Button>
                        );
                      }) : <span className="text-red-600">No first-name number works with this surname. See the table below.</span>}
                    </div>
                    {selectedRow?.mark === "cross" && (
                      <div className="flex gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-red-900">
                        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />Number {selectedRow.n} is crossed: {selectedRow.reason}.
                      </div>
                    )}
                    <details className="rounded-md border p-3">
                      <summary className="cursor-pointer font-medium">Combination table (first name + surname {profile.surname?.number})</summary>
                      <table className="mt-3 w-full text-left text-xs md:text-sm">
                        <thead><tr className="text-muted-foreground"><th className="py-1 pr-2">First</th><th className="pr-2">Full</th><th className="pr-2">Status</th><th>Reason</th></tr></thead>
                        <tbody>
                          {profile.table.map((r) => (
                            <tr key={r.n} className={`border-t ${r.star ? "bg-amber-50" : ""}`}>
                              <td className="py-1 pr-2 font-medium">{r.n}</td>
                              <td className="pr-2">{r.total}</td>
                              <td className="pr-2">{r.mark === "tick" ? (r.star ? "✓ ★" : "✓") : r.mark === "circle" ? "○" : "✗"}</td>
                              <td className="text-muted-foreground">{r.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </details>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Enter the last name in Step 1 to see which first-name numbers work (first name + surname must stay Friendly). Until then the lucky numbers are used:
                    {" "}{profile.targets.map((n) => (
                      <Button key={n} size="sm" className="ml-1" variant={number === String(n) ? "default" : "outline"} onClick={() => setNumber(String(n))}>{n}</Button>
                    ))}
                  </p>
                )}
              </div>
              <LoShuGrid dob={dob} />
            </div>
          </div>
        ) : (
          <p className="mb-6 text-xs text-muted-foreground">Enter the date of birth in Step 1 to see Mulank, Bhagyank, Kua and the suggested numbers.</p>
        )}

        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <div><Label>Names (comma or new line)</Label><Textarea value={namesRaw} onChange={(e) => setNamesRaw(e.target.value)} rows={3} /></div>
          <div className="flex items-end"><Button onClick={checkNames}><Sparkles className="mr-2 h-4 w-4" />Check names</Button></div>
        </div>
        <div className="mt-4 rounded-md border p-3">
          <div className="mb-2 text-sm font-medium">Chaldean name number chart</div>
          <div className="flex flex-wrap gap-2 text-sm">
            {Object.entries(chaldeanChart).map(([v, letters]) => (<div key={v} className="rounded-md border px-3 py-1"><b className="mr-2">{v}</b>{letters.join(" ")}</div>))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Add the numbers of all the letters, then reduce to a single digit (there is no 9 in the chart).</p>
        </div>
        {results.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted/40 text-left">
                <th className="p-2">Name</th><th className="p-2">Total → No.</th><th className="p-2">With surname → No.</th><th className="p-2">Suitability</th>
                <th className="p-2">Corrected spelling</th><th className="p-2">Corrected total → No.</th><th className="p-2">Corrected with surname → No.</th><th className="p-2">Use as</th>
              </tr></thead>
              <tbody>
                {results.map((r) => {
                  const corrected = correctedOf(r);
                  const ct = corrected ? chaldeanRawSum(corrected) : 0;
                  return (
                    <tr key={r.name} className="border-b last:border-0">
                      <td className="p-2 font-medium">{capName(r.name)}</td>
                      {r.error ? <td className="p-2 text-destructive" colSpan={6}>{r.error}</td> : (
                        <>
                          <td className="p-2">{r.total} → {r.number}</td>
                          <td className="p-2">{fullText(r.name)}</td>
                          <td className="p-2 font-medium">{SUITABILITY[r.grade]}</td>
                          <td className="p-2"><Input value={r.name in edits ? edits[r.name] : r.corrected?.name ?? ""} placeholder={r.ok ? "already suitable" : "no better spelling found"} onChange={(e) => setEdits((cur) => ({ ...cur, [r.name]: e.target.value }))} /></td>
                          <td className="p-2">{ct ? `${ct} → ${reduceToSingleDigit(ct)}` : "–"}</td>
                          <td className="p-2">{corrected ? fullText(corrected) : "–"}</td>
                        </>
                      )}
                      <td className="p-2">
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" onClick={() => setOpt1(fullOption(capName(corrected || r.name)))}>Option 1</Button>
                          <Button size="sm" variant="outline" onClick={() => { setOpt2Na(false); setOpt2(fullOption(capName(corrected || r.name))); }}>Option 2</Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-muted-foreground">“Use as” puts the corrected spelling (or the name itself when no correction is needed) into Option 1 / Option 2 below, with the middle and last name added.</p>
      </AdminPage>

      <AdminPage title="Step 3 · Final report" description="Creates the Name Correction report from the details above. Generate its PDF from Name Correction Reports.">
        <div className="grid gap-4 md:grid-cols-3">
          <div><Label>Option 1 name (full name)</Label><Input value={opt1} onChange={(e) => setOpt1(e.target.value)} /></div>
          <div><Label>Option 2 name (full name)</Label><Input value={opt2} disabled={opt2Na} onChange={(e) => setOpt2(e.target.value)} /></div>
          <div>
            <Label>Preference</Label>
            <Select value={opt2Na ? "na" : preference} onValueChange={(v) => setPreference(v as NameCorrectionPreference)} disabled={opt2Na}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{NAME_CORRECTION_PREFERENCE_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}</SelectContent>
            </Select>
          </div>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={opt2Na} onChange={(e) => setOpt2Na(e.target.checked)} />Option 2 is NA</label>
        <div className="mt-4"><Button onClick={createReport} disabled={creating}>{creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create Name Correction report</Button></div>
      </AdminPage>
    </div>
  );
}
