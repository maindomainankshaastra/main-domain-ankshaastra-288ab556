

// import { useEffect, useMemo, useRef, useState } from "react";
// import { Copy, Download, FileText, Image as ImageIcon, Loader2, MessageCircle, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";
// import { AdminPage } from "@/components/admin/AdminPage";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Badge } from "@/components/ui/badge";
// import { Textarea } from "@/components/ui/textarea";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { CHALDEAN } from "@/lib/swar/chaldean";
// import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
// import { useToast } from "@/hooks/use-toast";
// import { supabase } from "@/integrations/supabase/client";
// import { calculateSwar, type SwarResult } from "@/lib/swar/swarCalculator";
// import { buildDetailMessage, buildImageCaption, buildNamesMessage, formatDob, formatTime12, getWhatsAppMode, openWhatsApp, setWhatsAppMode, type WhatsAppMode } from "@/lib/swar/swarMessage";
// import { PlacePicker } from "@/components/admin/PlacePicker";
// import { SwarCasesPanel } from "@/components/admin/SwarCasesPanel";
// import { SwarFinalReport } from "@/components/admin/SwarFinalReport";
// import { LoShuGrid } from "@/components/admin/LoShuGrid";
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { isSameCase, phoneDigits, saveCase, updateCaseData, STATUS_META, STATUS_ORDER, type CaseSnapshot, type CaseStatus, type SwarCaseRow } from "@/lib/swar/swarCases";
// import { buildNameFinderProfile, type Gender } from "@/lib/swar/nameFinder";
// import { generateNameFinderReport, type AnalysisRow } from "@/lib/swar/nameFinderReport";
// import { detectPackage, nameSlots, orderMatchesPhone, prefillFromOrder, PACKAGE_PRICE, type PackageChoice, type PackageTier } from "@/lib/swar/nameFinderPackage";
// import { chaldeanRawSum } from "@/lib/name-check/numerology";
// import { reduceToSingleDigit } from "@/lib/name-check/lo-shu";
// import { loadImage, renderSwarImage } from "@/lib/swar/swarImage";
// import { coreNumbersFromDob, parseNames } from "@/lib/swar/nameSteps";
// import { summariseName, SUITABILITY, type NameSummary } from "@/lib/swar/nameCorrection";

// const API_BASE =
//   typeof window !== "undefined" && window.location.hostname === "localhost" ? "http://localhost:8081" : "";

// interface GeneratedName { name: string; base: string; meaning: string; total: number; number: number }
// interface NamesResponse {
//   names: GeneratedName[];
//   stats: { rounds: number; rejected: number; inputTokens: number; outputTokens: number; costUsd: number; model: string };
//   /** Server remark, e.g. "Only 9 names fit this number and these alphabets". */
//   note?: string;
// }

// /** Hours from UTC in that zone on the birth date (so summer time is counted). */
// function offsetHours(zone: string, date: string): string {
//   const name = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" })
//     .formatToParts(new Date(`${date || new Date().toISOString().slice(0, 10)}T12:00:00Z`)).find((p) => p.type === "timeZoneName")?.value ?? "";
//   const m = /([+-])(\d\d):(\d\d)/.exec(name);
//   return m ? String((m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3]) / 60)) : "0";
// }

// export default function SwarCalculatorModule() {
//   const { toast } = useToast();
//   const canvasRef = useRef<HTMLCanvasElement>(null);

//   // ---- step 1: birth details -> swar ----
//   const [dob, setDob] = useState("");
//   const [time, setTime] = useState("");
//   const [place, setPlace] = useState("");
//   const [phone, setPhone] = useState("");
//   const [tz, setTz] = useState("5.5");
//   const [result, setResult] = useState<SwarResult | null>(null);
//   const [swarText, setSwarText] = useState("");
//   const [altText, setAltText] = useState("");
//   const [bg, setBg] = useState<HTMLImageElement | null>(null);
//   const [logo, setLogo] = useState<HTMLImageElement | null>(null);

//   useEffect(() => {
//     loadImage("/swar-bg.jpg").then((i) => (i ? i : loadImage("/swar-bg.png"))).then(setBg);
//     loadImage("/swar-logo.png").then((i) => (i ? i : loadImage("/logo.jpg"))).then(setLogo);
//   }, []);

//   const compute = () => {
//     if (!dob || !time) { toast({ title: "Enter date and time of birth", variant: "destructive" }); return; }
//     try {
//       const r = calculateSwar(dob, time, Number(tz));
//       setResult(r);
//       setSwarText(r.entry.variants.join(", "));
//       setAltText(r.alternatives.join(", "));
//       const core = coreNumbersFromDob(dob);
//       if (core?.suggested.length) setNumber((prev) => prev || String(core.suggested[0]));
//     } catch (e: any) {
//       toast({ title: "Could not calculate", description: e?.message, variant: "destructive" });
//     }
//   };

//   const imageData = useMemo(() => {
//     if (!result) return null;
//     return {
//       dob: formatDob(dob), place: place || "—", time: formatTime12(time),
//       nakshatra: result.entry.nakshatra, pada: String(result.entry.pada),
//       swar: swarText, alternatives: altText,
//     };
//   }, [result, dob, place, time, swarText, altText]);

//   useEffect(() => {
//     if (imageData && canvasRef.current) renderSwarImage(canvasRef.current, imageData, bg, logo);
//   }, [imageData, bg, logo]);

//   const detail = result
//     ? buildDetailMessage({
//         dob, place: place || "—", time, nakshatra: result.entry.nakshatra,
//         pada: result.entry.pada, swar: swarText, alternatives: altText,
//       })
//     : "";
//   // Step 1 goes out as the Swar image + this short caption (the image carries the birth details).
//   const caption = buildImageCaption();
//   const [waMode, setWaMode] = useState<WhatsAppMode>(() => getWhatsAppMode());
//   const changeWaMode = (m: WhatsAppMode) => { setWaMode(m); setWhatsAppMode(m); };
//   const sendWhatsApp = (text: string) => {
//     const r = openWhatsApp(phone, text, waMode);
//     if (r === "copied") toast({ title: "Message copied", description: waMode === "app"
//       ? "It is too long for a WhatsApp link. The WhatsApp app is opening: click the message box, press Ctrl+V, then Send. If nothing opens, switch to “Browser (WhatsApp Web)” in Step 1."
//       : "It is too long for a WhatsApp link. WhatsApp Web is opening in a new tab: click the message box, press Ctrl+V, then Send." });
//     else if (r === "blocked") toast({ title: "WhatsApp did not open", description: "Your browser blocked the new tab. Allow pop-ups for this site. The message is copied, so you can also paste it into WhatsApp yourself.", variant: "destructive" });
//   };

//   const copy = async (text: string, label: string) => {
//     await navigator.clipboard.writeText(text);
//     toast({ title: `${label} copied` });
//   };
//   const downloadPng = () => {
//     canvasRef.current?.toBlob((b) => {
//       if (!b) return;
//       const a = document.createElement("a");
//       a.href = URL.createObjectURL(b);
//       a.download = `swar-${result?.entry.nakshatra}-pada${result?.entry.pada}.png`;
//       a.click();
//     });
//   };
//   const copyImage = () => {
//     canvasRef.current?.toBlob(async (b) => {
//       if (!b) return;
//       try {
//         await navigator.clipboard.write([new ClipboardItem({ "image/png": b })]);
//         toast({ title: "Image copied", description: "Paste it in WhatsApp (Ctrl+V)." });
//       } catch {
//         toast({ title: "Copy not supported here", description: "Use Download image instead.", variant: "destructive" });
//       }
//     });
//   };

//   // One click: copy the image to the clipboard, then open the customer's WhatsApp chat with the
//   // message already typed in. Operator then presses Ctrl+V (image preview opens) and Send.
//   const sendOnWhatsApp = async () => {
//     const canvas = canvasRef.current;
//     if (!canvas) return;
//     try {
//       const blob: Blob = await new Promise((resolve, reject) =>
//         canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"),
//       );
//       await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
//       toast({ title: "Image copied", description: "WhatsApp is opening. Click the message box, press Ctrl+V, then Send." });
//     } catch {
//       toast({ title: "Could not copy the image", description: "Use Download image and attach it manually.", variant: "destructive" });
//     }
//     sendWhatsApp(caption);
//     void autoStatus("swar_shared");
//   };

//   /**
//    * ONE CLICK: calculates the Swar, draws the image, copies it, opens the customer's WhatsApp chat with the
//    * message typed in and marks the case "Swar Alphabet Shared". Only the final Send (after Ctrl+V) stays manual:
//    * WhatsApp links cannot attach a picture or send a message by themselves.
//    */
//   const calculateAndSend = async () => {
//     if (!dob || !time) { toast({ title: "Enter date and time of birth", variant: "destructive" }); return; }
//     let r: SwarResult;
//     try { r = calculateSwar(dob, time, Number(tz)); }
//     catch (e: any) { toast({ title: "Could not calculate", description: e?.message, variant: "destructive" }); return; }
//     const sw = r.entry.variants.join(", "), alt = r.alternatives.join(", ");
//     setResult(r); setSwarText(sw); setAltText(alt);
//     const coreNow = coreNumbersFromDob(dob);
//     if (coreNow?.suggested.length) setNumber((prev) => prev || String(coreNow.suggested[0]));

//     // draw on an off-screen canvas, so it works even before the preview exists on the page
//     const canvas = document.createElement("canvas");
//     renderSwarImage(canvas, {
//       dob: formatDob(dob), place: place || "—", time: formatTime12(time),
//       nakshatra: r.entry.nakshatra, pada: String(r.entry.pada), swar: sw, alternatives: alt,
//     }, bg, logo);
//     try {
//       const blob: Blob = await new Promise((resolve, reject) =>
//         canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"),
//       );
//       await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
//       toast({ title: "Image copied, WhatsApp is opening", description: "Click the message box, press Ctrl+V, then Send." });
//     } catch {
//       toast({ title: "Could not copy the image", description: "Use Download image and attach it manually.", variant: "destructive" });
//     }
//     sendWhatsApp(buildImageCaption());
//     void autoStatus("swar_shared", { swarText: sw, altText: alt });
//   };

//   // ---- step 2: names ----
//   const [gender, setGender] = useState("boy");
//   const [surname, setSurname] = useState("");
//   const [middle, setMiddle] = useState("");
//   const [middleNotFather, setMiddleNotFather] = useState(false);
//   const [preference, setPreference] = useState("");
//   // Same list as the Empower order form (NAME_STYLE_OPTIONS in OrderFormSection.tsx); the customer can pick up to 2.
//   const NAME_STYLES = [
//     "Modern/Contemporary",
//     "Traditional/Classical",
//     "Sanskrit/Vedic",
//     "Mythological/Diety Connected",
//     "International/GenBeta Style",
//     "Regional/Marathi",
//     "Mix of All",
//   ];
//   const MAX_STYLES = 2;
//   // preference text = "Style: A, B. <parents' notes>"; the styles are picked from the dropdown, the notes stay free text.
//   const prefStyles = (/^Style:\s*([^.]*)\./.exec(preference)?.[1] ?? "").split(",").map((x) => x.trim()).filter(Boolean);
//   const prefNotes = preference.replace(/^Style:[^.]*\.\s*/, "");
//   const composePref = (styles: string[], notes: string) => `${styles.length ? `Style: ${styles.join(", ")}.` : ""}${styles.length && notes ? " " : ""}${notes}`;
//   const toggleStyle = (name: string) => {
//     if (prefStyles.includes(name)) { setPreference(composePref(prefStyles.filter((x) => x !== name), prefNotes)); return; }
//     if (prefStyles.length >= MAX_STYLES) { toast({ title: `Select up to ${MAX_STYLES} styles`, description: "Untick one first.", variant: "destructive" }); return; }
//     setPreference(composePref([...prefStyles, name], prefNotes));
//   };
//   const [reportBusy, setReportBusy] = useState(false);
//   const [reportUrl, setReportUrl] = useState("");
//   // Package bought (decides how many name slots the report has) + order lookup
//   const [pkg, setPkg] = useState<PackageChoice>({ tier: "perfect", extraNames: false });
//   const [orders, setOrders] = useState<any[]>([]);
//   const [orderBusy, setOrderBusy] = useState(false);
//   const [orderNote, setOrderNote] = useState("");
//   const slots = nameSlots(pkg);
//   // Case + status (saved in Supabase table swar_cases)
//   const [tab, setTab] = useState("calculator");
//   const [customerName, setCustomerName] = useState("");
//   const [orderId, setOrderId] = useState<string | null>(null);
//   const [caseId, setCaseId] = useState<string | null>(null);
//   const [caseKey, setCaseKey] = useState("");
//   const [caseStatus, setCaseStatusState] = useState<CaseStatus>("new");
//   const [casesTick, setCasesTick] = useState(0);
//   const [number, setNumber] = useState("");
//   const [starts, setStarts] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [names, setNames] = useState<NamesResponse | null>(null);
//   const [picked, setPicked] = useState<Set<string>>(new Set());
//   const [feedbackText, setFeedbackText] = useState("");      // "more modern, shorter..." for the AI
//   const [replacing, setReplacing] = useState<string | null>(null);  // name currently being swapped for a new one
//   const core = useMemo(() => coreNumbersFromDob(dob), [dob]);
//   // Logic-engine profile: Mulank, Bhagyank, Kua, surname block and the combination table.
//   const profile = useMemo(
//     () => buildNameFinderProfile(dob, gender as Gender, surname, middle, middleNotFather),
//     [dob, gender, surname, middle, middleNotFather],
//   );
//   const targetsKey = profile?.targets.join(",") ?? "";
//   // Keep the number on a target the table allows (only when the targets change, never fights a manual choice).
//   useEffect(() => {
//     if (profile?.targets.length && !profile.targets.includes(Number(number))) setNumber(String(profile.targets[0]));
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [targetsKey]);
//   const surnameText = profile?.surname?.text ?? surname.trim();
//   const selectedRow = profile?.table?.find((r) => r.n === Number(number));
//   /** First-name number picked with the 3 -> 1 / 5 -> 3 / 7 -> 5 buttons: Step 5 spellings are corrected to this number. */
//   const targetNo = Number(number) || undefined;

//   // ---- step 4: names the customer chose -> analysis ----
//   const [chosenRaw, setChosenRaw] = useState("");
//   // Final selection from the Step 4 table: which option each name goes into. One option can hold several names.
//   const [finalPicks, setFinalPicks] = useState<Record<string, 1 | 2>>({});
//   const [nickName, setNickName] = useState("");   // optional nick name the customer wants (goes to the final report)

