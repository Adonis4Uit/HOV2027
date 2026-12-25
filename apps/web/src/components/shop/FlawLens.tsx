"use client";
// C2 (25/12): the marks of a garment without surprises. The first photo with numbered pins, a round lens over the chosen one,
// its real size next to a 1 zł coin, and whether it shows from a metre away.
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { Flaw } from "@/lib/flaws";
import { sayL3 } from "@/lib/l3";

const COIN = 23; // mm across a 1 zł coin

function RealSize({ mm, label, coin }: { mm: number; label: string; coin: string }) {
  const w = Math.max(COIN, mm) + 4, h = COIN + 10;
  return (
    <figure className="mt-5">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="block h-auto w-full max-w-[280px] text-gold" style={{ maxHeight: 200 }}>
        <circle cx={COIN / 2 + 2} cy={COIN / 2 + 1} r={COIN / 2} fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={w / 260} />
        <text x={COIN / 2 + 2} y={COIN / 2 + 3.6} textAnchor="middle" fontSize="7" fill="currentColor">1 zł</text>
        <line x1="2" x2={2 + mm} y1={COIN + 6} y2={COIN + 6} stroke="var(--color-ink)" strokeWidth={Math.max(0.9, w / 90)} strokeLinecap="round" />
      </svg>
      <figcaption className="mt-2 text-[13px] leading-relaxed text-muted">{coin}</figcaption>
    </figure>
  );
}

export function FlawLens({ flaws, cover, title, locale }: { flaws: Flaw[]; /** Address of the first photo. */ cover: string | null; title: string; locale: string }) {
  const t = useTranslations("Flaws"), [at, setAt] = useState(0), [big, setBig] = useState(false);
  const f = flaws[at] ?? flaws[0]!, pins = !!cover && flaws.some((x) => x.x !== undefined);
  const num = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n);
  const size = (mm: number) => (mm >= 10 ? `${num(mm / 10)} cm` : `${num(mm)} mm`);
  return (
    <section id="marks" className="mx-auto max-w-[1440px] scroll-mt-28 hov-x pt-20 md:pt-28">
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-4 max-w-3xl font-display text-4xl leading-[1.05] md:text-5xl">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <div className={cn("mt-10 grid gap-10", pins ? "lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]" : "")}>
        {pins && (
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[420px] overflow-hidden rounded-2xl border border-hairline lg:mx-0">
            <Image src={cover} alt={title} fill sizes="(min-width: 1024px) 30vw, 90vw" className="object-cover" />
            {flaws.map((x, i) => x.x !== undefined && (
              <button key={i} type="button" onClick={() => setAt(i)} aria-pressed={i === at} aria-label={`${i + 1}. ${sayL3(x.text, locale)}`} style={{ left: `${x.x}%`, top: `${x.y}%` }}
                className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-full border-2 font-mono text-[13px] shadow-[0_2px_10px_rgba(0,0,0,.35)] transition-transform", i === at ? "scale-110 border-white bg-[#6E2340] text-white" : "border-white/90 bg-black/55 text-white")}>{i + 1}</span>
              </button>
            ))}
          </div>
        )}
        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="mx-auto w-full max-w-[380px]">
            <button type="button" onClick={() => setBig((b) => !b)} aria-pressed={big} aria-label={big ? t("smaller") : t("closer")} className="relative block aspect-square w-full overflow-hidden rounded-full border border-gold/60 bg-ink/5 shadow-[inset_0_0_0_10px_var(--color-bg),0_24px_60px_-30px_rgba(0,0,0,.55)] ring-1 ring-gold/40">
              {f.photo || (cover && f.x !== undefined) ? (
                <span className="absolute inset-[11px] overflow-hidden rounded-full">
                  <Image key={at} src={f.photo ?? cover!} alt={sayL3(f.text, locale)} fill sizes="(min-width: 768px) 700px, 160vw" className="hov-fade object-cover transition-transform duration-700 ease-[var(--hov-ease)]"
                    style={f.photo ? { transform: `scale(${big ? 2.1 : 1})` } : { transformOrigin: `${f.x}% ${f.y}%`, transform: `scale(${big ? 6 : 3.2})` }} />
                </span>
              ) : <span className="flex h-full items-center justify-center font-display text-7xl text-gold">{at + 1}</span>}
            </button>
            {(f.photo || f.x !== undefined) && <p className="mt-3 text-center text-[13px] text-muted">{big ? t("smaller") : t("closer")}</p>}
          </div>
          <ol className="divide-y divide-hairline border-y border-hairline">
            {flaws.map((x, i) => (
              <li key={i}>
                <button type="button" onClick={() => { setAt(i); setBig(false); }} aria-expanded={i === at} className="flex min-h-14 w-full items-start gap-4 py-4 text-left">
                  <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[13px]", i === at ? "border-gold bg-gold text-bg" : "border-hairline")}>{i + 1}</span>
                  <span className="min-w-0 flex-1 text-[15px] leading-relaxed">{sayL3(x.text, locale)}</span>
                  {x.mm && <span className="shrink-0 pt-0.5 font-mono text-[13px] text-muted">{size(x.mm)}</span>}
                </button>
                {i === at && (
                  <div className="pb-6 pl-11">
                    <p className="inline-flex flex-wrap items-center gap-2 rounded-full border border-hairline px-4 py-2 text-[14px]"><span className={cn("h-2 w-2 shrink-0 rounded-full", x.far ? "bg-[#B4552D]" : "bg-[#4C8C5C]")} aria-hidden />{x.far ? t("farYes") : t("farNo")}</p>
                    {x.mm && <RealSize mm={x.mm} label={`${size(x.mm)}`} coin={t("coin", { size: size(x.mm) })} />}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
