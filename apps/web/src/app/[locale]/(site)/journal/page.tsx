import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import { eclipticLongitude, toZodiac } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import { getSettings } from "@/lib/settings";
import { StyleIconsBlock } from "@/components/venus/StyleIcons";
import { TimeSpiral, type SpiralStep } from "@/components/journal/TimeSpiral";
import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ZineBand } from "@/components/zine/ZineBand";
import { Glossary } from "@/components/journal/Glossary";
import { JournalWeekStrip } from "@/components/journal/JournalWeekStrip";
import { publishedLetters } from "@/lib/reader-letters";
import { houseOfWeek, wordOfWeek } from "@/lib/why";
import { JournalRooms } from "@/components/journal/JournalRooms";
import { mostSaved } from "@/lib/most-saved";
import { JournalDoors } from "@/components/journal/JournalDoors";
import { pageOn } from "@/lib/places";
import { pathsFor } from "@/lib/reading-paths";
import { JournalBrowser, type JournalItem } from "@/components/journal/JournalBrowser";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { coverOf, listArticles, minutesOf, tr, type Article } from "@/lib/articles";
import { upcomingIngresses } from "@/lib/transit";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { getSiteImages } from "@/lib/site-media";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Journal" });
  return pageMeta(t("metaTitle"), t("lead"), locale);
}

// Women's dress sizes: label equivalents and body measurements (cm).
const SIZES: [string, string, string, string, string, number, number, number][] = [
  ["XS", "34", "38", "6", "2", 80, 62, 88],
  ["S", "36", "40", "8", "4", 84, 66, 92],
  ["M", "38", "42", "10", "6", 88, 70, 96],
  ["L", "40", "44", "12", "8", 92, 74, 100],
  ["XL", "42", "46", "14", "10", 97, 79, 105],
  ["XXL", "44", "48", "16", "12", 102, 84, 110],
];

