import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import type { Station } from "@/lib/sky";
import { RetroLoop } from "./RetroLoop";
import { BODY_GLYPH } from "@/lib/sky";
import type { Sign } from "@hov/astro/zodiac";

/** Mercury, Venus and Mars: moving forward or backward now, until when, and the next time they turn. */
export async function RetroTracker({ stations, image, signs, loop }: { stations: Station[]; image?: string; signs: Record<string, string>; loop?: boolean }) {
  const t = await getTranslations("Retro");
  const tb = await getTranslations("Astrology.bodies");
  const fmt = await getFormatter();
  const d = (iso: string | null) => (iso ? fmt.dateTime(new Date(`${iso}T12:00:00Z`), { day: "numeric", month: "short", year: "numeric" }) : "—");
  const now = Date.now();
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0C0B0D] text-[#EDE6DA]">
      {image && <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-30" />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/85 to-[#0C0B0D]/40" />
      <div className="relative p-7 md:p-12">
        <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("kicker")}</p>
        <h2 className="mt-3 max-w-xl font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#EDE6DA]/70">{t("lead")}</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3" data-stagger>
          {stations.map((s, i) => {
            const span = s.retro && s.start && s.end ? Math.min(1, Math.max(0, (now - Date.parse(s.start)) / (Date.parse(s.end) - Date.parse(s.start)))) : 0;
            return (
              <div key={s.body} className={cn("rounded-2xl border p-6 backdrop-blur-sm", s.retro ? "border-[#C9A46A]/60 bg-[#6E2340]/25" : "border-white/10 bg-white/[0.03]")} style={{ ["--i" as string]: i }}>
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-3 font-display text-2xl"><span className="text-[#C9A46A]">{BODY_GLYPH[s.body]}</span> {tb(s.body)}</p>
                  <span className={cn("rounded-full px-3 py-1 text-[11px] tracking-[0.11em] uppercase", s.retro ? "animate-pulse bg-[#C9A46A] text-[#0C0B0D]" : "border border-white/20 text-[#EDE6DA]/70")}>{s.retro ? t("retro") : t("direct")}</span>
                </div>
                <p className="mt-3 flex items-center gap-2 text-xs text-[#EDE6DA]/60"><Icon name={ZODIAC_ICONS[s.sign as Sign]} className="h-3.5 w-3.5 text-[#C9A46A]" /> {signs[s.sign]}</p>
                {s.retro ? (
                  <>
                    <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-gradient-to-r from-[#6E2340] to-[#C9A46A]" style={{ width: `${Math.round(span * 100)}%` }} /></div>
                    <p className="mt-2 flex justify-between font-mono text-[11px] text-[#EDE6DA]/60"><span>{d(s.start)}</span><span>{d(s.end)}</span></p>
                  </>
                ) : (
                  <p className="mt-5 text-sm">{t("next")}: <span className="font-mono text-[#C9A46A]">{d(s.nextStart)}</span>{s.nextEnd && <span className="text-[#EDE6DA]/60"> → {d(s.nextEnd)}</span>}</p>
                )}
                <p className="mt-4 text-sm leading-relaxed text-[#EDE6DA]/75">{t(`advice.${s.body}` as "advice.Venus")}</p>
              </div>
            );
          })}
        </div>
        {loop && <RetroLoop />}
      </div>
    </div>
  );
}