//   // ---- Nick name generator: exactly 3 nick names per name, Claude picks, code verifies the lucky number ----
//   interface NickResult { name: string; nicknames: { name: string; total: number; number: number }[] }
//   const [nickNames, setNickNames] = useState("");           // names to make nick names for (default: the Step 4 names)
//   const [nickNums, setNickNums] = useState<number[]>([]);   // chosen lucky numbers (empty = all lucky numbers)
//   const [nickFeedback, setNickFeedback] = useState("");
//   const [nickResults, setNickResults] = useState<NickResult[]>([]);
//   const [nickBusy, setNickBusy] = useState(false);
//   const [nickNote, setNickNote] = useState("");
//   const [nickCost, setNickCost] = useState(0);

//   const generateNicknames = async () => {
//     const list = parseNames(nickNames.trim() ? nickNames : chosenRaw);
//     const numbers = nickNums.length ? nickNums : (profile?.luckyPool ?? []);
//     if (!list.length) { toast({ title: "Enter the names first", description: "Add the customer's names in Step 4, or type them here.", variant: "destructive" }); return; }
//     if (!numbers.length) { toast({ title: "No lucky number yet", description: "Enter the date of birth in Step 1 first.", variant: "destructive" }); return; }
//     setNickBusy(true); setNickNote("");
//     try {
//       const { data: sess } = await supabase.auth.getSession();
//       const resp = await fetch(`${API_BASE}/api/admin/generate-nicknames`, {
//         method: "POST",
//         headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token ?? ""}` },
//         body: JSON.stringify({
//           names: list, numbers, feedback: nickFeedback.trim(),
//           avoid: nickResults.flatMap((r) => r.nicknames.map((n) => n.name)),   // "Generate again" never repeats earlier nick names
//         }),
//       });
//       const raw = await resp.text();
//       let json: any = null;
//       try { json = JSON.parse(raw); } catch { /* non-JSON reply (timeout page) */ }
//       if (!json) throw new Error(resp.status === 504 ? "Server timed out. Please try again." : `Server error ${resp.status}: ${raw.slice(0, 120)}`);
//       if (!resp.ok) throw new Error(json.error || "Request failed");
//       setNickResults(json.results ?? []);
//       setNickNote(json.note ?? "");
//       setNickCost((c) => c + (json.stats?.costUsd ?? 0));
//     } catch (e: any) {
//       toast({ title: "Could not generate nick names", description: e?.message, variant: "destructive" });
//     } finally { setNickBusy(false); }
//   };

//   const [analysis, setAnalysis] = useState<NameSummary[] | null>(null);
//   const [correctionEdits, setCorrectionEdits] = useState<Record<string, string>>({}); // spelling typed by hand in Step 5

//   const addPickedToChosen = () => {
//     setChosenRaw(parseNames([chosenRaw, ...picked].join(",")).join(", "));
//   };
//   const runAnalysis = () => {
//     const list = parseNames(chosenRaw);
//     if (!dob) { toast({ title: "Enter date of birth in step 1", variant: "destructive" }); return; }
//     if (!list.length) { toast({ title: "Enter the names the customer chose", variant: "destructive" }); return; }
//     setAnalysis(list.map((n) => summariseName(dob, n, surnameText, targetNo)));
//     setCorrectionEdits({});
//     void autoStatus("confirmation_received");
//   };
//   // When another 3 -> 1 / 5 -> 3 / 7 -> 5 button is pressed in Step 3, Step 5 is worked out again for that number.
//   // Spellings typed by hand belonged to the old number, so they are cleared.
//   useEffect(() => {
//     setAnalysis((prev) => (prev && dob ? prev.map((a) => summariseName(dob, a.name, surnameText, targetNo)) : prev));
//     setCorrectionEdits({});
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [number]);
//   /** Corrected spelling shown for a name: what the operator typed, else the automatic suggestion. Empty for names that are already "Yes". */
//   const correctedOf = (r: NameSummary): string => (r.ok ? "" : (correctionEdits[r.name] ?? r.corrected?.name ?? "").trim());
//   const numberOfName = (name: string) => { const t = chaldeanRawSum(name); return t ? { total: t, number: reduceToSingleDigit(t) } : null; };

//   // ---- cases & status ----
//   const packageLabel = `${pkg.tier === "blueprint" ? `Complete Blueprint ₹${PACKAGE_PRICE.blueprint}` : `Perfect Baby Name ₹${PACKAGE_PRICE.perfect}`}${pkg.extraNames ? " + extra names" : ""}`;
//   const buildSnapshot = (over: Partial<CaseSnapshot> = {}): CaseSnapshot => ({
//     dob, time, place, tz, phone, customerName, swarText, altText,
//     gender, surname, middle, middleNotFather, preference, pkg, starts, number,
//     names: names?.names ?? [], namesStats: names?.stats, picked: [...picked], chosenRaw, finalPicks, nickName,
//     ...over,
//   });
//   const currentKey = () => `${phoneDigits(phone)}|${dob}`;

//   /** Moves the case forward (never backwards) when the operator does the matching action. */
//   const autoStatus = async (target: CaseStatus, over: Partial<CaseSnapshot> = {}) => {
//     if (!dob) return;
//     try {
//       const row = await saveCase(supabase as any, {
//         id: isSameCase(caseKey, phone, dob) ? caseId : null, orderId, snapshot: buildSnapshot(over), packageLabel, target, by: "auto",
//       });
//       setCaseId(row.id); setCaseKey(currentKey()); setCaseStatusState(row.status); setCasesTick((n) => n + 1);
//     } catch (e: any) {
//       toast({ title: "Case could not be saved", description: e?.message ?? "Has the swar_cases SQL migration been run?", variant: "destructive" });
//     }
//   };
//   /** Operator picks any status by hand (forwards or backwards). */
//   const setStatusManual = async (target: CaseStatus) => {
//     if (!dob) { toast({ title: "Enter the birth details first", variant: "destructive" }); return; }
//     try {
//       const row = await saveCase(supabase as any, {
//         id: isSameCase(caseKey, phone, dob) ? caseId : null, orderId, snapshot: buildSnapshot(), packageLabel, target, by: "manual",
//       });
//       setCaseId(row.id); setCaseKey(currentKey()); setCaseStatusState(row.status); setCasesTick((n) => n + 1);
//     } catch (e: any) {
//       toast({ title: "Could not change status", description: e?.message, variant: "destructive" });
//     }
//   };
//   /**
//    * Quiet auto-save: once a case exists, whatever is typed in the form (customer name, WhatsApp number, names, ...) is
//    * written into it a second after the operator stops typing, so nothing is lost when the page is left and the case is
//    * opened again. It only updates the open case: it never creates one and never moves the status.
//    */
//   const saveNow = async () => {
//     if (!caseId || !dob || !isSameCase(caseKey, phone, dob)) return;
//     try { await updateCaseData(supabase as any, caseId, buildSnapshot(), packageLabel); } catch { /* quiet: the next WhatsApp / status action reports a real problem */ }
//   };
//   const snapshotJson = JSON.stringify(buildSnapshot());
//   useEffect(() => {
//     if (!caseId || !dob) return;
//     const t = setTimeout(() => { void saveNow(); }, 1000);
//     return () => clearTimeout(t);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [snapshotJson, caseId]);
//   /** Opens a saved case with every step filled as it was left. */
//   const openCase = (row: SwarCaseRow) => {
//     const d = (row.data ?? {}) as Partial<CaseSnapshot>;
//     setDob(d.dob ?? row.dob ?? ""); setTime(d.time ?? ""); setPlace(d.place ?? ""); setTz(d.tz ?? "5.5");
//     setPhone(d.phone ?? row.phone ?? ""); setCustomerName(d.customerName ?? row.customer_name ?? "");
//     try {
//       const r = calculateSwar(d.dob ?? row.dob ?? "", d.time ?? "", Number(d.tz ?? "5.5"));
//       setResult(r);
//       setSwarText(d.swarText || r.entry.variants.join(", "));
//       // A case made from an order has no swar yet (empty text), so fill the alternatives too; a case the operator
//       // already worked on keeps whatever they left in the box.
//       setAltText(d.swarText ? (d.altText ?? r.alternatives.join(", ")) : r.alternatives.join(", "));
//     } catch { setResult(null); }
//     setGender(d.gender ?? "boy"); setSurname(d.surname ?? ""); setMiddle(d.middle ?? ""); setMiddleNotFather(!!d.middleNotFather);
//     setPreference(d.preference ?? ""); if (d.pkg) setPkg(d.pkg); setStarts(d.starts ?? ""); setNumber(d.number ?? "");
//     setNames(d.names?.length ? { names: d.names, stats: d.namesStats ?? { rounds: 0, rejected: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, model: "" } } : null);
//     setPicked(new Set(d.picked ?? [])); setChosenRaw(d.chosenRaw ?? ""); setFinalPicks(d.finalPicks ?? {}); setNickName(d.nickName ?? ""); setAnalysis(null); setCorrectionEdits({});
//     setOrderId(row.order_id); setCaseId(row.id); setCaseKey(`${phoneDigits(d.phone ?? row.phone ?? "")}|${d.dob ?? row.dob ?? ""}`);
//     setCaseStatusState(row.status); setTab("calculator");
//     window.scrollTo({ top: 0, behavior: "smooth" });
//   };
//   const newCase = () => {
//     setCaseId(null); setCaseKey(""); setCaseStatusState("new"); setOrderId(null); setOrderNote("");
//     toast({ title: "New case", description: "The next send creates a separate case. Clear the form fields for the next customer." });
//   };

//   // After "Create and open report" (or "Open this report") the page moves to the report page. When the operator
//   // comes back, the same case is opened again, so every step is filled as it was and the page lands on Step 6.
//   useEffect(() => {
//     let id: string | null = null;
//     try { id = sessionStorage.getItem("swar_restore_case"); sessionStorage.removeItem("swar_restore_case"); } catch { /* ignore */ }
//     if (!id) return;
//     (async () => {
//       const { data } = await (supabase as any).from("swar_cases").select("*").eq("id", id).maybeSingle();
//       if (!data) return;
//       openCase(data as SwarCaseRow);
//       const d = (data.data ?? {}) as Partial<CaseSnapshot>;
//       const list = parseNames(d.chosenRaw ?? "");
//       if (d.dob && list.length) setAnalysis(list.map((n) => summariseName(d.dob as string, n, d.surname ?? "", Number(d.number) || undefined)));
//       setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 500);
//     })();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   /** Fill the form + package from the customer's order (matched by the WhatsApp number). */
//   const applyOrder = (o: any) => {
//     const d = detectPackage(o);
//     if (d.choice) setPkg(d.choice);
//     const f = prefillFromOrder(o);
//     if (f.dob) setDob(f.dob);
//     if (f.time) setTime(f.time);
//     if (f.place) setPlace(f.place);
//     if (f.gender) setGender(f.gender);
//     if (f.lastName) setSurname(f.lastName);
//     if (f.middleName !== undefined) setMiddle(f.middleName);
//     setMiddleNotFather(!!f.middleName && f.middleIsFather === false);
//     setOrderId(o.id ? String(o.id) : null);
//     if (f.customerName) setCustomerName(f.customerName);
//     setOrderNote(`${d.note}${d.amount ? ` · ₹${d.amount}` : ""}${d.choice ? ` → ${nameSlots(d.choice)} names` : ""}`);
//     toast({ title: "Order details loaded", description: "Check the details, then press Calculate in step 1." });
//   };
//   const findOrders = async () => {
//     if (phone.replace(/\D/g, "").length < 10) { toast({ title: "Enter the customer's 10-digit WhatsApp number", variant: "destructive" }); return; }
//     setOrderBusy(true);
//     try {
//       const { data, error } = await (supabase as any).from("orders").select("*").order("created_at", { ascending: false }).limit(400);
//       if (error) throw error;
//       const list = (data ?? []).filter((o: any) => orderMatchesPhone(o, phone));
//       setOrders(list);
//       if (!list.length) toast({ title: "No order found for this number", variant: "destructive" });
//       else if (list.length === 1) applyOrder(list[0]);
//     } catch (e: any) {
//       toast({ title: "Could not fetch orders", description: e?.message, variant: "destructive" });
//     } finally { setOrderBusy(false); }
//   };

//   const startList = () => starts.split(/[ ,]+/).map((x) => x.trim()).filter(Boolean);

//   const callGenerate = async (list: string[], count: number, avoid: string[], feedback: string, exact = false): Promise<NamesResponse> => {
//     const { data: sess } = await supabase.auth.getSession();
//     const resp = await fetch(`${API_BASE}/api/admin/generate-names`, {
//       method: "POST",
//       headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token ?? ""}` },
//       body: JSON.stringify({ gender, number: Number(number), starts: list, preference: preference.trim(), count, avoid, feedback, exact }),
//     });
//     const raw = await resp.text();
//     let json: any = null;
//     try { json = JSON.parse(raw); } catch { /* server returned non-JSON (e.g. timeout page) */ }
//     if (!json) throw new Error(resp.status === 504 || /timeout/i.test(raw) ? "Server timed out. Please try again (add more starting alphabets)." : `Server error ${resp.status}: ${raw.slice(0, 120)}`);
//     if (!resp.ok) throw new Error(json.error || "Request failed");
//     return json as NamesResponse;
//   };

//   const mergeStats = (a: NamesResponse["stats"], b: NamesResponse["stats"]): NamesResponse["stats"] => ({
//     rounds: a.rounds + b.rounds, rejected: a.rejected + b.rejected,
//     inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens,
//     costUsd: Number((a.costUsd + b.costUsd).toFixed(5)), model: b.model,
//   });

//   /**
//    * fresh:   a brand new list (exactly as many names as the package has slots: 12 / 24 / 32).
//    * replace: swap the TICKED names for new ones, one for one, and keep all the others.
//    * The AI usage shown is the running total for this case, so every call adds to it.
//    */
//   const generate = async (mode: "fresh" | "replace" = "fresh") => {
//     const list = startList();
//     if (!number || !list.length) { toast({ title: "Choose a number and starting alphabets", variant: "destructive" }); return; }
//     const feedback = feedbackText.trim();
//     if (mode === "replace" && (!names || picked.size === 0)) { toast({ title: "Tick the names you want to replace first", variant: "destructive" }); return; }
//     setLoading(true);
//     try {
//       if (mode === "fresh" || !names) {
//         const before = names?.stats;
//         setNames(null); setPicked(new Set());
//         const json = await callGenerate(list, Math.max(12, slots), [], feedback);
//         setNames({ ...json, stats: before ? mergeStats(before, json.stats) : json.stats });
//       } else {
//         const ticked = names.names.filter((n) => picked.has(n.name));
//         const avoid = names.names.flatMap((n) => [n.name, n.base]); // never bring back anything already shown
//         const json = await callGenerate(list, ticked.length, avoid, feedback, true);
//         const shown = new Set(names.names.map((n) => n.name));
//         const fresh = json.names.filter((n) => !shown.has(n.name));
//         let next = 0;
//         const swapped = names.names.map((n) => (picked.has(n.name) && next < fresh.length ? fresh[next++] : n));
//         const left = ticked.slice(next).map((n) => n.name);   // ticked names that found no replacement
//         setNames({ names: swapped, stats: mergeStats(names.stats, json.stats), note: next < ticked.length ? `Only ${next} of ${ticked.length} replacements were found for this number and these alphabets.` : undefined });
//         setPicked(new Set(left));
//       }
//     } catch (e: any) {
//       toast({ title: "Name generation failed", description: e?.message, variant: "destructive" });
//     } finally { setLoading(false); }
//   };