/** The Journal as a magazine: cover story, latest, every story with search and sections, the Venus calendar and house guides. */
export default async function JournalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tts = await getTranslations("TimeSpiral");
  const stgs = await getSettings("journal");
  const spiralOn = stgs.features.timeSpiral !== false;
  const venusNow = toZodiac(eclipticLongitude("Venus", new Date())).sign as Sign;
  if (!(await sectionOn("journal"))) notFound();
  const t = await getTranslations("Journal");
  const ta = await getTranslations("ArticleTools");
  const tStyle = await getTranslations("Style");
  const ts = await getTranslations("Signs");
  const tn = await getTranslations("Nav");
  const fmt = await getFormatter();
  const all = await listArticles();
  const [lead, ...rest] = all;
  const side = rest.slice(0, 3);
  const tag = (c: string) => (t.has(`tags.${c}`) ? t(`tags.${c}`) : c);
  const date = (a: Article) => (a.published_at ? fmt.dateTime(new Date(a.published_at), { day: "numeric", month: "short", year: "numeric" }) : "");
  const items: JournalItem[] = all.map((a) => ({ slug: a.slug, title: tr(a.title, locale), excerpt: tr(a.excerpt, locale), category: a.category, catLabel: tag(a.category), cover: coverOf(a), minutes: minutesOf(a, locale), date: date(a) }));
  const ingresses = upcomingIngresses(6);
  const glossary = t.raw("glossary") as [string, string][];
  const care = t.raw("care") as string[];

  const { pages: heroImg, guides: guideImgs } = await getSiteImages();
  const market = all.find((a) => a.slug === "paris-flea-market"), mc = market ? coverOf(market) : null, marketCover = typeof mc === "string" ? mc : (mc?.src ?? null);
  return (
    <>
      <PageHero page="journal" image={heroImg.journal} kicker={<>{t("kicker")} · N° {String(all.length).padStart(2, "0")}</>} title1={t("title1")} title2={t("title2")} lead={t("lead")} className="mb-16" />
      <ZineBand className="-mt-10 mb-6 md:-mt-12" />

      {/* Cover story and the latest */}
      {lead && (
        <section className="mx-auto grid max-w-[1440px] grid-cols-12 gap-6 hov-x">
          <Link href={`/journal/${lead.slug}`} className="group col-span-12 lg:col-span-8" data-cursor="view">
            <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D] md:aspect-[16/11]" data-reveal="curtain">
              {coverOf(lead) && <Image src={coverOf(lead)!} alt="" fill preload placeholder={typeof coverOf(lead) === "string" ? "empty" : "blur"} sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.03]" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-[#EDE6DA] md:p-10">
                <p className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{tag(lead.category)} · {t("minutes", { n: minutesOf(lead, locale) })}</p>
                <h2 className="mt-4 max-w-3xl font-display text-[clamp(2rem,4vw,3.8rem)] leading-[1.02]">{tr(lead.title, locale)}</h2>
                {tr(lead.excerpt, locale) && <p className="mt-4 hidden max-w-xl text-[15px] leading-relaxed text-[#EDE6DA]/80 md:block">{tr(lead.excerpt, locale)}</p>}
                <p className="mt-6 text-[11px] tracking-[0.24em] uppercase transition-colors group-hover:text-[#C9A46A]">{t("read")} →</p>
              </div>
            </div>
          </Link>
          <aside className="col-span-12 flex flex-col lg:col-span-4">
            <p className="border-b border-hairline pb-4 text-[11px] tracking-[0.32em] text-muted uppercase">{t("latest")}</p>
            <ol className="divide-y divide-hairline">
              {side.map((a, i) => (
                <li key={a.slug}>
                  <Link href={`/journal/${a.slug}`} className="group grid grid-cols-[88px_1fr] gap-4 py-5">
                    <div className="relative aspect-square overflow-hidden bg-[#0C0B0D]">
                      {coverOf(a) && <Image src={coverOf(a)!} alt="" fill sizes="88px" placeholder={typeof coverOf(a) === "string" ? "empty" : "blur"} className="object-cover transition-transform duration-700 group-hover:scale-110" />}
                    </div>
                    <div>
                      <p className="flex items-center gap-2 text-[11px] tracking-[0.19em] text-muted uppercase"><span className="font-mono text-gold">0{i + 2}</span>{tag(a.category)}</p>
                      <p className="mt-2 font-display text-xl leading-snug decoration-1 underline-offset-4 group-hover:underline">{tr(a.title, locale)}</p>
                      <p className="mt-1 font-mono text-[11px] text-muted">{t("minutes", { n: minutesOf(a, locale) })}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
            <div className="mt-auto bg-[#0C0B0D] p-6 text-[#EDE6DA]">
              <Icon name="mail" className="h-6 w-6 text-[#C9A46A]" />
              <p className="mt-4 font-display text-2xl leading-tight">{t("nlTitle")}</p>
              <p className="mt-2 text-sm text-[#EDE6DA]/70">{t("nlLead")}</p>
              <NewsletterForm dark />
            </div>
          </aside>
        </section>
      )}

      <JournalWeekStrip word={pageOn("/journal/words", stgs.features, stgs.placeOff) ? wordOfWeek(stgs.journalWeek) : null} house={pageOn("/journal/houses", stgs.features, stgs.placeOff) ? houseOfWeek(stgs.journalWeek) : null} letters={pageOn("/journal/letters", stgs.features, stgs.placeOff) ? await publishedLetters(locale) : null} />

      <JournalDoors paths={pageOn("/journal/paths", stgs.features, stgs.placeOff) ? await pathsFor(stgs.readingPaths, locale) : []} near={pageOn("/journal/vintage", stgs.features, stgs.placeOff)} img={marketCover} />

      {/* Every story */}
      <section className="mx-auto mt-24 max-w-[1440px] hov-x">
        <JournalBrowser items={items} labels={{ search: t("search"), all: t("all"), minutes: t("minutes", { n: "{n}" }), noResults: t("noResults"), saved: ta("savedList") }} />
      </section>

      <JournalRooms saved={pageOn("/journal/loved", stgs.features, stgs.placeOff) ? await mostSaved(locale) : null} ask={pageOn("/journal/ask", stgs.features, stgs.placeOff)} labels={pageOn("/journal/labels", stgs.features, stgs.placeOff)} shop={stgs.shopEnabled !== false} />

      {stgs.features.iconsJournal !== false && <StyleIconsBlock journal sign={venusNow} allOn={stgs.plus.tools.icons} className="mt-32" />}

      {/* The editorial calendar of Venus */}
      {spiralOn && <TimeSpiral className="mt-32" steps={tts.raw("steps") as SpiralStep[]} labels={{ title: tts("title"), lead: tts("lead"), look: tts("look"), skip: tts("skip") }} />}
      <section className="mt-40 bg-[#0C0B0D] text-[#EDE6DA]">
        <div className="mx-auto max-w-[1440px] hov-x py-24 md:py-28">
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 md:col-span-5">
              <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("calendarKicker")}</p>
              <h2 className="mt-5 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{t("calendarTitle")}</h2>
            </div>
            <p className="col-span-12 self-end text-[15px] leading-relaxed text-[#EDE6DA]/70 md:col-span-5 md:col-start-8">{t("calendarLead")}</p>
          </div>
          <ol className="mt-14 grid grid-cols-1 gap-px bg-[#EDE6DA]/10 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
            {ingresses.map((x, i) => (
              <li key={x.date} style={{ ["--i" as string]: i }}>
                <Link href={`/venus/${x.sign}`} className="group flex h-full flex-col gap-5 bg-[#0C0B0D] p-7 transition-colors hover:bg-[#17151A]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] tracking-[0.2em] text-[#C9A46A] uppercase">{fmt.dateTime(new Date(x.date), { day: "numeric", month: "long", year: "numeric" })}</span>
                    <SignGlyph sign={x.sign} variant="emblem" className="h-14 w-14 transition-transform duration-700 group-hover:rotate-12 group-hover:scale-110" />
                  </div>
                  <p className="font-display text-3xl leading-tight">♀ → {ts(x.sign)}</p>
                  <p className="text-sm text-[#EDE6DA]/60">{tStyle(`${x.sign}.archetype`)}</p>
                  <p className="mt-auto border-t border-[#EDE6DA]/10 pt-4 text-sm"><span className="mr-2 text-[11px] tracking-[0.19em] text-[#C9A46A] uppercase">{t("wear")}</span>{tStyle(`${x.sign}.signature`)}</p>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* House guides */}
      <section className="mx-auto max-w-[1440px] hov-x pt-24 md:pt-32">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("guidesKicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{t("guidesTitle")}</h2>
        <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <GuideCover src={guideImgs.glossary} n="01" title={t("glossaryTitle")} />
            <p className="mt-4 mb-6 text-sm text-muted">{t("glossaryLead")}</p>
            <Glossary terms={glossary} placeholder={t("search")} none={t("noResults")} />
          </div>
          <div className="space-y-10 lg:col-span-6 lg:col-start-7">
            <div>
              <GuideCover src={guideImgs.sizes} n="02" title={t("sizeTitle")} />
              <p className="mt-4 text-sm text-muted">{t("sizeLead")}</p>
              <div className="hov-noscrollbar mt-6 overflow-x-auto border border-hairline">
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="bg-surface text-[11px] tracking-[0.16em] text-muted uppercase">
                    <tr>{["INT", "EU", "IT", "UK", "US", t("bust"), t("waist"), t("hips")].map((h) => <th key={h} className="px-3 py-3 text-left font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-hairline font-mono">
                    {SIZES.map((r) => (
                      <tr key={r[0]} className="transition-colors hover:bg-gold/[0.07]">
                        {r.map((c, i) => <td key={i} className={i === 0 ? "px-3 py-3 font-display text-lg" : "px-3 py-3"}>{c}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted">{t("sizeNote")}</p>
            </div>
            <div className="bg-surface p-7">
              <div className="-mx-7 -mt-7 mb-2"><GuideCover src={guideImgs.care} n="03" title={t("careTitle")} /></div>
              <ol className="mt-6 space-y-4" data-stagger>
                {care.map((c, i) => (
                  <li key={c} className="flex gap-4 border-b border-hairline pb-4" style={{ ["--i" as string]: i }}>
                    <span className="font-mono text-[11px] text-gold">0{i + 1}</span>
                    <span className="text-[15px] leading-relaxed">{c}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(["venus", "calculator", "matrix", "tarot"] as const).map((k) => (
                <Link key={k} href={`/${k}`} className="group flex flex-col gap-4 border border-hairline p-5 transition-colors hover:border-gold">
                  <Icon name={k} className="h-6 w-6 text-gold transition-transform duration-500 group-hover:rotate-12" />
                  <span className="font-display text-xl leading-tight">{tn(k)}</span>
                  <span className="text-[11px] tracking-[0.19em] text-muted uppercase group-hover:text-gold">{t("guideLinks")} →</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
      <NextPages page="journal" here="/journal" />
    </>
  );
}

/** A guide's picture header (Admin › Images › Journal guides). */
function GuideCover({ src, n, title }: { src: string; n: string; title: string }) {
  return (
    <div className="group relative aspect-[16/8] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain">
      <Image src={src} alt="" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover opacity-85 transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-5 text-[#EDE6DA]">
        <span className="font-mono text-[11px] text-[#C9A46A]">{n}</span>
        <h3 className="font-display text-3xl leading-none">{title}</h3>
      </div>
    </div>
  );
}
