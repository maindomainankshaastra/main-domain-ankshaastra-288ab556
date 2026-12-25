// import { useEffect, useMemo, useState } from "react";
// import { CalendarCheck, Copy, FileDown, Loader2, MessageCircle, TriangleAlert, ExternalLink } from "lucide-react";
// import { AdminPage } from "@/components/admin/AdminPage";
// import { PlacePicker } from "@/components/admin/PlacePicker";
// import { Badge } from "@/components/ui/badge";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
// import { useToast } from "@/hooks/use-toast";
// import { goodReasons } from "@/lib/c-section/insights.ts";
// import { analyzeCSection, GRADE_LABEL, type CSectionResult, type DayResult } from "@/lib/c-section/index.ts";
// import { avoidLines, summaryText, whatsappMessage } from "@/lib/c-section/format.ts";
// import { fmtDate, fmtRange, fmtTime } from "@/lib/c-section/time.ts";
// import { legacyDatabase as supabase } from "@/lib/legacy-database-client";
// import { openWhatsApp } from "@/lib/swar/swarMessage";
// import { CalendarView, CSectionExtras } from "@/components/admin/c-section/CSectionVisuals";
// import { generateCSectionReportInBrowser } from "@/lib/c-section/report/browser";
// import { firstName } from "@/lib/c-section/report/pages";
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { CSectionCasesPanel } from "@/components/admin/CSectionCasesPanel";
// import { saveCsCase, type CsCaseRow, type CsStatus } from "@/lib/c-section/cases";

// const gradeClass: Record<number, string> = {
//   4: "bg-emerald-100 text-emerald-800 border-emerald-300",
//   3: "bg-green-50 text-green-800 border-green-300",
//   2: "bg-amber-50 text-amber-800 border-amber-300",
//   1: "bg-red-50 text-red-800 border-red-300",
// };

// interface Place { name: string; lat: number; lon: number; tz: string }

// function DayCard({ d, tz }: { d: DayResult; tz: string }) {
//   const avoid = avoidLines(d, tz);
//   return (
//     <div className="rounded-lg border bg-card p-4 space-y-3">
//       <div className="flex flex-wrap items-center gap-2">
//         <Badge variant="outline" className="text-sm">Priority {d.rank}</Badge>
//         <h3 className="font-display text-lg">{fmtDate(d.date)} <span className="text-muted-foreground">({d.weekday})</span></h3>
//         <Badge variant="outline" className={gradeClass[d.grade]}>{GRADE_LABEL[d.grade]}</Badge>
//         {d.relaxed && <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300">Has cautions</Badge>}
//         {d.notes.length > 0 && <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300">Panchak (caution only)</Badge>}
//       </div>
//       <p className="text-sm text-muted-foreground">
//         Mulank {d.numerology.mulank} | Bhagyank {d.numerology.bhagyank} | Luck {d.numerology.luckPct}% ({d.numerology.classification})
//         {d.sunrise && d.sunset && <> | Sunrise {fmtTime(d.sunrise, tz)}, Sunset {fmtTime(d.sunset, tz)}</>}
//       </p>
//       <ul className="ml-4 list-disc text-sm">
//         {goodReasons(d, tz).map((r) => {
//           const cut = r.indexOf(": ");
//           return <li key={r}>{cut < 0 ? r : <><span className="font-semibold">{r.slice(0, cut + 1)}</span>{r.slice(cut + 1)}</>}</li>;
//         })}
//       </ul>
//       {d.changes.length > 0 && (
//         <p className="text-xs text-muted-foreground">
//           Changes: {d.changes.map((c) => `${fmtTime(c.at, tz)} ${c.what}`).join("; ")}
//         </p>
//       )}
//       <div className="grid gap-4 md:grid-cols-2">
//         <details className="self-start rounded-md border p-2">
//           <summary className="cursor-pointer text-sm font-medium text-emerald-700">
//             {d.relaxed ? "Shubh time (has cautions, see each line)" : "Shubh time (clear of every avoid time)"} ({d.windows.length})
//           </summary>
//           {d.windows.length === 0 ? (
//             <p className="text-sm text-red-700">{d.noWindowReason}</p>
//           ) : (
//             <ul className="space-y-1 text-sm">
//               {d.windows.map((w, i) => {
//                 const best = d.recommended.includes(w);
//                 return (
//                   <li key={i} className={best ? "font-medium" : ""}>
//                     {fmtRange(w.start, w.end, tz)}
//                     <span className="text-muted-foreground"> | {GRADE_LABEL[w.grade]} | {w.lagna} lagna | {w.nakshatra}</span>
//                     {w.tags.map((t) => <Badge key={t} variant="secondary" className="ml-1">{t}</Badge>)}
//                     {best && <Badge className="ml-1">Best</Badge>}
//                     {w.cautions.length > 0 && <span className="block text-xs text-amber-700">Caution: {w.cautions.join(", ")}</span>}
//                   </li>
//                 );
//               })}
//             </ul>
//           )}
//         </details>
//         <details className="self-start rounded-md border p-2">
//           <summary className="cursor-pointer text-sm font-medium text-red-700">Time to avoid, 8 AM to 6 PM ({avoid.length})</summary>
//           {avoid.length === 0 ? <p className="text-sm text-muted-foreground">Nothing to avoid between 8 AM and 6 PM.</p> : (
//             <ul className="space-y-1 text-sm">{avoid.map((l, i) => <li key={i}>{l}</li>)}</ul>
//           )}
//         </details>
//       </div>
//     </div>
//   );
// }

// const DRAFT_KEY = "c-section-calculator-draft";
// function loadDraft(): Record<string, any> {
//   try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}") || {}; } catch { return {}; }
// }

// const BUCKET = "c-section-reports";
// const TABLE = "c_section_reports";

