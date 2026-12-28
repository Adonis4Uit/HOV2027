"use client";
// C21 (switch «lifeLine»): the great passages of a life, from 12 to 84, on one gold line with her own dates.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { bornAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { type LifeEvent, lifeEvents, type LifeWho } from "@/lib/life-line";
import { PlanetDot } from "./HousesRing";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "./kit";

const PARTS = [[0, 28], [28, 42], [42, 58], [58, 120]] as const, YEAR = 365.2425 * 864e5, FROM = 10, TO = 86;
const at = (age: number) => `${(((Math.min(TO, Math.max(FROM, age)) - FROM) / (TO - FROM)) * 100).toFixed(2)}%`;
/** Chiron and the node have no disc of their own among the planets: drawn here. */
function Who({ who, className }: { who: LifeWho; className?: string }) {
  if (who !== "Chiron" && who !== "Node") return <PlanetDot body={who} className={className} />;
  return <span aria-hidden="true" className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", className)} style={{ background: `radial-gradient(circle at 34% 30%, #fff8 0, ${who === "Node" ? "#D9D7E4" : "#D8A77B"} 45%, ${who === "Node" ? "#8d8b99" : "#8a6647"} 100%)` }}><svg viewBox="0 0 24 24" className="h-[54%] w-[54%]" fill="none" stroke="#1c1016" strokeWidth="2" strokeLinecap="round">{who === "Node" ? <path d="M7 18a6 6 0 1 1 10 0M7 18a2 2 0 1 1-2 2M17 18a2 2 0 1 0 2 2" /> : <><ellipse cx="12" cy="19" rx="4.5" ry="3" /><path d="M12 16V2M12 9l5-5M12 9l5 5" /></>}</svg></span>;
}
export function LifeLine({ app }: { app?: boolean }) {
  const t = useTranslations("LifeLine"), f = useFormatter(), b = useBorn(), [ev, setEv] = useState<LifeEvent[] | null>(null), [ok, setOk] = useState(false), line = lineOf(app), now = Date.now();
  const birth = useMemo(() => (b.born ? bornAt(b.born) : null), [b.born]), age = birth ? (now - birth.getTime()) / YEAR : 0;
  useEffect(() => { if (!birth) return setEv(null); let off = false; void lifeEvents(birth).then((x) => { if (!off) setEv(x); }); return () => { off = true; }; }, [birth]);
  const day = (d: Date) => f.dateTime(d, { day: "numeric", month: "long", year: "numeric" }), mon = (d: Date) => f.dateTime(d, { month: "long", year: "numeric" });
  const when = (e: LifeEvent) => (e.about ? f.dateTime(e.from, { year: "numeric" }) : e.n > 1 ? t("span", { from: mon(e.from), to: mon(e.to) }) : day(e.from));
  const state = (e: LifeEvent) => (e.to.getTime() + 864e5 < now ? -1 : e.from.getTime() <= now ? 0 : 1), live = ev?.find((e) => state(e) === 0), next = ev?.find((e) => state(e) === 1), star = live ?? next;
  const copy = async () => { if (!ev) return; try { await navigator.clipboard.writeText([t("title"), ...ev.map((e) => `${when(e)}: ${t(`e.${e.key}.n`)}`)].join("\n")); setOk(true); window.setTimeout(() => setOk(false), 1800); } catch { /* blocked */ } };
  return (
    <div className="space-y-16 md:space-y-24">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly pic="tile.life" glow="#3f2d12">
        {b.born && (!ev ? <p role="status" className="mt-6 min-h-40 text-[18px] text-white/80">{t("draw")}</p> : <div className="mt-6" aria-live="polite">
          {star ? <div className="flex items-start gap-5"><Who who={star.who} className="mt-1 h-14 w-14 text-[27px] sm:h-[4.4rem] sm:w-[4.4rem] sm:text-[34px]" /><div className="min-w-0"><p className="text-[16.5px] text-[#E8CB8F]">{t(live ? "nowT" : "nextT")}</p><p className="mt-1 font-display text-[clamp(2.3rem,7.4vw,4.2rem)] leading-[0.98] text-balance">{t(`e.${star.key}.n`)}</p><p className="mt-3 text-[17px] text-white/80">{when(star)}</p><p className="mt-3 max-w-2xl text-[18px] leading-relaxed text-white/90">{t(`e.${star.key}.d`)}</p></div></div>
            : <p className="max-w-2xl font-display text-[clamp(2.1rem,6.4vw,3.6rem)] leading-tight">{t("doneT")}</p>}
          {/* The whole life on one thread. */}
          <div className="mt-10" role="img" aria-label={t("map")}>
            <div className="relative h-16"><span className="absolute inset-x-0 top-7 h-px bg-white/25" /><span className="absolute left-0 top-7 h-0.5 bg-[linear-gradient(90deg,#8a6a3a,#ecd49b)]" style={{ width: at(age) }} />
              {ev.map((e) => <span key={e.key} className={cn("absolute top-7 -translate-x-1/2 -translate-y-1/2 rounded-full", state(e) < 0 ? "h-2 w-2 bg-[#C9A46A]" : state(e) ? "h-2 w-2 bg-white/60" : "h-3.5 w-3.5 bg-[#ecd49b]")} style={{ left: at(e.age) }} />)}
              {age >= FROM && age <= TO && <span className="absolute top-0.5 -translate-x-1/2" style={{ left: at(age) }}><svg viewBox="0 0 20 24" className="h-6 w-5"><path d="M10 23 3 12a8 8 0 1 1 14 0Z" fill="#ecd49b" /><circle cx="10" cy="8" r="3" fill="#160d14" /></svg></span>}
              {[12, 28, 42, 58, 84].map((a) => <span key={a} className="absolute top-10 -translate-x-1/2 text-[14px] text-white/70 tabular-nums" style={{ left: at(a) }}>{a}</span>)}</div>
          </div>
          <button type="button" onClick={copy} className={cn(GOLD_BTN, "mt-4")}>{ok && <Icon name="check" className="h-4.5 w-4.5" />}{t(ok ? "copied" : "share")}</button>
        </div>)}
      </Night>
      {ev && PARTS.map(([a, z], i) => {
        const rows = ev.filter((e) => e.age >= a && e.age < z);
        return !!rows.length && (
          <section key={a} className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] md:gap-14">
            <h2 className={cn(H2, "md:sticky md:top-28 md:self-start")}>{t(`part.${(i + 1) as 1}`)}</h2>
            <ol className="relative before:absolute before:bottom-6 before:left-[21px] before:top-6 before:w-px before:bg-[linear-gradient(#C9A46A,#C9A46A55)]">
              {rows.map((e) => { const st = state(e); return (
                <li key={e.key} aria-current={st === 0 ? "step" : undefined} className="relative grid grid-cols-[44px_minmax(0,1fr)] gap-x-5 pb-10 last:pb-0 sm:gap-x-7">
                  <Who who={e.who} className={cn("relative z-10", st === 0 && "outline-2 outline-offset-4 outline-gold", st > 0 && "saturate-50")} />
                  <div className="min-w-0 pt-0.5"><p className="text-[16px] text-gold">{when(e)}<span className="mx-2 opacity-50">/</span><span className="whitespace-nowrap">{t("age", { age: e.age })}</span></p><h3 className="mt-1 font-display text-[clamp(1.7rem,4.6vw,2.3rem)] leading-[1.06]">{t(`e.${e.key}.n`)}</h3><p className="mt-2.5 max-w-2xl text-[17.5px] leading-relaxed">{t(`e.${e.key}.d`)}</p><p className="mt-2 text-[15.5px] opacity-70">{t(`who.${e.who}`)} {t(`way.${e.way}`)}{e.n > 1 && `, ${t("times", { n: e.n })}`}</p></div>
                </li>); })}
            </ol>
          </section>);
      })}
      <section className={cn("grid gap-5 border-t pt-10 md:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] md:gap-14", line)}><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.4rem)] leading-tight">{t("noteT")}</h2><div className="max-w-2xl space-y-4 text-[17.5px] leading-relaxed"><p>{t("note")}</p><p>{t("note2")}</p></div></section>
    </div>
  );
}
