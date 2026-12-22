import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { BODY_GLYPH, type SkyEvent } from "@/lib/sky";
import type { Sign } from "@hov/astro/zodiac";
import { MoonGlyph } from "./MoonGlyph";

const ANGLE = { new: 0, quarter1: 90, full: 180, quarter3: 270 } as const;

/** The next two weeks in the sky: new and full moons, quarters and planets changing sign. */
export async function WeekAhead({ events, image, signs }: { events: SkyEvent[]; image?: string; signs: Record<string, string> }) {
  const t = await getTranslations("WeekAhead");
  const tb = await getTranslations("Astrology.bodies");
  // Polish needs the declined form in "enters / in the sign of": SignsIn has it (same as the name in en/it).
  const tin = await getTranslations("SignsIn");
  const fmt = await getFormatter();
  return (
    <section className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
      {image && <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-40" />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-[#0C0B0D]/60 via-[#0C0B0D]/80 to-[#0C0B0D]" />
      <div className="relative mx-auto max-w-[1440px] hov-x py-20 md:py-28">
        <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("kicker")}</p>
        <h2 className="mt-3 max-w-2xl font-display text-[clamp(2.2rem,5vw,4rem)] leading-[0.95]" data-reveal="mask">{t("title")}</h2>
        <ol className="mt-12 grid gap-3 md:grid-cols-2 lg:grid-cols-3" data-stagger>
          {events.map((e, i) => (
            <li key={`${e.kind}${e.date}`} className="flex items-center gap-5 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm transition-colors hover:border-[#C9A46A]/60" style={{ ["--i" as string]: i }}>
              {e.kind === "ingress" ? (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#C9A46A]/60 font-display text-2xl text-[#C9A46A]">{BODY_GLYPH[e.body!]}</span>
              ) : (
                <MoonGlyph angle={ANGLE[e.kind]} className="h-14 w-14 shrink-0 text-white" />
              )}
              <span className="min-w-0">
                <span className="block font-mono text-[10px] tracking-[0.18em] text-[#EDE6DA]/50 uppercase">{fmt.dateTime(new Date(e.date), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                <span className="mt-1 block font-display text-xl leading-tight">{e.kind === "ingress" ? t("ingress", { body: tb(e.body!), sign: e.sign ? tin(e.sign) : "" }) : t(e.kind)}</span>
                {e.sign && (
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-[#EDE6DA]/60">
                    <Icon name={ZODIAC_ICONS[e.sign as Sign]} className="h-3.5 w-3.5 text-[#C9A46A]" /> {e.kind === "ingress" ? t(`tip.${e.body}` as "tip.Venus") : t("inSign", { sign: tin(e.sign) })}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
        <Link href="/astrology#moon" className="mt-10 inline-flex items-center gap-2 border-b border-[#C9A46A] pb-1 text-[11px] tracking-[0.24em] uppercase">{t("more")} →</Link>
      </div>
    </section>
  );
}
