"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { planetaryHours, type HourPlanet } from "@/lib/planetary-hours";

const GLYPH: Record<HourPlanet, string> = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄" };
const WARSAW = { lat: 52.2297, lon: 21.0122 };

/** The planetary hour of now: which planet rules this hour, what it is good for, the Venus hours of the day. */
export function PlanetaryHour() {
  const t = useTranslations("PlanetHour");
  const tb = useTranslations("Astrology.bodies");
  const fmt = useFormatter();
  const [now, setNow] = useState<Date | null>(null);
  const [pos, setPos] = useState(WARSAW);
  const [mine, setMine] = useState(false);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(id); }, []);
  const ph = useMemo(() => (now ? planetaryHours(now, pos.lat, pos.lon) : null), [now, pos]);
  const locate = () => navigator.geolocation?.getCurrentPosition((p) => { setPos({ lat: p.coords.latitude, lon: p.coords.longitude }); setMine(true); }, () => setMine(false), { maximumAge: 3_600_000, timeout: 8000 });
  if (!now || !ph?.current) return null;
  const c = ph.current;
  const left = Math.max(0, Math.round((c.end.getTime() - now.getTime()) / 60000));
  const time = (d: Date) => fmt.dateTime(d, { hour: "2-digit", minute: "2-digit" });
  const venus = ph.hours.filter((h) => h.planet === "Venus" && h.end > now);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="relative overflow-hidden rounded-[28px] bg-[#0F0C16] p-7 text-[#F3ECE0] md:p-10">
        <div aria-hidden className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[#C6A15B]/15 blur-3xl" />
        <p className="relative text-[10px] tracking-[0.3em] text-[#C6A15B] uppercase">{t("kicker")} · {t("dayOf", { planet: tb(ph.ruler) })}</p>
        <p className="relative mt-5 flex items-center gap-4"><span className="font-display text-7xl leading-none text-[#C6A15B]">{GLYPH[c.planet]}</span><span className="font-display text-[clamp(2rem,5vw,3.2rem)] leading-none">{t("hourOf", { planet: tb(c.planet) })}</span></p>
        <p className="relative mt-5 text-[15px] leading-relaxed text-white/80">{t(`tip.${c.planet}`)}</p>
        <p className="relative mt-5 font-mono text-[11px] tracking-[0.14em] text-white/55 uppercase">{time(c.start)} – {time(c.end)} · {t("left", { n: left })}</p>
        <div className="relative mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={locate} className="inline-flex min-h-10 items-center rounded-full border border-white/20 px-4 text-[10px] tracking-[0.2em] uppercase hover:border-[#C6A15B]">{mine ? t("here") : t("useMine")}</button>
          {c.planet === "Venus" && <Link href="/shop?sort=mine" className="inline-flex min-h-10 items-center rounded-full bg-[#C6A15B] px-4 text-[10px] tracking-[0.2em] text-[#0F0C16] uppercase">{t("shopNow")} →</Link>}
        </div>
        {!mine && <p className="relative mt-3 text-[11px] text-white/40">{t("warsaw")}</p>}
      </div>
      <div>
        <p className="text-[10px] tracking-[0.3em] text-gold uppercase">{t("today")}</p>
        <ol className="mt-4 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {ph.hours.map((h) => {
            const on = h === c, past = h.end <= now;
            return (
              <li key={h.n} title={`${tb(h.planet)} · ${time(h.start)}–${time(h.end)}`} className={cn("flex flex-col items-center rounded-xl border px-1 py-2 text-center transition", on ? "border-gold bg-gold/15" : h.planet === "Venus" ? "border-gold/50" : "border-hairline", past && !on && "opacity-40")}>
                <span className={cn("font-display text-xl leading-none", h.planet === "Venus" && "text-gold")}>{GLYPH[h.planet]}</span>
                <span className="mt-1 font-mono text-[10px] text-muted">{time(h.start)}</span>
                <span aria-hidden className="text-[9px]">{h.day ? "☼" : "☾"}</span>
              </li>
            );
          })}
        </ol>
        {venus.length > 0 && <p className="mt-4 text-sm"><span className="text-gold">♀</span> {t("venusHours")}: {venus.map((h) => `${time(h.start)}–${time(h.end)}`).join(" · ")}</p>}
        <p className="mt-3 text-xs leading-relaxed text-muted">{t("note")}</p>
      </div>
    </div>
  );
}