// function shortPdfUrl(path: string): string {
//   const host = window.location.origin;
//   if (/localhost|127\.0\.0\.1/.test(host)) return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
//   return `${host}/cs/${path}`;
// }

// export default function CSectionCalculatorModule() {
//   const { toast } = useToast();
//   const draft = useMemo(loadDraft, []);
//   const [mother, setMother] = useState(draft.mother ?? "");
//   const [father, setFather] = useState(draft.father ?? "");
//   const [motherDob, setMotherDob] = useState(draft.motherDob ?? "");
//   const [fatherDob, setFatherDob] = useState(draft.fatherDob ?? "");
//   const [hospital, setHospital] = useState(draft.hospital ?? "");
//   const [pdfBusy, setPdfBusy] = useState(false);
//   const [phone, setPhone] = useState(draft.phone ?? "");
//   const [waBusy, setWaBusy] = useState(false);
//   const [viewBusy, setViewBusy] = useState(false);
//   const [viewReady, setViewReady] = useState<{ result: CSectionResult; url: string } | null>(null);
//   /** Report is uploaded; the next click opens WhatsApp. */
//   const [waReady, setWaReady] = useState<{ result: CSectionResult; phone: string; url: string } | null>(null);
//   const [start, setStart] = useState(draft.start ?? "");
//   const [end, setEnd] = useState(draft.end ?? "");
//   const [placeText, setPlaceText] = useState(draft.placeText ?? "");
//   const [place, setPlace] = useState<Place | null>(draft.place ?? null);
//   const [gandMool, setGandMool] = useState<"nakshatra" | "gandanta-only">(draft.gandMool ?? "nakshatra");
//   const [busy, setBusy] = useState(false);
//   const [error, setError] = useState("");
//   const [result, setResult] = useState<CSectionResult | null>(null);

//   const [tab, setTab] = useState("calculator");
//   const [caseId, setCaseId] = useState<string | null>(draft.caseId ?? null);
//   const [casesTick, setCasesTick] = useState(0);

//   // keep the form across page refreshes (this browser only)
//   useEffect(() => {
//     try {
//       localStorage.setItem(DRAFT_KEY, JSON.stringify({ mother, father, motherDob, fatherDob, hospital, phone, start, end, placeText, place, gandMool, caseId }));
//     } catch { /* storage not available: form simply won't be remembered */ }
//   }, [mother, father, motherDob, fatherDob, hospital, phone, start, end, placeText, place, gandMool, caseId]);

//   /** Saves the form to its case (creating one for walk-in customers) and moves the status forward. */
//   const persist = async (status: CsStatus, extra: Record<string, unknown> = {}) => {
//     try {
//       const row = await saveCsCase(supabase, caseId, { mother, father, motherDob, fatherDob, hospital, phone, start, end, placeText, place, gandMool, ...extra }, status);
//       setCaseId(row.id);
//       setCasesTick((n) => n + 1);
//     } catch (e: any) {
//       toast({ title: "Case not saved", description: e?.message, variant: "destructive" });
//     }
//   };

//   const openCase = (row: CsCaseRow) => {
//     const d = row.data ?? {};
//     setCaseId(row.id);
//     setMother(d.mother ?? ""); setFather(d.father ?? ""); setMotherDob(d.motherDob ?? ""); setFatherDob(d.fatherDob ?? "");
//     setHospital(d.hospital ?? ""); setPhone(d.phone ?? row.phone ?? ""); setStart(d.start ?? ""); setEnd(d.end ?? "");
//     setPlaceText(d.placeText ?? ""); setPlace(d.place ?? null);
//     setGandMool(d.gandMool ?? "nakshatra"); setResult(null); setError("");
//     setTab("calculator");
//   };

//   const clearForm = () => {
//     try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
//     setMother(""); setFather(""); setMotherDob(""); setFatherDob(""); setHospital(""); setPhone("");
//     setStart(""); setEnd(""); setPlaceText(""); setPlace(null);
//     setGandMool("nakshatra"); setResult(null); setError(""); setCaseId(null);
//   };

//   // a changed name or number needs a fresh report
//   useEffect(() => { setWaReady(null); setViewReady(null); }, [mother, father, motherDob, fatherDob, hospital, phone]);

//   const tz = result?.input.location.tz ?? "Asia/Kolkata";
//   const text = useMemo(() => (result ? summaryText(result, { mother, father }) : ""), [result, mother, father]);

//   const calculate = () => {
//     setError("");
//     if (!start || !end) return setError("Enter the doctor's delivery window (start and end date).");
//     if (!place) return setError("Pick the hospital's city from the suggestions so latitude, longitude and time zone are known.");
//     setBusy(true);
//     // let the spinner paint before the (CPU-heavy) calculation
//     setTimeout(() => {
//       try {
//         setResult(analyzeCSection({
//           windowStart: start, windowEnd: end,
//           location: { lat: place.lat, lon: place.lon, tz: place.tz, name: place.name },
//           gandMoolMode: gandMool,
//         }));
//         void persist("dates_calculated");
//       } catch (e) {
//         setResult(null);
//         setError(e instanceof Error ? e.message : "Could not calculate");
//       } finally { setBusy(false); }
//     }, 30);
//   };

//   const copy = async () => {
//     try { await navigator.clipboard.writeText(text); toast({ title: "Copied", description: "Summary copied for WhatsApp / email." }); }
//     catch { toast({ title: "Could not copy", variant: "destructive" }); }
//   };

//   const buildPdf = async () => {
//     if (!result) throw new Error("Calculate the dates first");
//     if (!result.top.length) throw new Error("No date in this window has a clean shubh time. Ask the doctor for a wider window.");
//     if (!mother.trim() || !father.trim()) throw new Error("Enter both parents' names first");
//     if (!motherDob || !fatherDob) throw new Error("Enter both parents' dates of birth first");
//     return generateCSectionReportInBrowser({
//       motherName: mother.trim(), fatherName: father.trim(), motherDob, fatherDob,
//       hospitalName: hospital.trim(), city: place?.name ?? "", result,
//     });
//   };

