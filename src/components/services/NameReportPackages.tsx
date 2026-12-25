import { Button } from "@/components/ui/button";
import { ArrowRight, Check, Clock, Lock, Star, Plus } from "lucide-react";
import { nameCorrectionPackages } from "@/data/serviceCatalog";
import { nameReportOffers } from "@/data/nameReportOffers";
import { formatINR } from "@/config/pricing";

export default function NameReportPackages({ selected, onSelect, onBook, formatPrice = formatINR, currency = "INR" }: { selected: number; onSelect: (index: number) => void; onBook: (index: number) => void; formatPrice?: (amount: number) => string; currency?: string }) {
  return <section id="name-correction-packages" aria-labelledby="name-packages-heading" className="scroll-mt-20 bg-background px-4 py-10 lg:py-16 font-body">
    <div className="mx-auto max-w-6xl">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.24em] text-report-gold">Bespoke Offerings</p>
      <h2 id="name-packages-heading" className="mt-3 text-center font-display text-3xl font-bold text-report-ink md:text-4xl">Select Your <span className="text-report-gold">Personalised Report</span></h2>
      <p className="mx-auto mt-4 max-w-lg text-center text-sm leading-relaxed name-package-muted">Every report is prepared personally. {currency === "INR" ? "Transparent pricing in INR." : `Indicative pricing in ${currency}. Payment is in INR.`}</p>
      <div role="tablist" aria-label="Report packages" className="my-6 grid grid-cols-2 gap-1 rounded-lg border border-border bg-card p-1 lg:hidden">{nameReportOffers.map((report, index) => <Button key={report.tab} role="tab" id={`report-tab-${index}`} aria-selected={selected === index} aria-controls={`report-panel-${index}`} variant={selected === index ? "default" : "ghost"} onClick={() => onSelect(index)} className={`h-10 px-1 text-xs ${selected === index ? "bg-report-ink text-report-ink-foreground hover:bg-report-ink/90" : "text-report-ink"}`}>{report.tab}</Button>)}</div>
      <div className="mx-auto grid max-w-5xl items-stretch gap-5 lg:mt-8 lg:grid-cols-2">
        {nameReportOffers.map((report, index) => {
          const pkg = nameCorrectionPackages.find(item => item.serviceTitle === report.serviceTitle);
          if (!pkg) return null;
          const saving = (pkg.originalPrice || pkg.price) - pkg.price;
          return <article id={`report-panel-${index}`} key={report.title} aria-label={`${report.title} package`} className={`name-package-card name-ad-offer overflow-hidden rounded-3xl border ${index === 1 ? "border-report-gold" : "border-border"} ${selected === index ? "flex" : "hidden lg:flex"} flex-col`}>
            <div className="flex items-center justify-between gap-2 px-5 pt-5"><span className="rounded-full border border-report-gold/30 bg-report-gold/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-report-gold">{report.badge}</span><span className="text-[11px] name-package-muted">{report.delivery}</span></div>
            <div className="grid grid-cols-[70px_minmax(0,1fr)] gap-4 p-5 lg:grid-cols-[80px_minmax(0,1fr)] lg:p-7">
              <div className="flex flex-col items-center"><img src={report.cover} alt={`${report.title} report cover`} className="h-24 w-full object-contain lg:h-28" loading="lazy" /></div>
              <div>{report.rating && <div className="mb-2 flex flex-wrap items-center gap-1 text-xs"><Star className="h-4 w-4 fill-current text-report-gold" /><strong>{report.rating}</strong><span className="name-package-muted">({report.sold})</span></div>}<h3 className="font-display text-2xl font-bold leading-tight lg:text-3xl">{report.title}</h3><p className="mt-2 text-xs leading-relaxed name-package-muted lg:text-sm">{report.description}</p></div>
            </div>
            <details className="name-ad-inclusions mx-5 border-y border-border lg:mx-7"><summary className="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-medium">What's Included <Plus className="h-4 w-4 text-report-gold" /></summary><ul className="space-y-2 pb-5 text-xs leading-relaxed name-package-muted lg:text-sm">{report.inclusions.map(item => <li key={item} className="flex items-start gap-2"><Check className="h-4 w-4 shrink-0 text-report-gold" /><span>{item}</span></li>)}</ul></details>
            <div className="mt-auto px-5 py-5 lg:px-7"><p className="mb-2 text-[10px] uppercase tracking-[0.14em] name-package-muted">{currency === "INR" ? "Your Investment" : `Approximate Investment · ${currency}`}</p><div className="flex flex-wrap items-baseline gap-3"><span className="font-display text-3xl font-medium">{formatPrice(pkg.price)}</span>{pkg.originalPrice && <span className="text-xs line-through name-package-muted">{formatPrice(pkg.originalPrice)}</span>}{saving > 0 && <span className="text-[11px] text-report-gold">Save {formatPrice(saving)}</span>}</div><Button onClick={() => onBook(index)} aria-label={`Get ${report.title} Report`} className="mt-4 h-12 w-full rounded-full bg-report-ink text-report-ink-foreground hover:bg-report-ink/90">{report.serviceTitle === "Complete Blueprint + Video Consultation" ? "Book Report + Video Call" : "Select Package"} <ArrowRight /></Button></div>
            <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3 text-[11px] name-package-muted"><span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-report-gold" />{report.delivery}</span><span className="flex items-center gap-1"><Lock className="h-3.5 w-3.5 text-report-gold" />Secure Payment</span></div>
          </article>;
        })}
      </div>
    </div>
  </section>;
}
