import { getFormatter, getTranslations } from "next-intl/server";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { BODY_GLYPH, type Ingress } from "@/lib/sky";
import type { Sign } from "@hov/astro/zodiac";

/** The next sign changes of the planets, as a sideways timeline with a countdown in days. */
export async function IngressTimeline({ list, signs }: { list: Ingress[]; signs: Record<string, string> }) {
  const t = await getTranslations("Ingress");
  const tb = await getTranslations("Astrology.bodies");
  // Polish needs the declined form in "enters / in the sign of": SignsIn has it (same as the name in en/it).
  const tin = await getTranslations("SignsIn");
  const fmt = await getFormatter();
  const now = Date.now();
  return (
    <div>
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{t("title")}</h2>
      <ol className="hov-noscrollbar relative mt-10 flex snap-x gap-4 overflow-x-auto overflow-y-hidden pb-4" data-stagger>
        <span aria-hidden className="pointer-events-none absolute top-[27px] right-0 left-0 h-px bg-gradient-to-r from-gold/0 via-gold/60 to-gold/0" />
        {list.map((i, k) => {
          const days = Math.max(0, Math.ceil((Date.parse(i.date) - now) / 86_400_000));
          return (
            <li key={`${i.body}${i.date}`} className="relative w-56 shrink-0 snap-start" style={{ ["--i" as string]: k }}>
              <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-gold bg-bg font-display text-2xl text-gold shadow-[0_10px_30px_-12px_rgba(201,164,106,.8)]">{BODY_GLYPH[i.body]}</span>
              <p className="mt-4 font-mono text-[11px] tracking-[0.14em] text-muted uppercase">{fmt.dateTime(new Date(i.date), { day: "numeric", month: "short", year: "numeric" })}</p>
              <p className="mt-1 font-display text-xl leading-tight">{t("enters", { body: tb(i.body), sign: tin(i.sign) })}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Icon name={ZODIAC_ICONS[i.sign as Sign]} className="h-4 w-4 text-gold" /> {days === 0 ? t("today") : t("inDays", { n: days })}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