//   /** Upload the PDF to storage and save a history row. Returns the short public link. */
//   const saveReport = async (bytes: Uint8Array, sentAt: string | null): Promise<string> => {
//     const slug = firstName(mother).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "report";
//     const path = `${slug}-${Math.random().toString(36).slice(2, 8)}.pdf`;
//     const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
//     const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "application/pdf", upsert: true });
//     if (up.error) throw new Error(`Upload failed: ${up.error.message}. Create the public bucket "${BUCKET}" in Supabase (see the SQL file).`);
//     const pdfUrl = shortPdfUrl(path);
//     if (result) {
//       const tops = result.top.slice(0, 3).map((d) => `${d.rank}. ${fmtDate(d.date)} (${d.weekday.slice(0, 3)})`).join("\n");
//       const ins = await supabase.from(TABLE).insert({
//         mother_name: mother.trim(), father_name: father.trim(), phone: phone.replace(/\D/g, "") || null,
//         hospital: hospital.trim() || null, city: place?.name ?? null,
//         window_start: result.input.windowStart, window_end: result.input.windowEnd,
//         top_dates: tops, pdf_path: path, pdf_url: pdfUrl, whatsapp_sent_at: sentAt,
//       });
//       if (ins.error) toast({ title: "Report not added to history", description: `${ins.error.message}. Run the c_section_reports SQL in Supabase.`, variant: "destructive" });
//     }
//     await persist(sentAt ? "report_shared" : "report_created", { pdfUrl });
//     return pdfUrl;
//   };

//   const sendWhatsApp = async () => {
//     if (!result) return;
//     const digits = phone.replace(/\D/g, "");
//     if (digits.length < 10) { toast({ title: "Enter the customer's WhatsApp number", variant: "destructive" }); return; }
//     const full = digits.length === 10 ? `91${digits}` : digits;
//     setWaBusy(true);
//     try {
//       const url = await saveReport(await buildPdf(), null);
//       setWaReady({ result, phone: full, url });
//       toast({ title: "Report ready", description: "Press Open WhatsApp." });
//     } catch (e) {
//       toast({ title: "Could not send", description: e instanceof Error ? e.message : "Unknown error", variant: "destructive" });
//     } finally { setWaBusy(false); }
//   };

//   /** Runs straight from the click, so the browser does not block the WhatsApp tab. */
//   const openReadyWhatsApp = async () => {
//     if (!waReady) return;
//     const res = openWhatsApp(waReady.phone, whatsappMessage(waReady.url));
//     if (res === "blocked") { toast({ title: "Pop-up blocked", description: "Allow pop-ups for this site and press Open WhatsApp again.", variant: "destructive" }); return; }
//     await supabase.from(TABLE).update({ whatsapp_sent_at: new Date().toISOString() }).eq("pdf_url", waReady.url);
//     await persist("report_shared", { pdfUrl: waReady.url });
//   };

//   const copyWhatsAppText = async () => {
//     if (!result) return;
//     try { await navigator.clipboard.writeText(whatsappMessage()); toast({ title: "Message copied" }); }
//     catch { toast({ title: "Could not copy", variant: "destructive" }); }
//   };

//   /** First click builds the report, the next one opens it. Nothing is downloaded or saved to history. */
//   const viewPdf = async () => {
//     if (viewReady?.result === result) {
//       if (!window.open(viewReady.url, "_blank")) toast({ title: "Pop-up blocked", description: "Allow pop-ups for this site and press Open report again.", variant: "destructive" });
//       return;
//     }
//     if (!result) return;
//     setViewBusy(true);
//     try {
//       const bytes = await buildPdf();
//       setViewReady({ result, url: URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: "application/pdf" })) });
//     } catch (e) {
//       toast({ title: "Could not create the PDF", description: e instanceof Error ? e.message : "Unknown error", variant: "destructive" });
//     } finally { setViewBusy(false); }
//   };

//   const downloadPdf = async () => {
//     if (!result) return;
//     if (!mother.trim() || !father.trim()) { toast({ title: "Enter both parents' names first", variant: "destructive" }); return; }
//     if (!motherDob || !fatherDob) { toast({ title: "Enter both parents' dates of birth first", variant: "destructive" }); return; }
//     setPdfBusy(true);
//     try {
//       const bytes = await buildPdf();
//       try { await saveReport(bytes, null); } catch (e) { toast({ title: "Downloaded, but not saved to history", description: e instanceof Error ? e.message : undefined, variant: "destructive" }); }
//       const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }));
//       const a = document.createElement("a");
//       a.href = url;
//       a.download = `${firstName(mother)}_C-Section_Dates_Ankshaastra.pdf`.replace(/[\\/:*?"<>|]/g, "");
//       a.click();
//       setTimeout(() => URL.revokeObjectURL(url), 10000);
//     } catch (e) {
//       toast({ title: "Could not create the PDF", description: e instanceof Error ? e.message : "Unknown error", variant: "destructive" });
//     } finally { setPdfBusy(false); }
//   };

//   return (
//     <Tabs value={tab} onValueChange={setTab} className="space-y-4">
//       <TabsList>
//         <TabsTrigger value="calculator">Calculator</TabsTrigger>
//         <TabsTrigger value="cases">Cases &amp; Status</TabsTrigger>
//       </TabsList>

//       <TabsContent value="cases">
//         <CSectionCasesPanel onOpen={openCase} refreshKey={casesTick} />
//       </TabsContent>

