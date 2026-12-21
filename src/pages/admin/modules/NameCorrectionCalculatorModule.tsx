

// // import { useEffect, useMemo, useState } from "react";
// // import { useNavigate, useSearchParams } from "react-router-dom";
// // import { Download, Loader2, Sparkles, TriangleAlert } from "lucide-react";
// // import { AdminPage } from "@/components/admin/AdminPage";
// // import { Button } from "@/components/ui/button";
// // import { Badge } from "@/components/ui/badge";
// // import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// // import { NameCorrectionCasesPanel } from "@/components/admin/NameCorrectionCasesPanel";
// // import { findNcCaseByOrder, NC_STATUS_META, NC_STATUS_ORDER, saveNcCase, setNcStatus, type NcCaseRow, type NcStatus } from "@/lib/name-correction/cases";
// // import { LoShuGrid } from "@/components/admin/LoShuGrid";
// // import { buildNameFinderProfile, type Gender } from "@/lib/swar/nameFinder";
// // import { Input } from "@/components/ui/input";
// // import { Label } from "@/components/ui/label";
// // import { Textarea } from "@/components/ui/textarea";
// // import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// // import { useToast } from "@/hooks/use-toast";
// // import { supabase } from "@/integrations/supabase/client";
// // import { legacyDatabase } from "@/lib/legacy-database-client";
// // import { CHALDEAN } from "@/lib/swar/chaldean";
// // import { chaldeanRawSum } from "@/lib/name-check/numerology";
// // import { reduceToSingleDigit } from "@/lib/name-check/lo-shu";
// // import { parseNames } from "@/lib/swar/nameSteps";
// // import { summariseName, SUITABILITY, type NameSummary } from "@/lib/swar/nameCorrection";
// // import { orderMatchesPhone } from "@/lib/swar/nameFinderPackage";
// // import { NAME_CORRECTION_PREFERENCE_OPTIONS, type NameCorrectionPreference } from "@/components/NameCorrectionReportGenerator";

// // /**
// //  * Name Correction calculator: the same idea as the Swar & Names page, but for people who already have a name.
// //  * There is no Swar and no "chosen alphabets" step. The customer's details come from the order, the customer's
// //  * own names are checked (no AI), and the two names picked become Option 1 / Option 2 of the Name Correction report.
// //  */

// // const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
// // const isoOf = (y: string, m: string | number, d: string | number) => {
// //   const mm = Number(m), dd = Number(d);
// //   return mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 ? `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}` : "";
// // };
// // /** Reads many date styles: 1990-05-12, 12/05/1990 (day first, as in India), 12 May 1990, May 12, 1990, 12-May-1990. */
// // const toIso = (v: unknown): string => {
// //   if (v && typeof v === "object") {
// //     if (Array.isArray(v)) return v.length >= 3 ? (String(v[0]).length === 4 ? isoOf(String(v[0]), v[1], v[2]) : isoOf(String(v[2]), v[1], v[0])) : "";
// //     const o = v as Record<string, any>;
// //     const pick = (...ks: string[]) => { for (const k of ks) { if (o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k]; } return undefined; };
// //     const y = pick("year", "y", "yyyy", "yy"), mo = pick("month", "m", "mm"), d = pick("day", "d", "dd", "date");
// //     if (y !== undefined && mo !== undefined && d !== undefined) {
// //       const mNum = /^\d+$/.test(String(mo)) ? Number(mo) : MONTHS.indexOf(String(mo).slice(0, 3).toLowerCase()) + 1;
// //       return mNum ? isoOf(String(y), mNum, String(d)) : "";
// //     }
// //     for (const k of ["iso", "value", "date", "dob", "full", "formatted"]) { const r = toIso(o[k]); if (r) return r; }
// //     return "";
// //   }
// //   const s = String(v ?? "").trim();
// //   if (!s) return "";
// //   let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
// //   if (m) return isoOf(m[1], m[2], m[3]);
// //   m = /^(\d{1,2})[-/.\s](\d{1,2})[-/.\s](\d{4})/.exec(s);
// //   if (m) return isoOf(m[3], m[2], m[1]);
// //   m = /^(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+([A-Za-z]{3,9})\.?[\s,/-]+(\d{4})/.exec(s);
// //   if (m && MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, m[1]);
// //   m = /^([A-Za-z]{3,9})\.?[\s,/-]+(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+(\d{4})/.exec(s);
// //   if (m && MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, m[2]);
// //   return "";
// // };
// // /** The date of birth can sit under different keys (dob, person1Dob, childDob...): try the usual ones, then any key that looks like a birth date. */
// // const findDob = (...objs: Record<string, any>[]): { iso: string; raw: string } => {
// //   let raw = "";
// //   const keys = ["dob", "dateOfBirth", "birthDate", "person1Dob", "childDob"];
// //   for (const o of objs) {
// //     if (!o || typeof o !== "object") continue;
// //     for (const k of keys) { const v = o[k]; if (v) { const txt = typeof v === "object" ? JSON.stringify(v) : String(v); raw = raw || txt; const iso = toIso(v); if (iso) return { iso, raw: txt }; } }
// //   }
// //   for (const o of objs) {
// //     if (!o || typeof o !== "object") continue;
// //     for (const [k, v] of Object.entries(o)) {
// //       if (/dob|birth/i.test(k) && !/time|place|tob|pob/i.test(k) && v) { const txt = typeof v === "object" ? JSON.stringify(v) : String(v); raw = raw || txt; const iso = toIso(v); if (iso) return { iso, raw: txt }; }
// //     }
// //   }
// //   return { iso: "", raw };
// // };
// // const yes = (v: unknown) => /^(y|yes|true|1)/i.test(String(v ?? "").trim());
// // const capName = (n: string) => n.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
// // const generateReportId = () => `NCOR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

// // interface OrderRow { id: string; customer_name?: string; created_at?: string; metadata?: Record<string, any>; [k: string]: any }

// // export default function NameCorrectionCalculatorModule() {
// //   const { toast } = useToast();
// //   const navigate = useNavigate();
// //   const [searchParams] = useSearchParams();

// //   // ---- Step 1: customer details (come from the order, every field can be edited) ----
// //   const [orders, setOrders] = useState<OrderRow[]>([]);
// //   const [ordersBusy, setOrdersBusy] = useState(false);
// //   const [lookup, setLookup] = useState("");
// //   const [orderId, setOrderId] = useState("");
// //   const [first, setFirst] = useState("");
// //   const [middle, setMiddle] = useState("");
// //   const [last, setLast] = useState("");
// //   const [middleIsFather, setMiddleIsFather] = useState(false);
// //   const [fatherName, setFatherName] = useState("");
// //   const [dob, setDob] = useState("");
// //   const [gender, setGender] = useState("");
// //   const [email, setEmail] = useState("");
// //   const [phone, setPhone] = useState("");

// //   /** Swar-style lookup: latest orders, matched by the customer's WhatsApp number (or by name / email text). */
// //   const findOrders = async () => {
// //     const q = lookup.trim();
// //     if (!q) { toast({ title: "Enter the customer's WhatsApp number (or name)", variant: "destructive" }); return; }
// //     const isPhone = q.replace(/\D/g, "").length >= 10;
// //     setOrdersBusy(true);
// //     try {
// //       const { data, error } = await (supabase as any).from("orders").select("*").order("created_at", { ascending: false }).limit(400);
// //       if (error) throw error;
// //       const needle = q.toLowerCase();
// //       const list = (data ?? []).filter((o: any) => (isPhone ? orderMatchesPhone(o, q) : JSON.stringify(o).toLowerCase().includes(needle)));
// //       setOrders(list);
// //       if (!list.length) toast({ title: "No order found", description: isPhone ? "No order with this number." : "No order with this name or email.", variant: "destructive" });
// //       else if (list.length === 1) pickOrder(list[0]);
// //     } catch (e: any) {
// //       toast({ title: "Could not fetch orders", description: e?.message, variant: "destructive" });
// //     } finally { setOrdersBusy(false); }
// //   };

// //   const pickOrder = (o: OrderRow) => {
// //     const meta = (o.metadata ?? {}) as Record<string, any>;
// //     const snap = (meta.formSnapshot ?? meta) as Record<string, any>;
// //     const s = (snap.person1 ?? snap) as Record<string, any>;   // couple orders: the first person
// //     const g = String(s.gender ?? "").toLowerCase();
// //     setOrderId(String(o.id));
// //     setFirst(String(s.firstName ?? "").trim());
// //     setMiddle(String(s.middleName ?? "").trim());
// //     setLast(String(s.lastName ?? "").trim());
// //     setMiddleIsFather(yes(s.middleIsFatherName));
// //     setFatherName(String(s.fatherName ?? "").trim());
// //     const found = findDob(s, snap, meta);
// //     setDob(found.iso);
// //     setGender(/^(f|girl|female)/.test(g) ? "Female" : /^(m|boy|male)/.test(g) ? "Male" : "");
// //     setEmail(String(snap.email ?? s.email ?? "").trim());
// //     setPhone(String(snap.whatsapp ?? s.whatsapp ?? snap.mobile ?? o.customer_phone ?? "").trim());
// //     setResults([]); setEdits({}); setOpt1(""); setOpt2(""); setOpt1Touched(false); setOpt2Touched(false); setOpt2Na(false); setOpt1Father(null); setOpt2Father(null);
// //     setCaseId(null); setCaseStatus("new");
// //     void findNcCaseByOrder(supabase as any, String(o.id)).then((row) => { if (row) { setCaseId(row.id); setCaseStatus(row.status); } }).catch(() => undefined);
// //     toast(found.iso
// //       ? { title: "Order loaded", description: o.customer_name || "Customer details filled from the order." }
// //       : { title: "Order loaded, but the date of birth is missing", description: found.raw ? `The order has “${found.raw}”, which could not be read. Enter the date of birth by hand.` : "This order has no date of birth. Enter it by hand.", variant: "destructive" });
// //   };

// //   // Opened from Orders & Bookings ("Open in Name Correction"): load that order and fill Step 1.
// //   const orderParam = searchParams.get("order");
// //   useEffect(() => {
// //     if (!orderParam) return;
// //     let cancelled = false;
// //     (async () => {
// //       for (const client of [supabase as any, legacyDatabase as any]) {
// //         try {
// //           const { data } = await client.from("orders").select("*").eq("id", orderParam).maybeSingle();
// //           if (data && !cancelled) { pickOrder(data as OrderRow); return; }
// //         } catch { /* try the next database */ }
// //       }
// //       if (!cancelled) toast({ title: "Order not found", description: "Could not load that order. Fill the details by hand.", variant: "destructive" });
// //     })();
// //     return () => { cancelled = true; };
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, [orderParam]);

// //   // ---- Cases & Status (same idea as the Swar page) ----
// //   const [tab, setTab] = useState("calculator");
// //   const [caseId, setCaseId] = useState<string | null>(null);
// //   const [caseStatus, setCaseStatus] = useState<NcStatus>("new");
// //   const [casesTick, setCasesTick] = useState(0);
// //   const [recheck, setRecheck] = useState(false);

// //   // ---- Step 2: Mulank / Bhagyank / Kua, surname block, combination table and Lo Shu grid (same engine as the Swar page) ----
// //   const currentFullName = [first, middle, last].map((x) => x.trim()).filter(Boolean).join(" ");
// //   const profile = useMemo(
// //     () => buildNameFinderProfile(dob, (gender === "Female" ? "girl" : "boy") as Gender, last, middle, !middleIsFather),
// //     [dob, gender, last, middle, middleIsFather],
// //   );
// //   const [number, setNumber] = useState("");
// //   const targetsKey = profile?.targets.join(",") ?? "";
// //   // Keep the number on a target the table allows (only when the targets change, never fights a manual choice).
// //   useEffect(() => {
// //     if (profile?.targets.length && !profile.targets.includes(Number(number))) setNumber(String(profile.targets[0]));
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, [targetsKey]);
// //   const selectedRow = profile?.table?.find((r) => r.n === Number(number));
// //   /** First-name number picked with the "best numbers" buttons: corrected spellings are aimed at this number. */
// //   const targetNo = Number(number) || undefined;

// //   // ---- Step 3: the customer's own names are checked (no AI) ----
// //   const [namesRaw, setNamesRaw] = useState("");
// //   const [results, setResults] = useState<NameSummary[]>([]);
// //   const [edits, setEdits] = useState<Record<string, string>>({});
// //   const [opt1, setOpt1] = useState("");
// //   const [opt2, setOpt2] = useState("");
// //   const [opt1Touched, setOpt1Touched] = useState(false);   // typed / chosen by hand: Check names then leaves it alone
// //   const [opt2Touched, setOpt2Touched] = useState(false);
// //   const [opt2Na, setOpt2Na] = useState(false);
// //   // Per-option tick: "middle name in THIS option is the father's / husband's" (not counted in the numbers).
// //   // null = not touched yet -> follows the Step 1 checkbox, so Option 1 and Option 2 can differ once the admin ticks.
// //   const [opt1Father, setOpt1Father] = useState<boolean | null>(null);
// //   const [opt2Father, setOpt2Father] = useState<boolean | null>(null);
// //   const opt1IsFather = opt1Father ?? middleIsFather;
// //   const opt2IsFather = opt2Father ?? middleIsFather;
// //   const [preference, setPreference] = useState<NameCorrectionPreference>("na");

