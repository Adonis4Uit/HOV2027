import { pageMeta } from "@/lib/page-meta";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { IconGallery } from "@/components/venus/IconGallery";
import { getSiteImages } from "@/lib/site-media";
import { PALETTES } from "@/lib/style";
import { StyleIconCard } from "@/components/venus/StyleIcons";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { styleIcons } from "@/lib/style-icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Icons" });
  return pageMeta(`${t("kicker")} · House of Venus`, t("lead"), locale);
}

/** The 24 fashion icons and their sky (idea 21): two for every Venus sign, in the order of the zodiac. */
export default async function IconsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings("icons");
  if (!settings.plus.tools.icons) notFound();
  const [t, { signs, signsIn }, tg, { emblems }, fmt] = await Promise.all([getTranslations("Icons"), signNames(), getTranslations("Scenes2.gallery"), getSiteImages(), getFormatter()]);
  const list = styleIcons(t.raw("list"));
  return (
    <div>
      <InnerHead pic="icons" up={["astrology"]} kicker={t("kicker")} title={t("title")} lead={t("lead")} glow={{ bg: "#0F0C16", light: "radial-gradient(50% 60% at 80% 30%, rgba(198,161,91,.22), transparent 70%)" }} />
      {settings.features.iconGallery !== false && (
        <div className="mx-auto mt-10 max-w-[1440px] hov-x">
          <IconGallery
            labels={{ label: tg("label"), prev: tg("prev"), next: tg("next") }}
            list={list.map((x) => ({ k: x.k, name: x.name, role: x.role, style: x.style, venus: x.venus, img: emblems[x.venus], colour: PALETTES[x.venus][1], born: tg("born", { date: fmt.dateTime(new Date(`${x.date}T12:00:00Z`), { dateStyle: "long", timeZone: "UTC" }) }), label: tg("venus", { sign: signsIn[x.venus] ?? x.venus }) }))}
          />
        </div>
      )}
      <nav aria-label={t("jump")} className="mx-auto mt-8 flex max-w-[1440px] flex-wrap gap-2 hov-x">
        {SIGNS.map((s) => (
          <a key={s} href={`#${s}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-hairline px-3.5 text-xs hover:border-gold hover:text-gold"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-gold" /> {signs[s]}</a>
        ))}
      </nav>
      <div className="mx-auto mt-10 max-w-[1440px] space-y-12 hov-x">
        {SIGNS.map((s) => {
          const two = list.filter((x) => x.venus === s);
          return two.length > 0 && (
            <section key={s} id={s} className="scroll-mt-32">
              <h2 className="flex items-center gap-2.5 font-display text-2xl"><Icon name={ZODIAC_ICONS[s]} className="h-5 w-5 text-gold" /> {t("venusIn", { sign: signsIn[s] ?? s })}</h2>
              <ul className="mt-4 grid gap-4 md:grid-cols-2">{two.map((x) => <li key={x.k} className="hov-rise"><StyleIconCard x={x} /></li>)}</ul>
            </section>
          );
        })}
      </div>
      <p className="mx-auto mt-10 max-w-[1440px] hov-x text-xs text-muted">{t("note")}</p>
      <NextPages page="icons" here="/astrology/icons" />
    </div>
  );
}
