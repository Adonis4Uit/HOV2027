import { getTranslations, setRequestLocale } from "next-intl/server";
import { FigureScan } from "@/components/hovapp/FigureScan";
import { SelfScanner } from "@/components/hovapp/SelfScanner";
import { SelfScannerV2 } from "@/components/hovapp/SelfScannerV2";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { ScanExtras, type PalettePiece } from "@/components/hovapp/ScanExtras";
import { available } from "@/lib/catalog";
import { productImage } from "@/lib/media";
import { priceFormatter } from "@/lib/i18n-helpers";

export const revalidate = 300;

/** HOV app › the self scanner: your colour season from a selfie, read on the phone (v2 automatic by default; the admin can switch back to the classic one). */
export default async function AppSelf({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, ta, s] = await Promise.all([getTranslations("HovApp.self"), getTranslations("HovApp.scanner"), getSettings("app-scan")]);
  const fmt = priceFormatter(locale);
  const pieces: PalettePiece[] = s.shopEnabled && s.features.paletteShop
    ? (await available()).filter((p) => !p.sold).map((p) => { const im = productImage(p); return { slug: p.slug, title: p.title, colour: p.color || null, price: fmt.format(p.price), img: typeof im === "string" ? im : im?.src ?? null }; })
    : [];
  return (
    <div className="space-y-8">
      <Link href="/hovapp/scanner" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[10px] tracking-[0.2em] uppercase">← {ta("kicker")}</Link>
      <header className="text-center">
        <p className="text-[10px] tracking-[0.3em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95]">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-[color:var(--app-ink)]/65">{t("lead")}</p>
      </header>
      {s.hovApp.scanner === "classic" ? <SelfScanner cost={s.appPlans.costs.selfscan} /> : <SelfScannerV2 cost={s.appPlans.costs.selfscan} />}
      <ScanExtras pieces={pieces} />
      <FigureScan />
    </div>
  );
}
