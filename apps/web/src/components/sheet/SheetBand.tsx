"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { EMBLEMS } from "@/lib/emblems";
import type { SkyChart } from "@/lib/sky-facts";
import { OnePage, SkyDot, SkyWheel } from "./Sky";
import { Levels } from "@/components/deep/Levels";
import { Icon } from "@/components/icons/Icon";
import { ROOM_BTN, ROOM_GHOST } from "@/components/tarot-room/kit";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import type { Gate } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import { matrixFacts } from "@/lib/matrix-facts";
import { numberFacts } from "@/lib/number-facts";
import { downloadPdf } from "@/lib/pdf/download";
import { keepWho, type Sheet, type SheetAbout, type SheetCfg, type SheetMain, type SheetSection, type SheetWho } from "@/lib/sheet";
import { track } from "@/lib/track";

const H = "font-display text-[clamp(1.8rem,4.4vw,2.7rem)] leading-[1.05] text-balance";
const P = "text-[17.5px] leading-[1.7] text-[#F3E9DD]/90";
export const SHEET_PATH = { site: { number: ["/numerology", "/numerology/couture"], matrix: ["/matrix", "/matrix/couture"], sky: ["/astrology/chart", "/astrology/chart/couture"] }, app: { number: ["/hovapp/oracle", "/hovapp/numbers-couture"], matrix: ["/hovapp/oracle", "/hovapp/matrix-couture"], sky: ["/hovapp/chart", "/hovapp/chart-couture"] } } as const;
const tone = (about: SheetAbout, couture: boolean) => (couture ? "bg-[#4a1735]" : about === "number" ? "bg-[#14212b]" : about === "sky" ? "bg-[#12172e]" : "bg-[#21101c]");
const Swatches = ({ list, big }: { list: string[]; big?: boolean }) => <span aria-hidden className="flex flex-wrap gap-2">{list.map((c) => <span key={c} className={cn("rounded-full ring-1 ring-white/30", big ? "h-9 w-9" : "h-6 w-6")} style={{ background: c }} />)}</span>;

