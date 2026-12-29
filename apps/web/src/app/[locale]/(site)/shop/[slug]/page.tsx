import { AwayNote, NotAway } from "@/components/ui/AwayNote";
import { HelpChat } from "@/components/help/HelpChat";
import { FlawLens } from "@/components/shop/FlawLens";
import { PieceAnswers } from "@/components/shop/PieceAnswers";
import { pageMeta } from "@/lib/page-meta";
import { PieceColours } from "@/components/mine/PieceColours";
import { Price } from "@/components/shop/Price";
import { bagOf } from "@/lib/bag-item";
import { GoldThread } from "@/components/shop/GoldThread";
import { WishBalance } from "@/components/shop/WishBalance";
import { BuyAsk } from "@/components/oracle/BuyOrNot";
import { PieceOffer } from "@/components/shop/PieceOffer";
import { PieceTale } from "@/components/shop/PieceTale";
import { SizeWish } from "@/components/shop/SizeWish";
import { taleOf } from "@/lib/tale";
import { PricePerWear } from "@/components/shop/PricePerWear";
import { FabricPicker } from "@/components/shop/FabricStage";
import { CareSheet } from "@/components/care/CareSheet";
import { fabricOf } from "@/lib/fabrics";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, ZODIAC_ICONS, type IconName } from "@/components/icons/Icon";
import { AddToBag } from "@/components/bag/AddToBag";
import { HoldButton } from "@/components/shop/HoldButton";
import { VelvetTeaser } from "@/components/velvet/VelvetTeaser";
import { WishlistButton } from "@/components/bag/WishlistButton";
import { ProductCard } from "@/components/ui/ProductCard";
import { CompleteLook } from "@/components/shop/CompleteLook";
import { HouseStoryCard } from "@/components/plus/HouseStory";
import { Suspense } from "react";
import { categoryLabel, getCategories } from "@/lib/categories";
import { ELEMENT_OF, type Sign as LookSign } from "@hov/astro/zodiac";
import { Placeholder } from "@/components/ui/Placeholder";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { Countdown } from "@/components/home/Countdown";
import { MyVenusMatch } from "@/components/shop/MyVenusMatch";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { available, forSign, hasStory, isRoped, listProducts, productBySlug, productBySlugAll } from "@/lib/catalog";
import { PiecePulse, PieceStoryBlock, SimilarAlert, VoiceNote } from "@/components/shop/PieceExtras";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSiteImages, ph } from "@/lib/site-media";
import { PRODUCT_CREDITS, productImage, unsplashHomeUrl, unsplashProfileUrl } from "@/lib/media";
import { getSettings, sectionOn } from "@/lib/settings";
import { ProductReviews } from "@/components/salon/ProductReviews";
import { BuyBar } from "@/components/shop/BuyBar";
import { BackLink } from "@/components/ui/BackLink";
import { RecentlyViewed, TrackView } from "@/components/shop/Recent";
import { SizeGuide } from "@/components/shop/SizeGuide";
import { HomeTwin } from "@/components/shop/HomeTwin";
import { MeasureMatch } from "@/components/lab/LabAccount";
import { FabricScent } from "@/components/lab/LabSenses";
import { ShareButton } from "@/components/ui/ShareButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { abs } from "@/lib/seo";
import { getSeo } from "@/lib/seo-server";
import { SITE_URL } from "@/lib/site-url";

export const revalidate = 60;

