"use client";
// D36 (switch «tripMode», 25/12/2026): travel mode. Dates and place, then every day of the trip with its card and its Moon, three cards to draw, the list of the
// suitcase and six short guides. All of it is on the page already or worked out on the phone, so it goes on without a network.
import { CardName } from "@/components/matrix/CardName";
import { longitudeOf } from "@hov/astro/cycles";
import type { Sign } from "@hov/astro/zodiac";
import { moonPhase } from "@hov/astro";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { GOLD_BTN, H2, lineOf, Opening } from "@/components/mine/kit";
import { Icon } from "@/components/icons/Icon";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { packing } from "@/components/shop/Suitcase";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { dayCard } from "@/lib/day-card";
import { type PackMeta, packable, packMeta, type PackState, packState, runPack } from "@/lib/offline/pack";
import { pickLang } from "@/lib/tarot";

const KEY = "hov.trip.v1", MAX = 30, HOUR = 3_600_000;
const PLACES = ["sea", "city", "mountain", "country", "party"] as const, AIR = ["warm", "mild", "cold"] as const, GUIDES = ["crease", "plane", "wash", "kit", "layers", "lost"] as const;
type Trip = { to: string; a: string; b: string; place: (typeof PLACES)[number]; air: (typeof AIR)[number]; done: string[]; own: string[]; drawn: { n: number; rev: boolean }[]; q: string };
export type TripCard = { up: string; rev: string; tip: string };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const noon = (s: string) => new Date(`${s}T12:00:00`);
const plus = (s: string, n: number) => { const d = noon(s); d.setDate(d.getDate() + n); return iso(d); };
const EMPTY: Trip = { to: "", a: "", b: "", place: "city", air: "mild", done: [], own: [], drawn: [], q: "" };
function read(): Trip | null {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Trip> | null; return v && typeof v.a === "string" ? { ...EMPTY, ...v } : null; } catch { return null; }
}
const PAGES = [["/hovapp/cabin", "bag", "cabin"], ["/hovapp/stains", "drops", "stains"], ["/hovapp/sos", "star", "sos"], ["/hovapp/uniform", "shop", "uniform"]] as const;

