import { Price } from "@/components/shop/Price";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Sign } from "@hov/astro/zodiac";
import { AddToBag } from "@/components/bag/AddToBag";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { categoryLabel, getCategories } from "@/lib/categories";
import { available, listProducts, type Product } from "@/lib/catalog";
import { priceFormatter, signNames } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Compare" });
  return { title: `${t("title")} · House of Venus`, robots: { index: false } };
}

/** Two pieces side by side (idea 8): photo, price and every detail on the same rows; pick them from the lists. */
export default async function ComparePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ a?: string; b?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).plus.tools.compare) notFound();
  const settings = await getSettings();
  if (!settings.shopEnabled) notFound();
  const { a, b } = await searchParams;
  const [t, ts, { signs }, all, cats] = await Promise.all([getTranslations("Compare"), getTranslations("Shop"), signNames(), listProducts(locale), getCategories()]);
  const pool = await available(locale);
  const A = all.find((p) => p.slug === a) ?? null, B = all.find((p) => p.slug === b) ?? null;
  const price = priceFormatter(locale);
  const pair = [A, B];
  const rows: [string, (p: Product) => React.ReactNode][] = [
    [t("price"), (p) => <span className="font-display text-2xl"><Price pln={p.price} eur={p.priceEur} />{p.onSale && p.was ? <span className="ml-2 text-sm text-muted line-through"><Price pln={p.was} eur={p.wasEur} /></span> : null}</span>],
    [t("category"), (p) => categoryLabel(cats.find((c) => c.slug === p.category), p.category, locale)],
    [t("maker"), (p) => p.maker || "—"],
    [ts("product.era"), (p) => `${p.era}${p.year ? ` · ${p.year}` : ""}`],
    [ts("product.origin"), (p) => p.origin || "—"],
    [t("size"), (p) => p.size || "—"],
    [ts("product.fabric"), (p) => p.fabric || "—"],
    [ts("product.color"), (p) => p.color || "—"],
    [ts("product.condition"), (p) => p.condition || "—"],
    [ts("product.measurements"), (p) => p.measurements || "—"],
    [t("venus"), (p) => <span className="flex flex-wrap gap-1.5">{p.venus.map((s) => <span key={s} className="inline-flex items-center gap-1 rounded-full border border-hairline px-2 py-0.5 text-xs"><Icon name={ZODIAC_ICONS[s as Sign]} className="h-3 w-3 text-gold" /> {signs[s as Sign]}</span>)}</span>],
  ];
  const select = (name: "a" | "b", value: string | undefined) => (
    <select name={name} defaultValue={value ?? ""} className="h-12 w-full min-w-0 rounded-full border border-hairline bg-bg px-4 text-sm">
      <option value="">{t("choose")}</option>
      {pool.map((p) => <option key={p.slug} value={p.slug}>{p.title}{p.maker ? ` · ${p.maker}` : ""} · {price.format(p.price)}</option>)}
    </select>
  );
  return (
    <>
      <InnerHead width="mid" up={["shop"]} title={t("title")} lead={t("lead")} />
      <div className="hov-x mx-auto max-w-[1200px]">
      <form method="get" className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        {select("a", a)}
        {select("b", b)}
        <button type="submit" className="h-12 bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum">{t("go")}</button>
      </form>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-6">
        {pair.map((p, i) => (
          <div key={i} className="min-w-0">
            {p ? (
              <>
                <Link href={`/shop/${p.slug}`} className="group block">
                  <span className="relative block aspect-[3/4] overflow-hidden rounded-2xl bg-[#0C0B0D]">{productImage(p) && <Image src={productImage(p)!} alt={p.title} fill sizes="(min-width:768px) 40vw, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />}</span>
                  <span className="mt-3 block font-display text-xl leading-tight sm:text-2xl">{p.title}</span>
                </Link>
                <div className="mt-3">
                  <AddToBag state={p.sold ? "sold" : p.reserved ? "reserved" : "available"} item={{ id: p.id ?? p.slug, slug: p.slug, title: p.title, price: p.price, priceEur: p.priceEur, image: (() => { const im = productImage(p); return typeof im === "string" ? im : (im?.src ?? null); })(), meta: `${p.era} · ${p.origin} · ${p.size}` }} />
                </div>
              </>
            ) : (
              <div className={`flex ${A || B ? "aspect-[3/4]" : "min-h-44"} items-center justify-center rounded-2xl border border-dashed border-hairline p-4 text-center text-sm text-muted`}>{t("empty")}</div>
            )}
          </div>
        ))}
      </div>
      {(A || B) && (
        <dl className="mt-10 divide-y divide-hairline border-y border-hairline">
          {rows.map(([label, cell]) => (
            <div key={label} className="py-4">
              <dt className="text-[10px] tracking-[0.24em] text-muted uppercase">{label}</dt>
              <dd className="mt-2 grid grid-cols-2 gap-3 text-sm sm:gap-6">{pair.map((p, i) => <div key={i} className="min-w-0 break-words">{p ? cell(p) : "—"}</div>)}</dd>
            </div>
          ))}
        </dl>
      )}
      </div>
      <NextPages page="compare" here="/shop/compare" />
    </>
  );
}
