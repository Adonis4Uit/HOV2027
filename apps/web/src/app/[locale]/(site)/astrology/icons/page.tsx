import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { StyleIconCard } from "@/components/venus/StyleIcons";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { styleIcons } from "@/lib/style-icons";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Icons" });
  return { title: `${t("kicker")} · House of Venus`, description: t("lead") };
}

/** The 24 fashion icons and their sky (idea 21): two for every Venus sign, in the order of the zodiac. */
export default async function IconsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).plus.tools.icons) notFound();
  const [t, ta, { signs, signsIn }] = await Promise.all([getTranslations("Icons"), getTranslations("Astrology"), signNames()]);
  const list = styleIcons(t.raw("list"));
  return (
    <div className="pb-20">
      <section className="relative overflow-hidden bg-[#0F0C16] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(50% 60% at 80% 30%, rgba(198,161,91,.22), transparent 70%)" }} />
        <div className="relative mx-auto max-w-[1440px] px-4 py-14 sm:px-6 md:py-20">
          <Link href="/astrology" className="text-[10px] tracking-[0.28em] text-[#C6A15B] uppercase hover:underline">← {ta("kicker")}</Link>
          <p className="mt-6 text-[11px] tracking-[0.32em] text-white/60 uppercase">{t("kicker")}</p>
          <h1 className="mt-3 max-w-3xl font-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.95]">{t("title")}</h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        </div>
      </section>
      <nav aria-label={t("jump")} className="mx-auto mt-8 flex max-w-[1440px] flex-wrap gap-2 px-4 sm:px-6">
        {SIGNS.map((s) => (
          <a key={s} href={`#${s}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-hairline px-3.5 text-xs hover:border-gold hover:text-gold"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-gold" /> {signs[s]}</a>
        ))}
      </nav>
      <div className="mx-auto mt-10 max-w-[1440px] space-y-12 px-4 sm:px-6">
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
      <p className="mx-auto mt-10 max-w-[1440px] px-4 text-xs text-muted sm:px-6">{t("note")}</p>
    </div>
  );
}
