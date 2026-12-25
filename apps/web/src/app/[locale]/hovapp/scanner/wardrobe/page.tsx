import { getTranslations, setRequestLocale } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { Scanner } from "@/components/tools/Scanner";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";

/** HOV app › Scanner › your wardrobe: photograph a piece, its colours say which Venus it speaks to. */
export default async function AppWardrobeScanner({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tStyle, settings, { signs, signsIn }] = await Promise.all([getTranslations("HovApp.scanner"), getTranslations("Style"), getSettings(), signNames()]);
  const fmt = priceFormatter(locale);
  const products = settings.shopEnabled ? await available(locale) : [];
  const data = {
    products,
    prices: Object.fromEntries(products.map((p) => [p.slug, fmt.format(p.price)])),
    was: Object.fromEntries(products.filter((p) => p.onSale && p.was).map((p) => [p.slug, fmt.format(p.was!)])),
    signsIn,
    labels: await productCardLabels(),
  };
  const archetypes = Object.fromEntries(SIGNS.map((s) => [s, tStyle(`${s}.archetype`)]));
  return (
    <div className="space-y-8">
      <Link href="/hovapp/scanner" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] tracking-[0.16em] uppercase">← {t("kicker")}</Link>
      <header className="text-center">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("wardrobe.kicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95]">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-[color:var(--app-ink)]/65">{t("lead")}</p>
      </header>
      <div className="-mx-5 overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.02] py-8">
        <Scanner data={data} names={signs} archetypes={archetypes} />
      </div>
    </div>
  );
}