//   /** Swap ONE name for a new one that fits the same number and alphabets. */
//   const replaceOne = async (old: GeneratedName) => {
//     if (!names) return;
//     const list = startList();
//     setReplacing(old.name);
//     try {
//       const avoid = names.names.flatMap((n) => [n.name, n.base]);
//       const json = await callGenerate(list, 1, avoid, feedbackText.trim(), true);
//       const nn = json.names[0];
//       if (!nn) { toast({ title: "No other name fits", description: "Try adding more starting alphabets.", variant: "destructive" }); return; }
//       setNames({ ...names, names: names.names.map((n) => (n.name === old.name ? nn : n)), stats: mergeStats(names.stats, json.stats) });
//       setPicked((p) => { const x = new Set(p); x.delete(old.name); return x; });
//     } catch (e: any) {
//       toast({ title: "Could not replace the name", description: e?.message, variant: "destructive" });
//     } finally { setReplacing(null); }
//   };

//   /** Full-name number (first name + surname block), or null when no surname was entered. */
//   const fullNumber = (name: string): number | null => {
//     if (!surnameText) return null;
//     const total = chaldeanRawSum(`${name} ${surnameText}`);
//     return reduceToSingleDigit(total);
//   };
//   /** "total → number" of the name together with the surname, e.g. "45 → 9"; "–" when no surname was entered. */
//   const fullText = (name: string): string => {
//     if (!surnameText || !name) return "–";
//     const total = chaldeanRawSum(`${name} ${surnameText}`);
//     return total ? `${total} → ${reduceToSingleDigit(total)}` : "–";
//   };
//   const capName = (n: string) => n.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
//   // Chaldean letter chart: 1 -> A I J Q Y ...
//   const chaldeanChart = Object.entries(CHALDEAN).reduce<Record<number, string[]>>((acc, [l, v]) => { (acc[v] ||= []).push(l); return acc; }, {});

//   /**
//    * Builds the names report PDF, uploads it and returns its public link (also kept in reportUrl).
//    * With download = true the PDF is saved on this computer as well. Returns null when it failed.
//    */
//   const makeReport = async (download: boolean): Promise<string | null> => {
//     if (!names || !profile || !dob) { toast({ title: "Generate names first", variant: "destructive" }); return null; }
//     setReportBusy(true);
//     try {
//       const chosen = names.names.slice(0, slots); // the report always carries all of its name slots
//       // The names, and every detail used to judge them, come from Step 4 and this case. If "Check names" was not
//       // pressed yet, the names typed in Step 4 are analysed now, so the page is never left empty by mistake.
//       const source = analysis ?? (dob ? parseNames(chosenRaw).map((n) => summariseName(dob, n, surnameText, targetNo)) : []);
//       const analysisRows: AnalysisRow[] = source.map((a) => ({
//         name: capName(a.name),
//         firstNo: a.error ? "-" : a.number,
//         fullNo: fullNumber(a.name) ?? "-",
//         suitability: a.error ? "-" : SUITABILITY[a.grade],
//         corrected: correctedOf(a) ? capName(correctedOf(a)) : undefined,
//       }));
//       const bytes = await generateNameFinderReport({
//         dob, time, place, gender: gender as Gender,
//         middleName: middle.trim(), middleIsFather: !middleNotFather, lastName: surname.trim(),
//         swar: swarText, firstAlphabets: starts, preference: preference.trim(),
//         profile, package: pkg,
//         names: chosen.map((n) => ({ name: n.name, meaning: n.meaning })),
//         analysis: analysisRows,
//       });
//       const pdfBlob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
//       // Upload to storage so the WhatsApp names message can carry a link to this PDF.
//       const slug = surname.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "names";
//       const path = `${slug}-${Math.random().toString(36).slice(2, 8)}.pdf`;
//       const up = await supabase.storage.from("swar-name-reports").upload(path, pdfBlob, { contentType: "application/pdf", upsert: true });
//       if (up.error) throw new Error(`Upload failed: ${up.error.message}. Create the public bucket "swar-name-reports" in Supabase (see the SQL file).`);
//       const host = window.location.origin;
//       const link = /localhost|127\.0\.0\.1/.test(host)
//         ? supabase.storage.from("swar-name-reports").getPublicUrl(path).data.publicUrl
//         : `${host}/sn/${path}`;
//       setReportUrl(link);
//       if (download) {
//         const url = URL.createObjectURL(pdfBlob);
//         const a = document.createElement("a");
//         a.href = url;
//         a.download = `Numerologically-Aligned-Baby-Names-${dob}.pdf`;
//         a.click();
//         setTimeout(() => URL.revokeObjectURL(url), 5000);
//         void autoStatus("names_shared");
//       }
//       return link;
//     } catch (e: any) {
//       toast({ title: "Could not build the report", description: e?.message, variant: "destructive" });
//       return null;
//     } finally { setReportBusy(false); }
//   };
//   const downloadReport = () => { void makeReport(true); };

//   const namesMessage = (link?: string) => (names ? buildNamesMessage(names.names.slice(0, slots), link ?? (reportUrl || undefined)) : "");

//   /** The PDF link is created automatically (no need to press Download first), then the message is copied / sent. */
//   const copyNamesWithLink = async () => {
//     const link = reportUrl || (await makeReport(false));
//     if (!link) return;
//     await copy(namesMessage(link), "Names message");
//   };
//   const sendNamesWithLink = async () => {
//     // Open the WhatsApp tab right now (while the click is still fresh) so the browser does not block it
//     // after the PDF has been built; the finished message then loads into this same tab.
//     if (waMode === "web") { try { window.open("about:blank", "ankshaastra_whatsapp"); } catch { /* ignore */ } }
//     const link = reportUrl || (await makeReport(false));
//     if (!link) return;
//     sendWhatsApp(namesMessage(link));
//     void autoStatus("names_shared");
//   };

//   // A new/changed names list makes the old PDF link wrong, so clear it until the report is generated again.
//   useEffect(() => { setReportUrl(""); }, [names]);

//   const meta = STATUS_META[caseStatus];
//   return (
//     <Tabs value={tab} onValueChange={setTab} className="space-y-4">
//       <TabsList>
//         <TabsTrigger value="calculator">Calculator</TabsTrigger>
//         <TabsTrigger value="cases">Cases &amp; Status</TabsTrigger>
//       </TabsList>

//       <TabsContent value="cases" className="space-y-4">
//         <SwarCasesPanel onOpen={openCase} refreshKey={casesTick} />
//       </TabsContent>

//       {/* forceMount keeps the Swar image canvas alive while the other tab is open */}
//       <TabsContent value="calculator" forceMount className="space-y-6 data-[state=inactive]:hidden">
//       <div className="flex flex-wrap items-center gap-3 rounded-md border bg-card p-3">
//         <span className="text-sm text-muted-foreground">Case status</span>
//         <Badge variant="outline" className={`${meta.badge} whitespace-nowrap`}>{meta.label}</Badge>
//         <Select value={caseStatus} onValueChange={(v) => setStatusManual(v as CaseStatus)}>
//           <SelectTrigger className="h-8 w-56"><SelectValue /></SelectTrigger>
//           <SelectContent>
//             {STATUS_ORDER.map((st) => (
//               <SelectItem key={st} value={st}><span className="flex items-center gap-2"><span className={`inline-block h-2 w-2 rounded-full ${STATUS_META[st].dot}`} />{STATUS_META[st].label}</span></SelectItem>
//             ))}
//           </SelectContent>
//         </Select>
//         <Button size="sm" variant="outline" onClick={newCase}>New case</Button>
//         <span className="text-xs text-muted-foreground">Moves forward automatically when you send WhatsApp or download the report. Change it by hand if needed.</span>
//       </div>
//       <AdminPage title="Step 1 · Swar Calculator" description="Enter birth details → Nakshatra, Pada, Swar and the customer image/message are ready.">
//         <div className="grid gap-4 md:grid-cols-5">
//           <div><Label>Date of birth</Label><Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
//           <div><Label>Time of birth</Label><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
//           <div><Label>Place</Label><PlacePicker value={place} onChange={setPlace} placeholder="" onPick={(p) => { if (p.timezone) setTz(offsetHours(p.timezone, dob)); }} /></div>
//           <div>
//             <Label>Time zone</Label>
//             <Select value={tz} onValueChange={setTz}>
//               <SelectTrigger><SelectValue /></SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="5.5">India (IST, UTC+5:30)</SelectItem>
//                 <SelectItem value="0">UK (UTC+0)</SelectItem>
//                 <SelectItem value="4">UAE (UTC+4)</SelectItem>
//                 <SelectItem value="-5">US East (UTC-5)</SelectItem>
//                 <SelectItem value="-8">US West (UTC-8)</SelectItem>
//                 {!["5.5", "0", "4", "-5", "-8"].includes(tz) && <SelectItem value={tz}>{`UTC${Number(tz) >= 0 ? "+" : ""}${tz}`}</SelectItem>}
//               </SelectContent>
//             </Select>
//           </div>
//           <div className="flex flex-col justify-end gap-2">
//             <Button onClick={calculateAndSend} className="w-full"><MessageCircle className="w-4 h-4 mr-2" />Calculate &amp; send</Button>
//             <Button onClick={compute} variant="outline" className="w-full"><Sparkles className="w-4 h-4 mr-2" />Calculate only</Button>
//           </div>
//         </div>

//         {result && (
//           <div className="mt-6 grid gap-6 lg:grid-cols-2">
//             <div className="space-y-4">
//               <div className="flex flex-wrap items-center gap-2">
//                 <Badge>{result.entry.nakshatra}</Badge><Badge variant="secondary">Pada {result.entry.pada}</Badge>
//                 <Badge variant="outline">Drik Swar: {result.entry.drik}</Badge>
//                 <span className="text-xs text-muted-foreground">Moon {result.longitude.toFixed(2)}°</span>
//               </div>
//               {result.nearBoundary && (
//                 <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
//                   <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />
//                   Moon is very close to a Pada boundary ({result.edgeDistance.toFixed(3)}°). Please double-check this one on Drik Panchang.
//                 </div>
//               )}
//               {!result.entry.confirmed && (
//                 <div className="flex gap-2 rounded-md border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900">
//                   <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />
//                   The extra spellings for this Swar are auto-generated, not yet verified. Edit below if needed.
//                 </div>
//               )}
//               <div><Label>Swar (editable)</Label><Input value={swarText} onChange={(e) => setSwarText(e.target.value)} /></div>
//               <div><Label>Numerology alternatives (editable)</Label><Input value={altText} onChange={(e) => setAltText(e.target.value)} /></div>
//               <div><Label>Customer name (optional)</Label><Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} /></div>
//               <div><Label>Customer WhatsApp number (optional)</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
//               <div className="flex flex-wrap items-center gap-2">
//                 <Button type="button" variant="outline" onClick={findOrders} disabled={orderBusy}>
//                   {orderBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}Fetch order details
//                 </Button>
//                 {orders.length > 1 && (
//                   <Select onValueChange={(id) => { const o = orders.find((x) => x.id === id); if (o) applyOrder(o); }}>
//                     <SelectTrigger className="w-72"><SelectValue placeholder={`${orders.length} orders found, pick one`} /></SelectTrigger>
//                     <SelectContent>
//                       {orders.map((o) => <SelectItem key={o.id} value={o.id}>{`${o.service_title} · ₹${o.total_amount} · ${new Date(o.created_at).toLocaleDateString()}`}</SelectItem>)}
//                     </SelectContent>
//                   </Select>
//                 )}
//                 {orderNote && <span className="text-xs text-muted-foreground">{orderNote}</span>}
//               </div>

//               <div className="rounded-md border p-3 text-sm whitespace-pre-wrap bg-muted/40">{caption.split(/(\*[^*\n]+\*)/).map((part, k) => (/^\*[^*\n]+\*$/.test(part) ? <b key={k}>{part.slice(1, -1)}</b> : part))}</div>
//               <div className="flex flex-wrap gap-2">
//                 <Button variant="outline" onClick={() => copy(caption, "Message")}><Copy className="w-4 h-4 mr-2" />Copy message</Button>
//                 <Button onClick={sendOnWhatsApp}><MessageCircle className="w-4 h-4 mr-2" />Send on WhatsApp (image + message)</Button>
//               </div>
//               <div className="flex flex-wrap items-center gap-2 text-sm">
//                 <span className="text-muted-foreground">Open WhatsApp in:</span>
//                 <Button size="sm" variant={waMode === "web" ? "default" : "outline"} onClick={() => changeWaMode("web")}>Browser (WhatsApp Web)</Button>
//                 <Button size="sm" variant={waMode === "app" ? "default" : "outline"} onClick={() => changeWaMode("app")}>Desktop app (no QR scan)</Button>
//               </div>
//               <p className="text-xs text-muted-foreground">The image is copied automatically. After WhatsApp opens, click the message box, press Ctrl+V (image preview opens), then Send. WhatsApp links cannot attach pictures by themselves. If WhatsApp Web keeps asking for the QR code, pick “Desktop app”: it stays logged in.</p>
//             </div>

//             <div className="space-y-3">
//               <canvas ref={canvasRef} className="w-full max-w-[520px] rounded-lg border shadow-sm" />
//               <div className="flex gap-2">
//                 <Button variant="outline" onClick={downloadPng}><Download className="w-4 h-4 mr-2" />Download image</Button>
//                 <Button variant="outline" onClick={copyImage}><ImageIcon className="w-4 h-4 mr-2" />Copy image</Button>
//               </div>
//               {!bg && <p className="text-xs text-muted-foreground">Using the built-in background. Put the art-only background (no text) at <code>public/swar-bg.jpg</code> to use it automatically.</p>}
//             </div>
//           </div>
//         )}
//       </AdminPage>

//       <AdminPage title="Step 2 · Customer’s chosen alphabets" description="Customer replied with the alphabets they like (e.g. V, N, M, G, B). Type them here.">
//         <div className="grid gap-4 md:grid-cols-[1fr_auto]">
//           <div><Label>Starting alphabets / Swar</Label><Input value={starts} onChange={(e) => setStarts(e.target.value)} /></div>
//           <div className="flex items-end">
//             <Button variant="outline" disabled={!swarText} onClick={() => setStarts(swarText)}>Use Swar from step 1</Button>
//           </div>
//         </div>
//       </AdminPage>

