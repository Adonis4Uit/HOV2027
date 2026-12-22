import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Price } from "@/components/shop/Price";
import { eurOf } from "@/lib/money";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";
import { getOracleHelpers } from "@/lib/oracle";
import { CardFan } from "./CardFan";

/** The paid readings, introduced as an editorial spread. */
export async function ReadingsBand() {
  const t = await getTranslations("Home.readings");
  const fmt = await getFormatter();
  const lang = pickLang(await getLocale());
  const { readingPrices, fx } = await getSettings();
  const cheapest = Object.values(readingPrices).reduce((a, b) => (b.PLN < a.PLN ? b : a));
  const from = <Price pln={cheapest.PLN} eur={eurOf(cheapest.PLN, cheapest.EURfix, fx.eur_pln)} />;
  void fmt;
  const { arcanum } = await getOracleHelpers();
  const cards = [21, 3, 17, 9, 1].map(arcanum);
  return (
    <section className="mt-32 overflow-hidden bg-[#141117] py-20 text-[#EDE8E0] md:py-24">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-6 hov-x md:gap-16 lg:grid-cols-2">
        <div data-reveal="rise">
          <p className="text-[11px] tracking-[0.32em] text-[#C6A15B] uppercase">{t("kicker")}</p>
          <h2 className="mt-6 font-display text-[clamp(2.6rem,5vw,4.8rem)] leading-[0.95] tracking-[-0.02em]">{t("title")}</h2>
          <p className="mt-6 max-w-lg text-[16px] leading-relaxed text-white/65">{t("lead")}</p>
          <ul className="mt-8 space-y-3 text-[15px]">
            {(t.raw("points") as string[]).map((p) => (
              <li key={p} className="flex gap-3"><Icon name="star" className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A15B]" />{p}</li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Link href="/readings" data-magnetic className="inline-flex h-14 items-center gap-3 bg-[#C6A15B] px-8 text-[11px] font-medium tracking-[0.28em] text-[#141117] uppercase transition-colors hover:bg-[#E3C98F]">
              {t("cta")} <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <span className="font-mono text-xs text-white/50">{t("from", { price: "\u0001" }).split("\u0001").flatMap((x, i) => (i ? [<span key={i}>{from}</span>, x] : [x]))}</span>
          </div>
        </div>
        <CardFan cards={cards.map((a) => ({ src: a.image, alt: a.title[lang] }))} />
      </div>
    </section>
  );
}
