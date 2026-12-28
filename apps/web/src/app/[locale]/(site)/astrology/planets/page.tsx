import { pageMeta } from "@/lib/page-meta";
import { PlanetChandelier } from "@/components/astrology/PlanetChandelier";
import { InnerHead } from "@/components/ui/InnerHead";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { HubTiles } from "@/components/ui/HubTiles";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { PlanetBoard } from "@/components/astrology/PlanetBoard";
import { BODY, COLOURS, GLYPH, PLANETS, RULES } from "@/lib/planets";
import { getUiMedia } from "@/lib/site-media";
import { skyNow } from "@/lib/sky";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Planets" });
  return pageMeta(`${t("kicker")} · House of Venus`, t("lead"), locale);
}

/** The seven planets: where each one is now and what it says about style. */
export default async function PlanetsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings("planets");
  if (!settings.plus.tools.planets) notFound();
  const [t, ta, { signs }, ui] = await Promise.all([getTranslations("Planets"), getTranslations("Astrology"), signNames(), getUiMedia()]);
  const sky = skyNow();
  const board = (await getTranslations("Scenes2")).raw("board") as Record<string, string>;
  return (
    <div>
      <InnerHead pic="tile.planets"
        up={["astrology"]}
        kicker={t("kicker")}
        title={t("title")}
        lead={t("lead")}
        glow={{ light: "radial-gradient(50% 60% at 70% 30%, rgba(198,161,91,.22), transparent 70%), radial-gradient(40% 50% at 20% 80%, rgba(155,107,255,.18), transparent 70%)" }}
      />
      <ul className="mx-auto mt-12 grid max-w-[1440px] gap-4 hov-x sm:grid-cols-2 lg:grid-cols-4">
        {PLANETS.map((p, i) => {
          const now = sky.planets.find((x) => x.body === BODY[p])!;
          const img = ui[`planet.${p}`];
          return (
            <li key={p} className={`hov-rise ${p === "sun" ? "sm:col-span-2" : ""}`} style={{ animationDelay: `${i * 60}ms` }}>
              <Link href={`/astrology/planets/${p}`} className="group relative flex h-full min-h-[220px] overflow-hidden rounded-[24px] bg-[#0F0C16] p-6 text-[#F3ECE0] transition duration-500 hover:-translate-y-1">
                <span aria-hidden className="absolute inset-0 opacity-50 transition-opacity duration-700 group-hover:opacity-80" style={{ background: `radial-gradient(60% 70% at 90% 10%, ${COLOURS[p][0]}66, transparent 70%)` }} />
                {img && <Image src={img} alt="" width={200} height={200} className="absolute -right-8 -bottom-8 h-44 w-44 rounded-full object-cover opacity-80 transition-transform duration-[1.6s] group-hover:scale-110 group-hover:rotate-12" />}
                <span className="relative flex w-full min-w-0 flex-col">
                  <span className="font-display text-4xl leading-none text-[#C6A15B]">{GLYPH[p]}</span>
                  <span className="mt-3 font-display text-3xl leading-tight">{ta(`bodies.${BODY[p]}` as "bodies.Sun")}</span>
                  <span className="mt-1 max-w-[calc(100%-7.5rem)] text-[15px] leading-snug text-white/75">{t(`${BODY[p]}.tag` as "Sun.tag")}</span>
                  <span className="mt-auto max-w-[calc(100%-6.5rem)] pt-5 text-[11px] leading-relaxed tracking-[0.10em] text-balance text-white/60 uppercase">{t("now")} · {signs[now.sign]}{"\u00a0"}{now.degree}°{now.retro ? ` · ${t("retro")}` : ""}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {settings.features.planetChandelier !== false && <section id="chandelier" className="mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-20 md:pt-28"><PlanetChandelier /></section>}
      {settings.features.planetBoard !== false && (
        <section id="game" className="mx-auto mt-16 max-w-[1440px] scroll-mt-28 hov-x md:mt-24">
          <PlanetBoard pawns={PLANETS.map((p) => ({ slug: p, name: ta(`bodies.${BODY[p]}` as "bodies.Sun"), glyph: GLYPH[p], colour: COLOURS[p][p === "saturn" ? 1 : 0], homes: RULES[p] }))} signs={signs} labels={board as never} />
        </section>
      )}
      <HubTiles hub="sky" here={"/astrology/planets"} />
    </div>
  );
}