//       <AdminPage title="Step 3 · Name Generator" description="Surname + first-name number + alphabets → verified names (every total is re-checked by code).">
//         <div className="grid gap-4 md:grid-cols-4">
//           <div>
//             <Label>Gender</Label>
//             <Select value={gender} onValueChange={setGender}>
//               <SelectTrigger><SelectValue /></SelectTrigger>
//               <SelectContent><SelectItem value="boy">Boy</SelectItem><SelectItem value="girl">Girl</SelectItem></SelectContent>
//             </Select>
//           </div>
//           <div><Label>Middle name (optional)</Label><Input value={middle} onChange={(e) => setMiddle(e.target.value)} /></div>
//           <div><Label>Surname (last name)</Label><Input value={surname} onChange={(e) => setSurname(e.target.value)} /></div>
//           <label className="flex items-end gap-2 pb-2 text-sm">
//             <input type="checkbox" className="mb-1" checked={!middleNotFather} onChange={(e) => setMiddleNotFather(!e.target.checked)} disabled={!middle.trim()} />
//             <span>Is middle name father’s name? <b>{middle.trim() ? (middleNotFather ? "No" : "Yes") : ""}</b></span>
//           </label>
//         </div>

//         <div className="mt-4 grid gap-4 md:grid-cols-4">
//           <div>
//             <Label>Package bought</Label>
//             <Select value={pkg.tier} onValueChange={(v) => setPkg({ ...pkg, tier: v as PackageTier })}>
//               <SelectTrigger><SelectValue /></SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="perfect">{`Perfect Baby Name (₹${PACKAGE_PRICE.perfect})`}</SelectItem>
//                 <SelectItem value="blueprint">{`Complete Blueprint (₹${PACKAGE_PRICE.blueprint})`}</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>
//           <label className="flex items-end gap-2 pb-2 text-sm">
//             <input type="checkbox" className="mb-1" checked={pkg.extraNames} onChange={(e) => setPkg({ ...pkg, extraNames: e.target.checked })} />
//             <span>“10+ extra names” add-on bought</span>
//           </label>
//           <div className="flex items-end pb-2 text-sm text-muted-foreground md:col-span-2">
//             Report has <b className="mx-1">{slots}</b> name slots ({slots <= 12 ? "page 9" : slots <= 24 ? "pages 9-10" : "pages 9-11"}).
//           </div>
//         </div>

//         <div className="mt-4 grid gap-4 md:grid-cols-4">
//           <div><Label>First alphabet(s)</Label><Input value={starts} onChange={(e) => setStarts(e.target.value)} /></div>
//           <div>
//             <Label>First-name Chaldean number</Label>
//             <Select value={number} onValueChange={setNumber}>
//               <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
//               <SelectContent>{[1,2,3,4,5,6,7,8,9].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
//             </Select>
//           </div>
//           <div>
//             <Label>Name preference (optional)</Label>
//             <DropdownMenu>
//               <DropdownMenuTrigger asChild>
//                 <Button type="button" variant="outline" className="w-full justify-between font-normal">
//                   <span className="truncate">{prefStyles.length ? prefStyles.join(", ") : "Select name style (up to 2)"}</span>
//                 </Button>
//               </DropdownMenuTrigger>
//               <DropdownMenuContent align="start">
//                 {NAME_STYLES.map((o) => (
//                   <DropdownMenuCheckboxItem key={o} checked={prefStyles.includes(o)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => toggleStyle(o)}>{o}</DropdownMenuCheckboxItem>
//                 ))}
//               </DropdownMenuContent>
//             </DropdownMenu>
//             <Input className="mt-2" value={prefNotes} onChange={(e) => setPreference(composePref(prefStyles, e.target.value))} placeholder="Parents' notes, e.g. Bengali touch" />
//           </div>
//           <div className="flex items-end">
//             <Button onClick={() => generate("fresh")} disabled={loading} className="w-full">
//               {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}Generate names
//             </Button>
//           </div>
//         </div>

//         {profile ? (
//           <div className="mt-4 space-y-3 text-sm">
//             <div className="flex flex-wrap items-center gap-2">
//               <Badge variant="outline">Mulank {profile.mulank}</Badge>
//               <Badge variant="outline">Bhagyank {profile.bhagyank}</Badge>
//               <Badge variant="outline">Kua {profile.kua}</Badge>
//               <Badge variant="outline">Lucky numbers: {profile.luckyPool.join(", ") || "-"}</Badge>
//               {profile.surname && <Badge variant="secondary">Surname {profile.surname.text} = {profile.surname.display}</Badge>}
//             </div>
//             <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
//               <div className="space-y-3">
//             {profile.table ? (
//               <>
//                 <div className="flex flex-wrap items-center gap-2">
//                   <span className="text-muted-foreground">Best first-name numbers for this surname:</span>
//                   {profile.targets.length ? profile.targets.map((n) => {
//                     const row = profile.table!.find((r) => r.n === n)!;
//                     return (
//                       <Button key={n} size="sm" variant={number === String(n) ? "default" : "outline"} onClick={() => setNumber(String(n))}>
//                         {row.star ? "★ " : ""}{n} → {row.total}
//                       </Button>
//                     );
//                   }) : <span className="text-red-600">No first-name number works with this surname. See the table below.</span>}
//                 </div>
//                 {selectedRow?.mark === "cross" && (
//                   <div className="flex gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-red-900">
//                     <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />Number {selectedRow.n} is crossed: {selectedRow.reason}.
//                   </div>
//                 )}
//                 <details className="rounded-md border p-3">
//                   <summary className="cursor-pointer font-medium">Combination table (first name + surname {profile.surname?.number})</summary>
//                   <table className="mt-3 w-full text-left text-xs md:text-sm">
//                     <thead><tr className="text-muted-foreground"><th className="py-1 pr-2">First</th><th className="pr-2">Full</th><th className="pr-2">Status</th><th>Reason</th></tr></thead>
//                     <tbody>
//                       {profile.table.map((r) => (
//                         <tr key={r.n} className={`border-t ${r.star ? "bg-amber-50" : ""}`}>
//                           <td className="py-1 pr-2 font-medium">{r.n}</td>
//                           <td className="pr-2">{r.total}</td>
//                           <td className="pr-2">{r.mark === "tick" ? (r.star ? "✓ ★" : "✓") : r.mark === "circle" ? "○" : "✗"}</td>
//                           <td className="text-muted-foreground">{r.reason}</td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </details>
//               </>
//             ) : (
//               <p className="text-xs text-muted-foreground">
//                 Enter the surname to see which first-name numbers work (first name + surname must stay Friendly). Until then the lucky numbers are used:
//                 {" "}{profile.targets.map((n) => (
//                   <Button key={n} size="sm" className="ml-1" variant={number === String(n) ? "default" : "outline"} onClick={() => setNumber(String(n))}>{n}</Button>
//                 ))}
//               </p>
//             )}
//               </div>
//               <LoShuGrid dob={dob} />
//             </div>
//           </div>
//         ) : (
//           <p className="mt-3 text-xs text-muted-foreground">Enter the date of birth in step 1 to see Mulank, Bhagyank, Kua and the suggested numbers.</p>
//         )}

//         {names && (
//           <div className="mt-6 space-y-3">
//             {names.names.length === 0 && <p className="text-sm text-muted-foreground">No name passed the number and spelling checks. Try again or relax the alphabets.</p>}
//             <div className="grid gap-2 md:grid-cols-2">
//               {names.names.map((n, i) => (
//                 <label key={n.name} className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
//                   <input type="checkbox" className="mt-1" checked={picked.has(n.name)}
//                     onChange={() => setPicked((p) => { const x = new Set(p); x.has(n.name) ? x.delete(n.name) : x.add(n.name); return x; })} />
//                   <div className="flex-1">
//                     <div className="font-medium">{i + 1}. {n.name} <span className="text-xs text-muted-foreground">({n.total} → {n.number}){fullNumber(n.name) !== null ? ` · with surname → ${fullNumber(n.name)}` : ""}</span></div>
//                     <div className="text-sm text-muted-foreground">{n.meaning}</div>
//                   </div>
//                   <button type="button" title="Replace this name with another" disabled={loading || replacing !== null}
//                     className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-40"
//                     onClick={(e) => { e.preventDefault(); e.stopPropagation(); void replaceOne(n); }}>
//                     {replacing === n.name ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
//                   </button>
//                 </label>
//               ))}
//             </div>
//             {names.note && <p className="text-sm text-amber-700">{names.note}</p>}
//             <div className="space-y-2 rounded-md border bg-muted/40 p-3">
//               <Label>Not happy with these names? Tell Claude what to change</Label>
//               <Input value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} />
//               <div className="flex flex-wrap gap-2">
//                 <Button variant="outline" disabled={loading || picked.size === 0} onClick={() => generate("replace")}>
//                   {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
//                   Replace ticked names{picked.size ? ` (${picked.size})` : ""}
//                 </Button>
//               </div>
//               <p className="text-xs text-muted-foreground">Tick the names you do not like and press "Replace ticked names": only those are swapped, the rest stay. The ↻ icon on a name replaces just that one.</p>
//             </div>
//             <p className="text-xs text-muted-foreground">
//               Total AI usage for this case: {names.stats.rounds} AI round(s), {names.stats.rejected} names dropped by the checks · {names.stats.inputTokens + names.stats.outputTokens} tokens · about ${names.stats.costUsd.toFixed(4)} (₹{(names.stats.costUsd * 90).toFixed(2)}){names.stats.model ? ` · ${names.stats.model}` : ""}
//             </p>
//             {names.names.length > 0 && (
//               <div className="flex flex-wrap gap-2">
//                 <Button variant="outline" disabled={reportBusy} onClick={copyNamesWithLink}><Copy className="w-4 h-4 mr-2" />Copy names message</Button>
//                 <Button disabled={reportBusy} onClick={sendNamesWithLink}>{reportBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <MessageCircle className="w-4 h-4 mr-2" />}Open in WhatsApp</Button>
//                 {picked.size > 0 && <Button variant="outline" onClick={addPickedToChosen}>Add {picked.size} ticked to step 4</Button>}
//                 <Button variant="outline" onClick={downloadReport} disabled={reportBusy}>
//                   {reportBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}Download report PDF
//                 </Button>
//               </div>
//             )}
//           </div>
//         )}
//       </AdminPage>

//       <AdminPage title="Step 4 · Customer’s chosen names and analysis" description="Customer replied with their top names (even ones that were not in your list). Enter them and check every name against the DOB. The analysis below fills the “Analysis of name options” page of the report and is not sent to the customer.">
//         <div className="grid gap-4 md:grid-cols-[1fr_200px_auto]">
//           <div><Label>Names (comma or new line)</Label><Textarea rows={3} value={chosenRaw} onChange={(e) => setChosenRaw(e.target.value)} /></div>
//           <div><Label>Surname (optional)</Label><Input value={surname} onChange={(e) => setSurname(e.target.value)} /></div>
//           <div className="flex items-end"><Button onClick={runAnalysis}><Sparkles className="w-4 h-4 mr-2" />Check names</Button></div>
//         </div>

//         <div className="mt-4 rounded-md border p-3">
//           <div className="mb-2 text-sm font-medium">Chaldean name number chart</div>
//           <div className="flex flex-wrap gap-2 text-sm">
//             {Object.entries(chaldeanChart).map(([v, letters]) => (
//               <div key={v} className="rounded-md border px-3 py-1"><b className="mr-2">{v}</b>{letters.join(" ")}</div>
//             ))}
//           </div>
//           <p className="mt-2 text-xs text-muted-foreground">Add the numbers of all the letters, then reduce to a single digit (there is no 9 in the chart).</p>
//         </div>

//         <div className="mt-6">
//         {!analysis ? (
//           <p className="text-sm text-muted-foreground">Enter the customer’s names above and press “Check names”.</p>
//         ) : (
//           <div className="space-y-2">
//             <div className="overflow-x-auto rounded-md border">
//               <table className="w-full text-sm">
//                 <thead className="bg-muted/50 text-left">
//                   <tr>
//                     <th className="p-2">Name</th><th className="p-2">Total → No.</th><th className="p-2">With surname → No.</th><th className="p-2">Suitability</th>
//                     <th className="p-2">Corrected spelling</th><th className="p-2">Corrected total → No.</th><th className="p-2">Corrected with surname → No.</th><th className="p-2">Select</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {analysis.map((r) => {
//                     const corrected = correctedOf(r);
//                     const cn = corrected ? numberOfName(corrected) : null;
//                     return (
//                       <tr key={r.name} className="border-t">
//                         <td className="p-2 font-medium">{capName(r.name)}</td>
//                         {r.error ? <td className="p-2 text-destructive" colSpan={7}>{r.error}</td> : (
//                           <>
//                             <td className="p-2">{r.total} → {r.number}</td>
//                             <td className="p-2">{fullText(r.name)}</td>
//                             <td className={`p-2 font-medium ${r.grade === "good" ? "text-green-700" : r.grade === "ok" ? "text-amber-700" : "text-red-700"}`}>{SUITABILITY[r.grade]}</td>
//                             <td className="p-2">
//                               {r.ok ? "–" : (
//                                 <Input
//                                   className="h-8 w-44" value={correctionEdits[r.name] ?? r.corrected?.name ?? ""} placeholder={targetNo ? (r.number === targetNo ? `already ${targetNo}, no better spelling found` : `no spelling gives ${targetNo}`) : "no correction found"}
//                                   onChange={(e) => setCorrectionEdits((m) => ({ ...m, [r.name]: e.target.value }))}
//                                 />
//                               )}
//                             </td>
//                             <td className="p-2">{cn ? `${cn.total} → ${cn.number}` : "–"}</td>
//                             <td className="p-2">{corrected ? fullText(corrected) : "–"}</td>
//                             <td className="p-2">
//                               <div className="flex gap-1 whitespace-nowrap">
//                                 {([1, 2] as const).map((o) => (
//                                   <Button key={o} type="button" size="sm" variant={finalPicks[r.name] === o ? "default" : "outline"}
//                                     onClick={() => setFinalPicks((cur) => { const next = { ...cur }; if (next[r.name] === o) delete next[r.name]; else next[r.name] = o; return next; })}>
//                                     Option {o}
//                                   </Button>
//                                 ))}
//                               </div>
//                             </td>
//                           </>
//                         )}
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//             <p className="text-xs text-muted-foreground">
//               A corrected spelling is offered for every name that is not “Yes”. It only repeats letters the name already has (one or two letters
//               doubled). {targetNo ? <>It is aimed at first-name number <b>{targetNo}</b>{selectedRow ? <> (→ full {selectedRow.total})</> : null}, the combination selected in Step 3; press another combination there and this table changes. </> : null}
//               You can type your own spelling in the box; the report uses what is shown here.
//               Press “Option 1” or “Option 2” to choose the final names. Several names in one option are separated by “ / ”.
//             </p>
//           </div>
//         )}
//         </div>
//       </AdminPage>

