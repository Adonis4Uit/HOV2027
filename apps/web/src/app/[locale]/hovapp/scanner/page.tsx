import { getTranslations, setRequestLocale } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { Scanner } from "@/components/tools/Scanner";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";

/** HOV app › Scanner: the clothes scanner today; the self scanner and the 3D fitting room are coming. */
export default async function AppScanner({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tStyle, settings, { signs, signsIn }] = await Promise.all([getTranslations("HovApp.scanner"), getTranslations("Style"), getSettings(), signNames()]);
  const fmt = priceFormatter(locale);
  const products = settings.shopEnabled ? await available() : [];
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
      <header className="text-center">
        <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("kicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95]">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-[#EDE6DA]/65">{t("lead")}</p>
      </header>
      <div className="-mx-5 overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.02] py-8">
        <Scanner data={data} names={signs} archetypes={archetypes} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/hovapp/fitting" className="relative block overflow-hidden rounded-3xl border border-[#C9A46A]/50 bg-[linear-gradient(140deg,rgba(122,30,78,.55),rgba(20,10,26,.7))] p-6 transition-transform hover:scale-[1.01]">
          <span className="rounded-full border border-[#C9A46A]/50 px-2.5 py-1 text-[9px] tracking-[0.2em] text-[#FFE2A8] uppercase">✦ 3D</span>
          <p className="mt-4 font-display text-2xl leading-tight">{t("fitting.title")}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#EDE6DA]/70">{t("fitting.text")}</p>
          <p className="mt-4 text-[10px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("fitting.open")} →</p>
        </Link>
        <Link href="/hovapp/self" className="relative block overflow-hidden rounded-3xl border border-[#C9A46A]/50 bg-[linear-gradient(140deg,rgba(122,30,78,.55),rgba(20,10,26,.7))] p-6 transition-transform hover:scale-[1.01]">
          <span className="rounded-full border border-[#C9A46A]/50 px-2.5 py-1 text-[9px] tracking-[0.2em] text-[#FFE2A8] uppercase">✦ Selfie</span>
          <p className="mt-4 font-display text-2xl leading-tight">{t("self.title")}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#EDE6DA]/70">{t("self.text")}</p>
          <p className="mt-4 text-[10px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("self.open")} →</p>
        </Link>
      </div>
    </div>
  );
}