// //   // Same surname block as Step 1 (last name + middle name when the middle is NOT the father's/husband's), so
// //   // "With surname" always agrees with the surname number shown in Step 1. Before, only the last name was added.
// //   const surnameText = profile?.surname?.text ?? last.trim();
// //   const fullText = (name: string): string => {
// //     if (!surnameText || !name) return "–";
// //     const total = chaldeanRawSum(`${name} ${surnameText}`);
// //     return total ? `${total} → ${reduceToSingleDigit(total)}` : "–";
// //   };
// //   const chaldeanChart = Object.entries(CHALDEAN).reduce<Record<number, string[]>>((acc, [l, v]) => { (acc[v] ||= []).push(l); return acc; }, {});

// //   /** The name already entered in Step 1 is analysed on its own, nobody has to type it again. */
// //   const currentRow = useMemo(
// //     () => (first.trim() && dob ? summariseName(dob, first.trim(), surnameText, targetNo) : null),
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //     [first, dob, surnameText, targetNo],
// //   );
// //   const checkNames = () => {
// //     const list = parseNames(namesRaw).filter((n) => n.trim().toLowerCase() !== first.trim().toLowerCase());
// //     if (!dob) { toast({ title: "Date of birth missing", description: "Fill Step 1 first.", variant: "destructive" }); return; }
// //     if (!list.length) {
// //       // Nothing else to check: the current name is already in the table, so just save the case.
// //       if (currentRow) { void persist("names_checked", { namesRaw }); toast({ title: "Case saved", description: "Only the current name was checked." }); return; }
// //       toast({ title: "Enter the names to check", variant: "destructive" }); return;
// //     }
// //     setEdits({});
// //     const rows = list.map((n) => summariseName(dob, n, surnameText, targetNo));
// //     setResults(rows);
// //     // Step 3 fills itself: the first checked name becomes Option 1, the second Option 2 (the corrected spelling when there is one).
// //     const asOption = (r: NameSummary) => fullOption(capName(r.corrected?.name || r.name));
// //     if (!opt1Touched && rows[0] && !rows[0].error) setOpt1(asOption(rows[0]));
// //     const o1 = !opt1Touched && rows[0] && !rows[0].error ? asOption(rows[0]) : opt1;
// //     let o2 = opt2, na = opt2Na;
// //     if (!opt2Touched) {
// //       if (rows[1] && !rows[1].error) { na = false; o2 = asOption(rows[1]); setOpt2Na(false); setOpt2(o2); }
// //       else if (rows.length === 1) { o2 = ""; na = true; setOpt2(""); setOpt2Na(true); }
// //     }
// //     void persist("names_checked", { namesRaw, opt1: o1, opt2: o2, opt2Na: na });
// //   };
// //   const correctedOf = (r: NameSummary) => (r.name in edits ? edits[r.name].trim() : r.corrected?.name ?? "");

// //   // Nothing typed yet: when the current name has a corrected spelling, it becomes Option 1.
// //   useEffect(() => {
// //     const c = currentRow?.corrected?.name;
// //     if (c && !opt1Touched && results.length === 0) setOpt1(fullOption(capName(c)));
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, [currentRow?.corrected?.name, results.length]);

// //   /** Option boxes hold the full name in one box (new first name + middle + last name), as the report expects. */
// //   const fullOption = (firstName: string) => [firstName, middle, last].map((x) => x.trim()).filter(Boolean).join(" ");

// //   // ---- Step 4: create the report ----
// //   const caseState = (over: Record<string, any> = {}) => ({
// //     first, middle, last, middleIsFather, fatherName, dob, gender, email, phone, namesRaw, edits,
// //     opt1, opt2, opt2Na, opt1Father, opt2Father, preference, number, reportType, firstAlphabet, ...over,
// //   });
// //   /** Saves the case (created on the first save) and moves its status forward. A failure only shows a message. */
// //   const persist = async (status?: NcStatus, over: Record<string, any> = {}, extra: Record<string, any> = {}) => {
// //     try {
// //       const row = await saveNcCase(supabase as any, {
// //         id: caseId, orderId: orderId || null, customerName: currentFullName, phone, dob,
// //         packageLabel: reportType === "complete-blueprint" ? "Complete Blueprint" : "Name Correction",
// //         status, data: { state: caseState(over), ...extra },
// //       });
// //       setCaseId(row.id); setCaseStatus(row.status); setCasesTick((t) => t + 1);
// //     } catch (e: any) {
// //       toast({ title: "Could not save the case", description: e?.message ?? "Run the name_correction_cases SQL migration first.", variant: "destructive" });
// //     }
// //   };
// //   const openCase = (row: NcCaseRow) => {
// //     const st = (row.data?.state ?? row.data?.details ?? {}) as Record<string, any>;
// //     const saved = !!row.data?.state;
// //     setCaseId(row.id); setCaseStatus(row.status); setOrderId(row.order_id ?? "");
// //     setFirst(String(st.first ?? "")); setMiddle(String(st.middle ?? "")); setLast(String(st.last ?? ""));
// //     setMiddleIsFather(!!st.middleIsFather); setFatherName(String(st.fatherName ?? ""));
// //     setDob(String(st.dob ?? row.dob ?? "")); setGender(String(st.gender ?? "")); setEmail(String(st.email ?? "")); setPhone(String(st.phone ?? row.phone ?? ""));
// //     setNamesRaw(String(st.namesRaw ?? "")); setEdits((st.edits ?? {}) as Record<string, string>);
// //     setOpt1(String(st.opt1 ?? "")); setOpt2(String(st.opt2 ?? "")); setOpt2Na(!!st.opt2Na);
// //     setOpt1Father(typeof st.opt1Father === "boolean" ? st.opt1Father : null); setOpt2Father(typeof st.opt2Father === "boolean" ? st.opt2Father : null);
// //     setOpt1Touched(saved && !!st.opt1); setOpt2Touched(saved && (!!st.opt2 || !!st.opt2Na));
// //     setPreference((st.preference as NameCorrectionPreference) ?? "na");
// //     if (st.number) setNumber(String(st.number));
// //     setReportType(st.reportType === "complete-blueprint" ? "complete-blueprint" : "name-correction");
// //     setFirstAlphabet(String(st.firstAlphabet ?? ""));
// //     setResults([]); setRecheck(true);
// //     setTab("calculator");
// //   };
// //   const newCase = () => {
// //     setCaseId(null); setCaseStatus("new"); setOrderId(""); setLookup(""); setOrders([]);
// //     setFirst(""); setMiddle(""); setLast(""); setMiddleIsFather(false); setFatherName(""); setDob(""); setGender(""); setEmail(""); setPhone("");
// //     setNamesRaw(""); setResults([]); setEdits({}); setOpt1(""); setOpt2(""); setOpt2Na(false); setOpt1Touched(false); setOpt2Touched(false); setOpt1Father(null); setOpt2Father(null);
// //     setPreference("na"); setReportType("name-correction"); setFirstAlphabet("");
// //   };
// //   const setStatusManual = async (st: NcStatus) => {
// //     if (!caseId) { toast({ title: "Save the case first", description: "Check the names once (Step 2); that saves the case.", variant: "destructive" }); return; }
// //     try {
// //       const { data } = await (supabase as any).from("name_correction_cases").select("*").eq("id", caseId).maybeSingle();
// //       if (!data) return;
// //       const saved = await setNcStatus(supabase as any, data as NcCaseRow, st);
// //       setCaseStatus(saved.status); setCasesTick((t) => t + 1);
// //     } catch (e: any) { toast({ title: "Could not change status", description: e?.message, variant: "destructive" }); }
// //   };
// //   // A reopened case rebuilds its table of checked names once its details are back in place.
// //   useEffect(() => {
// //     if (!recheck) return;
// //     setRecheck(false);
// //     const list = parseNames(namesRaw).filter((n) => n.trim().toLowerCase() !== first.trim().toLowerCase());
// //     if (dob && list.length) setResults(list.map((n) => summariseName(dob, n, surnameText, targetNo)));
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, [recheck]);

// //   const [creating, setCreating] = useState(false);
// //   const [reportType, setReportType] = useState<"name-correction" | "complete-blueprint">("name-correction");
// //   const [firstAlphabet, setFirstAlphabet] = useState("");
// //   const createReport = async () => {
// //     if (!first.trim() || !email.trim() || !dob) { toast({ title: "Missing details", description: "First name, email and date of birth are required.", variant: "destructive" }); return; }
// //     if (!opt1.trim()) { toast({ title: "Option 1 name is required", variant: "destructive" }); return; }
// //     if (!opt2Na && !opt2.trim()) { toast({ title: "Enter the Option 2 name, or tick NA", variant: "destructive" }); return; }
// //     const alphabet = (firstAlphabet || opt1.trim().charAt(0)).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 1);
// //     if (reportType === "complete-blueprint" && !alphabet) { toast({ title: "First alphabet is required", description: "Enter the starting letter of the new name.", variant: "destructive" }); return; }
// //     if (reportType === "complete-blueprint" && !gender) { toast({ title: "Gender is required for this report", variant: "destructive" }); return; }
// //     setCreating(true);
// //     try {
// //       const common = {
// //         customer_name: currentFullName,
// //         first_name: first.trim(),
// //         middle_name: middle.trim() || null,
// //         last_name: last.trim() || null,
// //         is_middle_name_father_husband: middleIsFather,
// //         email: email.trim(),
// //         phone: phone.trim(),
// //         dob,
// //         gender,
// //         option1_name: opt1.trim(),
// //         option2_name: opt2Na ? null : opt2.trim(),
// //         option1_middle_is_father: opt1IsFather,
// //         option2_middle_is_father: opt2Na ? false : opt2IsFather,
// //         preference: opt2Na ? "na" : preference,
// //         status: "draft",
// //         pdf_url: null,
// //       };
// //       if (reportType === "name-correction") {
// //         const { data, error } = await (legacyDatabase as any).from("name_correction_reports").insert({ report_id: generateReportId(), ...common }).select("id, report_id").single();
// //         if (error) throw error;
// //         await persist("report_created", {}, { reportId: data?.report_id, reportTable: "name_correction_reports" });
// //         toast({ title: "Name Correction report created", description: `${data?.report_id ?? ""}: open it in Name Correction Reports and generate the PDF.` });
// //         navigate("/admin/reports/name-correction");
// //       } else {
// //         const { data, error } = await (supabase as any).from("complete_baby_blueprint_reports").insert({
// //           ...common,
// //           report_id: `CBB-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
// //           father_name: fatherName.trim() || null,
// //           first_alphabet: alphabet,
// //           option2_name: opt2Na ? "NA" : opt2.trim(),
// //           nick_name: null,
// //           order_id: orderId || null,
// //         }).select("id, report_id").single();
// //         if (error) throw error;
// //         await persist("report_created", {}, { reportId: data?.report_id, reportTable: "complete_baby_blueprint_reports" });
// //         toast({ title: "Complete Blueprint report created", description: `${data?.report_id ?? ""}: open it in Complete Baby Blueprint reports and generate the PDF.` });
// //         navigate("/admin/reports/complete-baby-blueprint");
// //       }
// //     } catch (e: any) {
// //       toast({ title: "Could not create report", description: e?.message, variant: "destructive" });
// //     } finally { setCreating(false); }
// //   };

// //   const meta = NC_STATUS_META[caseStatus];
// //   return (
// //     <Tabs value={tab} onValueChange={setTab} className="space-y-4">
// //       <TabsList>
// //         <TabsTrigger value="calculator">Calculator</TabsTrigger>
// //         <TabsTrigger value="cases">Cases &amp; Status</TabsTrigger>
// //       </TabsList>

// //       <TabsContent value="cases" className="space-y-4">
// //         <NameCorrectionCasesPanel onOpen={openCase} refreshKey={casesTick} />
// //       </TabsContent>

