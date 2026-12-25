"use client";
/* eslint-disable @next/next/no-img-element */
import { lightImg } from "@/lib/light-img";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import type { ReportCard, ReportFact } from "@/lib/report-visuals";

/** The astral strip that closes the banner: a gold rule with stars and a moon in the middle. */
export function AstralStrip({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 24" aria-hidden className={cn("h-5 w-full text-[#C6A15B]", className)} preserveAspectRatio="none">
      <line x1="0" y1="12" x2="282" y2="12" stroke="currentColor" strokeWidth="0.8" />
      <line x1="318" y1="12" x2="600" y2="12" stroke="currentColor" strokeWidth="0.8" />
      <circle cx="300" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="303" cy="11" r="6" className="fill-[var(--hov-bg,#F6F2EC)] dark:fill-[#120d1a]" />
      {[72, 150, 228, 372, 450, 528].map((x, i) => <path key={x} d={`M${x} ${12 - (i % 3 === 1 ? 5 : 3)} L${x + 1.2} 10.8 L${x + (i % 3 === 1 ? 5 : 3)} 12 L${x + 1.2} 13.2 L${x} ${12 + (i % 3 === 1 ? 5 : 3)} L${x - 1.2} 13.2 L${x - (i % 3 === 1 ? 5 : 3)} 12 L${x - 1.2} 10.8 Z`} fill="currentColor" />)}
    </svg>
  );
}

/** The cover of a report: the house banner, the facts of the person and the arcana of the numbers. */
export function ReportHero({ banner, kicker, facts, cards, app = false }: { banner?: string | null; kicker: string; facts: ReportFact[]; cards: ReportCard[]; app?: boolean }) {
  return (
    <div className="space-y-5">
      {banner !== null && (
        <div className="relative overflow-hidden rounded-2xl bg-[#140d18] text-[#F3E9DC]">
          {banner && <img {...lightImg(banner, 828)} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-black/45" />
          <div className="relative flex min-h-[150px] flex-col items-center justify-center px-6 py-8 text-center sm:min-h-[190px]">
            <p className="text-[11px] tracking-[0.40em] text-[#F3E9DC]/85 uppercase">House of</p>
            <p className="font-display text-[clamp(2.6rem,8vw,4.2rem)] leading-none tracking-[0.04em]">VENUS</p>
            <span aria-hidden className="mt-3 flex items-center gap-2 text-[#C9A45C]"><span className="h-px w-10 bg-current" />✦<span className="h-px w-10 bg-current" /></span>
            <p className="mt-3 text-[11px] tracking-[0.24em] text-[#e6c98c] uppercase">{kicker}</p>
          </div>
        </div>
      )}
      <AstralStrip />
      {facts.length > 0 && (
        <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-3.5 rounded-2xl border p-4 sm:grid-cols-3 sm:gap-x-5 sm:p-5", app ? "border-[color:var(--app-gold)]/30" : "border-hairline bg-[#fbf8f3] dark:bg-white/[0.03]")}>
          {facts.map((f) => (
            <div key={f.k} className="min-w-0">
              <dt className={cn("text-[9.5px] leading-snug tracking-[0.14em] uppercase [overflow-wrap:anywhere] sm:tracking-[0.2em]", app ? "text-[color:var(--app-ink)]/55" : "text-muted")}>{f.label}</dt>
              <dd className={cn("mt-1 flex min-w-0 items-start gap-1.5 font-display text-[15px] leading-snug sm:text-[17px]", app ? "text-[color:var(--app-ink)]" : "text-ink")}>{f.sign && <Icon name={ZODIAC_ICONS[f.sign]} className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A15B]" />}<span className="min-w-0 [overflow-wrap:anywhere]">{f.value}</span></dd>
            </div>
          ))}
        </dl>
      )}
      {cards.length > 0 && (
        <div className="flex justify-center gap-3 sm:gap-5">
          {cards.map((c) => (
            <figure key={c.n} className="w-[30%] max-w-[150px] text-center">
              <div className="relative aspect-[2/3] overflow-hidden rounded-lg shadow-lg ring-1 ring-[#C6A15B]/40"><img {...lightImg(c.img, 128)} alt="" className="h-full w-full object-cover" /></div>
              <figcaption className={cn("mt-2 text-[9.5px] tracking-[0.16em] uppercase", app ? "text-[color:var(--app-ink)]/60" : "text-muted")}>{c.label}</figcaption>
              <p className={cn("text-xs", app ? "text-[color:var(--app-ink)]" : "text-ink")}>{c.title}</p>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

/** The picture in the middle of the text (matrix, Pythagorean square or zodiac wheel), drawn from the report's numbers. */
export function ReportChart({ svg, caption }: { svg: string; caption: string }) {
  return (
    <figure className="mx-auto max-w-md">
      <AstralStrip className="mb-4" />
      <div className="overflow-hidden rounded-2xl ring-1 ring-[#C6A15B]/40 [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label={caption} dangerouslySetInnerHTML={{ __html: svg }} />
      <AstralStrip className="mt-4" />
    </figure>
  );
}

/** The closing banner at the end of a report. */
export function ReportClosing({ banner }: { banner: string | null }) {
  return (
    <div className="mt-10 space-y-4">
      <AstralStrip />
      <div className="relative overflow-hidden rounded-2xl bg-[#140d18] text-[#F3E9DC]">
        {banner && <img {...lightImg(banner, 828)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />}
        <span aria-hidden className="absolute inset-0 bg-black/35" />
        <div className="relative flex min-h-[110px] flex-col items-center justify-center px-6 py-6 text-center">
          <p className="font-display text-2xl tracking-[0.06em]">House of Venus</p>
          <span aria-hidden className="mt-2 flex items-center gap-2 text-[#C9A45C]"><span className="h-px w-8 bg-current" />✦<span className="h-px w-8 bg-current" /></span>
          <p className="mt-2 text-[11px] tracking-[0.24em] text-[#e6c98c] uppercase">houseofvenus.pl</p>
        </div>
      </div>
    </div>
  );
}
