"use client";
// D23: the planetary hours of today, and what to use them for: choose what you want to do and see when its hour comes.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { GOLD_BTN, H2 } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { HourLore } from "@/lib/brain/three-read";
import { cn } from "@/lib/cn";
import { type HourPlanet, type PHour, planetaryHours } from "@/lib/planetary-hours";

export const GLYPH: Record<HourPlanet, string> = { Sun: "☉\uFE0E", Moon: "☽\uFE0E", Mercury: "☿\uFE0E", Venus: "♀\uFE0E", Mars: "♂\uFE0E", Jupiter: "♃\uFE0E", Saturn: "♄\uFE0E" };
const ORDER: HourPlanet[] = ["Venus", "Sun", "Moon", "Mercury", "Mars", "Jupiter", "Saturn"], WARSAW = { lat: 52.2297, lon: 21.0122 };

export function PlanetHours({ lore, app, shop = true }: { lore: HourLore; app?: boolean; shop?: boolean }) {
  const t = useTranslations("PlanetHour"), tb = useTranslations("Astrology.bodies"), fmt = useFormatter(), line = app ? "border-white/15" : "border-hairline";
  const [now, setNow] = useState<Date | null>(null), [pos, setPos] = useState(WARSAW), [mine, setMine] = useState<"" | "yes" | "no">(""), [want, setWant] = useState<HourPlanet | null>(null), [open, setOpen] = useState<number | null>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(id); }, []);
  const day = useMemo(() => (now ? planetaryHours(now, pos.lat, pos.lon) : null), [now, pos]), after = useMemo(() => (now ? planetaryHours(new Date(now.getTime() + 864e5), pos.lat, pos.lon) : null), [now, pos]);
  const locate = () => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => { setPos({ lat: p.coords.latitude, lon: p.coords.longitude }); setMine("yes"); }, () => setMine("no"), { maximumAge: 3_600_000, timeout: 8000 }) : setMine("no");
  const zone = mine === "yes" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Europe/Warsaw", time = (d: Date) => fmt.dateTime(d, { hour: "2-digit", minute: "2-digit", timeZone: zone }), c = day?.current;
  const box = "rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14";
  const text = (p: HourPlanet, night?: boolean) => <dl className={cn("grid gap-x-12 md:grid-cols-3", night ? "mt-9" : "mt-5")}>{(["good", "style", "leave"] as const).map((k) => <div key={k} className={cn("border-t py-5", night || app ? "border-white/20" : "border-hairline")}><dt className="font-display text-xl leading-tight">{t(k)}</dt><dd className="mt-2 text-[17px] leading-relaxed opacity-90">{lore[p][k]}</dd></div>)}</dl>;
  if (now && !c) return <div className={box}><h1 className={H2}>{t("title")}</h1><p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/80">{t("pole")}</p></div>;
  const next = want && day && after && now ? [...day.hours, ...after.hours].filter((h, i, a) => h.planet === want && h.end > now && a.findIndex((x) => x.start.getTime() === h.start.getTime()) === i).slice(0, 3) : [];
  const when = (h: PHour) => `${h.start <= now! ? t("rightNow") : fmt.dateTime(h.start, { weekday: "long", timeZone: zone })}, ${time(h.start)}–${time(h.end)}`;
  return (
    <div className="space-y-16 md:space-y-24">
      <div className={cn(box, "min-h-[34rem]")}>
        <h1 className="text-[17px] text-white/75">{t("title")}</h1>
        {c && day && (
          <>
            <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2"><span aria-hidden className="font-display text-[clamp(4rem,14vw,7rem)] leading-none text-[#E8CB8F]">{GLYPH[c.planet]}</span><span className="font-display text-[clamp(2.6rem,9vw,5rem)] leading-[0.95] text-balance">{t(`hourOf.${c.planet}`)}</span></p>
            <p className="mt-5 text-[17px] text-white/80">{time(c.start)}–{time(c.end)}, {t("left", { n: Math.max(0, Math.round((c.end.getTime() - now!.getTime()) / 60000)) })}. {t(`dayIs.${day.ruler}`)}</p>
            {text(c.planet, true)}
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
              {c.planet === "Venus" && shop && <Link href="/shop?sort=mine" className={GOLD_BTN}>{t("shopNow")}<Icon name="arrow" className="h-4 w-4" /></Link>}
              {mine !== "yes" && <button type="button" onClick={locate} className="inline-flex min-h-14 items-center rounded-full border border-white/30 px-7 text-[17px] transition-colors hover:border-[#C9A46A]">{t("useMine")}</button>}
              <p role="status" className="text-[15px] text-white/65">{t(mine === "yes" ? "here" : mine === "no" ? "noPlace" : "warsaw")}</p>
            </div>
          </>
        )}
      </div>
      <section>
        <h2 className={H2}>{t("wantT")}</h2>
        <div className="mt-7 flex flex-wrap gap-2.5">{ORDER.map((p) => <button key={p} type="button" aria-pressed={want === p} onClick={() => setWant(want === p ? null : p)} className={cn("inline-flex min-h-13 items-center gap-3 rounded-full border px-5 text-[16px] transition-colors", want === p ? "border-gold bg-gold/12" : `${line} hover:border-gold`)}><span aria-hidden className="text-xl leading-none text-gold">{GLYPH[p]}</span>{t(`want.${p}`)}</button>)}</div>
        {want && next[0] && (
          <div aria-live="polite" className="mt-8">
            <p className="font-display text-[clamp(1.6rem,5vw,2.5rem)] leading-tight">{when(next[0])}</p>
            <p className="mt-2 text-[17px] opacity-80">{t(`hourOf.${want}`)}{next.length > 1 && <>. {t("then")} {next.slice(1).map(when).join("; ")}</>}</p>
            {text(want)}
          </div>
        )}
      </section>
      {day && (
        <section>
          <h2 className={H2}>{t("today")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("note")}</p>
          <div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2">{[true, false].map((d) => (
            <div key={String(d)}><h3 className="font-display text-2xl leading-tight">{t(d ? "day" : "night")}</h3>
              <ol className={cn("mt-4 border-b", line)}>{day.hours.filter((h) => h.day === d).map((h) => { const on = h === c, past = h.end <= now!, o = open === h.n; return (
                <li key={h.n} className={cn("border-t", line)}>
                  <button type="button" aria-expanded={o} onClick={() => setOpen(o ? null : h.n)} className={cn("flex min-h-13 w-full items-center gap-4 py-2 text-left text-[16px] transition-colors hover:text-gold", on && "text-gold", past && !on && "opacity-55")}>
                    <span aria-hidden className="w-7 text-center text-2xl leading-none text-gold">{GLYPH[h.planet]}</span><span className="min-w-0 flex-1">{tb(h.planet)}{on && <span className="text-[15px]"> · {t("rightNow")}</span>}</span><span className="tabular-nums">{time(h.start)}–{time(h.end)}</span><Icon name="arrow" className={cn("h-3.5 w-3.5 shrink-0 transition-transform", o ? "-rotate-90" : "rotate-90")} />
                  </button>
                  {o && <div className="pb-5 pl-11 text-[16px] leading-relaxed"><p>{lore[h.planet].good}</p><p className="mt-2 opacity-80">{lore[h.planet].style}</p></div>}
                </li>); })}</ol>
            </div>
          ))}</div>
        </section>
      )}
    </div>
  );
}
