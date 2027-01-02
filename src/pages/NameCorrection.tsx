import { Suspense, lazy, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus, Minus, ArrowRight, Globe2, Mail, Star, ShieldCheck, MessageCircle } from "lucide-react";
import logo from "@/assets/logo.jpg";
import heroCover from "@/assets/complete-name-package.webp";
import Layout from "@/components/layout/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { DEFAULT_NAME_REPORT_COUPON, nameReportDiscount, NameReportCoupon } from "@/lib/name-report-coupons";
import NameReportCouponField from "@/components/payment/NameReportCouponField";
import NameReportPackages from "@/components/services/NameReportPackages";
import NameReportTrust from "@/components/services/NameReportTrust";
import NameReportExpert from "@/components/services/NameReportExpert";
import NameReportPodcasts from "@/components/services/NameReportPodcasts";
import NameReportPhilosophy from "@/components/services/NameReportPhilosophy";
import NameReportMarquee from "@/components/services/NameReportMarquee";
import NameReportTestimonials from "@/components/services/NameReportTestimonials";
import NameReportChallenge from "@/components/services/NameReportChallenge";
const PaymentPage = lazy(() => import("@/pages/Payment"));
import { nameCorrectionPackages } from "@/data/serviceCatalog";
import { nameReportOffers } from "@/data/nameReportOffers";
import { formatReportCurrency, reportCurrencies, reportExchangeDate } from "@/lib/report-currency";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const faqs = [
  { q: "I live outside India. Can I order this report?", a: "Yes. You can order from anywhere in the world. Name Check arrives instantly by email; other reports arrive on WhatsApp within 24–48 hours. Use the currency selector to view approximate overseas prices; the final payment is charged in Indian Rupees (INR). Your bank’s exchange rate and fees may differ." },
  { q: "Do I need to change my name on my passport or official documents?", a: "No. The corrected spelling can be used in your signature, email, social media, business profiles and daily life. Changing it on your passport or other legal documents is optional and entirely your choice." },
  { q: "How long does delivery take?", a: "Name Check arrives instantly by email. All other reports arrive on WhatsApp within 24–48 hours. Video consultations are scheduled through WhatsApp." },
  { q: "How does the video consultation work across time zones?", a: "The Complete Blueprint + Video Consultation includes a 20-minute live call with Himansshu Ji. After payment, confirm your booking on WhatsApp and share your time zone so the call can be scheduled at a mutually convenient time." },
  { q: "What information do I need to provide?", a: "Your full name as you use it, date of birth, place of birth, and time of birth where the form asks for it. Use the birth place and local birth time exactly as recorded, even if you now live abroad." },
  { q: "How is this different from a software-generated report?", a: "Choose the level of guidance you need: Name Check provides an instant email report, while Name Correction and Complete Blueprint offer personalised name-spelling analysis and numerological guidance. The video consultation package also includes a live discussion with Himansshu Ji." },
  { q: "Can I get a refund?", a: "As each report is personalised, all purchases are non-refundable." },
];

const scrollToPackages = () => {
  document.getElementById("name-correction-packages")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
};