export async function generateStaticParams() {
  const all = await listProducts();
  return routing.locales.flatMap((locale) => all.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await productBySlug(slug, locale);
  if (!p) return {};
  const img = abs(productImage(p));
  // What a buyer searches for goes in the description too: the cloth, the colour, the state.
  const facts = [p.fabric, p.color, p.condition].filter(Boolean).join(", ");
  return pageMeta(`${p.title} · ${p.year} · House of Venus`, p.note.length < 100 && facts ? `${p.note} ${facts}.` : p.note, locale, { image: img });
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const { looks: GUIDE_LOOKS } = await getSiteImages();
  const p = await productBySlugAll(slug, locale);
  if (!p) notFound();
  if (isRoped(p)) return <VelvetTeaser product={p} />;
  const t = await getTranslations("Shop");
  const tg = await getTranslations("Guide");
  const tStyle = await getTranslations("Style");
  const tc = await getTranslations("Compare");
  const { signs, signsIn } = await signNames();
  const labels = await productCardLabels();
  const pln = priceFormatter(locale, "PLN");
  const siteSettings = await getSettings("piece");
  const houseMail = siteSettings.contact.email;
  const lab = siteSettings.lab;
  const cloth = fabricOf(p.fabric);
  const tf = await getTranslations("Scenes.fabric");
  const tcare = await getTranslations("Extras.care");
  const sign = p.venus[0]!;
  const image = productImage(p);
  const credit = typeof image === "string" ? undefined : PRODUCT_CREDITS[p.slug];
  const gallery = [image, ...(p.images ?? []).slice(1)].filter((x): x is NonNullable<typeof image> => !!x);
  const related = (await forSign(sign, locale)).filter((r) => r.slug !== p.slug).slice(0, 4);
  // «Complete the look»: pieces of other categories that go with this one (same element first), at most one per category.
  const GOES: Record<string, string[]> = { dresses: ["coats", "accessories", "knitwear"], coats: ["dresses", "tailoring", "accessories"], tailoring: ["tops", "coats", "accessories"], tops: ["tailoring", "accessories", "knitwear"], knitwear: ["tailoring", "coats", "accessories"], accessories: ["dresses", "coats", "tops"] };
  const els = new Set(p.venus.map((s) => ELEMENT_OF[s as LookSign]));
  const pool = (await available(locale)).filter((r) => r.slug !== p.slug && !r.reserved && r.category !== p.category);
  const wanted = GOES[p.category] ?? [...new Set(pool.map((r) => r.category))];
  const score = (r: (typeof pool)[number]) => (r.venus.includes(sign) ? 0 : r.venus.some((s) => els.has(ELEMENT_OF[s as LookSign])) ? 1 : 2);
  const look = wanted.map((c) => pool.filter((r) => r.category === c && score(r) < 2).sort((a, b) => score(a) - score(b))[0]).filter((r): r is (typeof pool)[number] => !!r).slice(0, 3);
  const cats = look.length ? await getCategories() : [];

  const marks = siteSettings.features.flawLens === true && !!p.flaws?.length;
  const details: [string, string][] = [
    [t("product.fabric"), p.fabric],
    [t("product.color"), p.color],
    [t("product.condition"), p.condition],
    [t("product.measurements"), p.measurements],
    [t("product.era"), `${p.year} · ${p.era}`],
    [t("product.origin"), [p.maker, p.origin].filter(Boolean).join(", ")],
  ];
  const promises: [IconName, string, string][] = [
    ["shield", t("product.authenticity"), t("product.authenticityText")],
    ["truck", t("product.shipping"), t("product.shippingText")],
    // The page of the piece says how to look after its own cloth further down: the general words only when it does not.
    ...(cloth && siteSettings.features.careIncluded !== false ? [] : [["star", t("product.care"), t("product.careText")] as [IconName, string, string]]),
  ];

  const seo = await getSeo();
  const pics = (p.images?.length ? p.images.map((_, i) => abs(productImage(p, i))) : [abs(image)]).filter(Boolean);
  return (
    <>
      {seo.structured && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.title,
            description: p.note || undefined,
            image: pics.length ? pics : undefined,
            sku: p.slug,
            brand: p.maker ? { "@type": "Brand", name: p.maker } : undefined,
            color: p.color || undefined,
            material: p.fabric || undefined,
            itemCondition: "https://schema.org/UsedCondition",
            offers: siteSettings.shopEnabled
              ? { "@type": "Offer", url: `${SITE_URL}/${locale}/shop/${p.slug}`, priceCurrency: locale === "pl" ? "PLN" : "EUR", price: locale === "pl" ? p.price : p.priceEur, itemCondition: "https://schema.org/UsedCondition", availability: p.sold || p.status === "sold" ? "https://schema.org/SoldOut" : p.status === "reserved" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock" }
              : undefined,
          }}
        />
      )}
      <nav className="mx-auto max-w-[1440px] hov-x pt-8">
        <BackLink href="/shop">{t("product.back")}</BackLink>
      </nav>
      <article className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-12 hov-x pt-8">
        <div className="col-span-12 lg:col-span-7">
          {gallery.length ? (
            <ProductGallery images={gallery} alt={p.title} badge={p.sold ? t("sold") : t("oneOfOne")} sold={p.sold} of={t("product.photoOf")} zoomLabel={t("product.zoom")} />
          ) : (
            <div className="relative overflow-hidden" data-reveal="curtain">
              <Placeholder tone={p.tone} className="aspect-[3/4]">
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 text-white/85">
                  <Icon name={ZODIAC_ICONS[sign]} className="h-16 w-16 opacity-70" />
                  <p className="font-display text-4xl italic">{p.title}</p>
                  <p className="font-mono text-[11px] tracking-[0.24em] uppercase opacity-60">{t("product.photosSoon")}</p>
                </div>
              </Placeholder>
              <span className="absolute top-4 left-4 bg-bg/90 px-3 py-1.5 font-mono text-[11px] tracking-[0.19em] text-ink uppercase">
                {p.sold ? t("sold") : t("oneOfOne")}
              </span>
            </div>
          )}
          {image && credit && (
            <p className="mt-3 font-mono text-[11px] tracking-[0.13em] text-muted uppercase">
              {t.rich("product.photoCredit", {
                name: credit.name,
                who: (chunks) => <a href={unsplashProfileUrl(credit)} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-ink hover:underline">{chunks}</a>,
                site: (chunks) => <a href={unsplashHomeUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-ink hover:underline">{chunks}</a>,
              })}
            </p>
          )}
        </div>

        <div className="col-span-12 lg:col-span-5">
          <div className="lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)]">
            <p className="hov-rise text-[11px] tracking-[0.28em] text-muted uppercase">
              {[p.era, p.maker, p.size].filter(Boolean).join(" · ")}
            </p>
            <h1 className="mt-4 font-display hov-h1">
              <span className="hov-mask"><span>{p.title}</span></span>
            </h1>
            <p className="hov-rise mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2 [animation-delay:200ms]">
              <span className={p.sold ? "font-mono text-xl text-muted line-through" : p.onSale ? "font-mono text-2xl font-semibold text-plum dark:text-gold" : "font-mono text-xl"}><Price pln={p.price} eur={p.priceEur} /></span>
              {p.onSale && p.was && !p.sold && <span className="font-mono text-sm text-muted line-through"><Price pln={p.was} eur={p.wasEur} /></span>}
              <span className="font-mono text-xs text-muted"><Price pln={p.price} eur={p.priceEur} other about={!p.eurFixed} /></span>
            </p>
            {!p.onSale && p.upcomingOff && p.saleStartsAt && !p.sold && (
              <p className="hov-rise mt-4 inline-flex items-center gap-3 border border-plum/40 px-4 py-2 text-[11px] tracking-[0.18em] text-plum uppercase dark:border-gold/40 dark:text-gold">
                <span className="font-mono font-semibold">−{p.upcomingOff}%</span> {p.saleLabel || t("product.saleLabel")} · {t("product.saleFrom")} {new Date(p.saleStartsAt).toLocaleDateString(locale, { day: "numeric", month: "long" })}
              </p>
            )}
            {p.onSale && p.was && !p.sold && (
              <div className="hov-rise hov-sale-tag relative mt-4 flex w-fit items-center gap-3 overflow-hidden bg-plum px-4 py-2.5 text-[11px] tracking-[0.2em] text-white uppercase [animation-delay:240ms]">
                <span className="font-mono text-sm font-semibold">−{Math.round((1 - p.price / p.was) * 100)}%</span>
                <span>{p.saleLabel || t("product.saleLabel")}</span>
                {p.saleEndsAt && (
                  <span className="border-l border-white/30 pl-3 normal-case tracking-normal">
                    {t("product.saleEnds")} <Countdown to={p.saleEndsAt} />
                  </span>
                )}
              </div>
            )}

            <div className="hov-rise mt-8 flex flex-wrap gap-2 [animation-delay:280ms]">
              {p.venus.map((s) => (
                <Link key={s} href={`/venus/${s}`} className="flex items-center gap-2 border border-hairline px-3 py-2 text-[11px] tracking-[0.18em] uppercase transition-colors hover:border-gold">
                  <Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-gold" />
                  {t("product.venusIn", { sign: signsIn[s] })}
                </Link>
              ))}
            </div>

            <MyVenusMatch venus={p.venus} signsIn={signsIn} />

            <div className="hov-rise mt-10 border-l border-gold pl-6 [animation-delay:340ms]">
              <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("product.resonates")}</p>
              <p className="mt-3 font-display text-2xl leading-snug italic">{p.note}</p>
            </div>

            <NotAway>{p.fastShip && !p.sold && (
              <p className="hov-rise mt-8 inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-4 py-2 text-[12px] [animation-delay:350ms]"><Icon name="bolt" className="h-4 w-4 text-gold" />{t("fastShipLong")}</p>
            )}</NotAway>
            {!p.sold && siteSettings.shopEnabled && <AwayNote place="shop" className="mt-6" />}
            <div id="buy" className="hov-rise mt-10 flex gap-3 [animation-delay:400ms]">
              <div className="flex-1">
                <AddToBag
                  state={p.sold ? "sold" : p.reserved ? "reserved" : "available"}
                  item={{
                    id: p.id ?? p.slug,
                    slug: p.slug,
                    title: p.title,
                    price: p.price,
                    priceEur: p.priceEur,
                    image: typeof image === "string" ? image : (image?.src ?? null),
                    meta: `${p.era} · ${p.origin} · ${p.size}`,
                  }}
                />
              </div>
              {p.id && <WishlistButton productId={p.id} />}
            </div>
            {siteSettings.plus.tools.compare && <Link href={`/shop/compare?a=${p.slug}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[15px] text-muted underline underline-offset-4 hover:text-ink">⇄ {tc("compareWith")}</Link>}
            {p.id && !p.sold && !p.reserved && siteSettings.hold.enabled && siteSettings.shopEnabled && <HoldButton productId={p.id} hours={siteSettings.hold.hours} />}
            {!p.sold && <p className="mt-3 text-xs leading-relaxed text-muted">{t("product.reserveNote")}</p>}
            {p.id && !p.sold && siteSettings.shopEnabled && <PiecePulse productId={p.id} from={siteSettings.extras.watchersFrom} />}
            {p.id && (p.sold || p.reserved) && <SimilarAlert productId={p.id} category={p.category} size={p.size} />}
            {p.audioUrl && <VoiceNote src={p.audioUrl} />}
            <div className="mt-6 flex flex-wrap gap-3">
              <SizeGuide size={p.size} measurements={p.measurements} />
              <ShareButton title={p.title} />
              {houseMail && (
                <a
                  href={`mailto:${houseMail}?subject=${encodeURIComponent(t("product.askSubject", { title: p.title }))}&body=${encodeURIComponent(t("product.askBody", { title: p.title, url: `https://houseofvenus.pl/${locale}/shop/${p.slug}` }))}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-gold hover:text-gold"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
                  {t("product.ask")}
                </a>
              )}
              {siteSettings.features.chatHelp !== false && <HelpChat cfg={siteSettings.chatHelp} about={p.title} />}
              {houseMail && !p.sold && siteSettings.features.videoCall !== false && (
                <a href={`mailto:${houseMail}?subject=${encodeURIComponent(t("product.videoSubject", { title: p.title }))}&body=${encodeURIComponent(t("product.videoBody", { title: p.title, url: `https://houseofvenus.pl/${locale}/shop/${p.slug}` }))}`} className="inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-gold hover:text-gold">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="3" y="6" width="12" height="12" rx="2" /><path d="m15 11 6-3.5v9L15 13" /></svg>
                  {t("product.video")}
                </a>
              )}
            </div>
            {p.id && p.tale !== undefined && siteSettings.features.sizeWish !== false && siteSettings.shopEnabled && <SizeWish id={p.id} slug={p.slug} size={p.size} />}
            {(lab.measures || lab.scent) && (
              <div className="mt-6 space-y-3">
                {lab.measures && <MeasureMatch measurements={p.measurements} />}
                {lab.scent && <FabricScent fabric={p.fabric} />}
              </div>
            )}
            {siteSettings.features.homeTwin !== false && !p.sold && <HomeTwin measurements={p.measurements} title={p.title} className="mt-3" />}
            {siteSettings.features.fabric3d !== false && cloth && <FabricPicker fold className="mt-6" list={[cloth]} names={{ [cloth]: tcare(`f.${cloth}.name`) }} labels={{ hint: tf("hint"), touch: tf("touch"), close: tf("close") }} />}
            <TrackView item={{ slug: p.slug, title: p.title, image: typeof image === "string" ? image : (image?.src ?? null), price: pln.format(p.price), pln: p.price, eur: p.priceEur }} />

            {!p.sold && (siteSettings.features.pricePerWear !== false || siteSettings.features.wishBalance !== false || siteSettings.features.buyOrNot !== false || siteSettings.features.makeOffer || siteSettings.features.pieceOffer !== false) && (
              <div className="mt-8 border-b border-hairline">
                {siteSettings.features.pricePerWear !== false && <PricePerWear pln={p.price} eur={p.priceEur} />}
                {siteSettings.features.wishBalance !== false && <WishBalance />}
                {siteSettings.features.buyOrNot !== false && siteSettings.sections.tarot && <BuyAsk />}
                {(siteSettings.features.makeOffer || siteSettings.features.pieceOffer !== false) && p.id && !p.reserved && siteSettings.shopEnabled && <PieceOffer id={p.id} old={siteSettings.features.makeOffer === true} slug={p.slug} title={p.title} pln={p.price} eur={p.priceEur} />}
              </div>
            )}
            <dl className="mt-10 border-t border-hairline">
              {details.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 border-b border-hairline py-3 text-sm">
                  <dt className="text-[11px] tracking-[0.2em] text-muted uppercase">{k}</dt>
                  <dd>{v}{v && v === p.color && siteSettings.features.colourDrawer !== false && <PieceColours text={v} from={p.title} />}{k === t("product.condition") && marks && <> <a href="#marks" className="text-gold underline underline-offset-4">{t("product.marks", { n: p.flaws!.length })}</a></>}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 grid gap-3">
              {promises.map(([icon, title, text]) => (
                <details key={title} className="group border border-hairline px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-center gap-3 text-[11px] tracking-[0.24em] uppercase">
                    <Icon name={icon} className="h-4 w-4 text-gold" />
                    {title}
                    <Icon name="plus" className="ml-auto h-4 w-4 transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{text}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </article>

      {!p.sold && !p.reserved && siteSettings.shopEnabled && <BuyBar item={bagOf(p)} />}
      {marks && <FlawLens flaws={p.flaws!} cover={typeof image === "string" ? image : (image?.src ?? null)} title={p.title} locale={locale} />}

      {siteSettings.features.pieceTale !== false && <PieceTale tale={taleOf(p.slug, p.tale)} title={p.title} />}
      {siteSettings.features.goldThread !== false && siteSettings.features.pieceStory !== false && (p.story?.timeline ?? []).filter((x) => x.text?.trim()).length > 1 && <section className="mx-auto max-w-[1440px] hov-x pt-20 md:pt-28"><GoldThread stops={p.story!.timeline!} /></section>}
      {hasStory(p.story) && <PieceStoryBlock story={p.story} title={p.title} />}

      {cloth && <CareSheet fabric={cloth} className="mx-auto max-w-[1440px] hov-x pt-20 md:pt-28" />}

      {/* The sign behind the piece. */}
      <section className="mt-28 bg-[#0C0B0D] text-[#EDE6DA]">
        <Link href={`/venus/${sign}`} className="group mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-6 hov-x py-16 md:py-24" data-cursor="view">
          <div className="relative col-span-12 aspect-[4/5] overflow-hidden md:col-span-4" data-reveal="curtain">
            <Image src={GUIDE_LOOKS[sign]!} alt="" fill placeholder={ph(GUIDE_LOOKS[sign]!)} sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-105" />
          </div>
          <div className="col-span-12 md:col-span-7 md:col-start-6">
            <Icon name={ZODIAC_ICONS[sign]} className="h-10 w-10 text-[#C9A46A]" />
            <p className="mt-6 text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{tg("kicker")}</p>
            <h2 className="mt-4 font-display text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.92]" data-reveal="mask">
              {tStyle(`${sign}.archetype`)}
            </h2>
            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-[#EDE6DA]/70">{tStyle(`${sign}.essence`)}</p>
            <p className="mt-8 inline-flex items-center gap-3 border-b border-[#C9A46A] pb-1 text-[11px] tracking-[0.28em] uppercase transition-[gap] group-hover:gap-5">
              {signs[sign]} <Icon name="arrow" className="h-4 w-4" />
            </p>
          </div>
        </Link>
      </section>

      {siteSettings.features.pieceAnswers !== false && p.id && <Suspense fallback={null}><PieceAnswers productId={p.id} slug={p.slug} title={p.title} sold={!!p.sold} /></Suspense>}

      {(await sectionOn("community")) && p.id && <ProductReviews productId={p.id} />}

      <Suspense fallback={null}><HouseStoryCard maker={p.maker} locale={locale} /></Suspense>

      {lab.look && look.length > 0 && (
        <CompleteLook
          main={!p.sold && !p.reserved ? bagOf(p) : null}
          pieces={look.map((r) => ({ item: bagOf(r), price: <Price pln={r.price} eur={r.priceEur} />, category: categoryLabel(cats.find((c) => c.slug === r.category), r.category, locale) }))}
        />
      )}

      <RecentlyViewed exclude={p.slug} className="mx-auto max-w-[1440px] hov-x pt-24" />

      {related.length > 0 && (
        <section className="mx-auto max-w-[1440px] hov-x pt-24">
          <h2 className="font-display text-[clamp(2rem,4vw,3.4rem)] leading-none" data-reveal="mask">
            {t("product.related", { sign: signsIn[sign] })}
          </h2>
          <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.slug} product={r} price={pln.format(r.price)} was={r.onSale && r.was ? pln.format(r.was) : undefined} signsIn={signsIn} labels={labels} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