/** Readings already asked for: going from life to clothes and back is immediate. */
const ready = new Map<string, Promise<Sheet>>();
function ask(about: SheetAbout, room: "classic" | "couture", lang: string, facts: unknown) {
  const id = JSON.stringify([about, room, lang, facts]);
  let p = ready.get(id);
  if (!p) { p = fetch("/api/sheet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ about, room, lang, facts }) }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Sheet>; }); ready.set(id, p); p.catch(() => ready.delete(id)); }
  return p;
}

/** A finished reading of numbers, Matrix (N67) or birth chart (N71), classic or Couture. The texts arrive already composed and translated from /api/sheet. */
export function SheetBand({ about, couture = false, who, cfg, other, gates, app, fold, below, onFlip, className }: { /** Changes side here, without another page (N92). */ onFlip?: () => void; about: SheetAbout; couture?: boolean; who: SheetWho; cfg: SheetCfg; /** The other room is open. */ other: boolean; gates?: Record<string, Gate>; app?: boolean; /** Opens with the first two; the rest after a tap (a page that holds other things too). */ fold?: boolean; /** The page shows the whole year further down, at this #anchor: here only the month of now and the next one. */ below?: string; className?: string }) {
  const t = useTranslations("SheetRoom"), locale = useLocale(), { media, emblems } = useSiteUi(), [s, setS] = useState<Sheet | null>(null), [bad, setBad] = useState(false), [again, setAgain] = useState(0), [at, setAt] = useState(0), [busy, setBusy] = useState(false), [shut, setShut] = useState(!!fold), refs = useRef<(HTMLElement | null)[]>([]);
  const sky = about === "sky", [chart, setChart] = useState<SkyChart | null>(null);
  // The sky needs the ephemeris: worked out here in the browser, a moment later than numbers and arcana.
  useEffect(() => {
    if (!sky) return;
    let off = false; setChart(null); setBad(false);
    void import("@/lib/sky-facts").then(({ skyChart }) => skyChart({ date: who.date, time: who.time ?? "", city: who.city ?? null })).then((c) => { if (!off) setChart(c); }, () => { if (!off) setBad(true); });
    return () => { off = true; };
  }, [sky, who, again]);
  const flips = !!onFlip, facts = useMemo(() => (sky ? (chart?.facts ?? null) : about === "number" ? numberFacts(who.date, who.name) : matrixFacts(who.date)), [sky, chart, about, who.date, who.name]), side = couture ? "couture" : "classic", k = `${about}.${side}` as const;
  useEffect(() => {
    setS(null); if (!facts) return;
    let off = false; setBad(false); keepWho(who);
    ask(about, side, locale, facts).then((x) => { if (off) return; setS(x); track(`sheet.${about}`); if (flips) void ask(about, side === "classic" ? "couture" : "classic", locale, facts).catch(() => {}); }, () => { if (!off) setBad(true); });
    return () => { off = true; };
  }, [about, side, locale, facts, who, again, flips]);
  useEffect(() => {
    if (!s) return;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }, { rootMargin: "-35% 0px -55% 0px" });
    refs.current.forEach((e) => e && io.observe(e));
    return () => io.disconnect();
  }, [s, shut]);
  const face = (m: SheetMain, sizes: string) => m.body && m.sign ? <><Image src={emblems?.[m.sign] || EMBLEMS[m.sign]} alt="" fill sizes={sizes} className="object-contain" /><span className="absolute -right-1 -bottom-1"><SkyDot body={m.body} className={cn("h-9 w-9 text-[18px] ring-[3px] sm:h-12 sm:w-12 sm:text-[24px]", couture ? "ring-[#4a1735]" : "ring-[#12172e]")} /></span></> : m.img ? <Image src={m.img} alt="" fill sizes={sizes} className="rounded-[8px] object-cover" /> : media?.[`number.${m.n}`] ? <Image src={media[`number.${m.n}`]!} alt="" fill sizes={sizes} className="object-contain" /> : <span className="flex h-full w-full items-center justify-center font-display text-[2.6rem] leading-none text-[#F0D9A4]">{m.n}</span>;
  const sections = (s?.sections ?? []).filter((x) => cfg[x.k as "pairs"] !== false), there = SHEET_PATH[app ? "app" : "site"][about], classicAt = sky ? "#sheet" : about === "number" ? "#numbers" : app ? "#matrix" : "#calc", hash = couture ? classicAt : "#sheet";
  // Who comes from the other room asked for this reading: it is open already.
  useEffect(() => { if (fold && location.hash === classicAt) setShut(false); }, [fold, classicAt]);
  const list = shut ? (s?.main ?? []).slice(0, 2) : (s?.main ?? []);
  const pdf = async () => {
    if (!s) return;
    setBusy(true);
    const L = [s.open, s.master ?? "", ...s.main.flatMap((m) => [sky ? `## ${m.label}: ${m.title}, ${m.n}°` : `## ${m.label}: ${m.n}, ${m.title}`, m.text, ...m.parts.map((p) => `${p.label}: ${p.text}`)]), ...sections.flatMap((x) => [`## ${x.title}`, ...x.rows.map((r) => `${r.label}${r.n && x.kind !== "rows" ? ` · ${r.n}` : ""}: ${r.text} ${r.note && x.kind === "line" ? r.note : ""}`.trim())]), `## ${t("most")}`, s.most, ...(cfg.steps && s.steps.length ? [`## ${t(`${k}.steps`)}`, ...s.steps] : [])];
    await downloadPdf({ title: t(`${k}.name`), kicker: "House of Venus", subtitle: who.name || new Date().toLocaleDateString(locale), body: L.filter(Boolean).join("\n\n"), footer: "House of Venus · houseofvenus.pl", file: `house-of-venus-${about}-${side}` }).catch(() => {});
    setBusy(false);
  };
  if (bad) return <div role="alert" className={cn("rounded-[28px] p-8 text-center text-[#F3E9DD]", tone(about, couture), className)}><p className={P}>{t("fail")}</p><button type="button" onClick={() => setAgain((x) => x + 1)} className={cn(ROOM_BTN, "mt-6")}>{t("go")}</button></div>;
  if (!s) return <div role="status" className={cn("flex min-h-[320px] items-center justify-center rounded-[28px] text-[18px] text-[#F3E9DD]/80", tone(about, couture), className)}><span className="animate-pulse">{t("busy")}</span></div>;
  return (
    <article className={cn("hov-rise relative rounded-[28px] px-5 py-10 text-left text-[#F3E9DD] sm:px-9 sm:py-14 lg:px-14 lg:py-18", tone(about, couture), className)}>
      <div className={cn(chart && "grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:gap-16")}>
      <header className="max-w-3xl">
        <h2 className="font-display text-[clamp(2.2rem,6vw,3.9rem)] leading-[1.02] text-balance">{t(`${k}.done`)}</h2>
        <p className="mt-5 text-[19px] leading-relaxed text-white/90">{s.open}</p>
        {s.master && <p className="mt-6 border-l-2 border-[#C9A46A] pl-5 font-display text-[clamp(1.3rem,3.4vw,1.65rem)] leading-snug">{s.master}</p>}
      </header>
      {chart && <SkyWheel chart={chart} />}
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label={t(`${k}.name`)} className="hidden lg:block">
          <ul className="sticky top-32 space-y-1.5">{list.map((m, i) => <li key={m.k}><button type="button" aria-current={at === i} onClick={() => refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" })} className={cn("flex min-h-13 w-full items-center gap-4 rounded-2xl px-3 text-left text-[16px] leading-tight transition-colors", at === i ? "bg-white/12" : "text-white/75 hover:bg-white/6")}>{m.body ? <SkyDot body={m.body} className="h-8 w-8 text-[17px]" /> : <span className="w-8 shrink-0 text-center font-display text-[1.7rem] text-[#F0D9A4]">{m.n}</span>}{m.label}</button></li>)}</ul>
        </nav>
        <ol className="min-w-0 space-y-12">
          {list.map((m, i) => (
            <li key={m.k} ref={(e) => { refs.current[i] = e; }} data-i={i} className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-5 gap-y-4 border-t border-white/15 pt-8 first:border-0 first:pt-0 sm:grid-cols-[132px_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-9">
              <span className={cn("relative block w-full self-start sm:row-span-2", m.img ? "aspect-[2/3] shadow-[0_22px_44px_-20px_rgba(0,0,0,.85)]" : "aspect-square")}>{face(m, "(min-width: 640px) 132px, 84px")}</span>
              <div className="min-w-0 self-center sm:self-start">
                <p className="text-[16px] leading-snug text-[#E3C98F]">{m.label}</p>
                <h3 className="mt-1 font-display text-[clamp(1.6rem,4vw,2.3rem)] leading-tight text-balance">{m.body ? m.title : `${m.n}. ${m.title}`}</h3>
                <p className="mt-1.5 text-[15.5px] leading-snug text-white/70">{m.hint}</p>
              </div>
              <div className="col-span-2 space-y-4 sm:col-span-1 sm:col-start-2">
                {m.swatch && <Swatches big list={m.swatch} />}
                <p className={P}>{m.text}</p>
                {m.parts.length > 0 && <dl className="space-y-2.5 border-l border-white/20 pl-5">{m.parts.map((p) => <div key={p.k}><dt className="inline text-[16.5px] text-[#E3C98F]">{p.label}:</dt> <dd className="inline text-[16.5px] leading-relaxed text-white/85">{p.text}</dd></div>)}</dl>}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {shut ? <button type="button" onClick={() => setShut(false)} className={cn(ROOM_BTN, "mt-10 max-sm:w-full")}>{t("whole")}</button> : <>
      {sections.map((x) => <Part key={x.k} x={x} now={t("now")} below={x.kind === "months" ? below : undefined} />)}

      <section className="mt-20 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0"><h2 className={H}>{t("most")}</h2><p className={cn(P, "mt-5")}>{s.most}</p>
          {s.venus && <div className="mt-8"><p className="text-[16px] text-[#E3C98F]">{t("venus")}</p><span role="img" aria-label={`${s.venus.n}/5`} className="mt-3 flex gap-1.5">{[1, 2, 3, 4, 5].map((i) => <Icon key={i} name="venus" className={cn("h-7 w-7", i <= s.venus!.n ? "text-[#E3C98F]" : "text-white/25")} />)}</span><p className={cn(P, "mt-3")}>{s.venus.text}</p></div>}
        </div>
        {cfg.steps && s.steps.length > 0 && <div className="min-w-0"><h2 className={H}>{t(`${k}.steps`)}</h2><ul className="mt-5 space-y-4">{s.steps.map((x) => <li key={x} className={cn(P, "flex gap-4")}><Icon name="check" className="mt-1.5 h-4.5 w-4.5 shrink-0 text-[#C9A46A]" />{x}</li>)}</ul></div>}
      </section>

      {cfg.bridge && other && (
        <section className="mt-20 rounded-[26px] border border-[#C9A46A]/45 bg-[linear-gradient(140deg,rgba(201,164,106,.16),rgba(0,0,0,.2))] p-6 sm:p-10">
          <h2 className={H}>{t(couture ? "toLife" : "toStyle")}</h2>
          <p className={cn(P, "mt-4 max-w-2xl")}>{t(sky ? (couture ? "toLifeSky" : "toStyleSky") : about === "matrix" ? (couture ? "toLifeArc" : "toStyleArc") : couture ? "toLifeText" : "toStyleText")}</p>
          {onFlip ? <button type="button" onClick={onFlip} className={cn(ROOM_BTN, "mt-7")}>{t(couture ? "toLifeBtn" : "toStyleBtn")}</button> : <Link href={`${there[couture ? 0 : 1]}${hash}`} className={cn(ROOM_BTN, "mt-7")}>{t(couture ? "toLifeBtn" : "toStyleBtn")}</Link>}
        </section>
      )}
      {about !== "sky" && <Levels about={about} couture={couture} subject={s.subject} data={{ numbers: Object.fromEntries(s.main.map((m) => [m.label, `${m.n} ${m.title}`])), facts }} show={cfg} gates={gates} app={app} path={`${there[couture ? 1 : 0]}${couture ? "#sheet" : classicAt}`} />}
      <div className="mt-14 flex flex-wrap gap-3"><button type="button" disabled={busy} onClick={() => void pdf()} className={ROOM_GHOST}><Icon name="journal" className="h-4 w-4" />{t(busy ? "pdfBusy" : "pdf")}</button>{chart && <OnePage chart={chart} sheet={s} who={who} />}</div>
      <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-white/65">{t("foot")}</p>
      </>}
    </article>
  );
}

function Part({ x: whole, now, below }: { x: SheetSection; now: string; below?: string }) {
  // On a phone the long lists open with what matters now; the rest is one tap away.
  const t = useTranslations("SheetRoom"), x = below ? { ...whole, title: t("below.t"), lead: t("below.d"), rows: whole.rows.slice(0, 2) } : whole, [all, setAll] = useState(false), cur = Math.max(0, x.rows.findIndex((r) => r.now)), long = (x.kind === "line" || x.kind === "months") && x.rows.length > 3;
  const away = (i: number) => long && !all && !(x.kind === "line" ? i === cur || i === cur + 1 : i < 3) && "max-md:hidden";
  const chip = <span className="rounded-full bg-[#C9A46A] px-3 py-0.5 text-[14px] text-[#1A0A14]">{now}</span>;
  return (
    <section className="mt-20">
      <h2 className={H}>{x.title}</h2>
      {x.lead && <p className={cn(P, "mt-4 max-w-2xl")}>{x.lead}</p>}
      {x.kind === "pairs" && <ul className="mt-7 grid gap-x-14 gap-y-7 lg:grid-cols-2">{x.rows.map((r) => <li key={r.label + r.note}><p className="flex flex-wrap items-baseline gap-x-4"><span className="font-display text-[1.75rem] text-[#F0D9A4]">{r.label}</span><span className="text-[15.5px] text-white/70">{r.note}</span></p><p className={cn(P, "mt-1")}>{r.text}</p></li>)}</ul>}
      {x.kind === "rows" && <ul className="mt-7 grid gap-x-14 gap-y-6 md:grid-cols-2">{x.rows.map((r) => <li key={r.label}><p className="font-display text-[1.45rem] text-[#F0D9A4]">{r.label}</p><p className={cn(P, "mt-1")}>{r.text}</p></li>)}</ul>}
      {x.kind === "line" && <ol className="mt-8 grid gap-4 md:grid-cols-2">{x.rows.map((r, i) => <li key={r.label} aria-current={r.now || undefined} className={cn(away(i), "rounded-[22px] border p-5 sm:p-6", r.now ? "border-[#C9A46A] bg-white/8" : "border-white/18")}><p className="flex flex-wrap items-center gap-x-4 gap-y-2"><span className="font-display text-[2.3rem] leading-none text-[#F0D9A4]">{r.n}</span><span className="text-[17px]">{r.label}</span>{r.now && chip}</p>{r.swatch && <span className="mt-4 block"><Swatches list={r.swatch} /></span>}<p className="mt-3 text-[17px] leading-[1.65] text-white/90">{r.text}</p>{r.note && <p className="mt-2.5 text-[16px] leading-relaxed text-white/72">{r.note}</p>}</li>)}</ol>}
      {x.kind === "months" && <ol className="mt-7 grid gap-x-14 md:grid-cols-2">{x.rows.map((r, i) => <li key={r.label} className={cn(away(i), "grid grid-cols-[48px_minmax(0,1fr)] gap-x-4 border-t border-white/15 py-4")}><span className="font-display text-[1.9rem] leading-none text-[#F0D9A4]">{r.n}</span><div className="min-w-0"><p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[17px] first-letter:uppercase"><span className="first-letter:uppercase">{r.label}</span>{r.swatch && <Swatches list={r.swatch} />}{r.now && chip}</p><p className="mt-1 text-[16.5px] leading-relaxed text-white/82">{r.text}</p></div></li>)}</ol>}
      {below && <a href={below} className={cn(ROOM_GHOST, "mt-6 w-full sm:w-auto")}>{t("below.go")}</a>}
      {long && !all && <button type="button" onClick={() => setAll(true)} className={cn(ROOM_GHOST, "mt-6 md:hidden")}>{t("wall.all", { n: x.rows.length })}</button>}
    </section>
  );
}
