import { minorFaces } from "@/lib/minor-server";
import { getOracle } from "@/lib/oracle";
import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { listArticles, tr } from "@/lib/articles";
import { available } from "@/lib/catalog";
import { priceFormatter } from "@/lib/i18n-helpers";
import { categoryLabel, getCategories } from "@/lib/categories";
import { pieceKeys } from "@/lib/piece-words";
import { SECRET, secretOn, SECRETS } from "@/lib/secrets";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { ARCANA } from "@/lib/tarot";
import { COLOURS } from "@/lib/style";

/** `text`, `price`, `colours` and `image` are the preview (idea 92). */
export type SearchItem = { type: "piece" | "sign" | "article" | "page"; title: string; sub: string; href: string; image?: string; text?: string; price?: string; pln?: number; eur?: number; colours?: string[]; keys: string };
const src = (x: unknown): string | undefined => (typeof x === "string" ? x : (x as { src?: string } | null)?.src) || undefined;

/** Everything the site search can find, with what its preview shows; the browser filters it while you type (cached 5 minutes). */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("locale");
  const locale = l === "en" || l === "it" ? l : "pl";
  const T = (namespace: string) => getTranslations({ locale, namespace: namespace as "Search" }) as unknown as Promise<((k: string, v?: Record<string, string>) => string) & { raw: (k: string) => unknown }>;
  const [s, im, ts, tn, tsi, tsign, tst, tg, th, tc, tp, tman, tvou] = await Promise.all([getSettings(), getSiteImages(), T("Search"), T("Nav"), T("SignsIn"), T("Signs"), T("Style"), T("GuideSigns"), T("Hub.t"), T("ClientNews"), T("Shop.product"), T("Manifest"), T("Voucher")]);
  const fmt = priceFormatter(locale);
  const items: SearchItem[] = [];
  if (s.shopEnabled) {
    const cats = await getCategories(), names = Object.fromEntries(SIGNS.map((x) => [x, tsign(x)]));
    for (const p of await available(locale)) {
      items.push({ type: "piece", title: p.title, sub: [p.maker, p.era, p.size].filter(Boolean).join(" · "), href: `/shop/${p.slug}`, image: src(p.images?.[0]), price: fmt.format(p.price), pln: p.price, eur: p.priceEur, text: [p.fabric, p.color].filter(Boolean).join(" · "), keys: pieceKeys(p, categoryLabel(cats.find((c) => c.slug === p.category), p.category, locale), names) });
    }
  }
  if (s.sections.venus !== false) for (const sg of SIGNS) items.push({ type: "sign", title: tp("venusIn", { sign: tsi(sg) }), sub: tst(`${sg}.archetype`), text: tg(`${sg}.intro`), colours: COLOURS[sg], image: src(im.portraits[sg]), href: `/venus/${sg}`, keys: `${sg} ${tsign(sg)} ${tsi(sg)} venus wenus venere ${tst(`${sg}.fabrics`)}` });
  if (s.sections.journal !== false) for (const a of await listArticles(80)) items.push({ type: "article", title: tr(a.title, locale), sub: tr(a.excerpt, locale).slice(0, 90), text: tr(a.excerpt, locale).slice(0, 260), href: `/journal/${a.slug}`, image: src(a.cover), keys: `${tr(a.title, locale)} ${tr(a.excerpt, locale)} ${a.category}` });
  const P = im.pages as Record<string, string>, pl = im.planets as Record<string, string>, on = (k: string) => (s.sections as Record<string, boolean>)[k] !== false;
  // Named and described like the tiles of «Explore» (Hub.t), with the same pictures.
  const hub: [string, string, string | undefined, boolean][] = [
    ["passport", "/calculator", P.calculator, on("calculator")], ["signs", "/venus", P.venus, on("venus")], ["quiz", "/venus-quiz", src(im.portraits.pisces), on("venus")], ["wardrobe", "/wardrobe", src(im.stills.libra), true],
    ["colours", "/shop/colours", src(im.looks.taurus), s.shopEnabled], ["fitting", "/fitting", src(im.atelier.fitting), on("fitting")], ["birthday", "/birthday", src(im.drops.libra), true], ["icons", "/astrology/icons", src(im.portraits.leo), on("astrology")], ["dateNight", "/date-night", src(im.portraits.scorpio), true],
    ["astrology", "/astrology", P.astrology, on("astrology")], ["together", "/astrology/together", src(im.portraits.libra), on("astrology") && s.features.together !== false], ["today", "/today", pl.moon, true], ["horoscope", "/horoscope", pl.sun, on("astrology")], ["planets", "/astrology/planets", pl.venus, on("astrology")], ["houses", "/astrology/houses", pl.earth, on("astrology")], ["calendar", "/astrology/calendar", pl.saturn, on("astrology")], ["glossary", "/astrology/glossary", pl.mercury, on("astrology")],
    ["tarotCouture", "/tarot/couture", src(ARCANA[2]!.image), on("tarot") && s.features.tarotCouture !== false], ["tarotLibrary", "/tarot/library", src(ARCANA[1]!.image), on("tarot") && s.features.tarotLibrary !== false],
    ["numbersCouture", "/numerology/couture", src(im.looks.libra), on("numerology") && s.features.numbersCouture !== false], ["matrixCouture", "/matrix/couture", src(im.looks.aquarius), on("matrix") && s.features.matrixCouture !== false],
    ["season", "/tarot/season", src(ARCANA[17]!.image), on("tarot") && s.features.seasonSpread !== false], ["after", "/tarot/after", src(ARCANA[9]!.image), on("tarot") && s.features.cameTrue !== false], ["numberDiary", "/numerology/diary", src(ARCANA[21]!.image), on("numerology") && s.features.numberDiary !== false],
    ["stains", "/care/stains", src(im.atelier.repair), s.features.stainAid !== false],
    ["vintageNear", "/journal/vintage", src(im.atelier.archive), on("journal") && s.features.vintageNear !== false], ["paths", "/journal/paths", P.journal, on("journal") && s.features.readingPaths !== false], ["fashionWords", "/journal/words", P.journal, on("journal") && s.features.wordWhy !== false], ["fashionHouses", "/journal/houses", P.journal, on("journal") && s.features.houseStories !== false], ["readerLetters", "/journal/letters", P.journal, on("journal") && s.features.readerLetters !== false], ["weekQuestion", "/salon/question", src(im.oracle.gemini), on("community") && s.features.weekQuestion !== false],
    ["tonight", "/astrology/tonight", src(im.portraits.aquarius), on("astrology") && s.features.tonightSky !== false], ["jupiter", "/astrology/jupiter", pl.jupiter, on("astrology") && s.features.jupiterYear !== false], ["birthChart", "/astrology/chart", pl.venus, on("astrology") && s.features.birthChart !== false], ["chartCouture", "/astrology/chart/couture", src(im.looks.pisces), on("astrology") && s.features.chartCouture !== false], ["ruler", "/astrology/ruler", pl.sun, on("astrology") && s.features.chartRuler !== false], ["hours", "/astrology/hours", pl.venus, on("astrology") && s.features.planetHours !== false], ["emptyHouses", "/astrology/empty-houses", src(im.portraits.cancer), on("astrology") && s.features.emptyHouses !== false], ["sidereal", "/astrology/sidereal", src(im.portraits.pisces), on("astrology") && s.features.siderealVenus !== false], ["transitDiary", "/astrology/diary", src(im.portraits.gemini), on("astrology") && s.features.transitDiary !== false], ["venusChapter", "/venus/chapter", pl.venus, on("venus") && s.features.venusChapter !== false], ["goddesses", "/venus/goddesses", src(im.portraits.libra), on("venus") && s.features.venusGoddesses !== false], ["seasonChange", "/venus/season", src(im.portraits.virgo), on("venus") && s.features.seasonChange !== false], ["sunRising", "/astrology/sun-rising", src(im.portraits.sagittarius), on("astrology") && s.features.sunRising !== false], ["matrixFive", "/matrix/five", src(im.looks.scorpio), on("matrix") && s.features.matrixFive !== false], ["dayWhen", "/numerology/day-when", src(im.looks.cancer), on("numerology") && s.features.dayWhen !== false], ["tripMode", "/venus/travel", src(im.looks.sagittarius), on("venus") && s.features.tripMode !== false], ["answerDeck", "/tarot/answers", src(im.looks.scorpio), on("tarot") && s.features.answerDeck !== false], ["imageSpread", "/tarot/images", src(im.looks.libra), on("tarot") && s.features.imageSpread !== false], ["familyMatrix", "/matrix/family", src(im.looks.leo), on("matrix") && s.features.familyMatrix !== false], ["homeNumber", "/numerology/home", src(im.looks.taurus), on("numerology") && s.features.homeNumber !== false], ["court", "/tarot/court", src(im.portraits.leo), on("tarot") && s.features.courtPeople !== false], ["yearCards", "/tarot/year", src(im.looks.capricorn), on("tarot") && s.features.yearCards !== false], ["buyOrNot", "/tarot/buy", src(im.looks.taurus), on("tarot") && s.features.buyOrNot !== false], ["oneLine", "/astrology/one-line", src(im.portraits.gemini), on("astrology") && s.features.skyOneLine !== false], ["feast", "/venus/feast", src(im.looks.leo), on("venus") && s.features.signFeast !== false], ["venusMars", "/venus/mars", src(im.portraits.scorpio), on("venus") && s.features.venusMars !== false], ["lifeLine", "/astrology/life-line", src(im.portraits.capricorn), on("astrology") && s.features.lifeLine !== false], ["myMercury", "/astrology/mercury", src(im.looks.gemini), on("astrology") && s.features.mercuryWrites !== false], ["myMars", "/astrology/mars", src(im.looks.aries), on("astrology") && s.features.marsAnger !== false], ["uniform", "/venus/uniform", src(im.looks.capricorn), on("venus") && s.features.venusUniform !== false], ["work", "/venus/work", src(im.looks.virgo), on("venus") && s.features.venusWork !== false], ["secrets", "/venus/secrets", src(im.stills.scorpio), on("venus") && SECRETS.some((k) => secretOn(k, s.features))], ["mother", "/venus/mother", src(im.portraits.cancer), on("venus") && s.features.venusMother !== false], ["cabin", "/venus/cabin", src(im.stills.sagittarius), on("venus") && s.features.venusCabin !== false], ["guest", "/venus/guest", src(im.stills.taurus), on("venus") && s.features.venusGuest !== false], ["styles", "/venus/styles", src(im.looks.aquarius), on("venus") && s.features.styleBook !== false],
    ["moonSign", "/astrology/moon", src(im.oracle.cancer), on("astrology") && s.features.moonSign !== false], ["returns", "/astrology/returns", src(im.portraits.capricorn), on("astrology") && s.features.planetReturns !== false], ["lilith", "/astrology/lilith", src(im.portraits.scorpio), on("astrology") && s.features.lilithChiron !== false], ["chinese", "/astrology/chinese", src(im.portraits.sagittarius), on("astrology") && s.features.chineseVenus !== false], ["pet", "/astrology/pet", src(im.portraits.taurus), on("astrology") && s.features.petChart !== false], ["starMap", "/astrology/star-map", src(im.portraits.aquarius), on("astrology") && s.features.starMap !== false], ["flower", "/astrology/flower", src(im.portraits.virgo), on("astrology") && s.features.birthFlower !== false],
    ["numerology", "/numerology", P.numerology, on("numerology")], ["matrix", "/matrix", P.matrix, on("matrix")], ["energies", "/matrix/energy", src(ARCANA[5]!.image), on("energies")], ["tarot", "/tarot", P.tarot, on("tarot")], ["numbers", "/numbers", src(ARCANA[9]!.image), on("numbers")], ["calculators", "/calculators", src(ARCANA[1]!.image), on("calculators")],
    ["reports", "/reports", P.readings, on("reports")], ["readings", "/readings", src(im.oracle.libra), on("readings")], ["scanner", "/scanner", P.scanner, on("scanner")],
  ];
  for (const [k, href, image, ok] of hub) if (ok) items.push({ type: "page", title: th(`${k}.n`), sub: th(`${k}.d`), text: th(`${k}.d`), href, image, keys: `${th(`${k}.n`)} ${k}` });
  // The 144 pairs of Sun and Ascendant: «sagittario cancro» finds its page.
  if (on("astrology") && s.features.sunRising !== false) {
    const [tr, tb] = await Promise.all([T("SunRising"), T("SunRisingBook")]), book = tb.raw("p") as Record<string, Record<string, { t: string; x: string }>>;
    for (const a of SIGNS) for (const b of SIGNS) items.push({ type: "page", title: tr("pair", { sun: tsign(a), rising: tsign(b) }), sub: book[a]![b]!.t, text: book[a]![b]!.x, image: src(im.portraits[a]), href: `/astrology/sun-rising/${a}-${b}`, keys: `${tsign(a)} ${tsi(a)} ${tsign(b)} ${tsi(b)} ${a} ${b} ${book[a]![b]!.t} sun rising sole ascendente słońce ascendent` });
  }
  if (on("tarot")) {
    const tm = await T("MinorArcana");
    for (const a of (await getOracle()).arcana) items.push({ type: "page", title: a.name[locale], sub: tn("tarot"), text: a.style[locale], href: `/tarot/${a.n}`, image: src(a.image), keys: `${a.name[locale]} ${a.title[locale]} ${a.keywords[locale].join(" ")} tarot tarocchi` });
    for (const c of await minorFaces(locale)) items.push({ type: "page", title: c.name, sub: tm("all"), text: c.keywords.join(" · "), href: `/tarot/${c.slug}`, image: c.image, keys: `${c.name} ${c.keywords.join(" ")} tarot tarocchi` });
  }
  // The secrets of Venus one by one: «profumo», «gioielli», «matrimonio», «che cosa mettere oggi».
  if (on("venus")) { const tq = await T("Secrets"), PIC = { look: im.looks, portrait: im.portraits, still: im.stills }; for (const k of SECRETS) if (secretOn(k, s.features)) items.push({ type: "page", title: tq(`k.${k}.t`), sub: tq(`k.${k}.n`), text: tq(`k.${k}.lead`), href: `/venus/secrets/${k}`, image: src(PIC[SECRET[k].pic][SECRET[k].sign]), keys: `${tq(`k.${k}.t`)} ${tq(`k.${k}.meta`)}` }); }
  const more: [string, string, string | undefined, boolean, string?][] = [
    ["/shop", tn("shop"), P.shop, s.shopEnabled], ["/drops", tn("drops"), P.drops, s.shopEnabled && on("drops")], ["/gifts", ts("gifts"), P.gifts, on("gifts")], ["/gifts/voucher", tvou("metaTitle"), P.gifts, s.shopEnabled && s.features.cardVoucher !== false, tvou("linkLead")], ["/journal", tn("journal"), P.journal, on("journal")],
    ["/social", tn("social"), P.social, on("social")], ["/salon", tn("salon"), undefined, on("community")], ["/about/manifesto", tman("metaTitle"), P.warsaw, on("about") && s.features.manifestoPage !== false], ["/about", ts("about"), P.warsaw, on("about")], ["/help", tn("help"), undefined, on("help")], ["/whats-new", tc("title"), undefined, s.clientNews.on, tc("lead")], ["/account/profile", ts("profile"), P.account, true],
  ];
  for (const [href, title, image, ok, text] of more) if (ok) items.push({ type: "page", title, sub: text ?? `houseofvenus.pl${href}`, text, href, image, keys: title });
  return NextResponse.json({ items }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