// //       <TabsContent value="calculator" forceMount className="space-y-6 data-[state=inactive]:hidden">
// //       <div className="flex flex-wrap items-center gap-3 rounded-md border bg-card p-3">
// //         <span className="text-sm text-muted-foreground">Case status</span>
// //         <Badge variant="outline" className={`${meta.badge} whitespace-nowrap`}>{meta.label}</Badge>
// //         <Select value={caseStatus} onValueChange={(v) => void setStatusManual(v as NcStatus)}>
// //           <SelectTrigger className="h-8 w-56"><SelectValue /></SelectTrigger>
// //           <SelectContent>
// //             {NC_STATUS_ORDER.map((st) => (
// //               <SelectItem key={st} value={st}><span className="flex items-center gap-2"><span className={`inline-block h-2 w-2 rounded-full ${NC_STATUS_META[st].dot}`} />{NC_STATUS_META[st].label}</span></SelectItem>
// //             ))}
// //           </SelectContent>
// //         </Select>
// //         <Button size="sm" variant="outline" onClick={newCase}>New case</Button>
// //         <span className="text-xs text-muted-foreground">Moves forward automatically (names checked, report created, PDF generated). Change it by hand if needed.</span>
// //       </div>
// //       <AdminPage title="Step 1 · Customer details" description="Fetch the order to fill the details automatically, or type them by hand. Every field can be edited.">
// //         <div className="space-y-3">
// //           <p className="text-xs text-muted-foreground">Either fetch the order (details fill themselves) or type everything by hand below.</p>
// //           <div className="flex flex-wrap items-end gap-3">
// //             <div className="min-w-[260px] flex-1"><Label>Customer WhatsApp number (or name)</Label><Input value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder="e.g. 9876543210" onKeyDown={(e) => { if (e.key === "Enter") void findOrders(); }} /></div>
// //             <Button type="button" variant="outline" onClick={findOrders} disabled={ordersBusy}>
// //               {ordersBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Fetch order details
// //             </Button>
// //             {orders.length > 1 && (
// //               <Select onValueChange={(id) => { const o = orders.find((x) => String(x.id) === id); if (o) pickOrder(o); }}>
// //                 <SelectTrigger className="w-80"><SelectValue placeholder={`${orders.length} orders found, pick one`} /></SelectTrigger>
// //                 <SelectContent>
// //                   {orders.map((o) => <SelectItem key={String(o.id)} value={String(o.id)}>{`${o.customer_name || "—"} · ${o.service_title} · ${o.created_at ? new Date(o.created_at).toLocaleDateString("en-IN") : ""}`}</SelectItem>)}
// //                 </SelectContent>
// //               </Select>
// //             )}
// //           </div>
// //         </div>
// //         <div className="mt-4 grid gap-4 md:grid-cols-4">
// //           <div><Label>First name</Label><Input value={first} onChange={(e) => setFirst(e.target.value)} /></div>
// //           <div><Label>Middle name (optional)</Label><Input value={middle} onChange={(e) => setMiddle(e.target.value)} /></div>
// //           <div><Label>Last name</Label><Input value={last} onChange={(e) => setLast(e.target.value)} /></div>
// //           <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={middleIsFather} onChange={(e) => setMiddleIsFather(e.target.checked)} />Middle name is father’s / husband’s name</label>
// //           <div><Label>Father’s name</Label><Input value={fatherName} onChange={(e) => setFatherName(e.target.value)} /></div>
// //           <div><Label>Date of birth</Label><Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
// //           <div>
// //             <Label>Gender</Label>
// //             <Select value={gender || "none"} onValueChange={(v) => setGender(v === "none" ? "" : v)}>
// //               <SelectTrigger><SelectValue /></SelectTrigger>
// //               <SelectContent><SelectItem value="none">Select</SelectItem><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem></SelectContent>
// //             </Select>
// //           </div>
// //           <div><Label>Email</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
// //           <div><Label>WhatsApp / phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
// //         </div>
// //       </AdminPage>

// //       <AdminPage title="Step 2 · Analysis and customer’s names" description="The current name from Step 1 is checked automatically. Add the other names the customer gave and check them too. No AI is used here.">
// //         {profile ? (
// //           <div className="mb-6 space-y-3 text-sm">
// //             <div className="flex flex-wrap items-center gap-2">
// //               <Badge variant="outline">Mulank {profile.mulank}</Badge>
// //               <Badge variant="outline">Bhagyank {profile.bhagyank}</Badge>
// //               <Badge variant="outline">Kua {profile.kua}</Badge>
// //               <Badge variant="outline">Lucky numbers: {profile.luckyPool.join(", ") || "-"}</Badge>
// //               {profile.surname && <Badge variant="secondary">Surname {profile.surname.text} = {profile.surname.display}</Badge>}
// //             </div>
// //             <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
// //               <div className="space-y-3">
// //                 {profile.table ? (
// //                   <>
// //                     <div className="flex flex-wrap items-center gap-2">
// //                       <span className="text-muted-foreground">Best first-name numbers for this surname:</span>
// //                       {profile.targets.length ? profile.targets.map((n) => {
// //                         const row = profile.table!.find((r) => r.n === n)!;
// //                         return (
// //                           <Button key={n} size="sm" variant={number === String(n) ? "default" : "outline"} onClick={() => setNumber(String(n))}>
// //                             {row.star ? "★ " : ""}{n} → {row.total}
// //                           </Button>
// //                         );
// //                       }) : <span className="text-red-600">No first-name number works with this surname. See the table below.</span>}
// //                     </div>
// //                     {selectedRow?.mark === "cross" && (
// //                       <div className="flex gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-red-900">
// //                         <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />Number {selectedRow.n} is crossed: {selectedRow.reason}.
// //                       </div>
// //                     )}
// //                     <details className="rounded-md border p-3">
// //                       <summary className="cursor-pointer font-medium">Combination table (first name + surname {profile.surname?.number})</summary>
// //                       <table className="mt-3 w-full text-left text-xs md:text-sm">
// //                         <thead><tr className="text-muted-foreground"><th className="py-1 pr-2">First</th><th className="pr-2">Full</th><th className="pr-2">Status</th><th>Reason</th></tr></thead>
// //                         <tbody>
// //                           {profile.table.map((r) => (
// //                             <tr key={r.n} className={`border-t ${r.star ? "bg-amber-50" : ""}`}>
// //                               <td className="py-1 pr-2 font-medium">{r.n}</td>
// //                               <td className="pr-2">{r.total}</td>
// //                               <td className="pr-2">{r.mark === "tick" ? (r.star ? "✓ ★" : "✓") : r.mark === "circle" ? "○" : "✗"}</td>
// //                               <td className="text-muted-foreground">{r.reason}</td>
// //                             </tr>
// //                           ))}
// //                         </tbody>
// //                       </table>
// //                     </details>
// //                   </>
// //                 ) : (
// //                   <p className="text-xs text-muted-foreground">
// //                     Enter the last name in Step 1 to see which first-name numbers work (first name + surname must stay Friendly). Until then the lucky numbers are used:
// //                     {" "}{profile.targets.map((n) => (
// //                       <Button key={n} size="sm" className="ml-1" variant={number === String(n) ? "default" : "outline"} onClick={() => setNumber(String(n))}>{n}</Button>
// //                     ))}
// //                   </p>
// //                 )}
// //               </div>
// //               <LoShuGrid dob={dob} />
// //             </div>
// //           </div>
// //         ) : (
// //           <p className="mb-6 text-xs text-muted-foreground">Enter the date of birth in Step 1 to see Mulank, Bhagyank, Kua and the suggested numbers.</p>
// //         )}

// //         <div className="grid gap-4 md:grid-cols-[1fr_auto]">
// //           <div><Label>Other names the customer wants checked (comma or new line)</Label><Textarea value={namesRaw} onChange={(e) => setNamesRaw(e.target.value)} rows={3} /></div>
// //           <div className="flex items-end"><Button onClick={checkNames}><Sparkles className="mr-2 h-4 w-4" />Check names</Button></div>
// //         </div>
// //         <div className="mt-4 rounded-md border p-3">
// //           <div className="mb-2 text-sm font-medium">Chaldean name number chart</div>
// //           <div className="flex flex-wrap gap-2 text-sm">
// //             {Object.entries(chaldeanChart).map(([v, letters]) => (<div key={v} className="rounded-md border px-3 py-1"><b className="mr-2">{v}</b>{letters.join(" ")}</div>))}
// //           </div>
// //           <p className="mt-2 text-xs text-muted-foreground">Add the numbers of all the letters, then reduce to a single digit (there is no 9 in the chart).</p>
// //         </div>
// //         {(currentRow || results.length > 0) && (
// //           <div className="mt-4 overflow-x-auto rounded-md border">
// //             <table className="w-full text-sm">
// //               <thead><tr className="border-b bg-muted/40 text-left">
// //                 <th className="p-2">Name</th><th className="p-2">Total → No.</th><th className="p-2">With surname → No.</th><th className="p-2">Suitability</th>
// //                 <th className="p-2">Corrected spelling</th><th className="p-2">Corrected total → No.</th><th className="p-2">Corrected with surname → No.</th><th className="p-2">Use as</th>
// //               </tr></thead>
// //               <tbody>
// //                 {[...(currentRow ? [currentRow] : []), ...results].map((r) => {
// //                   const corrected = correctedOf(r);
// //                   const ct = corrected ? chaldeanRawSum(corrected) : 0;
// //                   const optName = fullOption(capName(corrected || r.name));
// //                   return (
// //                     <tr key={r.name} className="border-b last:border-0">
// //                       <td className="p-2 font-medium">{capName(r.name)}{r === currentRow && <span className="ml-1 text-xs font-normal text-muted-foreground">(current name)</span>}</td>
// //                       {r.error ? <td className="p-2 text-destructive" colSpan={6}>{r.error}</td> : (
// //                         <>
// //                           <td className="p-2">{r.total} → {r.number}</td>
// //                           <td className="p-2">{fullText(r.name)}</td>
// //                           <td className="p-2 font-medium">{SUITABILITY[r.grade]}</td>
// //                           <td className="p-2"><Input value={r.name in edits ? edits[r.name] : r.corrected?.name ?? ""} placeholder={r.ok ? "already suitable" : "no better spelling found"} onChange={(e) => setEdits((cur) => ({ ...cur, [r.name]: e.target.value }))} /></td>
// //                           <td className="p-2">{ct ? `${ct} → ${reduceToSingleDigit(ct)}` : "–"}</td>
// //                           <td className="p-2">{corrected ? fullText(corrected) : "–"}</td>
// //                         </>
// //                       )}
// //                       <td className="p-2">
// //                         <div className="flex gap-1">
// //                           <Button size="sm" type="button" variant={opt1 === optName ? "default" : "outline"} onClick={() => { setOpt1Touched(true); setOpt1(optName); toast({ title: "Option 1 set", description: `${optName} (see Step 3 below)` }); }}>Option 1</Button>
// //                           <Button size="sm" type="button" variant={!opt2Na && opt2 === optName ? "default" : "outline"} onClick={() => { setOpt2Touched(true); setOpt2Na(false); setOpt2(optName); toast({ title: "Option 2 set", description: `${optName} (see Step 3 below)` }); }}>Option 2</Button>
// //                         </div>
// //                       </td>
// //                     </tr>
// //                   );
// //                 })}
// //               </tbody>
// //             </table>
// //           </div>
// //         )}
// //         {results.length > 0 && <p className="mt-2 text-xs text-muted-foreground">“Use as” puts the corrected spelling (or the name itself when no correction is needed) into Option 1 / Option 2 below, with the middle and last name added.</p>}
// //       </AdminPage>

// //       <AdminPage title="Step 3 · Final report" description="Choose the Name Correction report or the Complete Blueprint report. It is created from the details above; generate its PDF from that report page.">
// //         <div className="mb-4 grid gap-4 md:grid-cols-3">
// //           <div>
// //             <Label>Which report?</Label>
// //             <Select value={reportType} onValueChange={(v) => setReportType(v as "name-correction" | "complete-blueprint")}>
// //               <SelectTrigger><SelectValue /></SelectTrigger>
// //               <SelectContent>
// //                 <SelectItem value="name-correction">Name Correction report</SelectItem>
// //                 <SelectItem value="complete-blueprint">Complete Blueprint report</SelectItem>
// //               </SelectContent>
// //             </Select>
// //           </div>
// //           {reportType === "complete-blueprint" && (
// //             <div><Label>First alphabet of the new name</Label><Input maxLength={1} value={firstAlphabet || opt1.trim().charAt(0).toUpperCase()} onChange={(e) => setFirstAlphabet(e.target.value.toUpperCase())} /></div>
// //           )}
// //         </div>
// //         <div className="mb-4 rounded-md border bg-muted/30 p-3 text-sm">
// //           <div className="mb-1 font-medium">Report will be created for</div>
// //           <div className="text-muted-foreground">
// //             {currentFullName || "–"} · DOB {dob || "–"} · {gender || "gender –"} · {email || "email –"} · {phone || "phone –"}
// //             {fatherName ? ` · Father: ${fatherName}` : ""}
// //           </div>
// //           <p className="mt-1 text-xs text-muted-foreground">These come from Step 1. Option 1 and Option 2 fill themselves from the names checked in Step 2 (first name = Option 1, second = Option 2); you can still change them.</p>
// //         </div>
// //         <div className="grid gap-4 md:grid-cols-3">
// //           <div>
// //             <Label>Option 1 name (full name)</Label>
// //             <Input value={opt1} onChange={(e) => { setOpt1Touched(true); setOpt1(e.target.value); }} />
// //             {opt1.trim() && (
// //               <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={opt1IsFather} onChange={(e) => setOpt1Father(e.target.checked)} />Middle name in Option 1 is father’s / husband’s name (don’t count it)</label>
// //             )}
// //           </div>
// //           <div>
// //             <Label>Option 2 name (full name)</Label>
// //             <Input value={opt2} disabled={opt2Na} onChange={(e) => { setOpt2Touched(true); setOpt2(e.target.value); }} />
// //             {!opt2Na && opt2.trim() && (
// //               <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={opt2IsFather} onChange={(e) => setOpt2Father(e.target.checked)} />Middle name in Option 2 is father’s / husband’s name (don’t count it)</label>
// //             )}
// //           </div>
// //           <div>
// //             <Label>Preference</Label>
// //             <Select value={opt2Na ? "na" : preference} onValueChange={(v) => setPreference(v as NameCorrectionPreference)} disabled={opt2Na}>
// //               <SelectTrigger><SelectValue /></SelectTrigger>
// //               <SelectContent>{NAME_CORRECTION_PREFERENCE_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}</SelectContent>
// //             </Select>
// //           </div>
// //         </div>
// //         <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={opt2Na} onChange={(e) => setOpt2Na(e.target.checked)} />Option 2 is NA</label>
// //         <div className="mt-4"><Button onClick={createReport} disabled={creating}>{creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{reportType === "name-correction" ? "Create Name Correction report" : "Create Complete Blueprint report"}</Button></div>
// //       </AdminPage>
// //       </TabsContent>
// //     </Tabs>
// //   );
// // }



