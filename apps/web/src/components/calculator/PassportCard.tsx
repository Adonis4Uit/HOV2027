"use client";
import type { AstroChart } from "@hov/astro";
import Image from "next/image";
import { Logo, Mark } from "@/components/brand/Logo";
import { useSiteUi } from "@/components/ui/SiteUi";
import { ELEMENT_ART, formatDegree } from "@/lib/style";
import type { CityOption } from "./CityField";

export type PassportLabels = {
  passportTitle: string;
  holder: string;
  born: string;
  place: string;
  issued: string;
  venus: string;
  sun: string;
  moon: string;
  ascendant: string;
  element: string;
  timeUnknown: string;
  venusIn: string; // contains {sign}
};

const ascii = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/Ł/g, "L").toUpperCase().replace(/[^A-Z0-9]+/g, "<");

/** Passport-style machine-readable lines, built from the chart: decoration, but true to the data. */
function mrz(name: string, chart: AstroChart, date: string) {
  const pad = (s: string) => (s + "<".repeat(44)).slice(0, 44);
  const deg = (d: number) => String(Math.floor(d)).padStart(2, "0");
  const l1 = pad(`P<HOV${ascii(name)}<<VENUS<${chart.venus.sign.toUpperCase()}<${deg(chart.venus.degree)}`);
  const l2 = pad(
    `${date.replaceAll("-", "")}<SUN${chart.sun.sign.slice(0, 3).toUpperCase()}<MOON${chart.moon.sign.slice(0, 3).toUpperCase()}<ASC${
      chart.ascendant ? chart.ascendant.sign.slice(0, 3).toUpperCase() : "XXX"
    }<${chart.dominantElement.toUpperCase()}`,
  );
  return [l1, l2];
}

export function PassportCard({
  chart,
  name,
  date,
  time,
  city,
  t,
  signs,
  signsIn,
  elements,
  locale,
}: {
  chart: AstroChart;
  name: string;
  date: string;
  time: string;
  city: CityOption | null;
  t: PassportLabels;
  signs: Record<string, string>;
  signsIn: Record<string, string>;
  elements: Record<string, string>;
  locale: string;
}) {
  const fmtDate = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  const born = fmtDate.format(new Date(`${date}T12:00:00Z`));
  // Issued today in the reader's own time zone (the birth date stays in UTC so it never shifts a day).
  const issued = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric" }).format(new Date());
  const pos = (p: { sign: string; degree: number } | null) => (p ? `${signs[p.sign]} ${formatDegree(p.degree)}` : "—");
  const [l1, l2] = mrz(name, chart, date);
  // The background follows Admin › Images › Venus passport (with the picture sets); the built-in one otherwise.
  const art = useSiteUi().media?.[`passport.${chart.dominantElement}`] || ELEMENT_ART[chart.dominantElement];
  const venusTitle = t.venusIn.replace("{sign}", "\u0000").split("\u0000");

  return (
    <article className="relative isolate overflow-hidden border border-[#C9A46A]/35 bg-[#0C0B0D] text-[#EDE6DA] shadow-[0_60px_120px_-40px_rgba(0,0,0,.9)]">
      <Image
        src={art}
        alt=""
        fill
        placeholder={typeof art === "string" ? "empty" : "blur"}
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="-z-10 object-cover opacity-70"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/80 to-[#0C0B0D]/20" />
      <div className="absolute inset-3 -z-10 border border-[#C9A46A]/20" />

      <div className="flex flex-col gap-8 p-7 md:p-10">
        <header className="flex items-start justify-between gap-6">
          <div>
            <Logo className="h-9 w-auto md:h-11" />
            <p className="mt-3 font-mono text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t.passportTitle}</p>
          </div>
          <Mark className="h-12 w-12 shrink-0 text-[#C9A46A]" />
        </header>

        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-[#EDE6DA]/50 uppercase">{t.holder}</p>
          <p className="mt-1 font-display text-2xl italic">{name}</p>
          <h2 className="mt-6 font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-[0.9] tracking-[-0.02em]">
            {venusTitle[0]}
            <em className="font-normal text-[#C9A46A]">{signsIn[chart.venus.sign]}</em>
            {venusTitle[1]}
          </h2>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#EDE6DA]/15 pt-6 sm:grid-cols-3">
          {[
            [t.born, `${born}${time ? ` · ${time}` : ` · ${t.timeUnknown}`}`],
            [t.place, city ? `${city.name}, ${city.country}` : "—"],
            [t.venus, pos(chart.venus)],
            [t.sun, pos(chart.sun)],
            [t.moon, pos(chart.moon)],
            [t.ascendant, pos(chart.ascendant)],
            [t.element, elements[chart.dominantElement]],
            [t.issued, issued],
          ].map(([k, v], i) => (
            <div key={k} className={i === 0 ? "col-span-2 min-w-0 sm:col-span-1" : "min-w-0"}>
              <dt className="font-mono text-[9px] tracking-[0.28em] text-[#EDE6DA]/45 uppercase">{k}</dt>
              <dd className="mt-1 font-mono leading-snug text-[13px]">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="overflow-hidden font-mono text-[10px] leading-relaxed tracking-[0.22em] whitespace-nowrap text-[#EDE6DA]/45 md:text-[11px]" aria-hidden>
          <p>{l1}</p>
          <p>{l2}</p>
        </div>
      </div>
    </article>
  );
}
