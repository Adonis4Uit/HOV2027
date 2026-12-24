import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Countdown } from "@/components/home/Countdown";
import { ProductCard } from "@/components/ui/ProductCard";
import { Link } from "@/i18n/navigation";
import type { Campaign } from "@/lib/campaigns";
import { available, type Product } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

type P = { params: Promise<{ locale: string; slug: string }> };
const say = (o: Campaign["title"], l: string) => o[l as "pl"] || o.en || o.pl || o.it;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params, c = (await getSettings()).campaigns.find((x) => x.slug === slug);
  if (!c) return {};
  return { title: `${say(c.title, locale)} · House of Venus`, description: say(c.text, locale).slice(0, 160), robots: c.on ? undefined : { index: false }, ...(c.image && { openGraph: { images: [c.image] } }) };
}

function choose(c: Campaign, all: Product[]) {
  const v = c.value.split(",").map((x) => x.trim()).filter(Boolean);
  const list = c.pick === "none" ? [] : c.pick === "sale" ? all.filter((p) => p.onSale) : c.pick === "sign" ? all.filter((p) => p.venus.some((s) => v.includes(s))).sort((a, b) => a.venus.findIndex((s) => v.includes(s)) - b.venus.findIndex((s) => v.includes(s))) : c.pick === "category" ? all.filter((p) => !v.length || v.includes(p.category)) : c.pick === "chosen" ? v.map((s) => all.find((p) => p.slug === s)).filter((p): p is Product => !!p) : [...all].sort((a, b) => Number(b.isNew ?? false) - Number(a.isNew ?? false));
  return list.slice(0, c.count);
}

/** One campaign (Admin › Pages › Campaigns): cover, text, button, how long is left, the pieces. */
export default async function CampaignPage({ params }: P) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const s = await getSettings(), c = s.campaigns.find((x) => x.slug === slug);
  if (!c) notFound();
  if (!c.on) { const { profile } = await getSession(); if (!["admin", "shop_manager", "editor"].includes(String(profile?.role))) notFound(); }
  const [tc, labels, { signsIn }] = await Promise.all([getTranslations("Campaign"), productCardLabels(), signNames()]);
  const pieces = s.shopEnabled ? choose(c, await available(locale)) : [], fmt = priceFormatter(locale), left = c.until && Date.parse(c.until) > Date.now();
  const words = (dark: boolean) => (
    <div className="min-w-0">
      <h1 className="font-display text-[clamp(2.8rem,8vw,6.4rem)] leading-[0.94]"><span className="hov-mask"><span>{say(c.title, locale)}</span></span></h1>
      <p className={`hov-rise mt-6 max-w-xl text-[17px] leading-relaxed whitespace-pre-line ${dark ? "text-[#F3ECE0]/85" : "text-muted"}`}>{say(c.text, locale)}</p>
      {left && <p className="hov-rise mt-6 text-[17px]">{tc("left")} <Countdown to={c.until} units={{ d: tc("d"), h: tc("h"), m: tc("m"), s: tc("s") }} compact className="font-mono text-gold tabular-nums" /></p>}
      <Link href={c.href} className="hov-rise mt-8 inline-flex min-h-13 items-center rounded-full bg-[#7A1E4E] px-8 text-[16px] text-white transition-colors hover:bg-[#8f2a5e]">{say(c.cta, locale) || tc("see")}</Link>
    </div>
  );
  return (
    <div>
      {!c.on && <p className="bg-amber-100 px-4 py-2 text-center text-[14px] text-amber-900">{tc("draft")}</p>}
      {c.look === "cover" && c.image ? (
        <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-[#120810] text-[#F3ECE0]">
          <Image src={c.image} alt="" fill priority sizes="100vw" className="-z-10 object-cover" />
          <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#120810] via-[#120810]/55 to-[#120810]/10" />
          <div className="mx-auto w-full max-w-[1440px] hov-x pt-40 pb-14 md:pb-20">{words(true)}</div>
        </section>
      ) : (
        <section className="mx-auto grid max-w-[1440px] items-center gap-10 hov-x pt-10 md:grid-cols-2 md:gap-16 md:pt-16">
          {words(false)}
          {c.image && <span className="relative block aspect-[4/5] w-full overflow-hidden rounded-[26px]"><Image src={c.image} alt="" fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-cover" /></span>}
        </section>
      )}
      {pieces.length > 0 && <ul className="mx-auto mt-14 grid max-w-[1440px] grid-cols-2 gap-x-5 gap-y-12 hov-x md:mt-20 lg:grid-cols-4">{pieces.map((p) => <li key={p.slug}><ProductCard product={p} price={fmt.format(p.price)} was={p.onSale && p.was ? fmt.format(p.was) : undefined} signsIn={signsIn} labels={labels} /></li>)}</ul>}
    </div>
  );
}