//       <AdminPage title="Step 5 · Nick name generator" description="3 nick names for every name, on the lucky numbers. The nick name you pick goes to the final report.">
//         <div className="mb-4 max-w-sm"><Label>Nick name for the report (optional)</Label><Input value={nickName} onChange={(e) => setNickName(e.target.value)} /></div>
//         <div className="space-y-3 rounded-md border p-4">
//           <div className="font-medium">Nick name generator</div>
//           <p className="text-xs text-muted-foreground">3 nick names for every name. Claude suggests them; the code re-checks that each one adds up (Chaldean) to one of the selected lucky numbers.</p>
//           <div className="grid gap-4 md:grid-cols-3">
//             <div className="md:col-span-2"><Label>Names (comma separated)</Label><Input value={nickNames} onChange={(e) => setNickNames(e.target.value)} placeholder={parseNames(chosenRaw).join(", ") || "e.g. Shanvi, Veedant"} /></div>
//             <div><Label>Change wanted (optional)</Label><Input value={nickFeedback} onChange={(e) => setNickFeedback(e.target.value)} placeholder="e.g. shorter, ending with u" /></div>
//           </div>
//           <div className="flex flex-wrap items-center gap-2 text-sm">
//             <span className="text-muted-foreground">Lucky numbers:</span>
//             {(profile?.luckyPool ?? []).length ? (profile?.luckyPool ?? []).map((n) => {
//               const on = nickNums.length === 0 || nickNums.includes(n);
//               return (
//                 <Button key={n} type="button" size="sm" variant={on ? "default" : "outline"}
//                   onClick={() => setNickNums((cur) => {
//                     const base = cur.length ? cur : (profile?.luckyPool ?? []);
//                     const next = base.includes(n) ? base.filter((x) => x !== n) : [...base, n];
//                     return next.length === (profile?.luckyPool ?? []).length ? [] : next;
//                   })}>{n}</Button>
//               );
//             }) : <span className="text-xs text-muted-foreground">Enter the date of birth in Step 1 to see them.</span>}
//             <Button onClick={generateNicknames} disabled={nickBusy} className="ml-auto">
//               {nickBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}{nickResults.length ? "Generate again" : "Generate nick names"}
//             </Button>
//           </div>
//           {nickResults.length > 0 && (
//             <div className="space-y-3">
//               {nickResults.map((r) => (
//                 <div key={r.name} className="rounded-md border p-3">
//                   <div className="mb-2 text-sm font-medium">{r.name}</div>
//                   <div className="grid gap-2 md:grid-cols-3">
//                     {r.nicknames.map((n) => (
//                       <div key={n.name} className="flex items-center justify-between gap-2 rounded-md border p-2">
//                         <div className="font-medium">{n.name} <span className="text-xs text-muted-foreground">({n.total} → {n.number})</span></div>
//                         <Button size="sm" variant={nickName === n.name ? "default" : "outline"} onClick={() => setNickName(n.name)}>{nickName === n.name ? "Selected" : "Use"}</Button>
//                       </div>
//                     ))}
//                     {r.nicknames.length === 0 && <span className="text-xs text-muted-foreground">No verified nick name found. Press Generate again.</span>}
//                   </div>
//                 </div>
//               ))}
//               <span className="text-xs text-muted-foreground">AI cost for nick names: about ${nickCost.toFixed(4)} (₹{(nickCost * 90).toFixed(2)})</span>
//             </div>
//           )}
//           {nickNote && <p className="text-xs text-amber-700">{nickNote}</p>}
//         </div>
//       </AdminPage>

//       <AdminPage title="Step 6 · Final report" description="When the customer confirms the final name(s), create the Perfect / Complete report from here. Sending its link marks the case Final Report Shared.">
//         <SwarFinalReport
//           key={`${caseId ?? "none"}|${orderId ?? ""}`}
//           caseId={caseId} orderId={orderId} tier={pkg.tier}
//           dob={dob} phone={phone} gender={gender}
//           surname={surname} middle={middle} middleNotFather={middleNotFather}
//           chosenNames={(() => {
//             const finalSpelling = (n: string) => { const row = analysis?.find((a) => a.name === n); return capName((row ? correctedOf(row) : "") || n); };
//             const all = parseNames(chosenRaw);
//             const options = ([1, 2] as const).map((o) => all.filter((n) => finalPicks[n] === o).map(finalSpelling).join(" / ")).filter(Boolean);
//             return options.length ? options : all.map(finalSpelling);
//           })()}
//           nickName={nickName}
//           sendWhatsApp={sendWhatsApp}
//           onSent={() => { void autoStatus("report_shared"); }}
//           onBeforeLeave={saveNow}
//         />
//       </AdminPage>
//       </TabsContent>
//     </Tabs>
//   );
// }


import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Download, FileText, Image as ImageIcon, Loader2, MessageCircle, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHALDEAN } from "@/lib/swar/chaldean";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { calculateSwar, type SwarResult } from "@/lib/swar/swarCalculator";
import { buildDetailMessage, buildImageCaption, buildNamesMessage, formatDob, formatTime12, getWhatsAppMode, openWhatsApp, setWhatsAppMode, type WhatsAppMode } from "@/lib/swar/swarMessage";
import { PlacePicker } from "@/components/admin/PlacePicker";
import { SwarCasesPanel } from "@/components/admin/SwarCasesPanel";
import { SwarFinalReport } from "@/components/admin/SwarFinalReport";
import { LoShuGrid } from "@/components/admin/LoShuGrid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isSameCase, phoneDigits, saveCase, updateCaseData, STATUS_META, STATUS_ORDER, type CaseSnapshot, type CaseStatus, type SwarCaseRow } from "@/lib/swar/swarCases";
import { buildNameFinderProfile, type Gender } from "@/lib/swar/nameFinder";
import { generateNameFinderReport, type AnalysisRow } from "@/lib/swar/nameFinderReport";
import { detectPackage, nameSlots, orderMatchesPhone, prefillFromOrder, PACKAGE_PRICE, type PackageChoice, type PackageTier } from "@/lib/swar/nameFinderPackage";
import { chaldeanRawSum } from "@/lib/name-check/numerology";
import { reduceToSingleDigit } from "@/lib/name-check/lo-shu";
import { loadImage, renderSwarImage } from "@/lib/swar/swarImage";
import { coreNumbersFromDob, parseNames } from "@/lib/swar/nameSteps";
import { summariseName, SUITABILITY, type NameSummary } from "@/lib/swar/nameCorrection";

const API_BASE =
  typeof window !== "undefined" && window.location.hostname === "localhost" ? "http://localhost:8081" : "";

interface GeneratedName { name: string; base: string; meaning: string; total: number; number: number }
interface NamesResponse {
  names: GeneratedName[];
  stats: { rounds: number; rejected: number; inputTokens: number; outputTokens: number; costUsd: number; model: string };
  /** Server remark, e.g. "Only 9 names fit this number and these alphabets". */
  note?: string;
}

/** Hours from UTC in that zone on the birth date (so summer time is counted). */
function offsetHours(zone: string, date: string): string {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" })
    .formatToParts(new Date(`${date || new Date().toISOString().slice(0, 10)}T12:00:00Z`)).find((p) => p.type === "timeZoneName")?.value ?? "";
  const m = /([+-])(\d\d):(\d\d)/.exec(name);
  return m ? String((m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3]) / 60)) : "0";
}

