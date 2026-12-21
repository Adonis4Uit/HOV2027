import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { eclipticLongitude, toZodiac } from "@hov/astro";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Icons" });
  return { title: `${t("kicker")} · House of Venus`, description: t("lead") };
}

type Ic = { name: string; date: string; role: string; style: string };

/** Fashion icons and their sky (idea 21): Sun and Venus from the public birth date, their mark on fashion. */
export default async function IconsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).plus.tools.icons) notFound();
  const [t, ta, { signs }, { emblems }, fmt] = await Promise.all([getTranslations("Icons"), getTranslations("Astrology"), signNames(), getSiteImages(), getFormatter()]);
  const list = Object.entries(t.raw("list") as Record<string, Ic>).map(([k, v]) => {
    const d = new Date(`${v.date}T12:00:00Z`);
    return { k, ...v, sun: toZodiac(eclipticLongitude("Sun", d)).sign, venus: toZodiac(eclipticLongitude("Venus", d)).sign };
  });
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
      <ul className="mx-auto mt-10 grid max-w-[1440px] gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {list.map((x, i) => {
          const em = emblems[x.venus];
          return (
            <li key={x.k} className="hov-rise" style={{ animationDelay: `${Math.min(i, 9) * 50}ms` }}>
              <article className="flex h-full flex-col rounded-[24px] border border-hairline p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] tracking-[0.24em] text-gold uppercase">{x.role}</p>
                    <h2 className="mt-1 font-display text-2xl leading-tight">{x.name}</h2>
                    <p className="mt-1 font-mono text-[11px] text-muted">{t("born", { date: fmt.dateTime(new Date(`${x.date}T12:00:00Z`), { dateStyle: "long" }) })}</p>
                  </div>
                  <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold/50 bg-[#0C0B0D]">{em ? <Image src={em} alt="" fill sizes="56px" className="object-cover" /> : <Icon name={ZODIAC_ICONS[x.venus]} className="h-6 w-6 text-gold" />}</span>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 border-y border-hairline py-3 text-center">
                  <div><dt className="text-[9px] tracking-[0.24em] text-muted uppercase">{t("sun")}</dt><dd className="mt-1 flex items-center justify-center gap-1.5 text-sm"><Icon name={ZODIAC_ICONS[x.sun]} className="h-4 w-4 text-gold" /> {signs[x.sun]}</dd></div>
                  <div><dt className="text-[9px] tracking-[0.24em] text-muted uppercase">{t("venus")}</dt><dd className="mt-1 flex items-center justify-center gap-1.5 text-sm"><Icon name={ZODIAC_ICONS[x.venus]} className="h-4 w-4 text-gold" /> {signs[x.venus]}</dd></div>
                </dl>
                <p className="mt-4 text-[15px] leading-relaxed text-muted">{x.style}</p>
                <Link href={`/venus/${x.venus}`} className="mt-auto pt-5 text-[10px] tracking-[0.2em] uppercase hover:text-gold">{t("yours")} →</Link>
              </article>
            </li>
          );
        })}
      </ul>
      <p className="mx-auto mt-8 max-w-[1440px] px-4 text-xs text-muted sm:px-6">{t("note")}</p>
    </div>
  );
}
