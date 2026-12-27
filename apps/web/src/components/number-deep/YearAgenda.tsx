"use client";
/* eslint-disable @next/next/no-img-element */
// G36 (switch «yearAgenda»): the agenda of a year with her numbers, Moons and arcana. On the page the whole year; the PDF, illustrated or classic, is made on her device.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Night, useBorn } from "@/components/cycles/kit";
import { useOracle } from "@/components/matrix/OracleProvider";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { useUiMedia } from "@/components/ui/SiteUi";
import type { NumTexts } from "@/lib/brain/number-deep";
import { cn } from "@/lib/cn";
import { lightUrl } from "@/lib/light-img";
import { personalCycles } from "@/lib/numerology";
import { saveBlob } from "@/lib/pdf/download";
import { jpegBytes } from "@/lib/report-visuals";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { agendaOf } from "@/lib/year-agenda";

const N9 = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const, src = (x: unknown) => (typeof x === "string" ? x : (x as { src?: string } | null)?.src) ?? "";
/** The Moon as a small drawing: new, first quarter, full, last quarter. */
const Moon = ({ q }: { q: number }) => <svg viewBox="0 0 20 20" className="inline-block h-4 w-4 align-[-2px]" aria-hidden><circle cx="10" cy="10" r="8.5" fill={q === 2 ? "#F1DCA9" : "#2a1a26"} stroke="#C9A46A" strokeWidth="1" />{(q === 1 || q === 3) && <path d={`M10 1.5A8.5 8.5 0 0 ${q === 1 ? 1 : 0} 10 18.5Z`} fill="#F1DCA9" />}</svg>;
export function YearAgenda({ texts: x, app }: { texts: NumTexts; app?: boolean }) {
  const t = useTranslations("YearAgenda"), ts = useTranslations("Signs"), lc = useLocale(), lang = pickLang(lc), b = useBorn(), line = lineOf(app), { arcanum } = useOracle(), { profile } = useAuth(), pic = useUiMedia("open.agenda");
  const [now, setNow] = useState(0), [year, setYear] = useState(0), [style, setStyle] = useState<"lux" | "classic">("lux"), [size, setSize] = useState<"A4" | "A5">("A4"), [name, setName] = useState<string | null>(null), [busy, setBusy] = useState<"" | "save" | "print">(""), [bad, setBad] = useState(false);
  useEffect(() => { const d = new Date(); setNow(d.getFullYear()); setYear(d.getMonth() > 8 ? d.getFullYear() + 1 : d.getFullYear()); }, []);
  const birth = b.born?.date ?? "", months = useMemo(() => (birth && year ? agendaOf(birth, year) : []), [birth, year]), yn = birth && year ? personalCycles(birth, new Date(year, 6, 1)).year : 0, owner = name ?? ((profile?.full_name as string | null) ?? "").trim();
  const month = (m: number, f: "long" | "short" = "long") => new Date(2027, m, 15).toLocaleDateString(lc, { month: f }), day = (d: number) => new Date(2027, 1, d).toLocaleDateString(lc, { weekday: "short" }).replace(".", "");
  const make = async (print: boolean) => {
    if (!months.length || busy) return; setBusy(print ? "print" : "save"); setBad(false); track("agenda.pdf"); const tab = print ? window.open("", "_blank") : null;
    try {
      const { agendaPdf } = await import("@/lib/pdf/agenda-pdf"), arcs: Record<number, Uint8Array> = {};
      if (style === "lux") await Promise.all([...new Set(months.map((m) => m.arc))].map(async (n) => { const g = src(arcanum(n).image), by = g ? await jpegBytes(lightUrl(g, 640), 420) : null; if (by) arcs[n] = by; }));
      const bytes = await agendaPdf({ year, yearNumber: yn, months, style, size, cover: style === "lux" && pic ? await jpegBytes(lightUrl(src(pic), 1200), 1400) : null, arcs, t: {
        title: t("pdf.title"), owner: owner || undefined, sub: t("pdf.sub"), yearT: t("pdf.year", { year }), yearX: t("pdf.yearX"), heads: [t("h.month"), t("h.number"), t("h.arc"), t("h.new"), t("h.full")], months: Array.from({ length: 12 }, (_, m) => month(m)), week: [1, 2, 3, 4, 5, 6, 7].map(day), notes: t("pdf.notes"), intent: t("pdf.intent"), day: t("h.day"), monthNumber: t("h.no"), moonT: t("h.moon"), readT: t("pdf.readT"), readX: t("pdf.readX"), doT: t("pdf.yes"), noT: t("pdf.no"), moon: [t("q.0"), t("q.1"), t("q.2"), t("q.3")],
        n: Object.fromEntries(N9.map((k) => [k, { t: t(`n.${k}.t`), x: t(`n.${k}.x`), wear: t(`n.${k}.w`), yes: x.say[`day.${k}.do`] ?? "", no: x.say[`day.${k}.no`] ?? "" }])), arc: (n) => { const a = arcanum(n); return { name: a.full[lang], x: `${a.keywords[lang].join(", ").replace(/^./, (c) => c.toUpperCase())}.` }; }, signs: Object.fromEntries(["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"].map((s) => [s, ts(s as "aries")])), hour: (d) => d.toLocaleTimeString(lc, { hour: "2-digit", minute: "2-digit" }), site: "houseofvenus.pl" } });
      const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
      if (tab) { const u = URL.createObjectURL(blob); tab.location.href = u; setTimeout(() => URL.revokeObjectURL(u), 120_000); } else saveBlob(blob, `house-of-venus-${t("pdf.file")}-${year}-${size.toLowerCase()}.pdf`);
    } catch (e) { if (process.env.NODE_ENV !== "production") console.error("agenda", e); tab?.close(); setBad(true); }
    setBusy("");
  };
  const pill = (on: boolean) => cn("min-h-12 rounded-full border px-5 text-[16.5px] transition-colors", on ? "border-gold bg-gold/18" : cn(line, "hover:border-gold/60")), first = months[0];
  return (
    <div className="space-y-14 md:space-y-20">
      <Night pic="agenda" b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#3b1a3a">
        {yn > 0 ? <div className="mt-6"><p className="text-[17px] text-white/75">{t("yearIs", { year })}</p><div className="mt-2 flex flex-wrap items-end gap-x-7 gap-y-3"><span className="font-display text-[clamp(5rem,16vw,9rem)] leading-[0.78] text-[#E8CB8F] tabular-nums">{yn}</span><div className="max-w-xl"><p className="font-display text-[clamp(1.6rem,4vw,2.4rem)] leading-tight">{t(`n.${yn as 1}.t`)}</p><p className="mt-2 text-[17.5px] leading-relaxed text-white/85">{t(`n.${yn as 1}.x`)}</p></div></div>
          <div role="group" aria-label={t("which")} className="mt-8 flex flex-wrap gap-2.5">{[now, now + 1].map((y) => <button key={y} type="button" aria-pressed={y === year} onClick={() => setYear(y)} className={cn("min-h-12 rounded-full border px-6 text-[17px] tabular-nums", y === year ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-white/55")}>{y}</button>)}</div></div> : undefined}
      </Night>
      {!!first && <section className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
        <div><h2 className={H2}>{t("printT")}</h2><p className="mt-4 text-[17.5px] leading-relaxed opacity-85">{t("printX")}</p>
          <label className="mt-7 block"><span className="text-[16px] opacity-75">{t("name")}</span><input value={owner} maxLength={60} onChange={(e) => setName(e.target.value)} className={cn("mt-2 block h-13 w-full max-w-sm rounded-full border bg-transparent px-5 text-[17px] outline-none focus:border-gold", line)} /></label>
          <div className="mt-6"><p className="text-[16px] opacity-75">{t("size")}</p><div role="group" aria-label={t("size")} className="mt-2 flex flex-wrap gap-2.5">{(["A4", "A5"] as const).map((k) => <button key={k} type="button" aria-pressed={k === size} onClick={() => setSize(k)} className={pill(k === size)}>{t(`s.${k}`)}</button>)}</div></div>
          <div className="mt-8 flex flex-wrap items-center gap-3"><button type="button" disabled={!!busy} onClick={() => void make(false)} className={GOLD_BTN}>{busy === "save" ? t("wait") : t("save")}</button><button type="button" disabled={!!busy} onClick={() => void make(true)} className={cn(pill(false), "disabled:opacity-50")}>{busy === "print" ? t("wait") : t("print")}</button></div>
          {bad && <p role="alert" className="mt-4 text-[16px]">{t("bad")}</p>}<p className="mt-5 text-[15.5px] leading-relaxed opacity-70">{t("private")}</p>
        </div>
        <div role="radiogroup" aria-label={t("style")} className="grid grid-cols-2 gap-4 sm:gap-7">{(["lux", "classic"] as const).map((k) => { const on = k === style, lux = k === "lux"; return (
          <button key={k} type="button" role="radio" aria-checked={on} onClick={() => setStyle(k)} className="group text-left">
            <span aria-hidden className={cn("relative block aspect-[595/842] overflow-hidden rounded-[10px] shadow-xl ring-offset-4 ring-offset-transparent transition-shadow", lux ? "bg-[#FBF6EE] text-[#21121b]" : "bg-white text-[#151516]", on ? "ring-2 ring-gold" : "ring-1 ring-black/10")}>
              {lux ? <><span className="absolute inset-x-0 top-0 block h-[27%] bg-[#160b13] p-[7%] text-[#F6ECDF]"><span className="block font-display text-[clamp(1.1rem,3.6vw,1.9rem)] leading-none first-letter:uppercase">{month(first.m)}</span><span className="mt-[4%] block font-display text-[clamp(1.4rem,4.6vw,2.4rem)] leading-none text-[#E3C98F]">{first.n}</span>{src(arcanum(first.arc).image) && <img src={lightUrl(src(arcanum(first.arc).image), 256)} alt="" className="absolute top-[12%] right-[7%] h-[78%] w-auto rounded-[2px] object-cover" />}</span><span className="absolute inset-x-[7%] top-[32%] bottom-[24%] grid grid-cols-7 border-t border-[#C9A46A]">{Array.from({ length: Math.ceil((first.first + first.days.length) / 7) * 7 }, (_, i) => { const d = i - first.first + 1, n = first.days[d - 1]; return <span key={i} className={cn("relative border-b border-[#e2d3bb] text-[clamp(.42rem,1.1vw,.62rem)] leading-none", (n === 6 || n === first.n) && "bg-[#f5e9d3]")}>{n && <><span className="absolute top-[14%] left-[10%] font-display">{d}</span><span className="absolute right-[10%] bottom-[12%] text-[#a87d3c]">{n}</span></>}</span>; })}</span></>
                : <><span className="absolute inset-x-[7%] top-[6%] flex items-start justify-between border-b border-black pb-[4%]"><span className="font-display text-[clamp(1.1rem,3.6vw,1.9rem)] leading-none first-letter:uppercase">{month(first.m)}</span><span className="font-display text-[clamp(1.4rem,4.6vw,2.4rem)] leading-none">{first.n}</span></span><span className="absolute inset-x-[7%] top-[20%] bottom-[7%] flex flex-col">{first.days.slice(0, 22).map((n, i) => <span key={i} className={cn("flex flex-1 items-center gap-[6%] border-b border-black/15 text-[clamp(.42rem,1.1vw,.62rem)] leading-none", (first.first + i) % 7 > 4 && "bg-black/5")}><span className="w-[8%] text-right font-medium">{i + 1}</span><span className="w-[10%] opacity-60">{day(((first.first + i) % 7) + 1)}</span><span className="font-display">{n}</span></span>)}</span></>}
            </span>
            <span className={cn("mt-4 block font-display text-[1.45rem] leading-tight", on && "text-gold")}>{t(`st.${k}.t`)}</span><span className="mt-1 block text-[16px] leading-relaxed opacity-80">{t(`st.${k}.x`)}</span>
          </button>); })}</div>
      </section>}
      {months.length > 0 && <section><h2 className={H2}>{t("allT", { year })}</h2>
        <ul className="mt-8 grid gap-x-14 md:grid-cols-2">{months.map((m) => <li key={m.m} className={cn("grid grid-cols-[3.4rem_minmax(0,1fr)] gap-x-5 border-t py-7", line)}><span className="font-display text-[3.4rem] leading-[0.85] text-gold tabular-nums">{m.n}</span><div className="min-w-0"><h3 className="font-display text-[1.6rem] leading-tight first-letter:uppercase">{month(m.m)}</h3><p className="text-[16.5px] text-gold">{t(`n.${m.n as 1}.t`)}</p><p className="mt-2 text-[17px] leading-relaxed">{t(`n.${m.n as 1}.x`)}</p><p className="mt-2.5 text-[16px] leading-relaxed opacity-80">{t("arc", { name: arcanum(m.arc).full[lang] })}</p><p className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-[16px] opacity-80">{m.moons.filter((q) => q.q % 2 === 0).map((q) => <span key={q.d} className="inline-flex items-center gap-2"><Moon q={q.q} />{t("moonAt", { d: q.d, sign: ts(q.sign) })}</span>)}</p></div></li>)}</ul></section>}
    </div>
  );
}
