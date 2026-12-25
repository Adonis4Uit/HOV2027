"use client";
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { SignGlyph } from "@/components/ui/SignGlyph";
import type { Sign } from "@hov/astro/zodiac";

export type VenusSelfText = {
  kicker: string;
  title: string;
  meta: string;
  sunMoon: string;
  wardrobe: string;
  recalc: string;
  formKicker: string;
  formLead: string;
  date: string;
  time: string;
  optional: string;
  city: string;
  cityPlaceholder: string;
  cityNone: string;
  cityHint: string;
  reveal: string;
  needDate: string;
};

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/**
 * The Venus guide hero, for the visitor: their own Venus in a compact card when their birth data
 * is known (saved in the account or remembered in this browser), otherwise a small finder whose
 * "Reveal" opens the calculator already filled in, to be confirmed there.
 */
export function VenusSelf({
  t,
  signs,
  signsIn,
  elements,
  elementOf,
  emblems,
}: {
  t: VenusSelfText;
  signs: Record<string, string>;
  signsIn: Record<string, string>;
  elements: Record<string, string>;
  elementOf: Record<string, string>;
  emblems: Record<string, string | StaticImageData | undefined>;
}) {
  const { chart, loading, birth } = useMyChart();
  if (!birth.ready || (birth.date && (loading || !chart))) {
    return <div aria-hidden className="h-[132px] w-full max-w-md animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />;
  }
  if (chart && birth.date) return <Mine t={t} chart={chart} signs={signs} signsIn={signsIn} elements={elements} elementOf={elementOf} emblems={emblems} />;
  return <MiniFinder t={t} />;
}

function Mine({ t, chart, signs, signsIn, elements, elementOf, emblems }: {
  t: VenusSelfText;
  chart: NonNullable<ReturnType<typeof useMyChart>["chart"]>;
  signs: Record<string, string>;
  signsIn: Record<string, string>;
  elements: Record<string, string>;
  elementOf: Record<string, string>;
  emblems: Record<string, string | StaticImageData | undefined>;
}) {
  const s = chart.venus.sign as Sign;
  const emblem = emblems[s];
  return (
    <div className="hov-rise relative w-full max-w-md overflow-hidden rounded-2xl border border-[#C9A46A]/30 bg-[linear-gradient(135deg,rgba(201,164,106,0.14),rgba(12,11,13,0.55)_55%)] p-4 backdrop-blur-sm [animation-delay:400ms] sm:p-5">
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-[#C9A46A]/15 blur-3xl" />
      <div className="relative flex items-center gap-4">
        <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C9A46A]/50 bg-[#0C0B0D]">
          {emblem ? (
            <Image src={emblem} alt="" fill sizes="64px" className="object-cover" />
          ) : (
            <SignGlyph sign={s} large className="h-9 w-9 text-[#C9A46A]" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t.kicker}</p>
          <p className="mt-1 font-display text-[clamp(1.5rem,4.6vw,2rem)] leading-[1.02]">{fill(t.title, { sign: signsIn[s] ?? signs[s] ?? s })}</p>
          <p className="mt-1.5 font-mono text-[11px] tracking-[0.11em] text-[#EDE6DA]/60 uppercase">
            {fill(t.meta, { deg: Math.floor(chart.venus.degree), element: elements[elementOf[s] ?? ""] ?? "" })}
            {" · "}
            {fill(t.sunMoon, { sun: signs[chart.sun.sign] ?? chart.sun.sign, moon: signs[chart.moon.sign] ?? chart.moon.sign })}
          </p>
        </div>
      </div>
      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        <Link href={`/venus/${s}`} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#EDE6DA] px-5 text-[11px] font-medium tracking-[0.19em] text-[#0C0B0D] uppercase transition-colors duration-500 hover:bg-[#C9A46A]">
          {t.wardrobe} <span aria-hidden>→</span>
        </Link>
        <Link href="/calculator" className="inline-flex h-10 items-center gap-2 rounded-full border border-[#EDE6DA]/25 px-4 text-[11px] tracking-[0.19em] text-[#EDE6DA]/85 uppercase transition hover:border-[#C9A46A] hover:text-[#C9A46A]">
          <svg aria-hidden viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 11a8 8 0 1 0-2.3 5.7" />
            <path d="M20 4v7h-7" />
          </svg>
          {t.recalc}
        </Link>
      </div>
    </div>
  );
}

const TODAY = new Date().toISOString().slice(0, 10);

function MiniFinder({ t }: { t: VenusSelfText }) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [city, setCity] = useState<CityOption | null>(null);
  const [err, setErr] = useState(false);
  const field = "h-11 w-full rounded-xl border border-[#EDE6DA]/15 bg-[#0C0B0D]/60 px-3 text-sm text-[#EDE6DA] outline-none transition focus:border-[#C9A46A] [color-scheme:dark]";
  const lab = "mb-1.5 block text-[11px] tracking-[0.19em] text-[#EDE6DA]/55 uppercase";
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < "1900-01-01" || date > TODAY) return setErr(true);
        const q = new URLSearchParams({ d: date, p: "1" });
        if (time) q.set("t", time);
        if (city) q.set("c", String(city.id));
        router.push(`/calculator?${q}`);
      }}
      className="hov-rise relative w-full max-w-md rounded-2xl border border-[#EDE6DA]/12 bg-[#0C0B0D]/60 p-4 backdrop-blur-sm [animation-delay:400ms] sm:p-5"
    >
      <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t.formKicker}</p>
      <p className="mt-1 text-[13px] leading-snug text-[#EDE6DA]/65">{t.formLead}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="vs-date" className={lab}>{t.date}</label>
          <input id="vs-date" type="date" required min="1900-01-01" max={TODAY} value={date} onChange={(e) => { setDate(e.target.value); setErr(false); }} aria-invalid={err || undefined} className={`${field} ${err ? "border-[#E08A7A]" : ""}`} />
        </div>
        <div>
          <label htmlFor="vs-time" className={lab}>{t.time} <span className="normal-case tracking-normal text-[#EDE6DA]/35">· {t.optional}</span></label>
          <input id="vs-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} />
        </div>
      </div>
      <div className="mt-3 [&_input]:text-sm">
        <CityField label={<>{t.city} <span className="normal-case tracking-normal text-[#EDE6DA]/35">· {t.optional}</span></>} hint={t.cityHint} placeholder={t.cityPlaceholder} emptyText={t.cityNone} value={city} onChange={setCity} />
      </div>
      {err && <p role="alert" className="mt-3 text-xs text-[#E08A7A]">{t.needDate}</p>}
      <button type="submit" className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#EDE6DA] text-[11px] font-medium tracking-[0.24em] text-[#0C0B0D] uppercase transition-colors duration-500 hover:bg-[#C9A46A]">
        <span aria-hidden>✦</span> {t.reveal}
      </button>
    </form>
  );
}