// import { useEffect, useMemo, useState } from "react";
// import { useNavigate, useSearchParams } from "react-router-dom";
// import { Download, Loader2, Sparkles, TriangleAlert } from "lucide-react";
// import { AdminPage } from "@/components/admin/AdminPage";
// import { Button } from "@/components/ui/button";
// import { Badge } from "@/components/ui/badge";
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { NameCorrectionCasesPanel } from "@/components/admin/NameCorrectionCasesPanel";
// import { findNcCaseByOrder, orderNames, NC_STATUS_META, NC_STATUS_ORDER, saveNcCase, setNcStatus, type NcCaseRow, type NcStatus } from "@/lib/name-correction/cases";
// import { LoShuGrid } from "@/components/admin/LoShuGrid";
// import { buildNameFinderProfile, type Gender } from "@/lib/swar/nameFinder";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Textarea } from "@/components/ui/textarea";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { useToast } from "@/hooks/use-toast";
// import { supabase } from "@/integrations/supabase/client";
// import { legacyDatabase } from "@/lib/legacy-database-client";
// import { CHALDEAN } from "@/lib/swar/chaldean";
// import { chaldeanRawSum } from "@/lib/name-check/numerology";
// import { reduceToSingleDigit } from "@/lib/name-check/lo-shu";
// import { parseNames } from "@/lib/swar/nameSteps";
// import { summariseName, SUITABILITY, type NameSummary } from "@/lib/swar/nameCorrection";
// import { orderMatchesPhone } from "@/lib/swar/nameFinderPackage";
// import { NAME_CORRECTION_PREFERENCE_OPTIONS, type NameCorrectionPreference } from "@/components/NameCorrectionReportGenerator";

// /**
//  * Name Correction calculator: the same idea as the Swar & Names page, but for people who already have a name.
//  * There is no Swar and no "chosen alphabets" step. The customer's details come from the order, the customer's
//  * own names are checked (no AI), and the two names picked become Option 1 / Option 2 of the Name Correction report.
//  */

// const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
// const isoOf = (y: string, m: string | number, d: string | number) => {
//   const mm = Number(m), dd = Number(d);
//   return mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 ? `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}` : "";
// };
// /** Reads many date styles: 1990-05-12, 12/05/1990 (day first, as in India), 12 May 1990, May 12, 1990, 12-May-1990. */
// const toIso = (v: unknown): string => {
//   if (v && typeof v === "object") {
//     if (Array.isArray(v)) return v.length >= 3 ? (String(v[0]).length === 4 ? isoOf(String(v[0]), v[1], v[2]) : isoOf(String(v[2]), v[1], v[0])) : "";
//     const o = v as Record<string, any>;
//     const pick = (...ks: string[]) => { for (const k of ks) { if (o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k]; } return undefined; };
//     const y = pick("year", "y", "yyyy", "yy"), mo = pick("month", "m", "mm"), d = pick("day", "d", "dd", "date");
//     if (y !== undefined && mo !== undefined && d !== undefined) {
//       const mNum = /^\d+$/.test(String(mo)) ? Number(mo) : MONTHS.indexOf(String(mo).slice(0, 3).toLowerCase()) + 1;
//       return mNum ? isoOf(String(y), mNum, String(d)) : "";
//     }
//     for (const k of ["iso", "value", "date", "dob", "full", "formatted"]) { const r = toIso(o[k]); if (r) return r; }
//     return "";
//   }
//   const s = String(v ?? "").trim();
//   if (!s) return "";
//   let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
//   if (m) return isoOf(m[1], m[2], m[3]);
//   m = /^(\d{1,2})[-/.\s](\d{1,2})[-/.\s](\d{4})/.exec(s);
//   if (m) return isoOf(m[3], m[2], m[1]);
//   m = /^(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+([A-Za-z]{3,9})\.?[\s,/-]+(\d{4})/.exec(s);
//   if (m && MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, m[1]);
//   m = /^([A-Za-z]{3,9})\.?[\s,/-]+(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+(\d{4})/.exec(s);
//   if (m && MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, m[2]);
//   return "";
// };
// /** The date of birth can sit under different keys (dob, person1Dob, childDob...): try the usual ones, then any key that looks like a birth date. */
// const findDob = (...objs: Record<string, any>[]): { iso: string; raw: string } => {
//   let raw = "";
//   const keys = ["dob", "dateOfBirth", "birthDate", "person1Dob", "childDob"];
//   for (const o of objs) {
//     if (!o || typeof o !== "object") continue;
//     for (const k of keys) { const v = o[k]; if (v) { const txt = typeof v === "object" ? JSON.stringify(v) : String(v); raw = raw || txt; const iso = toIso(v); if (iso) return { iso, raw: txt }; } }
//   }
//   for (const o of objs) {
//     if (!o || typeof o !== "object") continue;
//     for (const [k, v] of Object.entries(o)) {
//       if (/dob|birth/i.test(k) && !/time|place|tob|pob/i.test(k) && v) { const txt = typeof v === "object" ? JSON.stringify(v) : String(v); raw = raw || txt; const iso = toIso(v); if (iso) return { iso, raw: txt }; }
//     }
//   }
//   return { iso: "", raw };
// };
// const yes = (v: unknown) => /^(y|yes|true|1)/i.test(String(v ?? "").trim());
// const capName = (n: string) => n.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
// const generateReportId = () => `NCOR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

// interface OrderRow { id: string; customer_name?: string; created_at?: string; metadata?: Record<string, any>; [k: string]: any }

// export default function NameCorrectionCalculatorModule() {
//   const { toast } = useToast();
//   const navigate = useNavigate();
//   const [searchParams] = useSearchParams();

//   // ---- Step 1: customer details (come from the order, every field can be edited) ----
//   const [orders, setOrders] = useState<OrderRow[]>([]);
//   const [ordersBusy, setOrdersBusy] = useState(false);
//   const [lookup, setLookup] = useState("");
//   const [orderId, setOrderId] = useState("");
//   const [first, setFirst] = useState("");
//   const [middle, setMiddle] = useState("");
//   const [last, setLast] = useState("");
//   const [middleIsFather, setMiddleIsFather] = useState(false);
//   const [fatherName, setFatherName] = useState("");
//   const [dob, setDob] = useState("");
//   const [gender, setGender] = useState("");
//   const [email, setEmail] = useState("");
//   const [phone, setPhone] = useState("");

//   /** Swar-style lookup: latest orders, matched by the customer's WhatsApp number (or by name / email text). */
//   const findOrders = async () => {
//     const q = lookup.trim();
//     if (!q) { toast({ title: "Enter the customer's WhatsApp number (or name)", variant: "destructive" }); return; }
//     const isPhone = q.replace(/\D/g, "").length >= 10;
//     setOrdersBusy(true);
//     try {
//       const { data, error } = await (supabase as any).from("orders").select("*").order("created_at", { ascending: false }).limit(400);
//       if (error) throw error;
//       const needle = q.toLowerCase();
//       const list = (data ?? []).filter((o: any) => (isPhone ? orderMatchesPhone(o, q) : JSON.stringify(o).toLowerCase().includes(needle)));
//       setOrders(list);
//       if (!list.length) toast({ title: "No order found", description: isPhone ? "No order with this number." : "No order with this name or email.", variant: "destructive" });
//       else if (list.length === 1) pickOrder(list[0]);
//     } catch (e: any) {
//       toast({ title: "Could not fetch orders", description: e?.message, variant: "destructive" });
//     } finally { setOrdersBusy(false); }
//   };

//   const pickOrder = (o: OrderRow) => {
//     const meta = (o.metadata ?? {}) as Record<string, any>;
//     const snap = (meta.formSnapshot ?? meta) as Record<string, any>;
//     const s = (snap.person1 ?? snap) as Record<string, any>;   // couple orders: the first person
//     const g = String(s.gender ?? "").toLowerCase();
//     setOrderId(String(o.id));
//     const names = orderNames(s);
//     setFirst(names.first);
//     setMiddle(names.middle);
//     setLast(names.last);
//     setMiddleIsFather(yes(s.middleIsFatherName));
//     setFatherName(String(s.fatherName ?? "").trim());
//     const found = findDob(s, snap, meta);
//     setDob(found.iso);
//     setGender(/^(f|girl|female)/.test(g) ? "Female" : /^(m|boy|male)/.test(g) ? "Male" : "");
//     setEmail(String(snap.email ?? s.email ?? "").trim());
//     setPhone(String(snap.whatsapp ?? s.whatsapp ?? snap.mobile ?? o.customer_phone ?? "").trim());
//     setResults([]); setEdits({}); setOpt1(""); setOpt2(""); setOpt1Touched(false); setOpt2Touched(false); setOpt2Na(false); setOpt1Father(null); setOpt2Father(null);
//     setCaseId(null); setCaseStatus("new");
//     void findNcCaseByOrder(supabase as any, String(o.id)).then((row) => { if (row) { setCaseId(row.id); setCaseStatus(row.status); } }).catch(() => undefined);
//     toast(!names.first
//       ? { title: "Order loaded, but the name is missing", description: `Enter the name${found.iso ? "" : " and date of birth"} by hand.`, variant: "destructive" }
//       : found.iso
//       ? { title: "Order loaded", description: o.customer_name || "Customer details filled from the order." }
//       : { title: "Order loaded, but the date of birth is missing", description: found.raw ? `The order has “${found.raw}”, which could not be read. Enter the date of birth by hand.` : "This order has no date of birth. Enter it by hand.", variant: "destructive" });
//   };

//   // Opened from Orders & Bookings ("Open in Name Correction"): load that order and fill Step 1.
//   const orderParam = searchParams.get("order");
//   useEffect(() => {
//     if (!orderParam) return;
//     let cancelled = false;
//     (async () => {
//       for (const client of [supabase as any, legacyDatabase as any]) {
//         try {
//           const { data } = await client.from("orders").select("*").eq("id", orderParam).maybeSingle();
//           if (data && !cancelled) { pickOrder(data as OrderRow); return; }
//         } catch { /* try the next database */ }
//       }
//       if (!cancelled) toast({ title: "Order not found", description: "Could not load that order. Fill the details by hand.", variant: "destructive" });
//     })();
//     return () => { cancelled = true; };
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [orderParam]);

//   // ---- Cases & Status (same idea as the Swar page) ----
//   const [tab, setTab] = useState("calculator");
//   const [caseId, setCaseId] = useState<string | null>(null);
//   const [caseStatus, setCaseStatus] = useState<NcStatus>("new");
//   const [casesTick, setCasesTick] = useState(0);
//   const [recheck, setRecheck] = useState(false);

//   // ---- Step 2: Mulank / Bhagyank / Kua, surname block, combination table and Lo Shu grid (same engine as the Swar page) ----
//   const currentFullName = [first, middle, last].map((x) => x.trim()).filter(Boolean).join(" ");
//   const profile = useMemo(
//     () => buildNameFinderProfile(dob, (gender === "Female" ? "girl" : "boy") as Gender, last, middle, !middleIsFather),
//     [dob, gender, last, middle, middleIsFather],
//   );
//   const [number, setNumber] = useState("");
//   const targetsKey = profile?.targets.join(",") ?? "";
//   // Keep the number on a target the table allows (only when the targets change, never fights a manual choice).
//   useEffect(() => {
//     if (profile?.targets.length && !profile.targets.includes(Number(number))) setNumber(String(profile.targets[0]));
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [targetsKey]);
//   const selectedRow = profile?.table?.find((r) => r.n === Number(number));
//   /** First-name number picked with the "best numbers" buttons: corrected spellings are aimed at this number. */
//   const targetNo = Number(number) || undefined;

//   // ---- Step 3: the customer's own names are checked (no AI) ----
//   const [namesRaw, setNamesRaw] = useState("");
//   const [results, setResults] = useState<NameSummary[]>([]);
//   const [edits, setEdits] = useState<Record<string, string>>({});
//   const [opt1, setOpt1] = useState("");
//   const [opt2, setOpt2] = useState("");
//   const [opt1Touched, setOpt1Touched] = useState(false);   // typed / chosen by hand: Check names then leaves it alone
//   const [opt2Touched, setOpt2Touched] = useState(false);
//   const [opt2Na, setOpt2Na] = useState(false);
//   // Per-option tick: "middle name in THIS option is the father's / husband's" (not counted in the numbers).
//   // null = not touched yet -> follows the Step 1 checkbox, so Option 1 and Option 2 can differ once the admin ticks.
//   const [opt1Father, setOpt1Father] = useState<boolean | null>(null);
//   const [opt2Father, setOpt2Father] = useState<boolean | null>(null);
//   const opt1IsFather = opt1Father ?? middleIsFather;
//   const opt2IsFather = opt2Father ?? middleIsFather;
//   const [preference, setPreference] = useState<NameCorrectionPreference>("na");

//   // Same surname block as Step 1 (last name + middle name when the middle is NOT the father's/husband's), so
//   // "With surname" always agrees with the surname number shown in Step 1. Before, only the last name was added.
//   const surnameText = profile?.surname?.text ?? last.trim();
//   const fullText = (name: string): string => {
//     if (!surnameText || !name) return "–";
//     const total = chaldeanRawSum(`${name} ${surnameText}`);
//     return total ? `${total} → ${reduceToSingleDigit(total)}` : "–";
//   };
//   const chaldeanChart = Object.entries(CHALDEAN).reduce<Record<number, string[]>>((acc, [l, v]) => { (acc[v] ||= []).push(l); return acc; }, {});

