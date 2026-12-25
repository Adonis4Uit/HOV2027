import { getTranslations, setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { adminLang } from "@/lib/admin-print-text";
import { CONDITIONS } from "@/lib/piece-i18n";
import { getSettings } from "@/lib/settings";
import { getCategories, categoryLabel } from "@/lib/categories";
import { SIGNS } from "@hov/astro/zodiac";

export default async function NewProduct({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ img?: string | string[] }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("products")) return <NoAccess text={d.common.noAccess} />;
  const ts = await getTranslations("Signs");
  // Photos just taken from the pocket panel (Admin on the phone): only addresses of the house.
  const images = [(await searchParams).img ?? []].flat().filter((u) => /^(\/media\/|https:\/\/(houseofvenus\.pl\/files\/|kwtphyuywrnlxulanqsd\.supabase\.co\/storage\/))/.test(u)).slice(0, 12);
  return (
    <>
      <PageHead title={d.products.newTitle} />
      <ProductEditor
        eurRate={(await getSettings()).fx.eur_pln}
        categories={(await getCategories()).map((c) => ({ slug: c.slug, label: categoryLabel(c, c.slug, locale) + (c.visible ? "" : " · —") }))}
        d={d}
        signNames={Object.fromEntries(SIGNS.map((s) => [s, ts(s)]))}
        initial={{ title: "", maker: "", origin: "", year: null, era: "90s", category: "dresses", size: "M", price: 0, price_eur: null, fabric: "", color: "", condition: CONDITIONS[2]![adminLang(locale)], measurements: "", venus: [], tone: "plum", note: "", images, status: "draft", is_new: true, sort: 0, i18n: { lang: adminLang(locale) } }}
      />
    </>
  );
}