export default function SwarCalculatorModule() {
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // ---- step 1: birth details -> swar ----
  const [dob, setDob] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState("");
  const [phone, setPhone] = useState("");
  const [tz, setTz] = useState("5.5");
  const [result, setResult] = useState<SwarResult | null>(null);
  const [swarText, setSwarText] = useState("");
  const [altText, setAltText] = useState("");
  const [bg, setBg] = useState<HTMLImageElement | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    loadImage("/swar-bg.jpg").then((i) => (i ? i : loadImage("/swar-bg.png"))).then(setBg);
    loadImage("/swar-logo.png").then((i) => (i ? i : loadImage("/logo.jpg"))).then(setLogo);
  }, []);

  const compute = () => {
    if (!dob || !time) { toast({ title: "Enter date and time of birth", variant: "destructive" }); return; }
    try {
      const r = calculateSwar(dob, time, Number(tz));
      setResult(r);
      setSwarText(r.entry.variants.join(", "));
      setAltText(r.alternatives.join(", "));
      const core = coreNumbersFromDob(dob);
      if (core?.suggested.length) setNumber((prev) => prev || String(core.suggested[0]));
    } catch (e: any) {
      toast({ title: "Could not calculate", description: e?.message, variant: "destructive" });
    }
  };

  const imageData = useMemo(() => {
    if (!result) return null;
    return {
      dob: formatDob(dob), place: place || "—", time: formatTime12(time),
      nakshatra: result.entry.nakshatra, pada: String(result.entry.pada),
      swar: swarText, alternatives: altText,
    };
  }, [result, dob, place, time, swarText, altText]);

  useEffect(() => {
    if (imageData && canvasRef.current) renderSwarImage(canvasRef.current, imageData, bg, logo);
  }, [imageData, bg, logo]);

  const detail = result
    ? buildDetailMessage({
        dob, place: place || "—", time, nakshatra: result.entry.nakshatra,
        pada: result.entry.pada, swar: swarText, alternatives: altText,
      })
    : "";
  // Step 1 goes out as the Swar image + this short caption (the image carries the birth details).
  const caption = buildImageCaption();
  const [waMode, setWaMode] = useState<WhatsAppMode>(() => getWhatsAppMode());
  const changeWaMode = (m: WhatsAppMode) => { setWaMode(m); setWhatsAppMode(m); };
  const sendWhatsApp = (text: string) => {
    const r = openWhatsApp(phone, text, waMode);
    if (r === "copied") toast({ title: "Message copied", description: waMode === "app"
      ? "It is too long for a WhatsApp link. The WhatsApp app is opening: click the message box, press Ctrl+V, then Send. If nothing opens, switch to “Browser (WhatsApp Web)” in Step 1."
      : "It is too long for a WhatsApp link. WhatsApp Web is opening in a new tab: click the message box, press Ctrl+V, then Send." });
    else if (r === "blocked") toast({ title: "WhatsApp did not open", description: "Your browser blocked the new tab. Allow pop-ups for this site. The message is copied, so you can also paste it into WhatsApp yourself.", variant: "destructive" });
  };

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: `${label} copied` });
  };
  const downloadPng = () => {
    canvasRef.current?.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `swar-${result?.entry.nakshatra}-pada${result?.entry.pada}.png`;
      a.click();
    });
  };
  const copyImage = () => {
    canvasRef.current?.toBlob(async (b) => {
      if (!b) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": b })]);
        toast({ title: "Image copied", description: "Paste it in WhatsApp (Ctrl+V)." });
      } catch {
        toast({ title: "Copy not supported here", description: "Use Download image instead.", variant: "destructive" });
      }
    });
  };

  // One click: copy the image to the clipboard, then open the customer's WhatsApp chat with the
  // message already typed in. Operator then presses Ctrl+V (image preview opens) and Send.
  const sendOnWhatsApp = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob: Blob = await new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"),
      );
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast({ title: "Image copied", description: "WhatsApp is opening. Click the message box, press Ctrl+V, then Send." });
    } catch {
      toast({ title: "Could not copy the image", description: "Use Download image and attach it manually.", variant: "destructive" });
    }
    sendWhatsApp(caption);
    void autoStatus("swar_shared");
  };

  /**
   * ONE CLICK: calculates the Swar, draws the image, copies it, opens the customer's WhatsApp chat with the
   * message typed in and marks the case "Swar Alphabet Shared". Only the final Send (after Ctrl+V) stays manual:
   * WhatsApp links cannot attach a picture or send a message by themselves.
   */
  const calculateAndSend = async () => {
    if (!dob || !time) { toast({ title: "Enter date and time of birth", variant: "destructive" }); return; }
    let r: SwarResult;
    try { r = calculateSwar(dob, time, Number(tz)); }
    catch (e: any) { toast({ title: "Could not calculate", description: e?.message, variant: "destructive" }); return; }
    const sw = r.entry.variants.join(", "), alt = r.alternatives.join(", ");
    setResult(r); setSwarText(sw); setAltText(alt);
    const coreNow = coreNumbersFromDob(dob);
    if (coreNow?.suggested.length) setNumber((prev) => prev || String(coreNow.suggested[0]));

    // draw on an off-screen canvas, so it works even before the preview exists on the page
    const canvas = document.createElement("canvas");
    renderSwarImage(canvas, {
      dob: formatDob(dob), place: place || "—", time: formatTime12(time),
      nakshatra: r.entry.nakshatra, pada: String(r.entry.pada), swar: sw, alternatives: alt,
    }, bg, logo);
    try {
      const blob: Blob = await new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"),
      );
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast({ title: "Image copied, WhatsApp is opening", description: "Click the message box, press Ctrl+V, then Send." });
    } catch {
      toast({ title: "Could not copy the image", description: "Use Download image and attach it manually.", variant: "destructive" });
    }
    sendWhatsApp(buildImageCaption());
    void autoStatus("swar_shared", { swarText: sw, altText: alt });
  };

  // ---- step 2: names ----
  const [gender, setGender] = useState("boy");
  const [surname, setSurname] = useState("");
  const [middle, setMiddle] = useState("");
  const [middleNotFather, setMiddleNotFather] = useState(false);
  const [preference, setPreference] = useState("");
  // Same list as the Empower order form (NAME_STYLE_OPTIONS in OrderFormSection.tsx); the customer can pick up to 2.
  const NAME_STYLES = [
    "Modern/Contemporary",
    "Traditional/Classical",
    "Sanskrit/Vedic",
    "Mythological/Diety Connected",
    "International/GenBeta Style",
    "Regional/Marathi",
    "Mix of All",
  ];
  const MAX_STYLES = 2;
  // preference text = "Style: A, B. <parents' notes>"; the styles are picked from the dropdown, the notes stay free text.
  const prefStyles = (/^Style:\s*([^.]*)\./.exec(preference)?.[1] ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const prefNotes = preference.replace(/^Style:[^.]*\.\s*/, "");
  const composePref = (styles: string[], notes: string) => `${styles.length ? `Style: ${styles.join(", ")}.` : ""}${styles.length && notes ? " " : ""}${notes}`;
  const toggleStyle = (name: string) => {
    if (prefStyles.includes(name)) { setPreference(composePref(prefStyles.filter((x) => x !== name), prefNotes)); return; }
    if (prefStyles.length >= MAX_STYLES) { toast({ title: `Select up to ${MAX_STYLES} styles`, description: "Untick one first.", variant: "destructive" }); return; }
    setPreference(composePref([...prefStyles, name], prefNotes));
  };
  const [reportBusy, setReportBusy] = useState(false);
  const [reportUrl, setReportUrl] = useState("");
  // Package bought (decides how many name slots the report has) + order lookup
  const [pkg, setPkg] = useState<PackageChoice>({ tier: "perfect", extraNames: false });
  const [orders, setOrders] = useState<any[]>([]);
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderNote, setOrderNote] = useState("");
  const slots = nameSlots(pkg);
  // Case + status (saved in Supabase table swar_cases)
  const [tab, setTab] = useState("calculator");
  const [customerName, setCustomerName] = useState("");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [caseKey, setCaseKey] = useState("");
  const [caseStatus, setCaseStatusState] = useState<CaseStatus>("new");
  const [casesTick, setCasesTick] = useState(0);
  const [number, setNumber] = useState("");
  const [starts, setStarts] = useState("");
  const [loading, setLoading] = useState(false);
  const [names, setNames] = useState<NamesResponse | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [feedbackText, setFeedbackText] = useState("");      // "more modern, shorter..." for the AI
  const [replacing, setReplacing] = useState<string | null>(null);  // name currently being swapped for a new one
  const core = useMemo(() => coreNumbersFromDob(dob), [dob]);
  // Logic-engine profile: Mulank, Bhagyank, Kua, surname block and the combination table.
  const profile = useMemo(
    () => buildNameFinderProfile(dob, gender as Gender, surname, middle, middleNotFather),
    [dob, gender, surname, middle, middleNotFather],
  );
  const targetsKey = profile?.targets.join(",") ?? "";
  // Keep the number on a target the table allows (only when the targets change, never fights a manual choice).
  useEffect(() => {
    if (profile?.targets.length && !profile.targets.includes(Number(number))) setNumber(String(profile.targets[0]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetsKey]);
  const surnameText = profile?.surname?.text ?? surname.trim();
  const selectedRow = profile?.table?.find((r) => r.n === Number(number));
  /** First-name number picked with the 3 -> 1 / 5 -> 3 / 7 -> 5 buttons: Step 5 spellings are corrected to this number. */
  const targetNo = Number(number) || undefined;

  // ---- step 4: names the customer chose -> analysis ----
  const [chosenRaw, setChosenRaw] = useState("");
  // Final selection from the Step 4 table: which option each name goes into. One option can hold several names.
  const [finalPicks, setFinalPicks] = useState<Record<string, 1 | 2>>({});
  const [nickName, setNickName] = useState("");   // optional nick name the customer wants (goes to the final report)

  // ---- Nick name generator: exactly 3 nick names per name, Claude picks, code verifies the lucky number ----
  interface NickResult { name: string; nicknames: { name: string; total: number; number: number }[] }
  const [nickNames, setNickNames] = useState("");           // names to make nick names for (default: the Step 4 names)
  const [nickNums, setNickNums] = useState<number[]>([]);   // chosen lucky numbers (empty = all lucky numbers)
  const [nickFeedback, setNickFeedback] = useState("");
  const [nickResults, setNickResults] = useState<NickResult[]>([]);
  const [nickBusy, setNickBusy] = useState(false);
  const [nickNote, setNickNote] = useState("");
  const [nickCost, setNickCost] = useState(0);

  const generateNicknames = async () => {
    const list = parseNames(nickNames.trim() ? nickNames : chosenRaw);
    const numbers = nickNums.length ? nickNums : (profile?.luckyPool ?? []);
    if (!list.length) { toast({ title: "Enter the names first", description: "Add the customer's names in Step 4, or type them here.", variant: "destructive" }); return; }
    if (!numbers.length) { toast({ title: "No lucky number yet", description: "Enter the date of birth in Step 1 first.", variant: "destructive" }); return; }
    setNickBusy(true); setNickNote("");
    try {
      const { data: sess } = await supabase.auth.getSession();
      const resp = await fetch(`${API_BASE}/api/admin/generate-nicknames`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token ?? ""}` },
        body: JSON.stringify({
          names: list, numbers, feedback: nickFeedback.trim(),
          avoid: nickResults.flatMap((r) => r.nicknames.map((n) => n.name)),   // "Generate again" never repeats earlier nick names
        }),
      });
      const raw = await resp.text();
      let json: any = null;
      try { json = JSON.parse(raw); } catch { /* non-JSON reply (timeout page) */ }
      if (!json) throw new Error(resp.status === 504 ? "Server timed out. Please try again." : `Server error ${resp.status}: ${raw.slice(0, 120)}`);
      if (!resp.ok) throw new Error(json.error || "Request failed");
      setNickResults(json.results ?? []);
      setNickNote(json.note ?? "");
      setNickCost((c) => c + (json.stats?.costUsd ?? 0));
    } catch (e: any) {
      toast({ title: "Could not generate nick names", description: e?.message, variant: "destructive" });
    } finally { setNickBusy(false); }
  };

  const [analysis, setAnalysis] = useState<NameSummary[] | null>(null);
  const [correctionEdits, setCorrectionEdits] = useState<Record<string, string>>({}); // spelling typed by hand in Step 5

  const addPickedToChosen = () => {
    setChosenRaw(parseNames([chosenRaw, ...picked].join(",")).join(", "));
  };
  const runAnalysis = () => {
    const list = parseNames(chosenRaw);
    if (!dob) { toast({ title: "Enter date of birth in step 1", variant: "destructive" }); return; }
    if (!list.length) { toast({ title: "Enter the names the customer chose", variant: "destructive" }); return; }
    setAnalysis(list.map((n) => summariseName(dob, n, surnameText, targetNo, true)));
    setCorrectionEdits({});
    void autoStatus("confirmation_received");
  };
  // When another 3 -> 1 / 5 -> 3 / 7 -> 5 button is pressed in Step 3, Step 5 is worked out again for that number.
  // Spellings typed by hand belonged to the old number, so they are cleared.
  useEffect(() => {
    setAnalysis((prev) => (prev && dob ? prev.map((a) => summariseName(dob, a.name, surnameText, targetNo, true)) : prev));
    setCorrectionEdits({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [number]);
  /** Corrected spelling shown for a name: what the operator typed, else the automatic suggestion. Empty for names that are already "Yes". */
  const correctedOf = (r: NameSummary): string => (r.ok ? "" : (correctionEdits[r.name] ?? r.corrected?.name ?? "").trim());
  const numberOfName = (name: string) => { const t = chaldeanRawSum(name); return t ? { total: t, number: reduceToSingleDigit(t) } : null; };

  // ---- cases & status ----
  const packageLabel = `${pkg.tier === "blueprint" ? `Complete Blueprint ₹${PACKAGE_PRICE.blueprint}` : `Perfect Baby Name ₹${PACKAGE_PRICE.perfect}`}${pkg.extraNames ? " + extra names" : ""}`;
  const buildSnapshot = (over: Partial<CaseSnapshot> = {}): CaseSnapshot => ({
    dob, time, place, tz, phone, customerName, swarText, altText,
    gender, surname, middle, middleNotFather, preference, pkg, starts, number,
    names: names?.names ?? [], namesStats: names?.stats, picked: [...picked], chosenRaw, finalPicks, nickName,
    ...over,
  });
  const currentKey = () => `${phoneDigits(phone)}|${dob}`;

  /** Moves the case forward (never backwards) when the operator does the matching action. */
  const autoStatus = async (target: CaseStatus, over: Partial<CaseSnapshot> = {}) => {
    if (!dob) return;
    try {
      const row = await saveCase(supabase as any, {
        id: isSameCase(caseKey, phone, dob) ? caseId : null, orderId, snapshot: buildSnapshot(over), packageLabel, target, by: "auto",
      });
      setCaseId(row.id); setCaseKey(currentKey()); setCaseStatusState(row.status); setCasesTick((n) => n + 1);
    } catch (e: any) {
      toast({ title: "Case could not be saved", description: e?.message ?? "Has the swar_cases SQL migration been run?", variant: "destructive" });
    }
  };
  /** Operator picks any status by hand (forwards or backwards). */
  const setStatusManual = async (target: CaseStatus) => {
    if (!dob) { toast({ title: "Enter the birth details first", variant: "destructive" }); return; }
    try {
      const row = await saveCase(supabase as any, {
        id: isSameCase(caseKey, phone, dob) ? caseId : null, orderId, snapshot: buildSnapshot(), packageLabel, target, by: "manual",
      });
      setCaseId(row.id); setCaseKey(currentKey()); setCaseStatusState(row.status); setCasesTick((n) => n + 1);
    } catch (e: any) {
      toast({ title: "Could not change status", description: e?.message, variant: "destructive" });
    }
  };
  /**
   * Quiet auto-save: once a case exists, whatever is typed in the form (customer name, WhatsApp number, names, ...) is
   * written into it a second after the operator stops typing, so nothing is lost when the page is left and the case is
   * opened again. It only updates the open case: it never creates one and never moves the status.
   */
  const saveNow = async () => {
    if (!caseId || !dob || !isSameCase(caseKey, phone, dob)) return;
    try { await updateCaseData(supabase as any, caseId, buildSnapshot(), packageLabel); } catch { /* quiet: the next WhatsApp / status action reports a real problem */ }
  };
  const snapshotJson = JSON.stringify(buildSnapshot());
  useEffect(() => {
    if (!caseId || !dob) return;
    const t = setTimeout(() => { void saveNow(); }, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshotJson, caseId]);
  /** Opens a saved case with every step filled as it was left. */
  const openCase = (row: SwarCaseRow) => {
    const d = (row.data ?? {}) as Partial<CaseSnapshot>;
    setDob(d.dob ?? row.dob ?? ""); setTime(d.time ?? ""); setPlace(d.place ?? ""); setTz(d.tz ?? "5.5");
    setPhone(d.phone ?? row.phone ?? ""); setCustomerName(d.customerName ?? row.customer_name ?? "");
    try {
      const r = calculateSwar(d.dob ?? row.dob ?? "", d.time ?? "", Number(d.tz ?? "5.5"));
      setResult(r);
      setSwarText(d.swarText || r.entry.variants.join(", "));
      // A case made from an order has no swar yet (empty text), so fill the alternatives too; a case the operator
      // already worked on keeps whatever they left in the box.
      setAltText(d.swarText ? (d.altText ?? r.alternatives.join(", ")) : r.alternatives.join(", "));
    } catch { setResult(null); }
    setGender(d.gender ?? "boy"); setSurname(d.surname ?? ""); setMiddle(d.middle ?? ""); setMiddleNotFather(!!d.middleNotFather);
    setPreference(d.preference ?? ""); if (d.pkg) setPkg(d.pkg); setStarts(d.starts ?? ""); setNumber(d.number ?? "");
    setNames(d.names?.length ? { names: d.names, stats: d.namesStats ?? { rounds: 0, rejected: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, model: "" } } : null);
    setPicked(new Set(d.picked ?? [])); setChosenRaw(d.chosenRaw ?? ""); setFinalPicks(d.finalPicks ?? {}); setNickName(d.nickName ?? ""); setAnalysis(null); setCorrectionEdits({});
    setOrderId(row.order_id); setCaseId(row.id); setCaseKey(`${phoneDigits(d.phone ?? row.phone ?? "")}|${d.dob ?? row.dob ?? ""}`);
    setCaseStatusState(row.status); setTab("calculator");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const newCase = () => {
    setCaseId(null); setCaseKey(""); setCaseStatusState("new"); setOrderId(null); setOrderNote("");
    toast({ title: "New case", description: "The next send creates a separate case. Clear the form fields for the next customer." });
  };

  // After "Create and open report" (or "Open this report") the page moves to the report page. When the operator
  // comes back, the same case is opened again, so every step is filled as it was and the page lands on Step 6.
  useEffect(() => {
    let id: string | null = null;
    try { id = sessionStorage.getItem("swar_restore_case"); sessionStorage.removeItem("swar_restore_case"); } catch { /* ignore */ }
    if (!id) return;
    (async () => {
      const { data } = await (supabase as any).from("swar_cases").select("*").eq("id", id).maybeSingle();
      if (!data) return;
      openCase(data as SwarCaseRow);
      const d = (data.data ?? {}) as Partial<CaseSnapshot>;
      const list = parseNames(d.chosenRaw ?? "");
      if (d.dob && list.length) setAnalysis(list.map((n) => summariseName(d.dob as string, n, d.surname ?? "", Number(d.number) || undefined, true)));
      setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 500);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Fill the form + package from the customer's order (matched by the WhatsApp number). */
  const applyOrder = (o: any) => {
    const d = detectPackage(o);
    if (d.choice) setPkg(d.choice);
    const f = prefillFromOrder(o);
    if (f.dob) setDob(f.dob);
    if (f.time) setTime(f.time);
    if (f.place) setPlace(f.place);
    if (f.gender) setGender(f.gender);
    if (f.lastName) setSurname(f.lastName);
    if (f.middleName !== undefined) setMiddle(f.middleName);
    setMiddleNotFather(!!f.middleName && f.middleIsFather === false);
    setOrderId(o.id ? String(o.id) : null);
    if (f.customerName) setCustomerName(f.customerName);
    setOrderNote(`${d.note}${d.amount ? ` · ₹${d.amount}` : ""}${d.choice ? ` → ${nameSlots(d.choice)} names` : ""}`);
    toast({ title: "Order details loaded", description: "Check the details, then press Calculate in step 1." });
  };
  const findOrders = async () => {
    if (phone.replace(/\D/g, "").length < 10) { toast({ title: "Enter the customer's 10-digit WhatsApp number", variant: "destructive" }); return; }
    setOrderBusy(true);
    try {
      const { data, error } = await (supabase as any).from("orders").select("*").order("created_at", { ascending: false }).limit(400);
      if (error) throw error;
      const list = (data ?? []).filter((o: any) => orderMatchesPhone(o, phone));
      setOrders(list);
      if (!list.length) toast({ title: "No order found for this number", variant: "destructive" });
      else if (list.length === 1) applyOrder(list[0]);
    } catch (e: any) {
      toast({ title: "Could not fetch orders", description: e?.message, variant: "destructive" });
    } finally { setOrderBusy(false); }
  };

  const startList = () => starts.split(/[ ,]+/).map((x) => x.trim()).filter(Boolean);

  const callGenerate = async (list: string[], count: number, avoid: string[], feedback: string, exact = false): Promise<NamesResponse> => {
    const { data: sess } = await supabase.auth.getSession();
    const resp = await fetch(`${API_BASE}/api/admin/generate-names`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${sess.session?.access_token ?? ""}` },
      body: JSON.stringify({ gender, number: Number(number), starts: list, preference: preference.trim(), count, avoid, feedback, exact }),
    });
    const raw = await resp.text();
    let json: any = null;
    try { json = JSON.parse(raw); } catch { /* server returned non-JSON (e.g. timeout page) */ }
    if (!json) throw new Error(resp.status === 504 || /timeout/i.test(raw) ? "Server timed out. Please try again (add more starting alphabets)." : `Server error ${resp.status}: ${raw.slice(0, 120)}`);
    if (!resp.ok) throw new Error(json.error || "Request failed");
    return json as NamesResponse;
  };

  const mergeStats = (a: NamesResponse["stats"], b: NamesResponse["stats"]): NamesResponse["stats"] => ({
    rounds: a.rounds + b.rounds, rejected: a.rejected + b.rejected,
    inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens,
    costUsd: Number((a.costUsd + b.costUsd).toFixed(5)), model: b.model,
  });

  /**
   * fresh:   a brand new list (exactly as many names as the package has slots: 12 / 24 / 32).
   * replace: swap the TICKED names for new ones, one for one, and keep all the others.
   * The AI usage shown is the running total for this case, so every call adds to it.
   */
  const generate = async (mode: "fresh" | "replace" = "fresh") => {
    const list = startList();
    if (!number || !list.length) { toast({ title: "Choose a number and starting alphabets", variant: "destructive" }); return; }
    const feedback = feedbackText.trim();
    if (mode === "replace" && (!names || picked.size === 0)) { toast({ title: "Tick the names you want to replace first", variant: "destructive" }); return; }
    setLoading(true);
    try {
      if (mode === "fresh" || !names) {
        const before = names?.stats;
        setNames(null); setPicked(new Set());
        const json = await callGenerate(list, Math.max(12, slots), [], feedback);
        setNames({ ...json, stats: before ? mergeStats(before, json.stats) : json.stats });
      } else {
        const ticked = names.names.filter((n) => picked.has(n.name));
        const avoid = names.names.flatMap((n) => [n.name, n.base]); // never bring back anything already shown
        const json = await callGenerate(list, ticked.length, avoid, feedback, true);
        const shown = new Set(names.names.map((n) => n.name));
        const fresh = json.names.filter((n) => !shown.has(n.name));
        let next = 0;
        const swapped = names.names.map((n) => (picked.has(n.name) && next < fresh.length ? fresh[next++] : n));
        const left = ticked.slice(next).map((n) => n.name);   // ticked names that found no replacement
        setNames({ names: swapped, stats: mergeStats(names.stats, json.stats), note: next < ticked.length ? `Only ${next} of ${ticked.length} replacements were found for this number and these alphabets.` : undefined });
        setPicked(new Set(left));
      }
    } catch (e: any) {
      toast({ title: "Name generation failed", description: e?.message, variant: "destructive" });
    } finally { setLoading(false); }
  };

  /** Swap ONE name for a new one that fits the same number and alphabets. */
  const replaceOne = async (old: GeneratedName) => {
    if (!names) return;
    const list = startList();
    setReplacing(old.name);
    try {
      const avoid = names.names.flatMap((n) => [n.name, n.base]);
      const json = await callGenerate(list, 1, avoid, feedbackText.trim(), true);
      const nn = json.names[0];
      if (!nn) { toast({ title: "No other name fits", description: "Try adding more starting alphabets.", variant: "destructive" }); return; }
      setNames({ ...names, names: names.names.map((n) => (n.name === old.name ? nn : n)), stats: mergeStats(names.stats, json.stats) });
      setPicked((p) => { const x = new Set(p); x.delete(old.name); return x; });
    } catch (e: any) {
      toast({ title: "Could not replace the name", description: e?.message, variant: "destructive" });
    } finally { setReplacing(null); }
  };

  /** Full-name number (first name + surname block), or null when no surname was entered. */
  const fullNumber = (name: string): number | null => {
    if (!surnameText) return null;
    const total = chaldeanRawSum(`${name} ${surnameText}`);
    return reduceToSingleDigit(total);
  };
  /** "total → number" of the name together with the surname, e.g. "45 → 9"; "–" when no surname was entered. */
  const fullText = (name: string): string => {
    if (!surnameText || !name) return "–";
    const total = chaldeanRawSum(`${name} ${surnameText}`);
    return total ? `${total} → ${reduceToSingleDigit(total)}` : "–";
  };
  const capName = (n: string) => n.trim().split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  // Chaldean letter chart: 1 -> A I J Q Y ...
  const chaldeanChart = Object.entries(CHALDEAN).reduce<Record<number, string[]>>((acc, [l, v]) => { (acc[v] ||= []).push(l); return acc; }, {});

  /**
   * Builds the names report PDF, uploads it and returns its public link (also kept in reportUrl).
   * With download = true the PDF is saved on this computer as well. Returns null when it failed.
   */
  const makeReport = async (download: boolean): Promise<string | null> => {
    if (!names || !profile || !dob) { toast({ title: "Generate names first", variant: "destructive" }); return null; }
    setReportBusy(true);
    try {
      const chosen = names.names.slice(0, slots); // the report always carries all of its name slots
      // The names, and every detail used to judge them, come from Step 4 and this case. If "Check names" was not
      // pressed yet, the names typed in Step 4 are analysed now, so the page is never left empty by mistake.
      const source = analysis ?? (dob ? parseNames(chosenRaw).map((n) => summariseName(dob, n, surnameText, targetNo, true)) : []);
      const analysisRows: AnalysisRow[] = source.map((a) => ({
        name: capName(a.name),
        firstNo: a.error ? "-" : a.number,
        fullNo: fullNumber(a.name) ?? "-",
        suitability: a.error ? "-" : SUITABILITY[a.grade],
        corrected: correctedOf(a) ? capName(correctedOf(a)) : undefined,
      }));
      const bytes = await generateNameFinderReport({
        dob, time, place, gender: gender as Gender,
        middleName: middle.trim(), middleIsFather: !middleNotFather, lastName: surname.trim(),
        swar: swarText, firstAlphabets: starts, preference: preference.trim(),
        profile, package: pkg,
        names: chosen.map((n) => ({ name: n.name, meaning: n.meaning })),
        analysis: analysisRows,
      });
      const pdfBlob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
      // Upload to storage so the WhatsApp names message can carry a link to this PDF.
      const slug = surname.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "names";
      const path = `${slug}-${Math.random().toString(36).slice(2, 8)}.pdf`;
      const up = await supabase.storage.from("swar-name-reports").upload(path, pdfBlob, { contentType: "application/pdf", upsert: true });
      if (up.error) throw new Error(`Upload failed: ${up.error.message}. Create the public bucket "swar-name-reports" in Supabase (see the SQL file).`);
      const host = window.location.origin;
      const link = /localhost|127\.0\.0\.1/.test(host)
        ? supabase.storage.from("swar-name-reports").getPublicUrl(path).data.publicUrl
        : `${host}/sn/${path}`;
      setReportUrl(link);
      if (download) {
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Numerologically-Aligned-Baby-Names-${dob}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        void autoStatus("names_shared");
      }
      return link;
    } catch (e: any) {
      toast({ title: "Could not build the report", description: e?.message, variant: "destructive" });
      return null;
    } finally { setReportBusy(false); }
  };
  const downloadReport = () => { void makeReport(true); };

  const namesMessage = (link?: string) => (names ? buildNamesMessage(names.names.slice(0, slots), link ?? (reportUrl || undefined)) : "");

  /** The PDF link is created automatically (no need to press Download first), then the message is copied / sent. */
  const copyNamesWithLink = async () => {
    const link = reportUrl || (await makeReport(false));
    if (!link) return;
    await copy(namesMessage(link), "Names message");
  };
  const sendNamesWithLink = async () => {
    // Open the WhatsApp tab right now (while the click is still fresh) so the browser does not block it
    // after the PDF has been built; the finished message then loads into this same tab.
    if (waMode === "web") { try { window.open("about:blank", "ankshaastra_whatsapp"); } catch { /* ignore */ } }
    const link = reportUrl || (await makeReport(false));
    if (!link) return;
    sendWhatsApp(namesMessage(link));
    void autoStatus("names_shared");
  };

  // A new/changed names list makes the old PDF link wrong, so clear it until the report is generated again.
  useEffect(() => { setReportUrl(""); }, [names]);

  const meta = STATUS_META[caseStatus];
  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="calculator">Calculator</TabsTrigger>
        <TabsTrigger value="cases">Cases &amp; Status</TabsTrigger>
      </TabsList>

      <TabsContent value="cases" className="space-y-4">
        <SwarCasesPanel onOpen={openCase} refreshKey={casesTick} />
      </TabsContent>

      {/* forceMount keeps the Swar image canvas alive while the other tab is open */}
      <TabsContent value="calculator" forceMount className="space-y-6 data-[state=inactive]:hidden">
      <div className="flex flex-wrap items-center gap-3 rounded-md border bg-card p-3">
        <span className="text-sm text-muted-foreground">Case status</span>
        <Badge variant="outline" className={`${meta.badge} whitespace-nowrap`}>{meta.label}</Badge>
        <Select value={caseStatus} onValueChange={(v) => setStatusManual(v as CaseStatus)}>
          <SelectTrigger className="h-8 w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            {STATUS_ORDER.map((st) => (
              <SelectItem key={st} value={st}><span className="flex items-center gap-2"><span className={`inline-block h-2 w-2 rounded-full ${STATUS_META[st].dot}`} />{STATUS_META[st].label}</span></SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={newCase}>New case</Button>
        <span className="text-xs text-muted-foreground">Moves forward automatically when you send WhatsApp or download the report. Change it by hand if needed.</span>
      </div>
      <AdminPage title="Step 1 · Swar Calculator" description="Enter birth details → Nakshatra, Pada, Swar and the customer image/message are ready.">
        <div className="grid gap-4 md:grid-cols-5">
          <div><Label>Date of birth</Label><Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></div>
          <div><Label>Time of birth</Label><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
          <div><Label>Place</Label><PlacePicker value={place} onChange={setPlace} placeholder="" onPick={(p) => { if (p.timezone) setTz(offsetHours(p.timezone, dob)); }} /></div>
          <div>
            <Label>Time zone</Label>
            <Select value={tz} onValueChange={setTz}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="5.5">India (IST, UTC+5:30)</SelectItem>
                <SelectItem value="0">UK (UTC+0)</SelectItem>
                <SelectItem value="4">UAE (UTC+4)</SelectItem>
                <SelectItem value="-5">US East (UTC-5)</SelectItem>
                <SelectItem value="-8">US West (UTC-8)</SelectItem>
                {!["5.5", "0", "4", "-5", "-8"].includes(tz) && <SelectItem value={tz}>{`UTC${Number(tz) >= 0 ? "+" : ""}${tz}`}</SelectItem>}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col justify-end gap-2">
            <Button onClick={calculateAndSend} className="w-full"><MessageCircle className="w-4 h-4 mr-2" />Calculate &amp; send</Button>
            <Button onClick={compute} variant="outline" className="w-full"><Sparkles className="w-4 h-4 mr-2" />Calculate only</Button>
          </div>
        </div>

        {result && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{result.entry.nakshatra}</Badge><Badge variant="secondary">Pada {result.entry.pada}</Badge>
                <Badge variant="outline">Drik Swar: {result.entry.drik}</Badge>
                <span className="text-xs text-muted-foreground">Moon {result.longitude.toFixed(2)}°</span>
              </div>
              {result.nearBoundary && (
                <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                  <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />
                  Moon is very close to a Pada boundary ({result.edgeDistance.toFixed(3)}°). Please double-check this one on Drik Panchang.
                </div>
              )}
              {!result.entry.confirmed && (
                <div className="flex gap-2 rounded-md border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900">
                  <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />
                  The extra spellings for this Swar are auto-generated, not yet verified. Edit below if needed.
                </div>
              )}
              <div><Label>Swar (editable)</Label><Input value={swarText} onChange={(e) => setSwarText(e.target.value)} /></div>
              <div><Label>Numerology alternatives (editable)</Label><Input value={altText} onChange={(e) => setAltText(e.target.value)} /></div>
              <div><Label>Customer name (optional)</Label><Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} /></div>
              <div><Label>Customer WhatsApp number (optional)</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" onClick={findOrders} disabled={orderBusy}>
                  {orderBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}Fetch order details
                </Button>
                {orders.length > 1 && (
                  <Select onValueChange={(id) => { const o = orders.find((x) => x.id === id); if (o) applyOrder(o); }}>
                    <SelectTrigger className="w-72"><SelectValue placeholder={`${orders.length} orders found, pick one`} /></SelectTrigger>
                    <SelectContent>
                      {orders.map((o) => <SelectItem key={o.id} value={o.id}>{`${o.service_title} · ₹${o.total_amount} · ${new Date(o.created_at).toLocaleDateString()}`}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
                {orderNote && <span className="text-xs text-muted-foreground">{orderNote}</span>}
              </div>

              <div className="rounded-md border p-3 text-sm whitespace-pre-wrap bg-muted/40">{caption.split(/(\*[^*\n]+\*)/).map((part, k) => (/^\*[^*\n]+\*$/.test(part) ? <b key={k}>{part.slice(1, -1)}</b> : part))}</div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => copy(caption, "Message")}><Copy className="w-4 h-4 mr-2" />Copy message</Button>
                <Button onClick={sendOnWhatsApp}><MessageCircle className="w-4 h-4 mr-2" />Send on WhatsApp (image + message)</Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Open WhatsApp in:</span>
                <Button size="sm" variant={waMode === "web" ? "default" : "outline"} onClick={() => changeWaMode("web")}>Browser (WhatsApp Web)</Button>
                <Button size="sm" variant={waMode === "app" ? "default" : "outline"} onClick={() => changeWaMode("app")}>Desktop app (no QR scan)</Button>
              </div>
              <p className="text-xs text-muted-foreground">The image is copied automatically. After WhatsApp opens, click the message box, press Ctrl+V (image preview opens), then Send. WhatsApp links cannot attach pictures by themselves. If WhatsApp Web keeps asking for the QR code, pick “Desktop app”: it stays logged in.</p>
            </div>

            <div className="space-y-3">
              <canvas ref={canvasRef} className="w-full max-w-[520px] rounded-lg border shadow-sm" />
              <div className="flex gap-2">
                <Button variant="outline" onClick={downloadPng}><Download className="w-4 h-4 mr-2" />Download image</Button>
                <Button variant="outline" onClick={copyImage}><ImageIcon className="w-4 h-4 mr-2" />Copy image</Button>
              </div>
              {!bg && <p className="text-xs text-muted-foreground">Using the built-in background. Put the art-only background (no text) at <code>public/swar-bg.jpg</code> to use it automatically.</p>}
            </div>
          </div>
        )}
      </AdminPage>

      <AdminPage title="Step 2 · Customer’s chosen alphabets" description="Customer replied with the alphabets they like (e.g. V, N, M, G, B). Type them here.">
        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <div><Label>Starting alphabets / Swar</Label><Input value={starts} onChange={(e) => setStarts(e.target.value)} /></div>
          <div className="flex items-end">
            <Button variant="outline" disabled={!swarText} onClick={() => setStarts(swarText)}>Use Swar from step 1</Button>
          </div>
        </div>
      </AdminPage>

      <AdminPage title="Step 3 · Name Generator" description="Surname + first-name number + alphabets → verified names (every total is re-checked by code).">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <Label>Gender</Label>
            <Select value={gender} onValueChange={setGender}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="boy">Boy</SelectItem><SelectItem value="girl">Girl</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label>Middle name (optional)</Label><Input value={middle} onChange={(e) => setMiddle(e.target.value)} /></div>
          <div><Label>Surname (last name)</Label><Input value={surname} onChange={(e) => setSurname(e.target.value)} /></div>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input type="checkbox" className="mb-1" checked={!middleNotFather} onChange={(e) => setMiddleNotFather(!e.target.checked)} disabled={!middle.trim()} />
            <span>Is middle name father’s name? <b>{middle.trim() ? (middleNotFather ? "No" : "Yes") : ""}</b></span>
          </label>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <div>
            <Label>Package bought</Label>
            <Select value={pkg.tier} onValueChange={(v) => setPkg({ ...pkg, tier: v as PackageTier })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="perfect">{`Perfect Baby Name (₹${PACKAGE_PRICE.perfect})`}</SelectItem>
                <SelectItem value="blueprint">{`Complete Blueprint (₹${PACKAGE_PRICE.blueprint})`}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input type="checkbox" className="mb-1" checked={pkg.extraNames} onChange={(e) => setPkg({ ...pkg, extraNames: e.target.checked })} />
            <span>“10+ extra names” add-on bought</span>
          </label>
          <div className="flex items-end pb-2 text-sm text-muted-foreground md:col-span-2">
            Report has <b className="mx-1">{slots}</b> name slots ({slots <= 12 ? "page 9" : slots <= 24 ? "pages 9-10" : "pages 9-11"}).
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <div><Label>First alphabet(s)</Label><Input value={starts} onChange={(e) => setStarts(e.target.value)} /></div>
          <div>
            <Label>First-name Chaldean number</Label>
            <Select value={number} onValueChange={setNumber}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{[1,2,3,4,5,6,7,8,9].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Name preference (optional)</Label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" className="w-full justify-between font-normal">
                  <span className="truncate">{prefStyles.length ? prefStyles.join(", ") : "Select name style (up to 2)"}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {NAME_STYLES.map((o) => (
                  <DropdownMenuCheckboxItem key={o} checked={prefStyles.includes(o)} onSelect={(e) => e.preventDefault()} onCheckedChange={() => toggleStyle(o)}>{o}</DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Input className="mt-2" value={prefNotes} onChange={(e) => setPreference(composePref(prefStyles, e.target.value))} placeholder="Parents' notes, e.g. Bengali touch" />
          </div>
          <div className="flex items-end">
            <Button onClick={() => generate("fresh")} disabled={loading} className="w-full">
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}Generate names
            </Button>
          </div>
        </div>

        {profile ? (
          <div className="mt-4 space-y-3 text-sm">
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
                    <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0" />Number {selectedRow.n} is crossed: {selectedRow.reason}.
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
                Enter the surname to see which first-name numbers work (first name + surname must stay Friendly). Until then the lucky numbers are used:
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
          <p className="mt-3 text-xs text-muted-foreground">Enter the date of birth in step 1 to see Mulank, Bhagyank, Kua and the suggested numbers.</p>
        )}

        {names && (
          <div className="mt-6 space-y-3">
            {names.names.length === 0 && <p className="text-sm text-muted-foreground">No name passed the number and spelling checks. Try again or relax the alphabets.</p>}
            <div className="grid gap-2 md:grid-cols-2">
              {names.names.map((n, i) => (
                <label key={n.name} className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
                  <input type="checkbox" className="mt-1" checked={picked.has(n.name)}
                    onChange={() => setPicked((p) => { const x = new Set(p); x.has(n.name) ? x.delete(n.name) : x.add(n.name); return x; })} />
                  <div className="flex-1">
                    <div className="font-medium">{i + 1}. {n.name} <span className="text-xs text-muted-foreground">({n.total} → {n.number}){fullNumber(n.name) !== null ? ` · with surname → ${fullNumber(n.name)}` : ""}</span></div>
                    <div className="text-sm text-muted-foreground">{n.meaning}</div>
                  </div>
                  <button type="button" title="Replace this name with another" disabled={loading || replacing !== null}
                    className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-40"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); void replaceOne(n); }}>
                    {replacing === n.name ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  </button>
                </label>
              ))}
            </div>
            {names.note && <p className="text-sm text-amber-700">{names.note}</p>}
            <div className="space-y-2 rounded-md border bg-muted/40 p-3">
              <Label>Not happy with these names? Tell Claude what to change</Label>
              <Input value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={loading || picked.size === 0} onClick={() => generate("replace")}>
                  {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                  Replace ticked names{picked.size ? ` (${picked.size})` : ""}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Tick the names you do not like and press "Replace ticked names": only those are swapped, the rest stay. The ↻ icon on a name replaces just that one.</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Total AI usage for this case: {names.stats.rounds} AI round(s), {names.stats.rejected} names dropped by the checks · {names.stats.inputTokens + names.stats.outputTokens} tokens · about ${names.stats.costUsd.toFixed(4)} (₹{(names.stats.costUsd * 90).toFixed(2)}){names.stats.model ? ` · ${names.stats.model}` : ""}
            </p>
            {names.names.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={reportBusy} onClick={copyNamesWithLink}><Copy className="w-4 h-4 mr-2" />Copy names message</Button>
                <Button disabled={reportBusy} onClick={sendNamesWithLink}>{reportBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <MessageCircle className="w-4 h-4 mr-2" />}Open in WhatsApp</Button>
                {picked.size > 0 && <Button variant="outline" onClick={addPickedToChosen}>Add {picked.size} ticked to step 4</Button>}
                <Button variant="outline" onClick={downloadReport} disabled={reportBusy}>
                  {reportBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}Download report PDF
                </Button>
              </div>
            )}
          </div>
        )}
      </AdminPage>

      <AdminPage title="Step 4 · Customer’s chosen names and analysis" description="Customer replied with their top names (even ones that were not in your list). Enter them and check every name against the DOB. The analysis below fills the “Analysis of name options” page of the report and is not sent to the customer.">
        <div className="grid gap-4 md:grid-cols-[1fr_200px_auto]">
          <div><Label>Names (comma or new line)</Label><Textarea rows={3} value={chosenRaw} onChange={(e) => setChosenRaw(e.target.value)} /></div>
          <div><Label>Surname (optional)</Label><Input value={surname} onChange={(e) => setSurname(e.target.value)} /></div>
          <div className="flex items-end"><Button onClick={runAnalysis}><Sparkles className="w-4 h-4 mr-2" />Check names</Button></div>
        </div>

        <div className="mt-4 rounded-md border p-3">
          <div className="mb-2 text-sm font-medium">Chaldean name number chart</div>
          <div className="flex flex-wrap gap-2 text-sm">
            {Object.entries(chaldeanChart).map(([v, letters]) => (
              <div key={v} className="rounded-md border px-3 py-1"><b className="mr-2">{v}</b>{letters.join(" ")}</div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Add the numbers of all the letters, then reduce to a single digit (there is no 9 in the chart).</p>
        </div>

        <div className="mt-6">
        {!analysis ? (
          <p className="text-sm text-muted-foreground">Enter the customer’s names above and press “Check names”.</p>
        ) : (
          <div className="space-y-2">
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="p-2">Name</th><th className="p-2">Total → No.</th><th className="p-2">With surname → No.</th><th className="p-2">Suitability</th>
                    <th className="p-2">Corrected spelling</th><th className="p-2">Corrected total → No.</th><th className="p-2">Corrected with surname → No.</th><th className="p-2">Select</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.map((r) => {
                    const corrected = correctedOf(r);
                    const cn = corrected ? numberOfName(corrected) : null;
                    return (
                      <tr key={r.name} className="border-t">
                        <td className="p-2 font-medium">{capName(r.name)}</td>
                        {r.error ? <td className="p-2 text-destructive" colSpan={7}>{r.error}</td> : (
                          <>
                            <td className="p-2">{r.total} → {r.number}</td>
                            <td className="p-2">{fullText(r.name)}</td>
                            <td className={`p-2 font-medium ${r.grade === "good" ? "text-green-700" : r.grade === "ok" ? "text-amber-700" : "text-red-700"}`}>{SUITABILITY[r.grade]}</td>
                            <td className="p-2">
                              {r.ok ? "–" : (
                                <Input
                                  className="h-8 w-44" value={correctionEdits[r.name] ?? r.corrected?.name ?? ""} placeholder={targetNo ? (r.number === targetNo ? `already ${targetNo}, no better spelling found` : `no spelling gives ${targetNo}`) : "no correction found"}
                                  onChange={(e) => setCorrectionEdits((m) => ({ ...m, [r.name]: e.target.value }))}
                                />
                              )}
                            </td>
                            <td className="p-2">{cn ? `${cn.total} → ${cn.number}` : "–"}</td>
                            <td className="p-2">{corrected ? fullText(corrected) : "–"}</td>
                            <td className="p-2">
                              <div className="flex gap-1 whitespace-nowrap">
                                {([1, 2] as const).map((o) => (
                                  <Button key={o} type="button" size="sm" variant={finalPicks[r.name] === o ? "default" : "outline"}
                                    onClick={() => setFinalPicks((cur) => { const next = { ...cur }; if (next[r.name] === o) delete next[r.name]; else next[r.name] = o; return next; })}>
                                    Option {o}
                                  </Button>
                                ))}
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              A corrected spelling is offered for every name that is not “Yes”. It only repeats letters the name already has (one or two letters
              doubled). {targetNo ? <>Only names on first-name number <b>{targetNo}</b> can be “Yes”, and the correction is aimed at it{selectedRow ? <> (→ full {selectedRow.total})</> : null}, the combination selected in Step 3; press another combination there and this table changes. </> : null}
              You can type your own spelling in the box; the report uses what is shown here.
              Press “Option 1” or “Option 2” to choose the final names. Several names in one option are separated by “ / ”.
            </p>
          </div>
        )}
        </div>
      </AdminPage>

      <AdminPage title="Step 5 · Nick name generator" description="3 nick names for every name, on the lucky numbers. The nick name you pick goes to the final report.">
        <div className="mb-4 max-w-sm"><Label>Nick name for the report (optional)</Label><Input value={nickName} onChange={(e) => setNickName(e.target.value)} /></div>
        <div className="space-y-3 rounded-md border p-4">
          <div className="font-medium">Nick name generator</div>
          <p className="text-xs text-muted-foreground">3 nick names for every name. Claude suggests them; the code re-checks that each one adds up (Chaldean) to one of the selected lucky numbers.</p>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2"><Label>Names (comma separated)</Label><Input value={nickNames} onChange={(e) => setNickNames(e.target.value)} placeholder={parseNames(chosenRaw).join(", ") || "e.g. Shanvi, Veedant"} /></div>
            <div><Label>Change wanted (optional)</Label><Input value={nickFeedback} onChange={(e) => setNickFeedback(e.target.value)} placeholder="e.g. shorter, ending with u" /></div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Lucky numbers:</span>
            {(profile?.luckyPool ?? []).length ? (profile?.luckyPool ?? []).map((n) => {
              const on = nickNums.length === 0 || nickNums.includes(n);
              return (
                <Button key={n} type="button" size="sm" variant={on ? "default" : "outline"}
                  onClick={() => setNickNums((cur) => {
                    const base = cur.length ? cur : (profile?.luckyPool ?? []);
                    const next = base.includes(n) ? base.filter((x) => x !== n) : [...base, n];
                    return next.length === (profile?.luckyPool ?? []).length ? [] : next;
                  })}>{n}</Button>
              );
            }) : <span className="text-xs text-muted-foreground">Enter the date of birth in Step 1 to see them.</span>}
            <Button onClick={generateNicknames} disabled={nickBusy} className="ml-auto">
              {nickBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}{nickResults.length ? "Generate again" : "Generate nick names"}
            </Button>
          </div>
          {nickResults.length > 0 && (
            <div className="space-y-3">
              {nickResults.map((r) => (
                <div key={r.name} className="rounded-md border p-3">
                  <div className="mb-2 text-sm font-medium">{r.name}</div>
                  <div className="grid gap-2 md:grid-cols-3">
                    {r.nicknames.map((n) => (
                      <div key={n.name} className="flex items-center justify-between gap-2 rounded-md border p-2">
                        <div className="font-medium">{n.name} <span className="text-xs text-muted-foreground">({n.total} → {n.number})</span></div>
                        <Button size="sm" variant={nickName === n.name ? "default" : "outline"} onClick={() => setNickName(n.name)}>{nickName === n.name ? "Selected" : "Use"}</Button>
                      </div>
                    ))}
                    {r.nicknames.length === 0 && <span className="text-xs text-muted-foreground">No verified nick name found. Press Generate again.</span>}
                  </div>
                </div>
              ))}
              <span className="text-xs text-muted-foreground">AI cost for nick names: about ${nickCost.toFixed(4)} (₹{(nickCost * 90).toFixed(2)})</span>
            </div>
          )}
          {nickNote && <p className="text-xs text-amber-700">{nickNote}</p>}
        </div>
      </AdminPage>

      <AdminPage title="Step 6 · Final report" description="When the customer confirms the final name(s), create the Perfect / Complete report from here. Sending its link marks the case Final Report Shared.">
        <SwarFinalReport
          key={`${caseId ?? "none"}|${orderId ?? ""}`}
          caseId={caseId} orderId={orderId} tier={pkg.tier}
          dob={dob} phone={phone} gender={gender}
          surname={surname} middle={middle} middleNotFather={middleNotFather}
          chosenNames={(() => {
            const finalSpelling = (n: string) => { const row = analysis?.find((a) => a.name === n); return capName((row ? correctedOf(row) : "") || n); };
            const all = parseNames(chosenRaw);
            const options = ([1, 2] as const).map((o) => all.filter((n) => finalPicks[n] === o).map(finalSpelling).join(" / ")).filter(Boolean);
            return options.length ? options : all.map(finalSpelling);
          })()}
          nickName={nickName}
          sendWhatsApp={sendWhatsApp}
          onSent={() => { void autoStatus("report_shared"); }}
          onBeforeLeave={saveNow}
        />
      </AdminPage>
      </TabsContent>
    </Tabs>
  );
}