//   /** The name already entered in Step 1 is analysed on its own, nobody has to type it again. */
//   const currentRow = useMemo(
//     () => (first.trim() && dob ? summariseName(dob, first.trim(), surnameText, targetNo) : null),
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//     [first, dob, surnameText, targetNo],
//   );
//   const checkNames = () => {
//     const list = parseNames(namesRaw).filter((n) => n.trim().toLowerCase() !== first.trim().toLowerCase());
//     if (!dob) { toast({ title: "Date of birth missing", description: "Fill Step 1 first.", variant: "destructive" }); return; }
//     if (!list.length) {
//       // Nothing else to check: the current name is already in the table, so just save the case.
//       if (currentRow) { void persist("names_checked", { namesRaw }); toast({ title: "Case saved", description: "Only the current name was checked." }); return; }
//       toast({ title: "Enter the names to check", variant: "destructive" }); return;
//     }
//     setEdits({});
//     const rows = list.map((n) => summariseName(dob, n, surnameText, targetNo));
//     setResults(rows);
//     // Step 3 fills itself: the first checked name becomes Option 1, the second Option 2 (the corrected spelling when there is one).
//     const asOption = (r: NameSummary) => fullOption(capName(r.corrected?.name || r.name));
//     if (!opt1Touched && rows[0] && !rows[0].error) setOpt1(asOption(rows[0]));
//     const o1 = !opt1Touched && rows[0] && !rows[0].error ? asOption(rows[0]) : opt1;
//     let o2 = opt2, na = opt2Na;
//     if (!opt2Touched) {
//       if (rows[1] && !rows[1].error) { na = false; o2 = asOption(rows[1]); setOpt2Na(false); setOpt2(o2); }
//       else if (rows.length === 1) { o2 = ""; na = true; setOpt2(""); setOpt2Na(true); }
//     }
//     void persist("names_checked", { namesRaw, opt1: o1, opt2: o2, opt2Na: na });
//   };
//   const correctedOf = (r: NameSummary) => (r.name in edits ? edits[r.name].trim() : r.corrected?.name ?? "");

//   // Nothing typed yet: when the current name has a corrected spelling, it becomes Option 1.
//   useEffect(() => {
//     const c = currentRow?.corrected?.name;
//     if (c && !opt1Touched && results.length === 0) setOpt1(fullOption(capName(c)));
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [currentRow?.corrected?.name, results.length]);

//   /** Option boxes hold the full name in one box (new first name + middle + last name), as the report expects. */
//   const fullOption = (firstName: string) => [firstName, middle, last].map((x) => x.trim()).filter(Boolean).join(" ");

//   // ---- Step 4: create the report ----
//   const caseState = (over: Record<string, any> = {}) => ({
//     first, middle, last, middleIsFather, fatherName, dob, gender, email, phone, namesRaw, edits,
//     opt1, opt2, opt2Na, opt1Father, opt2Father, preference, number, reportType, firstAlphabet, ...over,
//   });
//   /** Saves the case (created on the first save) and moves its status forward. A failure only shows a message. */
//   const persist = async (status?: NcStatus, over: Record<string, any> = {}, extra: Record<string, any> = {}) => {
//     try {
//       const row = await saveNcCase(supabase as any, {
//         id: caseId, orderId: orderId || null, customerName: currentFullName, phone, dob,
//         packageLabel: reportType === "complete-blueprint" ? "Complete Blueprint" : "Name Correction",
//         status, data: { state: caseState(over), ...extra },
//       });
//       setCaseId(row.id); setCaseStatus(row.status); setCasesTick((t) => t + 1);
//     } catch (e: any) {
//       toast({ title: "Could not save the case", description: e?.message ?? "Run the name_correction_cases SQL migration first.", variant: "destructive" });
//     }
//   };
//   const openCase = (row: NcCaseRow) => {
//     const st = (row.data?.state ?? row.data?.details ?? {}) as Record<string, any>;
//     const saved = !!row.data?.state;
//     setCaseId(row.id); setCaseStatus(row.status); setOrderId(row.order_id ?? "");
//     setFirst(String(st.first ?? "")); setMiddle(String(st.middle ?? "")); setLast(String(st.last ?? ""));
//     setMiddleIsFather(!!st.middleIsFather); setFatherName(String(st.fatherName ?? ""));
//     setDob(String(st.dob ?? row.dob ?? "")); setGender(String(st.gender ?? "")); setEmail(String(st.email ?? "")); setPhone(String(st.phone ?? row.phone ?? ""));
//     setNamesRaw(String(st.namesRaw ?? "")); setEdits((st.edits ?? {}) as Record<string, string>);
//     setOpt1(String(st.opt1 ?? "")); setOpt2(String(st.opt2 ?? "")); setOpt2Na(!!st.opt2Na);
//     setOpt1Father(typeof st.opt1Father === "boolean" ? st.opt1Father : null); setOpt2Father(typeof st.opt2Father === "boolean" ? st.opt2Father : null);
//     setOpt1Touched(saved && !!st.opt1); setOpt2Touched(saved && (!!st.opt2 || !!st.opt2Na));
//     setPreference((st.preference as NameCorrectionPreference) ?? "na");
//     if (st.number) setNumber(String(st.number));
//     setReportType(st.reportType === "complete-blueprint" ? "complete-blueprint" : "name-correction");
//     setFirstAlphabet(String(st.firstAlphabet ?? ""));
//     setResults([]); setRecheck(true);
//     setTab("calculator");
//   };
//   const newCase = () => {
//     setCaseId(null); setCaseStatus("new"); setOrderId(""); setLookup(""); setOrders([]);
//     setFirst(""); setMiddle(""); setLast(""); setMiddleIsFather(false); setFatherName(""); setDob(""); setGender(""); setEmail(""); setPhone("");
//     setNamesRaw(""); setResults([]); setEdits({}); setOpt1(""); setOpt2(""); setOpt2Na(false); setOpt1Touched(false); setOpt2Touched(false); setOpt1Father(null); setOpt2Father(null);
//     setPreference("na"); setReportType("name-correction"); setFirstAlphabet("");
//   };
//   const setStatusManual = async (st: NcStatus) => {
//     if (!caseId) { toast({ title: "Save the case first", description: "Check the names once (Step 2); that saves the case.", variant: "destructive" }); return; }
//     try {
//       const { data } = await (supabase as any).from("name_correction_cases").select("*").eq("id", caseId).maybeSingle();
//       if (!data) return;
//       const saved = await setNcStatus(supabase as any, data as NcCaseRow, st);
//       setCaseStatus(saved.status); setCasesTick((t) => t + 1);
//     } catch (e: any) { toast({ title: "Could not change status", description: e?.message, variant: "destructive" }); }
//   };
//   // A reopened case rebuilds its table of checked names once its details are back in place.
//   useEffect(() => {
//     if (!recheck) return;
//     setRecheck(false);
//     const list = parseNames(namesRaw).filter((n) => n.trim().toLowerCase() !== first.trim().toLowerCase());
//     if (dob && list.length) setResults(list.map((n) => summariseName(dob, n, surnameText, targetNo)));
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [recheck]);

//   const [creating, setCreating] = useState(false);
//   const [reportType, setReportType] = useState<"name-correction" | "complete-blueprint">("name-correction");
//   const [firstAlphabet, setFirstAlphabet] = useState("");
//   const createReport = async () => {
//     if (!first.trim() || !email.trim() || !dob) { toast({ title: "Missing details", description: "First name, email and date of birth are required.", variant: "destructive" }); return; }
//     if (!opt1.trim()) { toast({ title: "Option 1 name is required", variant: "destructive" }); return; }
//     if (!opt2Na && !opt2.trim()) { toast({ title: "Enter the Option 2 name, or tick NA", variant: "destructive" }); return; }
//     const alphabet = (firstAlphabet || opt1.trim().charAt(0)).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 1);
//     if (reportType === "complete-blueprint" && !alphabet) { toast({ title: "First alphabet is required", description: "Enter the starting letter of the new name.", variant: "destructive" }); return; }
//     if (reportType === "complete-blueprint" && !gender) { toast({ title: "Gender is required for this report", variant: "destructive" }); return; }
//     setCreating(true);
//     try {
//       const common = {
//         customer_name: currentFullName,
//         first_name: first.trim(),
//         middle_name: middle.trim() || null,
//         last_name: last.trim() || null,
//         is_middle_name_father_husband: middleIsFather,
//         email: email.trim(),
//         phone: phone.trim(),
//         dob,
//         gender,
//         option1_name: opt1.trim(),
//         option2_name: opt2Na ? null : opt2.trim(),
//         option1_middle_is_father: opt1IsFather,
//         option2_middle_is_father: opt2Na ? false : opt2IsFather,
//         preference: opt2Na ? "na" : preference,
//         status: "draft",
//         pdf_url: null,
//       };
//       if (reportType === "name-correction") {
//         const { data, error } = await (legacyDatabase as any).from("name_correction_reports").insert({ report_id: generateReportId(), ...common }).select("id, report_id").single();
//         if (error) throw error;
//         await persist("report_created", {}, { reportId: data?.report_id, reportTable: "name_correction_reports" });
//         toast({ title: "Name Correction report created", description: `${data?.report_id ?? ""}: open it in Name Correction Reports and generate the PDF.` });
//         navigate("/admin/reports/name-correction");
//       } else {
//         const { data, error } = await (supabase as any).from("complete_baby_blueprint_reports").insert({
//           ...common,
//           report_id: `CBB-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
//           father_name: fatherName.trim() || null,
//           first_alphabet: alphabet,
//           option2_name: opt2Na ? "NA" : opt2.trim(),
//           nick_name: null,
//           order_id: orderId || null,
//         }).select("id, report_id").single();
//         if (error) throw error;
//         await persist("report_created", {}, { reportId: data?.report_id, reportTable: "complete_baby_blueprint_reports" });
//         toast({ title: "Complete Blueprint report created", description: `${data?.report_id ?? ""}: open it in Complete Baby Blueprint reports and generate the PDF.` });
//         navigate("/admin/reports/complete-baby-blueprint");
//       }
//     } catch (e: any) {
//       toast({ title: "Could not create report", description: e?.message, variant: "destructive" });
//     } finally { setCreating(false); }
//   };

//   const meta = NC_STATUS_META[caseStatus];
//   return (
//     <Tabs value={tab} onValueChange={setTab} className="space-y-4">
//       <TabsList>
//         <TabsTrigger value="calculator">Calculator</TabsTrigger>
//         <TabsTrigger value="cases">Cases &amp; Status</TabsTrigger>
//       </TabsList>

//       <TabsContent value="cases" className="space-y-4">
//         <NameCorrectionCasesPanel onOpen={openCase} refreshKey={casesTick} />
//       </TabsContent>

//       <TabsContent value="calculator" forceMount className="space-y-6 data-[state=inactive]:hidden">
//       <div className="flex flex-wrap items-center gap-3 rounded-md border bg-card p-3">
//         <span className="text-sm text-muted-foreground">Case status</span>
//         <Badge variant="outline" className={`${meta.badge} whitespace-nowrap`}>{meta.label}</Badge>
//         <Select value={caseStatus} onValueChange={(v) => void setStatusManual(v as NcStatus)}>
//           <SelectTrigger className="h-8 w-56"><SelectValue /></SelectTrigger>
//           <SelectContent>
//             {NC_STATUS_ORDER.map((st) => (
//               <SelectItem key={st} value={st}><span className="flex items-center gap-2"><span className={`inline-block h-2 w-2 rounded-full ${NC_STATUS_META[st].dot}`} />{NC_STATUS_META[st].label}</span></SelectItem>
//             ))}
//           </SelectContent>
//         </Select>
//         <Button size="sm" variant="outline" onClick={newCase}>New case</Button>
//         <span className="text-xs text-muted-foreground">Moves forward automatically (names checked, report created, PDF generated). Change it by hand if needed.</span>
//       </div>
//       <AdminPage title="Step 1 · Customer details" description="Fetch the order to fill the details automatically, or type them by hand. Every field can be edited.">
//         <div className="space-y-3">
//           <p className="text-xs text-muted-foreground">Either fetch the order (details fill themselves) or type everything by hand below.</p>
//           <div className="flex flex-wrap items-end gap-3">
//             <div className="min-w-[260px] flex-1"><Label>Customer WhatsApp number (or name)</Label><Input value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder="e.g. 9876543210" onKeyDown={(e) => { if (e.key === "Enter") void findOrders(); }} /></div>
//             <Button type="button" variant="outline" onClick={findOrders} disabled={ordersBusy}>
//               {ordersBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Fetch order details
//             </Button>
//             {orders.length > 1 && (
//               <Select onValueChange={(id) => { const o = orders.find((x) => String(x.id) === id); if (o) pickOrder(o); }}>
//                 <SelectTrigger className="w-80"><SelectValue placeholder={`${orders.length} orders found, pick one`} /></SelectTrigger>
//                 <SelectContent>
//                   {orders.map((o) => <SelectItem key={String(o.id)} value={String(o.id)}>{`${o.customer_name || "—"} · ${o.service_title} · ${o.created_at ? new Date(o.created_at).toLocaleDateString("en-IN") : ""}`}</SelectItem>)}
//                 </SelectContent>
//               </Select>
//             )}
//           </div>
//         </div>
//         <div className="mt-4 grid gap-4 md:grid-cols-4">
//           <div><Label>First name</Label><Input value={first} onChange={(e) => setFirst(e.target.value)} /></div>
//           <div><Label>Middle name (optional)</Label><Input value={middle} onChange={(e) => setMiddle(e.target.value)} /></div>
//           <div><Label>Last name</Label><Input value={last} onChange={(e) => setLast(e.target.value)} /></div>
//           <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={middleIsFather} onChange={(e) => setMiddleIsFather(e.target.checked)} />Middle name is father’s / husband’s name</label>
//           <div><Label>Father’s name</Label><Input value={fatherName} onChange={(e) => setFatherName(e.target.value)} /></div>
//           <div><Label>Date of birth</Label><Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
//           <div>
//             <Label>Gender</Label>
//             <Select value={gender || "none"} onValueChange={(v) => setGender(v === "none" ? "" : v)}>
//               <SelectTrigger><SelectValue /></SelectTrigger>
//               <SelectContent><SelectItem value="none">Select</SelectItem><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem></SelectContent>
//             </Select>
//           </div>
//           <div><Label>Email</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
//           <div><Label>WhatsApp / phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
//         </div>
//       </AdminPage>

