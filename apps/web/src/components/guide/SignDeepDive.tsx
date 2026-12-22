import { ELEMENT_OF, SIGNS, type Element, type Sign } from "@hov/astro/zodiac";
import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { coverOf, listArticles, tr } from "@/lib/articles";
import { ARCANUM_SKY } from "@/lib/decks";
import { getSettings } from "@/lib/settings";
import { PALETTES } from "@/lib/style";
import { ARCANA, pickLang } from "@/lib/tarot";
import { upcomingIngresses, venusNow } from "@/lib/transit";
import { AffinityWheel } from "./AffinityWheel";
import { YourVenusBanner } from "./YourVenusBanner";
import { getUiMedia } from "@/lib/site-media";

const MODALITY: Record<Sign, "cardinal" | "fixed" | "mutable"> = {
  aries: "cardinal", cancer: "cardinal", libra: "cardinal", capricorn: "cardinal",
  taurus: "fixed", leo: "fixed", scorpio: "fixed", aquarius: "fixed",
  gemini: "mutable", virgo: "mutable", sagittarius: "mutable", pisces: "mutable",
};
const RULER: Record<Sign, string[]> = {
  aries: ["mars"], taurus: ["venus"], gemini: ["mercury"], cancer: ["moon"], leo: ["sun"], virgo: ["mercury"],
  libra: ["venus"], scorpio: ["pluto", "mars"], sagittarius: ["jupiter"], capricorn: ["saturn"], aquarius: ["uranus", "saturn"], pisces: ["neptune", "jupiter"],
};
const DIGNITY: Partial<Record<Sign, "domicile" | "exaltation" | "detriment" | "fall">> = { taurus: "domicile", libra: "domicile", pisces: "exaltation", scorpio: "detriment", aries: "detriment", virgo: "fall" };
const COMPLEMENT: Record<Element, Element> = { fire: "air", air: "fire", earth: "water", water: "earth" };

/**
 * Everything around one Venus sign: identity card, dignity, palette, how to dress it, compatible
 * Venuses, its tarot card, Venus' next visit, Journal stories and a reading, with a personal banner.
 */
