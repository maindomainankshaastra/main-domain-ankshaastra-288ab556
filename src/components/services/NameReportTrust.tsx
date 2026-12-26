import { useRef } from "react";
import { ChevronLeft, ChevronRight, Film, Star, Tv } from "lucide-react";
import geita from "@/assets/celebrities/geeta-tyagi.webp";
import darshan from "@/assets/celebrities/darshan-patil.webp";
import prashantt from "@/assets/prashantt-sambargi.webp";
import googleIcon from "@/assets/google-original.png";

const clients = [
  { name: "Geita Tyagi", role: "TV & Film Actress", work: "Jagaddhatri · Doli Armaano Ki", image: geita, icon: Tv },
  { name: "Prashantt Sambargi", role: "South Actor & Entrepreneur", work: "Bigg Boss Kannada", image: prashantt, icon: Tv },
  { name: "Darsshan Patil", role: "Film Actor", work: "Dhurandhar · Thumbs Up", image: darshan, icon: Film },
];

export default function NameReportTrust() {
  const rail = useRef<HTMLDivElement>(null);
  const move = (direction: number) => rail.current?.scrollBy({ left: direction * rail.current.clientWidth * .8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  return (
    <section aria-labelledby="name-report-trust-heading" className="name-showcase py-12 lg:py-16 font-body">
      <div className="mx-auto max-w-6xl px-5 text-center">
        <p className="name-showcase-eyebrow text-xs font-semibold uppercase tracking-[.18em]">Trusted Across Globe</p>
        <h2 id="name-report-trust-heading" className="mt-3 font-display text-3xl md:text-5xl">Celebrity Testimonials</h2>
        <p className="mt-4 text-sm opacity-80">Celebrities, Press & 48k Global Consultations</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
          <img src={googleIcon} alt="Google" width={22} height={22} />
          <span>Google Reviews</span><Star className="name-showcase-eyebrow h-4 w-4 fill-current" /><strong>4.9</strong>
        </div>
      </div>
      <div ref={rail} className="name-showcase-rail mt-8 lg:mt-12" role="region" aria-label="Celebrity testimonials" tabIndex={0}>
        {clients.map((client) => {
          const Icon = client.icon;
          return <article key={client.name} className="name-showcase-frame name-celebrity-frame">
            <div className="name-celebrity-card">
              <img src={client.image} alt={client.name} width={340} height={400} loading="lazy" className="name-celebrity-portrait" />
              <div className="name-celebrity-copy">
                <span className="text-[10px] font-semibold uppercase tracking-[.18em] opacity-75">Celebrity Client</span>
                <h3 className="mt-4 font-display text-2xl md:text-3xl">{client.name}</h3>
                <p className="mt-2 text-sm leading-relaxed">{client.role}</p>
                <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed opacity-80"><Icon className="h-4 w-4 shrink-0" />{client.work}</p>
              </div>
            </div>
          </article>;
        })}
      </div>
      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" className="name-showcase-arrow" aria-label="Previous celebrity" onClick={() => move(-1)}><ChevronLeft className="h-5 w-5" /></button>
        <span className="text-xs opacity-75">Swipe to explore</span>
        <button type="button" className="name-showcase-arrow" aria-label="Next celebrity" onClick={() => move(1)}><ChevronRight className="h-5 w-5" /></button>
      </div>
    </section>
  );
}