//       <AdminPage title="Step 2 · Analysis and customer’s names" description="The current name from Step 1 is checked automatically. Add the other names the customer gave and check them too. No AI is used here.">
//         {profile ? (
//           <div className="mb-6 space-y-3 text-sm">
//             <div className="flex flex-wrap items-center gap-2">
//               <Badge variant="outline">Mulank {profile.mulank}</Badge>
//               <Badge variant="outline">Bhagyank {profile.bhagyank}</Badge>
//               <Badge variant="outline">Kua {profile.kua}</Badge>
//               <Badge variant="outline">Lucky numbers: {profile.luckyPool.join(", ") || "-"}</Badge>
//               {profile.surname && <Badge variant="secondary">Surname {profile.surname.text} = {profile.surname.display}</Badge>}
//             </div>
//             <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
//               <div className="space-y-3">
//                 {profile.table ? (
//                   <>
//                     <div className="flex flex-wrap items-center gap-2">
//                       <span className="text-muted-foreground">Best first-name numbers for this surname:</span>
//                       {profile.targets.length ? profile.targets.map((n) => {
//                         const row = profile.table!.find((r) => r.n === n)!;
//                         return (
//                           <Button key={n} size="sm" variant={number === String(n) ? "default" : "outline"} onClick={() => setNumber(String(n))}>
//                             {row.star ? "★ " : ""}{n} → {row.total}
//                           </Button>
//                         );
//                       }) : <span className="text-red-600">No first-name number works with this surname. See the table below.</span>}
//                     </div>
//                     {selectedRow?.mark === "cross" && (
//                       <div className="flex gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-red-900">
//                         <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />Number {selectedRow.n} is crossed: {selectedRow.reason}.
//                       </div>
//                     )}
//                     <details className="rounded-md border p-3">
//                       <summary className="cursor-pointer font-medium">Combination table (first name + surname {profile.surname?.number})</summary>
//                       <table className="mt-3 w-full text-left text-xs md:text-sm">
//                         <thead><tr className="text-muted-foreground"><th className="py-1 pr-2">First</th><th className="pr-2">Full</th><th className="pr-2">Status</th><th>Reason</th></tr></thead>
//                         <tbody>
//                           {profile.table.map((r) => (
//                             <tr key={r.n} className={`border-t ${r.star ? "bg-amber-50" : ""}`}>
//                               <td className="py-1 pr-2 font-medium">{r.n}</td>
//                               <td className="pr-2">{r.total}</td>
//                               <td className="pr-2">{r.mark === "tick" ? (r.star ? "✓ ★" : "✓") : r.mark === "circle" ? "○" : "✗"}</td>
//                               <td className="text-muted-foreground">{r.reason}</td>
//                             </tr>
//                           ))}
//                         </tbody>
//                       </table>
//                     </details>
//                   </>
//                 ) : (
//                   <p className="text-xs text-muted-foreground">
//                     Enter the last name in Step 1 to see which first-name numbers work (first name + surname must stay Friendly). Until then the lucky numbers are used:
//                     {" "}{profile.targets.map((n) => (
//                       <Button key={n} size="sm" className="ml-1" variant={number === String(n) ? "default" : "outline"} onClick={() => setNumber(String(n))}>{n}</Button>
//                     ))}
//                   </p>
//                 )}
//               </div>
//               <LoShuGrid dob={dob} />
//             </div>
//           </div>
//         ) : (
//           <p className="mb-6 text-xs text-muted-foreground">Enter the date of birth in Step 1 to see Mulank, Bhagyank, Kua and the suggested numbers.</p>
//         )}

//         <div className="grid gap-4 md:grid-cols-[1fr_auto]">
//           <div><Label>Other names the customer wants checked (comma or new line)</Label><Textarea value={namesRaw} onChange={(e) => setNamesRaw(e.target.value)} rows={3} /></div>
//           <div className="flex items-end"><Button onClick={checkNames}><Sparkles className="mr-2 h-4 w-4" />Check names</Button></div>
//         </div>
//         <div className="mt-4 rounded-md border p-3">
//           <div className="mb-2 text-sm font-medium">Chaldean name number chart</div>
//           <div className="flex flex-wrap gap-2 text-sm">
//             {Object.entries(chaldeanChart).map(([v, letters]) => (<div key={v} className="rounded-md border px-3 py-1"><b className="mr-2">{v}</b>{letters.join(" ")}</div>))}
//           </div>
//           <p className="mt-2 text-xs text-muted-foreground">Add the numbers of all the letters, then reduce to a single digit (there is no 9 in the chart).</p>
//         </div>
//         {(currentRow || results.length > 0) && (
//           <div className="mt-4 overflow-x-auto rounded-md border">
//             <table className="w-full text-sm">
//               <thead><tr className="border-b bg-muted/40 text-left">
//                 <th className="p-2">Name</th><th className="p-2">Total → No.</th><th className="p-2">With surname → No.</th><th className="p-2">Suitability</th>
//                 <th className="p-2">Corrected spelling</th><th className="p-2">Corrected total → No.</th><th className="p-2">Corrected with surname → No.</th><th className="p-2">Use as</th>
//               </tr></thead>
//               <tbody>
//                 {[...(currentRow ? [currentRow] : []), ...results].map((r) => {
//                   const corrected = correctedOf(r);
//                   const ct = corrected ? chaldeanRawSum(corrected) : 0;
//                   const optName = fullOption(capName(corrected || r.name));
//                   return (
//                     <tr key={r.name} className="border-b last:border-0">
//                       <td className="p-2 font-medium">{capName(r.name)}{r === currentRow && <span className="ml-1 text-xs font-normal text-muted-foreground">(current name)</span>}</td>
//                       {r.error ? <td className="p-2 text-destructive" colSpan={6}>{r.error}</td> : (
//                         <>
//                           <td className="p-2">{r.total} → {r.number}</td>
//                           <td className="p-2">{fullText(r.name)}</td>
//                           <td className="p-2 font-medium">{SUITABILITY[r.grade]}</td>
//                           <td className="p-2"><Input value={r.name in edits ? edits[r.name] : r.corrected?.name ?? ""} placeholder={r.ok ? "already suitable" : "no better spelling found"} onChange={(e) => setEdits((cur) => ({ ...cur, [r.name]: e.target.value }))} /></td>
//                           <td className="p-2">{ct ? `${ct} → ${reduceToSingleDigit(ct)}` : "–"}</td>
//                           <td className="p-2">{corrected ? fullText(corrected) : "–"}</td>
//                         </>
//                       )}
//                       <td className="p-2">
//                         <div className="flex gap-1">
//                           <Button size="sm" type="button" variant={opt1 === optName ? "default" : "outline"} onClick={() => { setOpt1Touched(true); setOpt1(optName); toast({ title: "Option 1 set", description: `${optName} (see Step 3 below)` }); }}>Option 1</Button>
//                           <Button size="sm" type="button" variant={!opt2Na && opt2 === optName ? "default" : "outline"} onClick={() => { setOpt2Touched(true); setOpt2Na(false); setOpt2(optName); toast({ title: "Option 2 set", description: `${optName} (see Step 3 below)` }); }}>Option 2</Button>
//                         </div>
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>
//         )}
//         {results.length > 0 && <p className="mt-2 text-xs text-muted-foreground">“Use as” puts the corrected spelling (or the name itself when no correction is needed) into Option 1 / Option 2 below, with the middle and last name added.</p>}
//       </AdminPage>

//       <AdminPage title="Step 3 · Final report" description="Choose the Name Correction report or the Complete Blueprint report. It is created from the details above; generate its PDF from that report page.">
//         <div className="mb-4 grid gap-4 md:grid-cols-3">
//           <div>
//             <Label>Which report?</Label>
//             <Select value={reportType} onValueChange={(v) => setReportType(v as "name-correction" | "complete-blueprint")}>
//               <SelectTrigger><SelectValue /></SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="name-correction">Name Correction report</SelectItem>
//                 <SelectItem value="complete-blueprint">Complete Blueprint report</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>
//           {reportType === "complete-blueprint" && (
//             <div><Label>First alphabet of the new name</Label><Input maxLength={1} value={firstAlphabet || opt1.trim().charAt(0).toUpperCase()} onChange={(e) => setFirstAlphabet(e.target.value.toUpperCase())} /></div>
//           )}
//         </div>
//         <div className="mb-4 rounded-md border bg-muted/30 p-3 text-sm">
//           <div className="mb-1 font-medium">Report will be created for</div>
//           <div className="text-muted-foreground">
//             {currentFullName || "–"} · DOB {dob || "–"} · {gender || "gender –"} · {email || "email –"} · {phone || "phone –"}
//             {fatherName ? ` · Father: ${fatherName}` : ""}
//           </div>
//           <p className="mt-1 text-xs text-muted-foreground">These come from Step 1. Option 1 and Option 2 fill themselves from the names checked in Step 2 (first name = Option 1, second = Option 2); you can still change them.</p>
//         </div>
//         <div className="grid gap-4 md:grid-cols-3">
//           <div>
//             <Label>Option 1 name (full name)</Label>
//             <Input value={opt1} onChange={(e) => { setOpt1Touched(true); setOpt1(e.target.value); }} />
//             {opt1.trim() && (
//               <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={opt1IsFather} onChange={(e) => setOpt1Father(e.target.checked)} />Middle name in Option 1 is father’s / husband’s name (don’t count it)</label>
//             )}
//           </div>
//           <div>
//             <Label>Option 2 name (full name)</Label>
//             <Input value={opt2} disabled={opt2Na} onChange={(e) => { setOpt2Touched(true); setOpt2(e.target.value); }} />
//             {!opt2Na && opt2.trim() && (
//               <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={opt2IsFather} onChange={(e) => setOpt2Father(e.target.checked)} />Middle name in Option 2 is father’s / husband’s name (don’t count it)</label>
//             )}
//           </div>
//           <div>
//             <Label>Preference</Label>
//             <Select value={opt2Na ? "na" : preference} onValueChange={(v) => setPreference(v as NameCorrectionPreference)} disabled={opt2Na}>
//               <SelectTrigger><SelectValue /></SelectTrigger>
//               <SelectContent>{NAME_CORRECTION_PREFERENCE_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}</SelectContent>
//             </Select>
//           </div>
//         </div>
//         <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={opt2Na} onChange={(e) => setOpt2Na(e.target.checked)} />Option 2 is NA</label>
//         <div className="mt-4"><Button onClick={createReport} disabled={creating}>{creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{reportType === "name-correction" ? "Create Name Correction report" : "Create Complete Blueprint report"}</Button></div>
//       </AdminPage>
//       </TabsContent>
//     </Tabs>
//   );
// }


import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Download, Loader2, Sparkles, TriangleAlert } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NameCorrectionCasesPanel } from "@/components/admin/NameCorrectionCasesPanel";
import { findNcCaseByOrder, orderNames, NC_STATUS_META, NC_STATUS_ORDER, saveNcCase, setNcStatus, type NcCaseRow, type NcStatus } from "@/lib/name-correction/cases";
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
import { orderMatchesPhone } from "@/lib/swar/nameFinderPackage";
import { NAME_CORRECTION_PREFERENCE_OPTIONS, type NameCorrectionPreference } from "@/components/NameCorrectionReportGenerator";