//       <TabsContent value="calculator" forceMount className="space-y-6 data-[state=inactive]:hidden">
//       <AdminPage title="C-Section Dates Calculator" description="Enter the delivery window and hospital location. Panchang is calculated automatically for every date.">
//         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
//           <div><Label>Mother's name</Label><Input value={mother} onChange={(e) => setMother(e.target.value)} /></div>
//           <div><Label>Mother's date of birth</Label><Input type="date" value={motherDob} onChange={(e) => setMotherDob(e.target.value)} /></div>
//           <div><Label>Customer WhatsApp number</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 98765 43210" inputMode="tel" /></div>
//           <div><Label>Father's name</Label><Input value={father} onChange={(e) => setFather(e.target.value)} /></div>
//           <div><Label>Father's date of birth</Label><Input type="date" value={fatherDob} onChange={(e) => setFatherDob(e.target.value)} /></div>
//           <div><Label>Hospital name</Label><Input value={hospital} onChange={(e) => setHospital(e.target.value)} placeholder="e.g. Samarpan Hospital" /></div>
//           <div>
//             <Label>Hospital city</Label>
//             <PlacePicker
//               value={placeText}
//               onChange={(v) => { setPlaceText(v); setPlace(null); }}
//               onPick={(s) => {
//                 if (s.latitude != null && s.longitude != null) setPlace({ name: s.value, lat: s.latitude, lon: s.longitude, tz: s.timezone || "Asia/Kolkata" });
//               }}
//               placeholder="Type the hospital's city"
//               indiaOnly={false}
//             />
//             {place && <p className="mt-1 text-xs text-muted-foreground">{place.lat.toFixed(3)}, {place.lon.toFixed(3)} | {place.tz}</p>}
//           </div>
//           <div><Label>Delivery window: from</Label><Input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></div>
//           <div><Label>Delivery window: to</Label><Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
//           <div>
//             <Label>Gand Mool rule</Label>
//             <Select value={gandMool} onValueChange={(v) => setGandMool(v as "nakshatra" | "gandanta-only")}>
//               <SelectTrigger><SelectValue /></SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="nakshatra">Avoid all 6 Gand Mool nakshatras</SelectItem>
//                 <SelectItem value="gandanta-only">Avoid only the Gandanta junction</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>
//         </div>
//         <div className="mt-4 flex items-center gap-3">
//           <Button onClick={calculate} disabled={busy}>
//             {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CalendarCheck className="mr-2 h-4 w-4" />}
//             Calculate top 3 dates
//           </Button>
//           <Button variant="outline" onClick={clearForm} disabled={busy}>Clear form</Button>
//           {error && <p className="flex items-center gap-1 text-sm text-red-700"><TriangleAlert className="h-4 w-4" />{error}</p>}
//         </div>
//       </AdminPage>

//       {result && (
//         <AdminPage
//           title="Top dates"
//           description={`${fmtDate(result.input.windowStart)} to ${fmtDate(result.input.windowEnd)} | ${result.input.location.name ?? ""}`}
//           actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={copy}><Copy className="mr-2 h-4 w-4" />Copy summary</Button><Button variant="outline" onClick={viewPdf} disabled={viewBusy}>{viewBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}{viewBusy ? "Preparing..." : viewReady?.result === result ? "Open report" : "View report"}</Button><Button onClick={downloadPdf} disabled={pdfBusy}>{pdfBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}Download PDF report</Button><Button className="bg-green-600 text-white hover:bg-green-700" onClick={waReady?.result === result ? openReadyWhatsApp : sendWhatsApp} disabled={waBusy}>{waBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MessageCircle className="mr-2 h-4 w-4" />}{waReady?.result === result ? "Open WhatsApp" : "Send on WhatsApp"}</Button><Button variant="outline" onClick={copyWhatsAppText}><Copy className="mr-2 h-4 w-4" />Copy WhatsApp text</Button></div>}
//         >
//           <div className="space-y-4">
//             {result.warnings.map((w, i) => (
//               <p key={i} className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{w}</p>
//             ))}
//             <CalendarView result={result} />
//             {result.top.map((d) => <DayCard key={d.date} d={d} tz={tz} />)}

//             <div>
//               <p className="mb-2 text-sm font-medium">All dates in the window</p>
//               <div className="overflow-x-auto rounded-md border">
//                 <table className="w-full text-sm">
//                   <thead className="bg-muted/50 text-left">
//                     <tr><th className="p-2">Rank</th><th className="p-2">Date</th><th className="p-2">Mulank / Bhagyank / Luck</th><th className="p-2">Panchang grade (Excel)</th><th className="p-2">Clean shubh time</th></tr>
//                   </thead>
//                   <tbody>
//                     {result.ranked.map((d) => (
//                       <tr key={d.date} className="border-t">
//                         <td className="p-2">{d.rank}</td>
//                         <td className="p-2">{fmtDate(d.date)} ({d.weekday.slice(0, 3)})</td>
//                         <td className="p-2">{d.numerology.mulank} / {d.numerology.bhagyank} / {d.numerology.luckPct}%</td>
//                         <td className="p-2"><Badge variant="outline" className={gradeClass[d.excelGrade]}>{GRADE_LABEL[d.excelGrade]}</Badge></td>
//                         <td className="p-2">{d.windows.length ? `${Math.round(d.cleanMinutes)} min${d.relaxed ? " (cautions)" : ""}` : <span className="text-red-700">{d.noWindowReason}</span>}</td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               </div>
//             </div>
//             <CSectionExtras result={result} />
//             <p className="text-xs text-muted-foreground">Numerology and Muhurat guidance only. Always confirm the final date and time with the treating obstetrician.</p>
//           </div>
//         </AdminPage>
//       )}

//       </TabsContent>
//     </Tabs>
//   );
// }


