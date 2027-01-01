import expertPhoto from "@/assets/name-report-expert.webp";

export default function NameReportExpert() {
  return (
    <section aria-labelledby="name-expert-heading" className="border-y border-report-gold/30 bg-background py-12 lg:py-16 font-body">
      <div className="mx-auto grid max-w-[1120px] gap-8 px-5 md:grid-cols-2 md:items-center lg:gap-12">
        <img src={expertPhoto} alt="Himansshu Agarwal Ji seated during a podcast" loading="lazy" width={500} height={625} className="aspect-[4/5] w-full rounded-lg object-cover object-center" />
        <div>
          <p className="text-xs font-semibold uppercase text-report-gold">Meet the Expert</p>
          <h2 id="name-expert-heading" className="mt-3 font-display text-3xl font-bold text-report-ink md:text-4xl">Himansshu Agarwal Ji</h2>
          <div className="mt-5 space-y-4 text-base leading-relaxed name-package-muted">
            <p className="text-xl font-semibold leading-snug text-report-gold">World’s Most Accurate Celebrity Numerologist &amp; Vastuvid</p>
            <p className="text-sm font-medium text-report-ink sm:text-base">HNI | CEO | Business Families | Politicians</p>
            <p className="text-sm font-medium text-report-ink sm:text-base">India | USA | Middle East</p>
          </div>
          <div className="mt-6 grid grid-cols-3 border-y border-report-gold/30 text-center">
            {[{ value: "48k+", label: "Global Consultations" }, { value: "10+", label: "Years of Experience" }, { value: "4.9★", label: "User Rating" }].map((stat) => <div key={stat.label} className="border-r border-report-gold/30 px-2 py-5 last:border-r-0"><p className="font-display text-3xl font-bold text-report-ink">{stat.value}</p><p className="mt-1 text-[10px] font-semibold uppercase name-package-muted sm:text-xs">{stat.label}</p></div>)}
          </div>
        </div>
      </div>
    </section>
  );
}