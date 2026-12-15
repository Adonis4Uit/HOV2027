import { getTranslations } from "next-intl/server";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { BODY_GLYPH } from "@/lib/sky";

// Chaldean decan rulers, from 0° Aries: Mars, Sun, Venus, Mercury, Moon, Saturn, Jupiter, repeating.
const ORDER = ["Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter"] as const;
const START: [number, number][] = [[3, 21], [4, 20], [5, 21], [6, 21], [7, 23], [8, 23], [9, 23], [10, 23], [11, 22], [12, 22], [1, 20], [2, 19]];

/** The three faces of a sign (10° each): dates, ruler and the nuance each brings to Venus's taste. */
export async function Decans({ sign }: { sign: Sign }) {
  const t = await getTranslations("Decans");
  const tb = await getTranslations("Astrology.bodies");
  const i = SIGNS.indexOf(sign);
  const [m, d] = START[i]!;
  const fmt = (offset: number) => {
    const x = new Date(Date.UTC(2026, m - 1, d + offset));
    return `${x.getUTCDate()}.${String(x.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  return (
    <div>
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{t("title")}</h2>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <ol className="mt-10 grid gap-4 md:grid-cols-3" data-stagger>
        {[0, 1, 2].map((k) => {
          const ruler = ORDER[(i * 3 + k) % 7]!;
          return (
            <li key={k} className="group relative overflow-hidden rounded-2xl border border-hairline p-6 transition-colors hover:border-gold" style={{ ["--i" as string]: k }}>
              <span aria-hidden className="absolute -right-3 -bottom-8 font-display text-[7rem] leading-none text-gold/10 transition-colors duration-700 group-hover:text-gold/25">{BODY_GLYPH[ruler]}</span>
              <p className="font-mono text-[11px] tracking-[0.18em] text-gold">{k * 10}°–{k * 10 + 10}° · {fmt(k * 10)}–{fmt(k * 10 + 9)}</p>
              <p className="mt-3 font-display text-2xl">{t("face", { n: k + 1 })} · {tb(ruler)}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{t(`ruler.${ruler}` as "ruler.Venus")}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