import { useEffect, useMemo, useState } from "react";
import { CalendarCheck, Copy, FileDown, Loader2, MessageCircle, TriangleAlert, ExternalLink } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { PlacePicker } from "@/components/admin/PlacePicker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { goodReasons } from "@/lib/c-section/insights.ts";
import { analyzeCSection, GRADE_LABEL, type CSectionResult, type DayResult } from "@/lib/c-section/index.ts";
import { avoidLines, summaryText, whatsappMessage } from "@/lib/c-section/format.ts";
import { fmtDate, fmtRange, fmtTime } from "@/lib/c-section/time.ts";
import { legacyDatabase as supabase } from "@/lib/legacy-database-client";
import { openWhatsApp } from "@/lib/swar/swarMessage";
import { CalendarView, CSectionExtras, AvoidDates } from "@/components/admin/c-section/CSectionVisuals";
import { generateCSectionReportInBrowser } from "@/lib/c-section/report/browser";
import { firstName } from "@/lib/c-section/report/pages";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CSectionCasesPanel } from "@/components/admin/CSectionCasesPanel";
import { saveCsCase, type CsCaseRow, type CsStatus } from "@/lib/c-section/cases";

const gradeClass: Record<number, string> = {
  4: "bg-emerald-100 text-emerald-800 border-emerald-300",
  3: "bg-green-50 text-green-800 border-green-300",
  2: "bg-amber-50 text-amber-800 border-amber-300",
  1: "bg-red-50 text-red-800 border-red-300",
};

interface Place { name: string; lat: number; lon: number; tz: string }