export default function NameCorrection() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currency = reportCurrencies.find(item => item.code === searchParams.get("currency"))?.code ?? "INR";
  const formatPrice = (amount: number) => formatReportCurrency(amount, currency);
  const currencyNote = currency === "INR" ? "Secure payment in INR · 100% confidential" : `Approximate ${currency} prices · Payment in INR`;
  const [coupon, setCoupon] = useState<NameReportCoupon>(DEFAULT_NAME_REPORT_COUPON);
  const discountedPrice = (price: number) => nameReportDiscount(price, coupon).total;
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selected, setSelected] = useState(0);
  const nameCheckPrice = nameCorrectionPackages.find(item => item.formType === "name-check")?.price ?? 0;
  const selectedPackage = nameCorrectionPackages.find(item => item.serviceTitle === nameReportOffers[selected]?.serviceTitle);
  const bookReport = (index: number) => {
    setSelected(index);
    requestAnimationFrame(() => {
      if (window.matchMedia("(max-width: 1023px)").matches) window.dispatchEvent(new Event("open-name-report-booking"));
      else document.getElementById("name-report-booking")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    });
  };
  return (
    <Layout minimal backToTopClassName="name-report-back-to-top" minimalHeader={<header className="name-ad-header name-unified-header sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
        <Link to="/" aria-label="Ankshaastra home" className="name-ad-wordmark min-w-0">
          <img src={logo} alt="Ankshaastra" className="h-11 w-auto max-w-[150px] object-contain sm:h-14 sm:max-w-[200px]" />
        </Link>
        <Select value={currency} onValueChange={value => setSearchParams(previous => { const next = new URLSearchParams(previous); next.set("currency", value); return next; }, { replace: true })}>
          <SelectTrigger aria-label="Display currency" className="name-currency-trigger h-11 w-[140px] shrink-0 rounded-full sm:w-[172px]"><SelectValue /></SelectTrigger>
          <SelectContent>{reportCurrencies.map(item => <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </header>}>
      <SEOHead title="Name Correction Report by Himansshu Agarwal Ji" description="Expert-led Name Check and Name Correction reports for Indians in India and abroad, personally prepared by Himansshu Agarwal Ji and delivered by email." canonical="/services/name-correction" jsonLd={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <div className="name-ad-page name-unified-page pb-48 lg:pb-0 font-body">
        <section aria-labelledby="name-hero-heading" className="name-hero relative isolate overflow-hidden px-5 pb-10 pt-10 lg:pb-16 lg:pt-16">
          <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="name-ad-eyebrow inline-flex items-center justify-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] sm:text-xs"><Globe2 className="h-4 w-4 shrink-0" />Private advisory · India · US · UK · Canada · UAE</p>
              <h1 id="name-hero-heading" className="mt-5 font-display text-4xl font-bold leading-[1.1] text-report-ink sm:text-5xl lg:text-6xl">A Small Tweak In Your Name <span className="text-report-gold">Can Change Your Life</span></h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed name-package-muted sm:text-lg">Expert-led name correction reports by celebrity astro-numerologist <strong className="font-medium text-report-ink">Himansshu Agarwal Ji</strong> — with Name Check delivered instantly by email and other reports on WhatsApp within 24–48 hours, wherever you live.</p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => { setSelected(0); scrollToPackages(); }} className="h-14 rounded-full bg-report-ink px-7 text-base text-report-ink-foreground hover:bg-report-ink/90">Get Report @ {formatPrice(discountedPrice(nameCheckPrice))} <ArrowRight /></Button>
                <Button variant="outline" onClick={() => { setSelected(3); scrollToPackages(); }} className="h-14 rounded-full border-report-ink/20 bg-card/60 px-7 text-base text-report-ink hover:bg-card">Book 1:1 Consultation</Button>
              </div>
              <ul className="name-hero-stats mt-7 grid max-w-xl grid-cols-3 gap-2 text-center sm:gap-4">
                <li className="rounded-lg border border-report-ink/10 bg-card/70 px-2 py-3"><p className="font-display text-xl font-bold text-report-ink">48k+</p><p className="text-[11px] name-package-muted">Global Consultations</p></li>
                <li className="rounded-lg border border-report-ink/10 bg-card/70 px-2 py-3"><p className="flex items-center justify-center gap-1 font-display text-xl font-bold text-report-ink">4.9<Star className="h-4 w-4 fill-current text-report-gold" /></p><p className="text-[11px] name-package-muted">Average Rating</p></li>
                <li className="rounded-lg border border-report-ink/10 bg-card/70 px-2 py-3"><p className="flex items-center justify-center font-display text-xl font-bold text-report-ink"><Mail className="h-5 w-5 text-report-gold" /></p><p className="text-[11px] name-package-muted">Worldwide Delivery</p></li>
              </ul>
              <p className="mt-5 flex items-center gap-2 text-[11px] name-package-muted"><ShieldCheck className="h-4 w-4 text-report-gold" />{currencyNote}</p>
            </div>
            <div className="relative mx-auto w-full max-w-[220px] lg:max-w-[300px]">
              <img src={heroCover} alt="Ankshaastra Complete Name Blueprint report cover by Himansshu Agarwal" width={1357} height={1920} loading="eager" fetchPriority="high" className="name-hero-cover w-full rounded-xl" />
            </div>
          </div>
        </section>
        <div className="mx-auto max-w-lg px-5"><NameReportCouponField code={coupon} onChange={setCoupon} /></div>
        <NameReportPackages discountedPrice={discountedPrice} selected={selected} onSelect={setSelected} onBook={bookReport} formatPrice={formatPrice} currency={currency} />
        {currency !== "INR" && <p className="bg-background px-5 pb-6 text-center text-[11px] name-package-muted">Indicative rates dated {reportExchangeDate}. Final charge is in INR; your bank’s exchange rate and fees may differ.</p>}
        <NameReportMarquee />
        <NameReportTrust />
        <NameReportPhilosophy />
        <NameReportTestimonials />
        <NameReportPodcasts />
        {selectedPackage && (
          <Suspense fallback={<div className="mx-auto h-40 max-w-3xl animate-pulse rounded-2xl bg-muted/40" />}>
            <PaymentPage key={selectedPackage.serviceTitle} inline reportService={selectedPackage} couponCode={coupon} onCouponChange={setCoupon} />
          </Suspense>
        )}
        <NameReportChallenge />
        <NameReportExpert />
        <section className="bg-background py-12 lg:py-16" aria-labelledby="name-faq-heading">
          <div className="mx-auto max-w-[900px] px-5">
            <h2 id="name-faq-heading" className="mb-8 text-center font-display text-3xl font-bold text-report-ink md:text-4xl">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {faqs.map((f, i) => <article key={f.q} className="name-package-card rounded-lg border border-border px-5">
                <Button variant="ghost" onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i} aria-controls={`name-faq-${i}`} className="h-auto w-full justify-between gap-4 whitespace-normal px-0 py-5 text-left text-base hover:bg-transparent">
                  <span>{f.q}</span>{openFaq === i ? <Minus className="shrink-0 text-report-gold" /> : <Plus className="shrink-0 text-report-gold" />}
                </Button>
                {openFaq === i && <p id={`name-faq-${i}`} className="name-package-muted pb-5 text-sm leading-relaxed">{f.a}</p>}
              </article>)}
            </div>
          </div>
        </section>
      </div>
      <div className="name-ad-page name-unified-page name-ad-sticky fixed inset-x-0 bottom-0 z-40 border-t border-report-gold/30 bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3"><button onClick={scrollToPackages} className="min-w-0 text-left"><p className="truncate text-xs text-report-ink">{selected === 3 ? "Video Consultation" : nameReportOffers[selected]?.title}</p><p className="font-display text-2xl font-bold text-report-ink">{selectedPackage ? formatPrice(discountedPrice(selectedPackage.price)) : ""}</p><p className="text-[10px] text-muted-foreground">{currency !== "INR" ? "Approx. · Pay in INR · " : ""}Change package ↗</p></button><Button onClick={() => bookReport(selected)} className="h-14 shrink-0 rounded-full px-6 bg-report-ink text-report-ink-foreground hover:bg-report-ink/90">{selected === 3 ? "Book Video Call" : "Get Report"} <ArrowRight /></Button></div>
      </div>
      <a href="https://wa.me/919667305577" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Concierge" className="name-concierge fixed bottom-28 right-4 z-40 inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold shadow-lg lg:bottom-8 lg:right-8"><MessageCircle className="h-5 w-5" />Concierge</a>
    </Layout>
  );
}
