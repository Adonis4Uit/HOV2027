"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { HourLore } from "@/lib/brain/three-read";
import { cn } from "@/lib/cn";
import { planetaryHours } from "@/lib/planetary-hours";
import { GLYPH } from "./PlanetHours";

const WARSAW = { lat: 52.2297, lon: 21.0122 };

/** The planetary hour of now: which planet rules this hour, what it is good for, the Venus hours of the day. */
export function PlanetaryHour({ lore, page }: { lore: HourLore; page?: boolean }) {
  const t = useTranslations("PlanetHour");
  const tb = useTranslations("Astrology.bodies");
  const fmt = useFormatter();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(id); }, []);
  const ph = useMemo(() => (now ? planetaryHours(now, WARSAW.lat, WARSAW.lon) : null), [now]);
  if (!now || !ph?.current) return null;
  const c = ph.current;
  const left = Math.max(0, Math.round((c.end.getTime() - now.getTime()) / 60000));
  const time = (d: Date) => fmt.dateTime(d, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });
  const venus = ph.hours.filter((h) => h.planet === "Venus" && h.end > now);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
      <div className="rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] p-7 text-[#F3E9DD] md:p-10">
        <p className="flex items-center gap-5"><span aria-hidden className="font-display text-7xl leading-none text-[#E8CB8F]">{GLYPH[c.planet]}</span><span className="font-display text-[clamp(2rem,5vw,3.2rem)] leading-none text-balance">{t(`hourOf.${c.planet}`)}</span></p>
        <p className="mt-5 text-[17px] text-white/75">{time(c.start)}–{time(c.end)}, {t("left", { n: left })}. {t(`dayIs.${ph.ruler}`)}</p>
        <p className="mt-5 text-[17px] leading-relaxed">{lore[c.planet].good}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          {page && <Link href="/astrology/hours" className="inline-flex min-h-13 items-center gap-3 rounded-full border border-white/30 px-6 text-[16px] transition-colors hover:border-[#C9A46A]">{t("openPage")}<Icon name="arrow" className="h-4 w-4" /></Link>}
          {c.planet === "Venus" && <Link href="/shop?sort=mine" className="inline-flex min-h-13 items-center gap-3 rounded-full bg-[#C9A46A] px-6 text-[16px] text-[#1A0A14]">{t("shopNow")}<Icon name="arrow" className="h-4 w-4" /></Link>}
        </div>
      </div>
      <div className="min-w-0">
        <h2 className="font-display text-[clamp(1.6rem,4.4vw,2.2rem)] leading-tight">{t("today")}</h2>
        <ol className="mt-5 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {ph.hours.map((h) => {
            const on = h === c, past = h.end <= now;
            return (
              <li key={h.n} title={`${tb(h.planet)}, ${time(h.start)}–${time(h.end)}`} className={cn("flex flex-col items-center rounded-xl border px-1 py-2.5 text-center transition", on ? "border-gold bg-gold/15" : h.planet === "Venus" ? "border-gold/50" : "border-hairline", past && !on && "opacity-45")}>
                <span aria-hidden className={cn("font-display text-2xl leading-none", h.planet === "Venus" && "text-gold")}>{GLYPH[h.planet]}</span><span className="sr-only">{tb(h.planet)}</span>
                <span className="mt-1.5 text-[14px] tabular-nums">{time(h.start)}</span>
              </li>
            );
          })}
        </ol>
        {venus.length > 0 && <p className="mt-5 text-[16px] leading-relaxed">{t("venusHours")}: {venus.map((h) => `${time(h.start)}–${time(h.end)}`).join("; ")}</p>}
        <p className="mt-3 text-[15px] leading-relaxed text-muted">{t("note")} {t("warsaw")}</p>
      </div>
    </div>
  );
}