/**
 * Name Correction calculator: the same idea as the Swar & Names page, but for people who already have a name.
 * There is no Swar and no "chosen alphabets" step. The customer's details come from the order, the customer's
 * own names are checked (no AI), and the two names picked become Option 1 / Option 2 of the Name Correction report.
 */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const isoOf = (y: string, m: string | number, d: string | number) => {
  const mm = Number(m), dd = Number(d);
  return mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31 ? `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}` : "";
};
/** Reads many date styles: 1990-05-12, 12/05/1990 (day first, as in India), 12 May 1990, May 12, 1990, 12-May-1990. */
const toIso = (v: unknown): string => {
  if (v && typeof v === "object") {
    if (Array.isArray(v)) return v.length >= 3 ? (String(v[0]).length === 4 ? isoOf(String(v[0]), v[1], v[2]) : isoOf(String(v[2]), v[1], v[0])) : "";
    const o = v as Record<string, any>;
    const pick = (...ks: string[]) => { for (const k of ks) { if (o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k]; } return undefined; };
    const y = pick("year", "y", "yyyy", "yy"), mo = pick("month", "m", "mm"), d = pick("day", "d", "dd", "date");
    if (y !== undefined && mo !== undefined && d !== undefined) {
      const mNum = /^\d+$/.test(String(mo)) ? Number(mo) : MONTHS.indexOf(String(mo).slice(0, 3).toLowerCase()) + 1;
      return mNum ? isoOf(String(y), mNum, String(d)) : "";
    }
    for (const k of ["iso", "value", "date", "dob", "full", "formatted"]) { const r = toIso(o[k]); if (r) return r; }
    return "";
  }
  const s = String(v ?? "").trim();
  if (!s) return "";
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  if (m) return isoOf(m[1], m[2], m[3]);
  m = /^(\d{1,2})[-/.\s](\d{1,2})[-/.\s](\d{4})/.exec(s);
  if (m) return isoOf(m[3], m[2], m[1]);
  m = /^(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+([A-Za-z]{3,9})\.?[\s,/-]+(\d{4})/.exec(s);
  if (m && MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, m[1]);
  m = /^([A-Za-z]{3,9})\.?[\s,/-]+(\d{1,2})(?:st|nd|rd|th)?[\s,/-]+(\d{4})/.exec(s);
  if (m && MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) >= 0) return isoOf(m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, m[2]);
  return "";
};
/** The date of birth can sit under different keys (dob, person1Dob, childDob...): try the usual ones, then any key that looks like a birth date. */
const findDob = (...objs: Record<string, any>[]): { iso: string; raw: string } => {
  let raw = "";
  const keys = ["dob", "dateOfBirth", "birthDate", "person1Dob", "childDob"];
  for (const o of objs) {
    if (!o || typeof o !== "object") continue;
    for (const k of keys) { const v = o[k]; if (v) { const txt = typeof v === "object" ? JSON.stringify(v) : String(v); raw = raw || txt; const iso = toIso(v); if (iso) return { iso, raw: txt }; } }
  }
  for (const o of objs) {
    if (!o || typeof o !== "object") continue;
    for (const [k, v] of Object.entries(o)) {
      if (/dob|birth/i.test(k) && !/time|place|tob|pob/i.test(k) && v) { const txt = typeof v === "object" ? JSON.stringify(v) : String(v); raw = raw || txt; const iso = toIso(v); if (iso) return { iso, raw: txt }; }
    }
  }
  return { iso: "", raw };
};
const yes = (v: unknown) => /^(y|yes|true|1)/i.test(String(v ?? "").trim());
const capName = (n: string) => n.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
const generateReportId = () => `NCOR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

interface OrderRow { id: string; customer_name?: string; created_at?: string; metadata?: Record<string, any>; [k: string]: any }

export default function NameCorrectionCalculatorModule() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // ---- Step 1: customer details (come from the order, every field can be edited) ----
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [ordersBusy, setOrdersBusy] = useState(false);
  const [lookup, setLookup] = useState("");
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

  /** Swar-style lookup: latest orders, matched by the customer's WhatsApp number (or by name / email text). */
  const findOrders = async () => {
    const q = lookup.trim();
    if (!q) { toast({ title: "Enter the customer's WhatsApp number (or name)", variant: "destructive" }); return; }
    const isPhone = q.replace(/\D/g, "").length >= 10;
    setOrdersBusy(true);
    try {
      const { data, error } = await (supabase as any).from("orders").select("*").order("created_at", { ascending: false }).limit(400);
      if (error) throw error;
      const needle = q.toLowerCase();
      const list = (data ?? []).filter((o: any) => (isPhone ? orderMatchesPhone(o, q) : JSON.stringify(o).toLowerCase().includes(needle)));
      setOrders(list);
      if (!list.length) toast({ title: "No order found", description: isPhone ? "No order with this number." : "No order with this name or email.", variant: "destructive" });
      else if (list.length === 1) pickOrder(list[0]);
    } catch (e: any) {
      toast({ title: "Could not fetch orders", description: e?.message, variant: "destructive" });
    } finally { setOrdersBusy(false); }
  };

  const pickOrder = (o: OrderRow) => {
    const meta = (o.metadata ?? {}) as Record<string, any>;
    const snap = (meta.formSnapshot ?? meta) as Record<string, any>;
    const s = (snap.person1 ?? snap) as Record<string, any>;   // couple orders: the first person
    const g = String(s.gender ?? "").toLowerCase();
    setOrderId(String(o.id));
    const names = orderNames(s);
    setFirst(names.first);
    setMiddle(names.middle);
    setLast(names.last);
    setMiddleIsFather(yes(s.middleIsFatherName));
    setFatherName(String(s.fatherName ?? "").trim());
    const found = findDob(s, snap, meta);
    setDob(found.iso);
    setGender(/^(f|girl|female)/.test(g) ? "Female" : /^(m|boy|male)/.test(g) ? "Male" : "");
    setEmail(String(snap.email ?? s.email ?? "").trim());
    setPhone(String(snap.whatsapp ?? s.whatsapp ?? snap.mobile ?? o.customer_phone ?? "").trim());
    setResults([]); setEdits({}); setOpt1(""); setOpt2(""); setOpt1Touched(false); setOpt2Touched(false); setOpt2Na(false); setOpt1Father(null); setOpt2Father(null);
    setCaseId(null); setCaseStatus("new");
    void findNcCaseByOrder(supabase as any, String(o.id)).then((row) => { if (row) { setCaseId(row.id); setCaseStatus(row.status); } }).catch(() => undefined);
    toast(!names.first
      ? { title: "Order loaded, but the name is missing", description: `Enter the name${found.iso ? "" : " and date of birth"} by hand.`, variant: "destructive" }
      : found.iso
      ? { title: "Order loaded", description: o.customer_name || "Customer details filled from the order." }
      : { title: "Order loaded, but the date of birth is missing", description: found.raw ? `The order has “${found.raw}”, which could not be read. Enter the date of birth by hand.` : "This order has no date of birth. Enter it by hand.", variant: "destructive" });
  };

  // Opened from Orders & Bookings ("Open in Name Correction"): load that order and fill Step 1.
  const orderParam = searchParams.get("order");
  useEffect(() => {
    if (!orderParam) return;
    let cancelled = false;
    (async () => {
      for (const client of [supabase as any, legacyDatabase as any]) {
        try {
          const { data } = await client.from("orders").select("*").eq("id", orderParam).maybeSingle();
          if (data && !cancelled) { pickOrder(data as OrderRow); return; }
        } catch { /* try the next database */ }
      }
      if (!cancelled) toast({ title: "Order not found", description: "Could not load that order. Fill the details by hand.", variant: "destructive" });
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderParam]);

  // ---- Cases & Status (same idea as the Swar page) ----
  const [tab, setTab] = useState("calculator");
  const [caseId, setCaseId] = useState<string | null>(null);
  const [caseStatus, setCaseStatus] = useState<NcStatus>("new");
  const [casesTick, setCasesTick] = useState(0);
  const [recheck, setRecheck] = useState(false);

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
  const [opt1Touched, setOpt1Touched] = useState(false);   // typed / chosen by hand: Check names then leaves it alone
  const [opt2Touched, setOpt2Touched] = useState(false);
  const [opt2Na, setOpt2Na] = useState(false);
  // Per-option tick: "middle name in THIS option is the father's / husband's" (not counted in the numbers).
  // null = not touched yet -> follows the Step 1 checkbox, so Option 1 and Option 2 can differ once the admin ticks.
  const [opt1Father, setOpt1Father] = useState<boolean | null>(null);
  const [opt2Father, setOpt2Father] = useState<boolean | null>(null);
  const opt1IsFather = opt1Father ?? middleIsFather;
  const opt2IsFather = opt2Father ?? middleIsFather;
  const [preference, setPreference] = useState<NameCorrectionPreference>("na");

  // Same surname block as Step 1 (last name + middle name when the middle is NOT the father's/husband's), so
  // "With surname" always agrees with the surname number shown in Step 1. Before, only the last name was added.
  const surnameText = profile?.surname?.text ?? last.trim();
  const fullText = (name: string): string => {
    if (!surnameText || !name) return "–";
    const total = chaldeanRawSum(`${name} ${surnameText}`);
    return total ? `${total} → ${reduceToSingleDigit(total)}` : "–";
  };
  const chaldeanChart = Object.entries(CHALDEAN).reduce<Record<number, string[]>>((acc, [l, v]) => { (acc[v] ||= []).push(l); return acc; }, {});

  /** The name already entered in Step 1 is analysed on its own, nobody has to type it again. */
  const currentRow = useMemo(
    () => (first.trim() && dob ? summariseName(dob, first.trim(), surnameText, targetNo) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [first, dob, surnameText, targetNo],
  );
  const checkNames = () => {
    const list = parseNames(namesRaw).filter((n) => n.trim().toLowerCase() !== first.trim().toLowerCase());
    if (!dob) { toast({ title: "Date of birth missing", description: "Fill Step 1 first.", variant: "destructive" }); return; }
    if (!list.length) {
      // Nothing else to check: the current name is already in the table, so just save the case.
      if (currentRow) { void persist("names_checked", { namesRaw }); toast({ title: "Case saved", description: "Only the current name was checked." }); return; }
      toast({ title: "Enter the names to check", variant: "destructive" }); return;
    }
    setEdits({});
    const rows = list.map((n) => summariseName(dob, n, surnameText, targetNo));
    setResults(rows);
    // Step 3 fills itself: the first checked name becomes Option 1, the second Option 2 (the corrected spelling when there is one).
    const asOption = (r: NameSummary) => fullOption(capName(r.corrected?.name || r.name));
    if (!opt1Touched && rows[0] && !rows[0].error) setOpt1(asOption(rows[0]));
    const o1 = !opt1Touched && rows[0] && !rows[0].error ? asOption(rows[0]) : opt1;
    let o2 = opt2, na = opt2Na;
    if (!opt2Touched) {
      if (rows[1] && !rows[1].error) { na = false; o2 = asOption(rows[1]); setOpt2Na(false); setOpt2(o2); }
      else if (rows.length === 1) { o2 = ""; na = true; setOpt2(""); setOpt2Na(true); }
    }
    void persist("names_checked", { namesRaw, opt1: o1, opt2: o2, opt2Na: na });
  };
  // One option can hold several names: "Priyanka / Priiyanka Yadav" (middle + last name written once, at the end).
  const namesIn = (option: string) => {
    const tail = fullOption("#").slice(1);
    const head = tail && option.endsWith(tail) ? option.slice(0, -tail.length) : option;
    return head.split("/").map((s) => s.trim()).filter(Boolean);
  };
  const toggleName = (slot: 1 | 2, name: string) => {
    // A value that filled itself is replaced by the first click; after that, clicks add or remove names.
    const current = slot === 1 ? (opt1Touched ? opt1 : "") : (opt2Touched && !opt2Na ? opt2 : "");
    const list = namesIn(current);
    const next = list.includes(name) ? list.filter((n) => n !== name) : [...list, name];
    const value = next.length ? fullOption(next.join(" / ")) : "";
    if (slot === 1) { setOpt1Touched(true); setOpt1(value); } else { setOpt2Touched(true); setOpt2Na(false); setOpt2(value); }
    toast({ title: `Option ${slot} updated`, description: value || "No name selected" });
  };
  const correctedOf = (r: NameSummary) => (r.name in edits ? edits[r.name].trim() : r.corrected?.name ?? "");

  // Nothing typed yet: when the current name has a corrected spelling, it becomes Option 1.
  useEffect(() => {
    const c = currentRow?.corrected?.name;
    if (c && !opt1Touched && results.length === 0) setOpt1(fullOption(capName(c)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRow?.corrected?.name, results.length]);

  /** Option boxes hold the full name in one box (new first name + middle + last name), as the report expects. */
  const fullOption = (firstName: string) => [firstName, middle, last].map((x) => x.trim()).filter(Boolean).join(" ");

  // ---- Step 4: create the report ----
  const caseState = (over: Record<string, any> = {}) => ({
    first, middle, last, middleIsFather, fatherName, dob, gender, email, phone, namesRaw, edits,
    opt1, opt2, opt2Na, opt1Father, opt2Father, preference, number, reportType, firstAlphabet, ...over,
  });
  /** Saves the case (created on the first save) and moves its status forward. A failure only shows a message. */
  const persist = async (status?: NcStatus, over: Record<string, any> = {}, extra: Record<string, any> = {}) => {
    try {
      const row = await saveNcCase(supabase as any, {
        id: caseId, orderId: orderId || null, customerName: currentFullName, phone, dob,
        packageLabel: reportType === "complete-blueprint" ? "Complete Blueprint" : "Name Correction",
        status, data: { state: caseState(over), ...extra },
      });
      setCaseId(row.id); setCaseStatus(row.status); setCasesTick((t) => t + 1);
    } catch (e: any) {
      toast({ title: "Could not save the case", description: e?.message ?? "Run the name_correction_cases SQL migration first.", variant: "destructive" });
    }
  };
  const openCase = (row: NcCaseRow) => {
    const st = (row.data?.state ?? row.data?.details ?? {}) as Record<string, any>;
    const saved = !!row.data?.state;
    setCaseId(row.id); setCaseStatus(row.status); setOrderId(row.order_id ?? "");
    setFirst(String(st.first ?? "")); setMiddle(String(st.middle ?? "")); setLast(String(st.last ?? ""));
    setMiddleIsFather(!!st.middleIsFather); setFatherName(String(st.fatherName ?? ""));
    setDob(String(st.dob ?? row.dob ?? "")); setGender(String(st.gender ?? "")); setEmail(String(st.email ?? "")); setPhone(String(st.phone ?? row.phone ?? ""));
    setNamesRaw(String(st.namesRaw ?? "")); setEdits((st.edits ?? {}) as Record<string, string>);
    setOpt1(String(st.opt1 ?? "")); setOpt2(String(st.opt2 ?? "")); setOpt2Na(!!st.opt2Na);
    setOpt1Father(typeof st.opt1Father === "boolean" ? st.opt1Father : null); setOpt2Father(typeof st.opt2Father === "boolean" ? st.opt2Father : null);
    setOpt1Touched(saved && !!st.opt1); setOpt2Touched(saved && (!!st.opt2 || !!st.opt2Na));
    setPreference((st.preference as NameCorrectionPreference) ?? "na");
    if (st.number) setNumber(String(st.number));
    setReportType(st.reportType === "complete-blueprint" ? "complete-blueprint" : "name-correction");
    setFirstAlphabet(String(st.firstAlphabet ?? ""));
    setResults([]); setRecheck(true);
    setTab("calculator");
  };
  const newCase = () => {
    setCaseId(null); setCaseStatus("new"); setOrderId(""); setLookup(""); setOrders([]);
    setFirst(""); setMiddle(""); setLast(""); setMiddleIsFather(false); setFatherName(""); setDob(""); setGender(""); setEmail(""); setPhone("");
    setNamesRaw(""); setResults([]); setEdits({}); setOpt1(""); setOpt2(""); setOpt2Na(false); setOpt1Touched(false); setOpt2Touched(false); setOpt1Father(null); setOpt2Father(null);
    setPreference("na"); setReportType("name-correction"); setFirstAlphabet("");
  };
  const setStatusManual = async (st: NcStatus) => {
    if (!caseId) { toast({ title: "Save the case first", description: "Check the names once (Step 2); that saves the case.", variant: "destructive" }); return; }
    try {
      const { data } = await (supabase as any).from("name_correction_cases").select("*").eq("id", caseId).maybeSingle();
      if (!data) return;
      const saved = await setNcStatus(supabase as any, data as NcCaseRow, st);
      setCaseStatus(saved.status); setCasesTick((t) => t + 1);
    } catch (e: any) { toast({ title: "Could not change status", description: e?.message, variant: "destructive" }); }
  };
  // A reopened case rebuilds its table of checked names once its details are back in place.
  useEffect(() => {
    if (!recheck) return;
    setRecheck(false);
    const list = parseNames(namesRaw).filter((n) => n.trim().toLowerCase() !== first.trim().toLowerCase());
    if (dob && list.length) setResults(list.map((n) => summariseName(dob, n, surnameText, targetNo)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recheck]);

  const [creating, setCreating] = useState(false);
  const [reportType, setReportType] = useState<"name-correction" | "complete-blueprint">("name-correction");
  const [firstAlphabet, setFirstAlphabet] = useState("");
  const createReport = async () => {
    if (!first.trim() || !email.trim() || !dob) { toast({ title: "Missing details", description: "First name, email and date of birth are required.", variant: "destructive" }); return; }
    if (!opt1.trim()) { toast({ title: "Option 1 name is required", variant: "destructive" }); return; }
    if (!opt2Na && !opt2.trim()) { toast({ title: "Enter the Option 2 name, or tick NA", variant: "destructive" }); return; }
    const alphabet = (firstAlphabet || opt1.trim().charAt(0)).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 1);
    if (reportType === "complete-blueprint" && !alphabet) { toast({ title: "First alphabet is required", description: "Enter the starting letter of the new name.", variant: "destructive" }); return; }
    if (reportType === "complete-blueprint" && !gender) { toast({ title: "Gender is required for this report", variant: "destructive" }); return; }
    setCreating(true);
    try {
      const common = {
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
        option1_middle_is_father: opt1IsFather,
        option2_middle_is_father: opt2Na ? false : opt2IsFather,
        preference: opt2Na ? "na" : preference,
        status: "draft",
        pdf_url: null,
      };
      if (reportType === "name-correction") {
        const { data, error } = await (legacyDatabase as any).from("name_correction_reports").insert({ report_id: generateReportId(), ...common }).select("id, report_id").single();
        if (error) throw error;
        await persist("report_created", {}, { reportId: data?.report_id, reportTable: "name_correction_reports" });
        toast({ title: "Name Correction report created", description: `${data?.report_id ?? ""}: open it in Name Correction Reports and generate the PDF.` });
        navigate("/admin/reports/name-correction");
      } else {
        const { data, error } = await (supabase as any).from("complete_baby_blueprint_reports").insert({
          ...common,
          report_id: `CBB-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          father_name: fatherName.trim() || null,
          first_alphabet: alphabet,
          option2_name: opt2Na ? "NA" : opt2.trim(),
          nick_name: null,
          order_id: orderId || null,
        }).select("id, report_id").single();
        if (error) throw error;
        await persist("report_created", {}, { reportId: data?.report_id, reportTable: "complete_baby_blueprint_reports" });
        toast({ title: "Complete Blueprint report created", description: `${data?.report_id ?? ""}: open it in Complete Baby Blueprint reports and generate the PDF.` });
        navigate("/admin/reports/complete-baby-blueprint");
      }
    } catch (e: any) {
      toast({ title: "Could not create report", description: e?.message, variant: "destructive" });
    } finally { setCreating(false); }
  };

  const meta = NC_STATUS_META[caseStatus];
  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="calculator">Calculator</TabsTrigger>
        <TabsTrigger value="cases">Cases &amp; Status</TabsTrigger>
      </TabsList>

      <TabsContent value="cases" className="space-y-4">
        <NameCorrectionCasesPanel onOpen={openCase} refreshKey={casesTick} />
      </TabsContent>

      <TabsContent value="calculator" forceMount className="space-y-6 data-[state=inactive]:hidden">
      <div className="flex flex-wrap items-center gap-3 rounded-md border bg-card p-3">
        <span className="text-sm text-muted-foreground">Case status</span>
        <Badge variant="outline" className={`${meta.badge} whitespace-nowrap`}>{meta.label}</Badge>
        <Select value={caseStatus} onValueChange={(v) => void setStatusManual(v as NcStatus)}>
          <SelectTrigger className="h-8 w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            {NC_STATUS_ORDER.map((st) => (
              <SelectItem key={st} value={st}><span className="flex items-center gap-2"><span className={`inline-block h-2 w-2 rounded-full ${NC_STATUS_META[st].dot}`} />{NC_STATUS_META[st].label}</span></SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={newCase}>New case</Button>
        <span className="text-xs text-muted-foreground">Moves forward automatically (names checked, report created, PDF generated). Change it by hand if needed.</span>
      </div>
      <AdminPage title="Step 1 · Customer details" description="Fetch the order to fill the details automatically, or type them by hand. Every field can be edited.">
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">Either fetch the order (details fill themselves) or type everything by hand below.</p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[260px] flex-1"><Label>Customer WhatsApp number (or name)</Label><Input value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder="e.g. 9876543210" onKeyDown={(e) => { if (e.key === "Enter") void findOrders(); }} /></div>
            <Button type="button" variant="outline" onClick={findOrders} disabled={ordersBusy}>
              {ordersBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}Fetch order details
            </Button>
            {orders.length > 1 && (
              <Select onValueChange={(id) => { const o = orders.find((x) => String(x.id) === id); if (o) pickOrder(o); }}>
                <SelectTrigger className="w-80"><SelectValue placeholder={`${orders.length} orders found, pick one`} /></SelectTrigger>
                <SelectContent>
                  {orders.map((o) => <SelectItem key={String(o.id)} value={String(o.id)}>{`${o.customer_name || "—"} · ${o.service_title} · ${o.created_at ? new Date(o.created_at).toLocaleDateString("en-IN") : ""}`}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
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

      <AdminPage title="Step 2 · Analysis and customer’s names" description="The current name from Step 1 is checked automatically. Add the other names the customer gave and check them too. No AI is used here.">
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
          <div><Label>Other names the customer wants checked (comma or new line)</Label><Textarea value={namesRaw} onChange={(e) => setNamesRaw(e.target.value)} rows={3} /></div>
          <div className="flex items-end"><Button onClick={checkNames}><Sparkles className="mr-2 h-4 w-4" />Check names</Button></div>
        </div>
        <div className="mt-4 rounded-md border p-3">
          <div className="mb-2 text-sm font-medium">Chaldean name number chart</div>
          <div className="flex flex-wrap gap-2 text-sm">
            {Object.entries(chaldeanChart).map(([v, letters]) => (<div key={v} className="rounded-md border px-3 py-1"><b className="mr-2">{v}</b>{letters.join(" ")}</div>))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Add the numbers of all the letters, then reduce to a single digit (there is no 9 in the chart).</p>
        </div>
        {(currentRow || results.length > 0) && (
          <div className="mt-4 overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted/40 text-left">
                <th className="p-2">Name</th><th className="p-2">Total → No.</th><th className="p-2">With surname → No.</th><th className="p-2">Suitability</th>
                <th className="p-2">Corrected spelling</th><th className="p-2">Corrected total → No.</th><th className="p-2">Corrected with surname → No.</th><th className="p-2">Use as</th>
              </tr></thead>
              <tbody>
                {[...(currentRow ? [currentRow] : []), ...results].map((r) => {
                  const corrected = correctedOf(r);
                  const ct = corrected ? chaldeanRawSum(corrected) : 0;
                                    return (
                    <tr key={r.name} className="border-b last:border-0">
                      <td className="p-2 font-medium">{capName(r.name)}{r === currentRow && <span className="ml-1 text-xs font-normal text-muted-foreground">(current name)</span>}</td>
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
                          <Button size="sm" type="button" variant={namesIn(opt1).includes(capName(corrected || r.name)) ? "default" : "outline"} onClick={() => toggleName(1, capName(corrected || r.name))}>Option 1</Button>
                          <Button size="sm" type="button" variant={!opt2Na && namesIn(opt2).includes(capName(corrected || r.name)) ? "default" : "outline"} onClick={() => toggleName(2, capName(corrected || r.name))}>Option 2</Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {results.length > 0 && <p className="mt-2 text-xs text-muted-foreground">“Use as” puts the corrected spelling (or the name itself when no correction is needed) into Option 1 / Option 2 below, with the middle and last name added. Select several names on the same option to write them as “A / B Surname”; press again to remove one.</p>}
      </AdminPage>

      <AdminPage title="Step 3 · Final report" description="Choose the Name Correction report or the Complete Blueprint report. It is created from the details above; generate its PDF from that report page.">
        <div className="mb-4 grid gap-4 md:grid-cols-3">
          <div>
            <Label>Which report?</Label>
            <Select value={reportType} onValueChange={(v) => setReportType(v as "name-correction" | "complete-blueprint")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="name-correction">Name Correction report</SelectItem>
                <SelectItem value="complete-blueprint">Complete Blueprint report</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {reportType === "complete-blueprint" && (
            <div><Label>First alphabet of the new name</Label><Input maxLength={1} value={firstAlphabet || opt1.trim().charAt(0).toUpperCase()} onChange={(e) => setFirstAlphabet(e.target.value.toUpperCase())} /></div>
          )}
        </div>
        <div className="mb-4 rounded-md border bg-muted/30 p-3 text-sm">
          <div className="mb-1 font-medium">Report will be created for</div>
          <div className="text-muted-foreground">
            {currentFullName || "–"} · DOB {dob || "–"} · {gender || "gender –"} · {email || "email –"} · {phone || "phone –"}
            {fatherName ? ` · Father: ${fatherName}` : ""}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">These come from Step 1. Option 1 and Option 2 fill themselves from the names checked in Step 2 (first name = Option 1, second = Option 2); you can still change them.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label>Option 1 name (full name)</Label>
            <Input value={opt1} onChange={(e) => { setOpt1Touched(true); setOpt1(e.target.value); }} />
            {opt1.trim() && (
              <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={opt1IsFather} onChange={(e) => setOpt1Father(e.target.checked)} />Middle name in Option 1 is father’s / husband’s name (don’t count it)</label>
            )}
          </div>
          <div>
            <Label>Option 2 name (full name)</Label>
            <Input value={opt2} disabled={opt2Na} onChange={(e) => { setOpt2Touched(true); setOpt2(e.target.value); }} />
            {!opt2Na && opt2.trim() && (
              <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={opt2IsFather} onChange={(e) => setOpt2Father(e.target.checked)} />Middle name in Option 2 is father’s / husband’s name (don’t count it)</label>
            )}
          </div>
          <div>
            <Label>Preference</Label>
            <Select value={opt2Na ? "na" : preference} onValueChange={(v) => setPreference(v as NameCorrectionPreference)} disabled={opt2Na}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{NAME_CORRECTION_PREFERENCE_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}</SelectContent>
            </Select>
          </div>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={opt2Na} onChange={(e) => setOpt2Na(e.target.checked)} />Option 2 is NA</label>
        <div className="mt-4"><Button onClick={createReport} disabled={creating}>{creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{reportType === "name-correction" ? "Create Name Correction report" : "Create Complete Blueprint report"}</Button></div>
      </AdminPage>
      </TabsContent>
    </Tabs>
  );
}
