import { sectionOn } from "@/lib/settings";
import { OracleNav } from "@/components/oracle/OracleNav";
import { HubTiles } from "@/components/ui/HubTiles";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TarotDeck } from "@/components/matrix/TarotDeck";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";
import { CardOfWeek, YesNo } from "@/components/tarot/TarotExtras";
import { CelticCross } from "@/components/tarot/CelticCross";
import { getUiMedia } from "@/lib/site-media";
import Image from "next/image";
import { getOracleHelpers } from "@/lib/oracle";
import { pickLang } from "@/lib/tarot";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Tarot" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("lead") };
}

export default async function TarotPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("tarot"))) notFound();
  const t = await getTranslations("Tarot");
  const { signs } = await signNames();
  const uiT = await getUiMedia();
  const tg = await getTranslations("TarotGuide");
  const heroImg = (await getSiteImages()).pages;
  const ta = await getTranslations("ArcanumPage");
  const oracle = await getOracleHelpers();
  const lang = pickLang(locale);
  return (
    <>
      <PageHero page="tarot" image={heroImg.tarot} align="center" kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-16">
        <Link href="/matrix" className={heroBtnGhost}>{t("toMatrix")} →</Link>
      </PageHero>
      <OracleNav current="/tarot" />
      <TarotDeck signs={signs} />

      <section className="mx-auto max-w-[1440px] px-6 pt-20 md:pt-28">
        <YesNo cover={uiT["decor.pendulum"]} />
      </section>
      <section className="mx-auto max-w-[1440px] px-6 pt-16 md:pt-20">
        <CardOfWeek signs={signs} />
      </section>
      {/* The 22 major arcana, each with its own page */}
      <section id="arcana" className="mx-auto max-w-[1440px] scroll-mt-32 px-6 pt-20 md:pt-28">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{ta("galleryKicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{ta("all")}</h2>
        <ul className="mt-10 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-11">
          {Array.from({ length: 22 }, (_, i) => i + 1).map((x) => {
            const a = oracle.arcanum(x);
            return (
              <li key={x}>
                <Link href={`/tarot/${x}`} className="group block">
                  <span className="relative block aspect-[2/3] overflow-hidden rounded-xl ring-1 ring-hairline transition group-hover:-translate-y-1 group-hover:ring-gold"><Image src={a.image} alt={a.name[lang]} fill sizes="(min-width:1280px) 9vw, (min-width:768px) 16vw, 33vw" className="object-cover" /></span>
                  <span className="mt-2 block truncate text-center text-[11px]"><span className="font-mono text-gold">{a.numeral}</span> {a.name[lang]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="celtic-cross" className="mx-auto max-w-[1440px] scroll-mt-32 px-6 pt-20 md:pt-28">
        <CelticCross />
      </section>


      {/* How the house reads: three spreads */}
      <section className="mx-auto max-w-[1440px] px-6 pt-28 md:pb-10">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{tg("kicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{tg("title")}</h2>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{tg("lead")}</p>
        <div className="mt-12 grid gap-5 md:grid-cols-3" data-stagger>
          {(tg.raw("spreads") as { name: string; cards: string[]; text: string }[]).map((sp, i) => (
            <div key={sp.name} className="group relative overflow-hidden border border-hairline p-7 transition-colors hover:border-gold" style={{ ["--i" as string]: i }}>
              <div className="flex h-28 items-end justify-center gap-2">
                {sp.cards.map((c, k) => (
                  <span key={k} className="relative flex h-24 w-16 items-end justify-center rounded-md border border-gold/40 bg-gradient-to-b from-[#3B2A3F] to-[#0C0B0D] pb-2 text-[8px] tracking-[0.12em] text-[#EDE6DA]/80 uppercase shadow-lg transition-transform duration-500 group-hover:-translate-y-2" style={{ transform: `rotate(${(k - (sp.cards.length - 1) / 2) * 6}deg)`, transitionDelay: `${k * 60}ms` }}>
                    <span className="absolute top-2 font-display text-lg text-[#C9A46A]">✦</span>
                    {c}
                  </span>
                ))}
              </div>
              <p className="mt-6 font-mono text-[10px] tracking-[0.3em] text-gold">0{i + 1}</p>
              <h3 className="mt-2 font-display text-2xl">{sp.name}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{sp.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-14 grid gap-6 border-t border-hairline pt-10 md:grid-cols-3">
          {(tg.raw("tips") as string[]).map((x, i) => (
            <p key={i} className="flex gap-3 text-[15px] leading-relaxed"><span className="font-mono text-[11px] text-gold">0{i + 1}</span>{x}</p>
          ))}
        </div>
      </section>
      <HubTiles hub="numbers" here={"/tarot"} />
    </>
  );
}