function DayCard({ d, tz }: { d: DayResult; tz: string }) {
  const avoid = avoidLines(d, tz);
  return (
    <div className="rounded-lg border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="text-sm">Priority {d.rank}</Badge>
        <h3 className="font-display text-lg">{fmtDate(d.date)} <span className="text-muted-foreground">({d.weekday})</span></h3>
        <Badge variant="outline" className={gradeClass[d.grade]}>{GRADE_LABEL[d.grade]}</Badge>
        {d.relaxed && <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300">Has cautions</Badge>}
        {d.notes.length > 0 && <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300">Panchak (caution only)</Badge>}
      </div>
      <p className="text-sm text-muted-foreground">
        Mulank {d.numerology.mulank} | Bhagyank {d.numerology.bhagyank} | Luck {d.numerology.luckPct}% ({d.numerology.classification})
        {d.sunrise && d.sunset && <> | Sunrise {fmtTime(d.sunrise, tz)}, Sunset {fmtTime(d.sunset, tz)}</>}
      </p>
      <ul className="ml-4 grid list-disc gap-x-8 text-sm sm:grid-cols-2">
        {goodReasons(d, tz).map((r) => {
          const cut = r.indexOf(": ");
          return <li key={r}>{cut < 0 ? r : <><span className="font-semibold">{r.slice(0, cut + 1)}</span>{r.slice(cut + 1)}</>}</li>;
        })}
      </ul>
      {d.changes.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Changes: {d.changes.map((c) => `${fmtTime(c.at, tz)} ${c.what}`).join("; ")}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <details className="self-start rounded-md border p-2">
          <summary className="cursor-pointer text-sm font-medium text-emerald-700">
            {d.relaxed ? "Shubh time (has cautions, see each line)" : "Shubh time (clear of every avoid time)"} ({d.windows.length})
          </summary>
          {d.windows.length === 0 ? (
            <p className="text-sm text-red-700">{d.noWindowReason}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {d.windows.map((w, i) => {
                const best = d.recommended.includes(w);
                return (
                  <li key={i} className={best ? "font-medium" : ""}>
                    {fmtRange(w.start, w.end, tz)}
                    <span className="text-muted-foreground"> | {GRADE_LABEL[w.grade]} | {w.lagna} lagna | {w.nakshatra}</span>
                    {w.tags.map((t) => <Badge key={t} variant="secondary" className="ml-1">{t}</Badge>)}
                    {best && <Badge className="ml-1">Best</Badge>}
                    {w.cautions.length > 0 && <span className="block text-xs text-amber-700">Caution: {w.cautions.join(", ")}</span>}
                  </li>
                );
              })}
            </ul>
          )}
        </details>
        <details className="self-start rounded-md border p-2">
          <summary className="cursor-pointer text-sm font-medium text-red-700">Time to avoid, 8 AM to 6 PM ({avoid.length})</summary>
          {avoid.length === 0 ? <p className="text-sm text-muted-foreground">Nothing to avoid between 8 AM and 6 PM.</p> : (
            <ul className="space-y-1 text-sm">{avoid.map((l, i) => <li key={i}>{l}</li>)}</ul>
          )}
        </details>
      </div>
    </div>
  );
}

const DRAFT_KEY = "c-section-calculator-draft";
function loadDraft(): Record<string, any> {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}") || {}; } catch { return {}; }
}

const BUCKET = "c-section-reports";
const TABLE = "c_section_reports";

function shortPdfUrl(path: string): string {
  const host = window.location.origin;
  if (/localhost|127\.0\.0\.1/.test(host)) return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  return `${host}/cs/${path}`;
}

export default function CSectionCalculatorModule() {
  const { toast } = useToast();
  // the page opens blank; the last filled form is offered as a button
  const last = useMemo(loadDraft, []);
  const draft: Record<string, any> = useMemo(() => ({}), []);
  const [mother, setMother] = useState(draft.mother ?? "");
  const [father, setFather] = useState(draft.father ?? "");
  const [motherDob, setMotherDob] = useState(draft.motherDob ?? "");
  const [fatherDob, setFatherDob] = useState(draft.fatherDob ?? "");
  const [hospital, setHospital] = useState(draft.hospital ?? "");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [phone, setPhone] = useState(draft.phone ?? "");
  const [waBusy, setWaBusy] = useState(false);
  const [viewBusy, setViewBusy] = useState(false);
  const [viewReady, setViewReady] = useState<{ result: CSectionResult; url: string } | null>(null);
  /** Report is uploaded; the next click opens WhatsApp. */
  const [waReady, setWaReady] = useState<{ result: CSectionResult; phone: string; url: string } | null>(null);
  const [start, setStart] = useState(draft.start ?? "");
  const [end, setEnd] = useState(draft.end ?? "");
  const [placeText, setPlaceText] = useState(draft.placeText ?? "");
  const [place, setPlace] = useState<Place | null>(draft.place ?? null);
  const [gandMool, setGandMool] = useState<"nakshatra" | "gandanta-only">(draft.gandMool ?? "nakshatra");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CSectionResult | null>(null);

  const [tab, setTab] = useState("calculator");
  const [caseId, setCaseId] = useState<string | null>(draft.caseId ?? null);
  const [casesTick, setCasesTick] = useState(0);

  // keep the form across page refreshes (this browser only)
  useEffect(() => {
    try {
      if (mother || father || phone) localStorage.setItem(DRAFT_KEY, JSON.stringify({ mother, father, motherDob, fatherDob, hospital, phone, start, end, placeText, place, gandMool, caseId }));
    } catch { /* storage not available: form simply won't be remembered */ }
  }, [mother, father, motherDob, fatherDob, hospital, phone, start, end, placeText, place, gandMool, caseId]);

  /** Saves the form to its case (creating one for walk-in customers) and moves the status forward. */
  const persist = async (status: CsStatus, extra: Record<string, unknown> = {}) => {
    try {
      const row = await saveCsCase(supabase, caseId, { mother, father, motherDob, fatherDob, hospital, phone, start, end, placeText, place, gandMool, ...extra }, status);
      setCaseId(row.id);
      setCasesTick((n) => n + 1);
    } catch (e: any) {
      toast({ title: "Case not saved", description: e?.message, variant: "destructive" });
    }
  };

  const openCase = (row: CsCaseRow) => {
    const d = row.data ?? {};
    setCaseId(row.id);
    setMother(d.mother ?? ""); setFather(d.father ?? ""); setMotherDob(d.motherDob ?? ""); setFatherDob(d.fatherDob ?? "");
    setHospital(d.hospital ?? ""); setPhone(d.phone ?? row.phone ?? ""); setStart(d.start ?? ""); setEnd(d.end ?? "");
    setPlaceText(d.placeText ?? ""); setPlace(d.place ?? null);
    setGandMool(d.gandMool ?? "nakshatra"); setResult(null); setError("");
    setRecalc((n) => n + 1);
    setTab("calculator");
  };

  const clearForm = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    setMother(""); setFather(""); setMotherDob(""); setFatherDob(""); setHospital(""); setPhone("");
    setStart(""); setEnd(""); setPlaceText(""); setPlace(null);
    setGandMool("nakshatra"); setResult(null); setError(""); setCaseId(null);
  };

  // a changed name or number needs a fresh report
  useEffect(() => { setWaReady(null); setViewReady(null); }, [mother, father, motherDob, fatherDob, hospital, phone]);

  const tz = result?.input.location.tz ?? "Asia/Kolkata";
  const text = useMemo(() => (result ? summaryText(result, { mother, father }) : ""), [result, mother, father]);

  const calculate = (saveCase = true) => {
    setError("");
    if (!start || !end) return setError("Enter the doctor's delivery window (start and end date).");
    if (!place) return setError("Pick the hospital's city from the suggestions so latitude, longitude and time zone are known.");
    setBusy(true);
    // let the spinner paint before the (CPU-heavy) calculation
    setTimeout(() => {
      try {
        setResult(analyzeCSection({
          windowStart: start, windowEnd: end,
          location: { lat: place.lat, lon: place.lon, tz: place.tz, name: place.name },
          gandMoolMode: gandMool,
        }));
        if (saveCase) void persist("dates_calculated");
      } catch (e) {
        setResult(null);
        setError(e instanceof Error ? e.message : "Could not calculate");
      } finally { setBusy(false); }
    }, 30);
  };

  // show the results again after reopening the page or opening a case
  const [recalc, setRecalc] = useState(1);
  useEffect(() => { if (place && start && end) calculate(false); }, [recalc]);

  // keep what is typed on the open case too, not only when a button is pressed
  useEffect(() => {
    if (!caseId || !mother) return;
    const timer = setTimeout(async () => {
      const { data: row } = await supabase.from("c_section_cases").select("customer_name, status").eq("id", caseId).maybeSingle();
      // a different name means another customer is being typed: leave the old case alone
      if (!row || row.customer_name !== mother) return;
      await saveCsCase(supabase, caseId, { mother, father, motherDob, fatherDob, hospital, phone, start, end, placeText, place, gandMool }, row.status as CsStatus).catch(() => {});
    }, 1000);
    return () => clearTimeout(timer);
  }, [caseId, mother, father, motherDob, fatherDob, hospital, phone, start, end, placeText, place, gandMool]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast({ title: "Copied", description: "Summary copied for WhatsApp / email." }); }
    catch { toast({ title: "Could not copy", variant: "destructive" }); }
  };

  const buildPdf = async () => {
    if (!result) throw new Error("Calculate the dates first");
    if (!result.top.length) throw new Error("No date in this window has a clean shubh time. Ask the doctor for a wider window.");
    if (!mother.trim() || !father.trim()) throw new Error("Enter both parents' names first");
    if (!motherDob || !fatherDob) throw new Error("Enter both parents' dates of birth first");
    return generateCSectionReportInBrowser({
      motherName: mother.trim(), fatherName: father.trim(), motherDob, fatherDob,
      hospitalName: hospital.trim(), city: place?.name ?? "", result,
    });
  };

  /** Upload the PDF to storage and save a history row. Returns the short public link. */
  const saveReport = async (bytes: Uint8Array, sentAt: string | null): Promise<string> => {
    const slug = firstName(mother).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "report";
    const path = `${slug}-${Math.random().toString(36).slice(2, 8)}.pdf`;
    const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
    const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "application/pdf", upsert: true });
    if (up.error) throw new Error(`Upload failed: ${up.error.message}. Create the public bucket "${BUCKET}" in Supabase (see the SQL file).`);
    const pdfUrl = shortPdfUrl(path);
    if (result) {
      const tops = result.top.slice(0, 3).map((d) => `${d.rank}. ${fmtDate(d.date)} (${d.weekday.slice(0, 3)})`).join("\n");
      const ins = await supabase.from(TABLE).insert({
        mother_name: mother.trim(), father_name: father.trim(), phone: phone.replace(/\D/g, "") || null,
        hospital: hospital.trim() || null, city: place?.name ?? null,
        window_start: result.input.windowStart, window_end: result.input.windowEnd,
        top_dates: tops, pdf_path: path, pdf_url: pdfUrl, whatsapp_sent_at: sentAt,
      });
      if (ins.error) toast({ title: "Report not added to history", description: `${ins.error.message}. Run the c_section_reports SQL in Supabase.`, variant: "destructive" });
    }
    await persist(sentAt ? "report_shared" : "report_created", { pdfUrl });
    return pdfUrl;
  };

  const sendWhatsApp = async () => {
    if (!result) return;
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) { toast({ title: "Enter the customer's WhatsApp number", variant: "destructive" }); return; }
    const full = digits.length === 10 ? `91${digits}` : digits;
    setWaBusy(true);
    try {
      const url = await saveReport(await buildPdf(), null);
      setWaReady({ result, phone: full, url });
      toast({ title: "Report ready", description: "Press Open WhatsApp." });
    } catch (e) {
      toast({ title: "Could not send", description: e instanceof Error ? e.message : "Unknown error", variant: "destructive" });
    } finally { setWaBusy(false); }
  };

  /** Runs straight from the click, so the browser does not block the WhatsApp tab. */
  const openReadyWhatsApp = async () => {
    if (!waReady) return;
    const res = openWhatsApp(waReady.phone, whatsappMessage(waReady.url));
    if (res === "blocked") { toast({ title: "Pop-up blocked", description: "Allow pop-ups for this site and press Open WhatsApp again.", variant: "destructive" }); return; }
    await supabase.from(TABLE).update({ whatsapp_sent_at: new Date().toISOString() }).eq("pdf_url", waReady.url);
    await persist("report_shared", { pdfUrl: waReady.url });
  };

  /** Puts the WhatsApp image (public/c-section-whatsapp.png) on the clipboard, to paste in the chat. */
  const copyImage = async () => {
    try {
      const png = (async () => {
        const res = await fetch("/c-section-whatsapp.png");
        const img = await createImageBitmap(await res.blob());
        const canvas = document.createElement("canvas");
        canvas.width = img.width; canvas.height = img.height;
        canvas.getContext("2d")!.drawImage(img, 0, 0);
        return new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("no image"))), "image/png"));
      })();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      toast({ title: "Image copied", description: "Paste it in the WhatsApp chat (Ctrl+V or Cmd+V)." });
    } catch {
      toast({ title: "Could not copy the image", description: "Check that public/c-section-whatsapp.png exists.", variant: "destructive" });
    }
  };

  const copyWhatsAppText = async () => {
    if (!result) return;
    try { await navigator.clipboard.writeText(whatsappMessage()); toast({ title: "Message copied" }); }
    catch { toast({ title: "Could not copy", variant: "destructive" }); }
  };

  /** First click builds the report, the next one opens it. Nothing is downloaded or saved to history. */
  const viewPdf = async () => {
    if (viewReady?.result === result) {
      if (!window.open(viewReady.url, "_blank")) toast({ title: "Pop-up blocked", description: "Allow pop-ups for this site and press Open report again.", variant: "destructive" });
      return;
    }
    if (!result) return;
    setViewBusy(true);
    try {
      const bytes = await buildPdf();
      setViewReady({ result, url: URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: "application/pdf" })) });
    } catch (e) {
      toast({ title: "Could not create the PDF", description: e instanceof Error ? e.message : "Unknown error", variant: "destructive" });
    } finally { setViewBusy(false); }
  };

  const downloadPdf = async () => {
    if (!result) return;
    if (!mother.trim() || !father.trim()) { toast({ title: "Enter both parents' names first", variant: "destructive" }); return; }
    if (!motherDob || !fatherDob) { toast({ title: "Enter both parents' dates of birth first", variant: "destructive" }); return; }
    setPdfBusy(true);
    try {
      const bytes = await buildPdf();
      try { await saveReport(bytes, null); } catch (e) { toast({ title: "Downloaded, but not saved to history", description: e instanceof Error ? e.message : undefined, variant: "destructive" }); }
      const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${firstName(mother)}_C-Section_Dates_Ankshaastra.pdf`.replace(/[\\/:*?"<>|]/g, "");
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      toast({ title: "Could not create the PDF", description: e instanceof Error ? e.message : "Unknown error", variant: "destructive" });
    } finally { setPdfBusy(false); }
  };

  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-4">
      <TabsList>
        <TabsTrigger value="calculator">Calculator</TabsTrigger>
        <TabsTrigger value="cases">Cases &amp; Status</TabsTrigger>
      </TabsList>

      <TabsContent value="cases">
        <CSectionCasesPanel onOpen={openCase} refreshKey={casesTick} />
      </TabsContent>

      <TabsContent value="calculator" forceMount className="space-y-6 data-[state=inactive]:hidden">
      <AdminPage title="C-Section Dates Calculator" description="Enter the delivery window and hospital location. Panchang is calculated automatically for every date.">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div><Label>Mother's name</Label><Input value={mother} onChange={(e) => setMother(e.target.value)} /></div>
          <div><Label>Mother's date of birth</Label><Input type="date" value={motherDob} onChange={(e) => setMotherDob(e.target.value)} /></div>
          <div><Label>Customer WhatsApp number</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 98765 43210" inputMode="tel" /></div>
          <div><Label>Father's name</Label><Input value={father} onChange={(e) => setFather(e.target.value)} /></div>
          <div><Label>Father's date of birth</Label><Input type="date" value={fatherDob} onChange={(e) => setFatherDob(e.target.value)} /></div>
          <div><Label>Hospital name</Label><Input value={hospital} onChange={(e) => setHospital(e.target.value)} placeholder="e.g. Samarpan Hospital" /></div>
          <div>
            <Label>Hospital city</Label>
            <PlacePicker
              value={placeText}
              onChange={(v) => { setPlaceText(v); setPlace(null); }}
              onPick={(s) => {
                if (s.latitude != null && s.longitude != null) setPlace({ name: s.value, lat: s.latitude, lon: s.longitude, tz: s.timezone || "Asia/Kolkata" });
              }}
              placeholder="Type the hospital's city"
              indiaOnly={false}
            />
            {place && <p className="mt-1 text-xs text-muted-foreground">{place.lat.toFixed(3)}, {place.lon.toFixed(3)} | {place.tz}</p>}
          </div>
          <div><Label>Delivery window: from</Label><Input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></div>
          <div><Label>Delivery window: to</Label><Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
          <div>
            <Label>Gand Mool rule</Label>
            <Select value={gandMool} onValueChange={(v) => setGandMool(v as "nakshatra" | "gandanta-only")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="nakshatra">Avoid all 6 Gand Mool nakshatras</SelectItem>
                <SelectItem value="gandanta-only">Avoid only the Gandanta junction</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Button onClick={() => calculate()} disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CalendarCheck className="mr-2 h-4 w-4" />}
            Calculate top 3 dates
          </Button>
          <Button variant="outline" onClick={clearForm} disabled={busy}>Clear form</Button>
          {!mother && !father && !phone && last.mother && (
            <Button variant="ghost" onClick={() => openCase({ id: last.caseId ?? null, phone: last.phone, data: last } as unknown as CsCaseRow)}>
              Open last report ({last.mother})
            </Button>
          )}
          {error && <p className="flex items-center gap-1 text-sm text-red-700"><TriangleAlert className="h-4 w-4" />{error}</p>}
        </div>
      </AdminPage>

      {result && (
        <AdminPage
          title="Top dates"
          description={`${fmtDate(result.input.windowStart)} to ${fmtDate(result.input.windowEnd)} | ${result.input.location.name ?? ""}`}
          actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={copyImage}><Copy className="mr-2 h-4 w-4" />Copy image</Button><Button variant="outline" onClick={copy}><Copy className="mr-2 h-4 w-4" />Copy summary</Button><Button variant="outline" onClick={viewPdf} disabled={viewBusy}>{viewBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}{viewBusy ? "Preparing..." : viewReady?.result === result ? "Open report" : "View report"}</Button><Button onClick={downloadPdf} disabled={pdfBusy}>{pdfBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}Download PDF report</Button><Button className="bg-green-600 text-white hover:bg-green-700" onClick={waReady?.result === result ? openReadyWhatsApp : sendWhatsApp} disabled={waBusy}>{waBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MessageCircle className="mr-2 h-4 w-4" />}{waReady?.result === result ? "Open WhatsApp" : "Send on WhatsApp"}</Button><Button variant="outline" onClick={copyWhatsAppText}><Copy className="mr-2 h-4 w-4" />Copy WhatsApp text</Button></div>}
        >
          <div className="space-y-4">
            {result.warnings.map((w, i) => (
              <p key={i} className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{w}</p>
            ))}
            <CalendarView result={result} />
            <div className="grid items-start gap-4 lg:grid-cols-3">
              <div className="space-y-3 lg:col-span-2">
                <p className="text-sm font-medium text-emerald-700">Recommended dates</p>
                {result.top.map((d) => <DayCard key={d.date} d={d} tz={tz} />)}
              </div>
              <AvoidDates result={result} />
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">All dates in the window</p>
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left">
                    <tr><th className="p-2">Rank</th><th className="p-2">Date</th><th className="p-2">Mulank / Bhagyank / Luck</th><th className="p-2">Panchang grade (Excel)</th><th className="p-2">Clean shubh time</th></tr>
                  </thead>
                  <tbody>
                    {result.ranked.map((d) => (
                      <tr key={d.date} className="border-t">
                        <td className="p-2">{d.rank}</td>
                        <td className="p-2">{fmtDate(d.date)} ({d.weekday.slice(0, 3)})</td>
                        <td className="p-2">{d.numerology.mulank} / {d.numerology.bhagyank} / {d.numerology.luckPct}%</td>
                        <td className="p-2"><Badge variant="outline" className={gradeClass[d.excelGrade]}>{GRADE_LABEL[d.excelGrade]}</Badge></td>
                        <td className="p-2">{d.windows.length ? `${Math.round(d.cleanMinutes)} min${d.relaxed ? " (cautions)" : ""}` : <span className="text-red-700">{d.noWindowReason}</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <CSectionExtras result={result} />
            <p className="text-xs text-muted-foreground">Numerology and Muhurat guidance only. Always confirm the final date and time with the treating obstetrician.</p>
          </div>
        </AdminPage>
      )}

      </TabsContent>
    </Tabs>
  );
}