export function TripMode({ app = false, cards, signsIn, pages = [] }: { app?: boolean; /** The 22 major arcana, 1–22. */ cards: Record<number, TripCard>; signsIn: Record<Sign, string>; /** Pages of the app that are open and work without a network. */ pages?: string[] }) {
  const t = useTranslations("TripMode"), ts = useTranslations("Suitcase"), locale = useLocale(), lang = pickLang(locale), birth = useBirth(), { arcana } = useOracle();
  const [trip, setTrip] = useState<Trip>(EMPTY), [ready, setReady] = useState(false), [at, setAt] = useState(0), [more, setMore] = useState("");
  useEffect(() => {
    const today = iso(new Date()), kept = read(), v = kept ?? { ...EMPTY, a: today, b: plus(today, 4) };
    setTrip(v); setReady(true);
    const i = Math.round((noon(today).getTime() - noon(v.a).getTime()) / (24 * HOUR)); if (i > 0 && today <= v.b) setAt(i);
  }, []);
  const put = useCallback((p: Partial<Trip>) => setTrip((x) => { const n = { ...x, ...p }; if (n.b < n.a) n.b = n.a; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* storage blocked */ } return n; }), []);
  const seed = birth.date || "guest", card = (n: number) => arcana.find((a) => a.n === n) ?? arcana[0]!;
  const days = useMemo(() => {
    if (!trip.a) return [];
    const n = Math.min(MAX, Math.max(1, Math.round((noon(trip.b).getTime() - noon(trip.a).getTime()) / (24 * HOUR)) + 1));
    return Array.from({ length: n }, (_, i) => { const day = plus(trip.a, i), d = noon(day), p = moonPhase(d); return { day, d, n: dayCard(day, seed), moon: signAt(longitudeOf("Moon", d)) as Sign, phase: p.angle < 12 || p.angle > 348 ? "new" : Math.abs(p.angle - 180) < 12 ? "full" : p.angle < 180 ? "up" : "down" }; });
  }, [trip.a, trip.b, seed]);
  const now = days[Math.min(at, days.length - 1)], items = useMemo(() => packing(trip.place, Math.max(1, days.length), trip.air), [trip.place, trip.air, days.length]);
  const all = [...items.map((i) => ({ id: i.k as string, text: `${i.n} × ${ts(`item.${i.k}` as "item.top")}`, own: false })), ...trip.own.map((x) => ({ id: `own:${x}`, text: x, own: true }))], left = all.filter((x) => !trip.done.includes(x.id)).length;
  const draw = () => { const pool = Array.from({ length: 22 }, (_, i) => i + 1), out: Trip["drawn"] = []; for (let i = 0; i < 3; i++) { const k = Math.floor(Math.random() * pool.length); out.push({ n: pool.splice(k, 1)[0]!, rev: Math.random() < 0.3 }); } put({ drawn: out }); };
  const addOwn = () => { const v = more.trim().slice(0, 60); if (!v || trip.own.includes(v) || trip.own.length > 39) return; put({ own: [...trip.own, v] }); setMore(""); };
  const line = lineOf(app), chip = (on: boolean) => cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", on ? "border-gold bg-gold text-[#1A1210]" : app ? "border-white/25" : "border-hairline hover:border-ink");
  const dark = "mt-1 h-13 w-full border-b border-white/35 bg-transparent text-[18px] text-white outline-none [color-scheme:dark] focus:border-[#C9A46A] placeholder:text-white/45";
  const field = cn("h-14 rounded-xl border bg-transparent px-4 text-[17px] outline-none focus:border-[#C9A46A]", app ? "border-white/25 [color-scheme:dark] placeholder:text-white/45" : "border-ink/30 placeholder:text-ink/45");
  const day = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(lang, o);
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening pic="travel" title={t("title")} lead={t("lead")} glow="#123044">
        <div className="mt-8 grid max-w-2xl gap-x-6 gap-y-5 sm:grid-cols-2">
          <label className="block sm:col-span-2"><span className="text-[16px] text-white/80">{t("to")}</span><input value={trip.to} maxLength={60} placeholder={t("toPh")} onChange={(e) => put({ to: e.target.value })} className={dark} /></label>
          <label className="block"><span className="text-[16px] text-white/80">{t("from")}</span><input type="date" value={trip.a} onChange={(e) => { if (e.target.value) { put({ a: e.target.value }); setAt(0); } }} className={dark} /></label>
          <label className="block"><span className="text-[16px] text-white/80">{t("until")}</span><input type="date" value={trip.b} min={trip.a || undefined} max={trip.a ? plus(trip.a, MAX - 1) : undefined} onChange={(e) => { if (e.target.value) put({ b: e.target.value }); }} className={dark} /></label>
        </div>
        <KeepHere app={app} cards={arcana.map((a) => (typeof a.image === "string" ? a.image : a.image.src))} />
      </Opening>

      {ready && now && (
        <section>
          <h2 className={H2}>{trip.to ? t("daysIn", { place: trip.to }) : t("days")}</h2>
          <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("daysX")}</p>
          <div role="group" aria-label={t("days")} className="-mx-5 mt-7 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-3 [scrollbar-width:thin] sm:mx-0 sm:px-0">
            {days.map((x, i) => <button key={x.day} type="button" aria-pressed={x === now} onClick={() => setAt(i)} className={cn("min-w-[4.6rem] shrink-0 snap-start rounded-2xl border px-3 py-3 text-center transition-colors", x === now ? "border-gold bg-gold text-[#1A1210]" : line)}><span className="block text-[15px] opacity-80">{day(x.d, { weekday: "short" })}</span><span className="block font-display text-[1.7rem] leading-none">{x.d.getDate()}</span><SignGlyph sign={x.moon} className="mx-auto mt-1.5 h-5 w-5" /></button>)}
          </div>
          <div className={cn("mt-7 grid gap-8 border-t pt-8 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-12 lg:grid-cols-[240px_minmax(0,1fr)]", line)}>
            <span className="relative mx-auto block aspect-[2/3] w-[170px] overflow-hidden rounded-xl bg-[#F3EEE6] shadow-[0_24px_50px_-24px_rgba(0,0,0,.7)] sm:w-full"><CardImage src={card(now.n).image} alt={card(now.n).full[lang]} sizes="240px" /></span>
            <div className="min-w-0">
              <p className="text-[16.5px] opacity-75">{day(now.d, { weekday: "long", day: "numeric", month: "long" })}</p>
              <h3 className="mt-1 font-display text-[clamp(2rem,5vw,3.2rem)] leading-[1.02]"><CardName t={card(now.n).full[lang]} /></h3>
              <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed">{cards[now.n]!.up}</p>
              <p className="mt-3 max-w-2xl font-display text-[1.45rem] leading-snug text-gold">{cards[now.n]!.tip}</p>
              <dl className="mt-7 grid gap-x-10 gap-y-6 lg:grid-cols-2">
                <div><dt className="text-[16px] text-gold">{t("moonIn", { sign: signsIn[now.moon] })} · {t(`phase.${now.phase}`)}</dt><dd className="mt-1 text-[17px] leading-relaxed">{t(`moon.${now.moon}`)}</dd></div>
                <div><dt className="text-[16px] text-gold">{t("wear")}</dt><dd className="mt-1 text-[17px] leading-relaxed">{card(now.n).style[lang]}</dd></div>
              </dl>
            </div>
          </div>
        </section>
      )}

      <section className={cn("border-t pt-12", line)}>
        <h2 className={H2}>{t("drawT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("drawX")}</p>
        <div className="mt-6 flex max-w-2xl flex-col gap-4 sm:flex-row sm:items-end"><label className="min-w-0 flex-1"><span className="text-[16px] opacity-80">{t("q")}</span><input value={trip.q} maxLength={140} placeholder={t("qPh")} onChange={(e) => put({ q: e.target.value })} className={cn(field, "mt-2 w-full")} /></label><button type="button" onClick={draw} className={cn(GOLD_BTN, "shrink-0")}>{trip.drawn.length ? t("again") : t("draw")}</button></div>
        {trip.drawn.length === 3 && (
          <ol aria-live="polite" className="mt-9 grid gap-9 md:grid-cols-3 md:gap-8">{trip.drawn.map((c, i) => <li key={`${i}-${c.n}`} className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-5 md:block"><span className={cn("relative block aspect-[2/3] w-full self-start overflow-hidden rounded-lg bg-[#F3EEE6] shadow-[0_18px_36px_-20px_rgba(0,0,0,.7)] md:w-36", c.rev && "rotate-180")}><CardImage src={card(c.n).image} alt="" sizes="144px" /></span><div className="min-w-0 md:mt-5"><p className="text-[16px] text-gold">{t(`pos.${(["now", "block", "advice"] as const)[i]!}`)}</p><h3 className="mt-0.5 font-display text-[1.7rem] leading-tight"><CardName t={card(c.n).full[lang]} />{c.rev && <span className="text-[0.62em] opacity-70"> · {t("reversed")}</span>}</h3><p className="mt-2 text-[17px] leading-relaxed">{i === 2 ? cards[c.n]!.tip : c.rev ? cards[c.n]!.rev : cards[c.n]!.up}</p></div></li>)}</ol>
        )}
      </section>

      <section className={cn("grid gap-10 border-t pt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16", line)}>
        <div>
          <h2 className={H2}>{t("bagT")}</h2><p className="mt-4 text-[17.5px] leading-relaxed opacity-85">{t("bagX", { n: Math.max(1, days.length) })}</p>
          <div role="group" aria-label={ts("where")} className="mt-6 flex flex-wrap gap-2">{PLACES.map((p) => <button key={p} type="button" aria-pressed={p === trip.place} onClick={() => put({ place: p })} className={chip(p === trip.place)}>{ts(`place.${p}`)}</button>)}</div>
          <div role="group" aria-label={ts("weather")} className="mt-3 flex flex-wrap gap-2">{AIR.map((a) => <button key={a} type="button" aria-pressed={a === trip.air} onClick={() => put({ air: a })} className={chip(a === trip.air)}>{ts(`air.${a}`)}</button>)}</div>
        </div>
        <div>
          <p aria-live="polite" className="font-display text-[1.5rem] leading-tight">{left ? t("left", { n: left }) : t("packed")}</p>
          <ul className={cn("mt-3 border-b", line)}>{all.map((x) => { const on = trip.done.includes(x.id); return <li key={x.id} className={cn("flex items-center border-t", line)}><label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-4 py-2 text-[17px]"><input type="checkbox" checked={on} onChange={() => put({ done: on ? trip.done.filter((y) => y !== x.id) : [...trip.done, x.id] })} className="h-6 w-6 shrink-0 accent-[#C9A46A]" /><span className={cn("min-w-0 break-words", on && "line-through opacity-50")}>{x.text}</span></label>{x.own && <button type="button" onClick={() => put({ own: trip.own.filter((y) => `own:${y}` !== x.id), done: trip.done.filter((y) => y !== x.id) })} aria-label={t("remove", { name: x.text })} className="grid h-12 w-12 shrink-0 place-items-center"><Icon name="close" className="h-5 w-5" /></button>}</li>; })}</ul>
          <form className="mt-5 flex gap-3" onSubmit={(e) => { e.preventDefault(); addOwn(); }}><input value={more} maxLength={60} aria-label={t("own")} placeholder={t("ownPh")} onChange={(e) => setMore(e.target.value)} className={cn(field, "min-w-0 flex-1")} /><button type="submit" className={cn("h-14 shrink-0 rounded-full border px-6 text-[16px]", app ? "border-white/30" : "border-ink/40 hover:border-ink")}>{t("add")}</button></form>
        </div>
      </section>

      <section className={cn("border-t pt-12", line)}>
        <h2 className={H2}>{t("guidesT")}</h2>
        <div className={cn("mt-7 border-b", line)}>{GUIDES.map((g) => <details key={g} className={cn("group border-t", line)}><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 font-display text-[clamp(1.4rem,3.6vw,1.9rem)] leading-tight [&::-webkit-details-marker]:hidden">{t(`g.${g}.t`)}<Icon name="plus" className="h-6 w-6 shrink-0 text-gold transition-transform group-open:rotate-45" /></summary><ol className="max-w-3xl space-y-3 pb-7 text-[17.5px] leading-relaxed">{(["1", "2", "3", "4"] as const).map((k, i) => <li key={k} className="grid grid-cols-[1.75rem_minmax(0,1fr)]"><span className="font-display text-gold">{i + 1}</span><span>{t(`g.${g}.${k}`)}</span></li>)}</ol></details>)}</div>
        {app ? (
          <ul className="mt-8 grid gap-x-10 sm:grid-cols-2">{PAGES.filter((p) => pages.includes(p[0])).map(([href, icon, k]) => <li key={href}><Link href={href} className={cn("flex min-h-16 items-center gap-4 border-b py-3 text-[17px]", line)}><Icon name={icon} className="h-6 w-6 shrink-0 text-gold" /><span className="min-w-0 flex-1">{t(`p.${k}`)}</span><Icon name="arrow" className="h-5 w-5 shrink-0" /></Link></li>)}</ul>
        ) : <p className="mt-8 max-w-2xl text-[17px] leading-relaxed">{t("inApp")} <Link href="/hovapp/travel" className="underline decoration-gold underline-offset-[6px]">{t("openApp")}</Link></p>}
      </section>
    </div>
  );
}

/** «Keep it on this phone»: in the app the whole copy of the app, on the site this page alone. */
function KeepHere({ app, cards }: { app: boolean; cards: string[] }) {
  const t = useTranslations("TripMode"), locale = useLocale(), [can, setCan] = useState(false), [ok, setOk] = useState(false), [s, setS] = useState<PackState>({ state: "idle", done: 0, total: 0 }), [bad, setBad] = useState(false);
  useEffect(() => {
    if (!packable()) return;
    let live = true; setCan(true);
    const look = () => void (app ? packMeta().then((m: PackMeta | null) => !!m && m.locale === locale) : caches.match(location.pathname).then((r) => !!r && localStorage.getItem("hov.trip.kept") === locale)).then((v) => { if (live) setOk(v); }).catch(() => undefined);
    look(); setS(packState());
    const on = (e: Event) => { const d = (e as CustomEvent<PackState>).detail; setS(d); if (d.state !== "run") look(); };
    window.addEventListener("hov:pack", on); return () => { live = false; window.removeEventListener("hov:pack", on); };
  }, [app, locale]);
  const page = async () => {
    setBad(false); setS({ state: "run", done: 0, total: 1 });
    try {
      const c = await caches.open("hov-v2"), files = [...new Set(performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.startsWith(location.origin) && /\/_next\/static\/|\/i18n\/|\/media\/|\/brand\//.test(u)))];
      const html = await fetch(location.pathname, { credentials: "same-origin", cache: "no-store" }); if (!html.ok) throw new Error("page"); await c.put(location.pathname, html);
      const pics = cards.filter((u) => u.startsWith("/")), all = [...files, ...pics]; let done = 0;
      for (let i = 0; i < all.length; i += 6) { await Promise.all(all.slice(i, i + 6).map(async (u) => { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } })); done += 6; setS({ state: "run", done: Math.min(done, all.length), total: all.length }); }
      try { localStorage.setItem("hov.trip.kept", locale); } catch { /* storage blocked */ }
      setOk(true); setS({ state: "idle", done: 0, total: 0 });
    } catch { setBad(true); setS({ state: "error", done: 0, total: 0 }); }
  };
  if (!can) return <p className="mt-7 text-[16px] text-white/75">{t("keepNo")}</p>;
  const run = s.state === "run", pct = s.total ? Math.min(99, Math.floor((s.done / s.total) * 100)) : 0;
  return (
    <div className="mt-8 max-w-2xl">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" disabled={run} onClick={() => void (app ? runPack(locale, ok) : page())} className={GOLD_BTN}>{run ? t("keeping", { p: pct }) : ok ? t("refresh") : t("keep")}</button><p role="status" className="min-w-0 flex-1 basis-56 text-[16px] leading-snug text-white/80">{bad || s.state === "error" || s.state === "full" ? t(s.state === "full" ? "full" : "fail") : ok ? t("kept") : t(app ? "keepX" : "keepSite")}</p></div>
      {run && <span aria-hidden className="mt-4 block h-1.5 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-[#C9A46A] transition-[width] duration-300" style={{ width: `${pct}%` }} /></span>}
    </div>
  );
}