export async function SignDeepDive({ sign, locale }: { sign: Sign; locale: string }) {
  const t = await getTranslations("SignDeep");
  const ts = await getTranslations("Signs");
  const tStyle = await getTranslations("Style");
  const tc = await getTranslations("Calculator");
  const tPage = await getTranslations("SignPage");
  const fmt = await getFormatter();
  const [{ sections }, ui] = await Promise.all([getSettings(), getUiMedia()]);
  const lang = pickLang(locale);
  const names = Object.fromEntries(SIGNS.map((s) => [s, ts(s)])) as Record<Sign, string>;
  const el = ELEMENT_OF[sign];
  const idx = SIGNS.indexOf(sign);
  const opposite = SIGNS[(idx + 6) % 12]!;
  const harmony = SIGNS.filter((s) => s !== sign && ELEMENT_OF[s] === el);
  const complement = SIGNS.filter((s) => ELEMENT_OF[s] === COMPLEMENT[el] && s !== opposite);
  const dignity = DIGNITY[sign] ?? "peregrine";
  const arcanum = ARCANA.find((a) => ARCANUM_SKY[a.n]?.sign === sign);
  const now = venusNow();
  const nextVisit = upcomingIngresses(14).find((x) => x.sign === sign);
  const stories = sections.journal
    ? (await listArticles(80)).filter((a) => a.slug.includes(sign) || tr(a.title, "en").toLowerCase().includes(sign)).slice(0, 3)
    : [];
  const pal = PALETTES[sign];
  const doList = t.raw(`elements.${el}.do`) as string[];
  const avoidList = t.raw(`elements.${el}.avoid`) as string[];

  return (
    <>
      {/* Personal line */}
      <div className="mx-auto max-w-[1440px] hov-x pt-16">
        <YourVenusBanner
          sign={sign}
          names={names}
          labels={{ yours: t("yourVenus"), yoursText: t("yourVenusText"), other: t.raw("otherVenus") as string, otherCta: t("otherVenusCta"), guest: t("guestVenus"), guestCta: t("guestVenusCta"), profile: t("profile") }}
        />
      </div>

      {/* Identity card */}
      <section className="mx-auto max-w-[1440px] hov-x pt-16">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("glanceKicker")}</p>
        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden border border-hairline bg-hairline sm:grid-cols-3 lg:grid-cols-6" data-stagger>
          {[
            [t("element"), tc(`elements.${el}`), ui[`element.${el}`] ? <span key="e" className="relative block h-12 w-12"><Image src={ui[`element.${el}`]!} alt="" fill sizes="48px" className="object-contain" /></span> : <Icon key="e" name={el} className="h-6 w-6 text-gold" />],
            [t("modality"), t(`modalities.${MODALITY[sign]}.title`), <span key="m" className="font-display text-2xl text-gold italic">{MODALITY[sign] === "cardinal" ? "↗" : MODALITY[sign] === "fixed" ? "◆" : "∞"}</span>],
            [t("ruler"), RULER[sign].map((r) => t(`planets.${r}`)).join(" · "), ui[`planet.${RULER[sign][0]}`] ? <span key="r" className="relative block h-12 w-12"><Image src={ui[`planet.${RULER[sign][0]}`]!} alt="" fill sizes="48px" className="object-contain" /></span> : <Icon key="r" name={RULER[sign][0] === "venus" ? "venus" : RULER[sign][0] === "moon" ? "moon" : RULER[sign][0] === "sun" ? "sun" : "star"} className="h-6 w-6 text-gold" />],
            [t("opposite"), names[opposite], <SignGlyph key="o" sign={opposite} className="h-6 w-6 text-gold" />],
            [t("dignity"), t(`dignities.${dignity}`), <Icon key="d" name="venus" className={dignity === "domicile" || dignity === "exaltation" ? "h-6 w-6 text-gold" : "h-6 w-6 text-muted"} />],
            [t("palette"), pal.join(" "), <span key="p" className="flex">{pal.map((c) => <span key={c} className="-ml-1 h-6 w-6 rounded-full ring-2 ring-bg first:ml-0" style={{ background: c }} />)}</span>],
          ].map(([k, v, ico], i) => (
            <div key={i} className="flex flex-col gap-3 bg-bg p-5" style={{ ["--i" as string]: i }}>
              {ico}
              <dt className="text-[10px] tracking-[0.24em] text-muted uppercase">{k}</dt>
              <dd className="text-sm leading-snug">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-2xl font-display text-2xl leading-snug italic">{t(`modalities.${MODALITY[sign]}.text`)}</p>
      </section>

      {/* How to dress it */}
      <section className="mx-auto mt-20 max-w-[1440px] hov-x">
        <div className="relative overflow-hidden" style={{ background: `linear-gradient(120deg, ${pal[0]}22, ${pal[1]}22 50%, ${pal[2]}33)` }}>
          <div className="grid grid-cols-1 gap-10 p-8 md:grid-cols-3 md:p-12">
            <div>
              <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("wearKicker")}</p>
              <p className="mt-4 font-display text-3xl leading-tight">{tStyle(`${sign}.archetype`)}</p>
              <p className="mt-3 text-sm text-muted">{tStyle(`${sign}.fabrics`)}</p>
              <p className="mt-6 text-[10px] tracking-[0.24em] text-muted uppercase">{t("care")}</p>
              <p className="mt-2 text-sm">{t(`elements.${el}.care`)}</p>
            </div>
            {[
              [t("do"), doList, "check"],
              [t("avoid"), avoidList, "close"],
            ].map(([title, list, icon]) => (
              <div key={title as string}>
                <p className="flex items-center gap-2 text-[11px] tracking-[0.28em] uppercase"><Icon name={icon as "check" | "close"} className="h-4 w-4 text-gold" /> {title as string}</p>
                <ul className="mt-5 space-y-3" data-stagger>
                  {(list as string[]).map((x, i) => (
                    <li key={x} className="border-b border-hairline pb-3 font-display text-xl leading-snug" style={{ ["--i" as string]: i }}>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compatibility */}
      <section id="affinity" className="mx-auto mt-24 max-w-[1440px] scroll-mt-32 hov-x">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("compatKicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.4rem)] leading-none" data-reveal="mask">{t("compatTitle")}</h2>
        <div className="mt-10">
          <AffinityWheel sign={sign} harmony={harmony} complement={complement} opposite={opposite} names={names} labels={{ harmony: t("harmony"), complement: t("complement"), magnetic: t("magnetic"), hint: tPage("wheelHint"), hintTouch: tPage("wheelHintTouch"), open: tPage("wheelOpen"), again: tPage("wheelAgain") }} />
        </div>
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            [t("harmony"), harmony],
            [t("complement"), complement],
            [t("magnetic"), [opposite]],
          ].map(([label, list]) => (
            <div key={label as string} className="border border-hairline p-6">
              <p className="text-sm text-muted">{label as string}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {(list as Sign[]).map((s) => (
                  <Link key={s} href={`/venus/${s}`} className="group flex items-center gap-3 border border-hairline px-3 py-2 transition-colors hover:border-gold">
                    <SignGlyph sign={s} variant="emblem" className="h-10 w-10 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
                    <span className="font-display text-lg">{names[s]}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Tarot card and Venus in the sky */}
      <section className="mx-auto mt-24 grid max-w-[1440px] grid-cols-1 gap-6 hov-x md:grid-cols-2">
        {arcanum && sections.tarot && (
          <Link href="/tarot" className="group grid grid-cols-[120px_1fr] items-center gap-6 border border-hairline p-6 transition-colors hover:border-gold md:grid-cols-[160px_1fr]">
            <ArcanumCard a={arcanum} lang={lang} sizes="160px" />
            <div>
              <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("tarotKicker")}</p>
              <p className="mt-3 font-mono text-[11px] tracking-[0.24em] text-gold">{arcanum.numeral} · {arcanum.name[lang]}</p>
              <p className="mt-2 font-display text-3xl leading-tight">{arcanum.title[lang]}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{arcanum.style[lang]}</p>
              <p className="mt-5 text-[10px] tracking-[0.24em] uppercase group-hover:text-gold">{t("tarotOpen")} →</p>
            </div>
          </Link>
        )}
        <div className="relative overflow-hidden bg-[#0C0B0D] p-8 text-[#EDE6DA]">
          <div className="pointer-events-none absolute -right-10 -bottom-10 h-56 w-56 opacity-30"><SignGlyph sign={sign} variant="emblem" className="h-full w-full" /></div>
          <p className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{t("transitKicker")}</p>
          <p className="relative mt-5 max-w-md font-display text-3xl leading-tight">
            {now.sign === sign
              ? t("transitNow", { sign: names[sign] })
              : nextVisit
                ? t("transitNext", { sign: names[sign], date: fmt.dateTime(new Date(nextVisit.date), { day: "numeric", month: "long", year: "numeric" }) })
                : names[sign]}
          </p>
          {sections.astrology && <Link href="/astrology" className="relative mt-8 inline-block border-b border-[#C9A46A] pb-1 text-[10px] tracking-[0.28em] uppercase">{t("transitKicker")} →</Link>}
        </div>
      </section>

      {/* Journal and readings */}
      {(stories.length > 0 || sections.readings) && (
        <section className="mx-auto mt-24 max-w-[1440px] hov-x">
          {/* Stories on the left, the reading as a wide card that fills the rest of the row (never a half-empty row). */}
          <div className={`grid grid-cols-1 gap-6 ${!sections.readings ? ["", "md:grid-cols-2", "md:grid-cols-2", "md:grid-cols-3"][Math.min(stories.length, 3)] : ["", "md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]", "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]", "md:grid-cols-4"][Math.min(stories.length, 3)]}`}>
            {stories.slice(0, 3).map((a) => {
              const cover = coverOf(a);
              return (
                <Link key={a.slug} href={`/journal/${a.slug}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]">
                    {cover && <Image src={cover} alt="" fill sizes="(min-width:768px) 25vw, 100vw" className="object-cover transition-transform duration-[1400ms] group-hover:scale-105" />}
                  </div>
                  <p className="mt-3 text-[10px] tracking-[0.24em] text-muted uppercase">{t("journalKicker")}</p>
                  <p className="mt-1 font-display text-xl leading-snug">{tr(a.title, locale)}</p>
                </Link>
              );
            })}
            {sections.readings && (
              <Link href="/readings" className="group relative isolate flex min-h-[260px] flex-col justify-between overflow-hidden bg-plum p-8 text-white transition-colors hover:bg-[#5a1c34] md:p-10">
                <span aria-hidden className="absolute -right-10 -bottom-12 -z-10 text-[#E3C98F]/15 transition-transform duration-[1400ms] group-hover:scale-110 group-hover:rotate-6"><SignGlyph sign={sign} className="h-72 w-72" /></span>
                <span aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_85%_20%,rgba(227,201,143,.22),transparent_55%)]" />
                <Icon name="reading" className="h-8 w-8 text-[#E3C98F]" />
                <div className="max-w-md">
                  <p className="font-display text-3xl leading-tight">{t("readingsTitle")}</p>
                  <p className="mt-3 text-sm text-white/75">{t("readingsText")}</p>
                  <p className="mt-6 text-[10px] tracking-[0.28em] uppercase">{t("readingsCta")} →</p>
                </div>
              </Link>
            )}
          </div>
        </section>
      )}
    </>
  );
}
