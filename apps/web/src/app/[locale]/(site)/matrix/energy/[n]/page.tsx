import { CardName } from "@/components/matrix/CardName";
import { Shot } from "@/components/arcstyle/ArcStyle";
import { arcOut } from "@/lib/arc-style";
import { arcPages } from "@/lib/arc-person";
import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import { DeckFace } from "@/components/matrix/DeckBits";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { SiteReportShop } from "@/components/reports/SiteReportShop";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { CHAKRA_NAME, getEnergies } from "@/lib/energies";
import { genList } from "@/lib/gen";
import { getOracle } from "@/lib/oracle";
import { getSettings, sectionOn } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { pickLang } from "@/lib/tarot";

export function generateStaticParams() {
  return Array.from({ length: 22 }, (_, i) => ({ n: String(i + 1) }));
}
const num = (s: string) => (/^\d{1,2}$/.test(s) && Number(s) >= 1 && Number(s) <= 22 ? Number(s) : 0);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; n: string }> }): Promise<Metadata> {
  const { locale, n } = await params;
  const k = num(n);
  if (!k) return {};
  const t = await getTranslations({ locale, namespace: "Energy" });
  const e = (await getEnergies())[k]!;
  return pageMeta(`${t("metaTitle", { n: k })} · House of Venus`, e.plus[pickLang(locale)].slice(0, 155), locale);
}

/** One of the 22 Matrix energies: light, shadow, love, money, body, crystal, chakra, affirmation; links to the calculator and the reports. */
export default async function EnergyPage({ params }: { params: Promise<{ locale: string; n: string }> }) {
  const { locale, n } = await params;
  setRequestLocale(locale);
  const k = num(n);
  if (!k || !(await sectionOn("energies"))) notFound();
  const t = await getTranslations("Energy");
  const l = pickLang(locale);
  const [en, oracle, s, imgs] = await Promise.all([getEnergies(), getOracle(), getSettings(), getSiteImages()]);
  const e = en[k]!;
  const a = oracle.arcana[k - 1]!;
  const prev = k === 1 ? 22 : k - 1;
  const next = k === 22 ? 1 : k + 1;
  const shop = genList(s.gen, "site").filter(([x]) => ["matrix_pro", "couple", "year"].includes(x));
  const tp = await getTranslations("PersonSpeech"), x = await arcPages(k, l), arc = (s.features as Record<string, boolean>).arcStyle === false ? null : await arcOut(k, l, s.style);
  const rows: [string, string, string[]][] = [["talent", tp("k.talent"), x.talent], ["love", tp("k.love"), [e.love[l], ...x.love]], ["money", tp("k.money"), [e.money[l], ...x.money]], ["karma", tp("k.karma"), x.karma], ["family", t("family"), x.family], ["purpose", tp("k.purpose"), x.purpose], ["body", t("body"), [e.body[l], `${t("chakra")}: ${CHAKRA_NAME[e.chakra]?.[l] ?? e.chakra}. ${t("crystal")}: ${e.crystal[l]}.`]], ["ask", t("ask"), x.ask]];
  return (
    <>
      <PageHero image={imgs.covers.energies} align="center" kicker={`${t("kicker")} · ${t("arcanum")} ${a.numeral}`} title1={t("title", { n: k })} title2={a.full[l]} lead={e.plus[l]}>
        <Link href="/matrix" className={heroBtn}><Icon name="matrix" className="h-4 w-4" />{t("calc")}</Link>
        <Link href="/matrix/energy" className={heroBtnGhost}>{t("all")}</Link>
      </PageHero>
      <article className="mx-auto max-w-[1200px] hov-x py-14 md:py-20">
        <div className="grid gap-10 md:grid-cols-[minmax(0,280px)_1fr] md:items-start">
          <div className="mx-auto w-full max-w-[260px] md:sticky md:top-28">
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)]">
              <DeckFace n={a.n} sizes="260px" priority />
            </div>
            <p className="mt-4 text-center font-display text-2xl">{a.numeral} · <CardName t={a.full[l]} /></p>
            <div className="mt-3 flex justify-center gap-2">{a.palette.map((c) => <span key={c} className="h-5 w-5 rounded-full ring-1 ring-black/10" style={{ background: c }} />)}</div>
          </div>
          <div className="min-w-0">
            <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
              {([["light", e.plus[l], x.light, "check"], ["shadow", e.minus[l], x.shadow, "close"]] as const).map(([side, line, list, icon]) => (
                <section key={side}>
                  <h2 className="font-display text-[clamp(1.9rem,4vw,2.6rem)] leading-tight">{tp(side)}</h2>
                  <p className="mt-3 text-[18.5px] leading-relaxed">{line}</p>
                  <ul className="mt-5 space-y-2.5">{list.map((y) => <li key={y} className="flex gap-3 text-[17px] leading-relaxed"><Icon name={icon} className="mt-1.5 h-4 w-4 shrink-0 text-gold" />{y}</li>)}</ul>
                </section>
              ))}
            </div>
            <dl className="mt-12">
              {rows.map(([k2, h, y]) => (
                <div key={k2} className="grid gap-x-10 gap-y-2 border-t border-hairline py-6 md:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]">
                  <dt className="font-display text-[1.55rem] leading-tight">{h}</dt>
                  <dd className="space-y-3 text-[17.5px] leading-relaxed">{y.map((z) => <p key={z}>{z}</p>)}</dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-hairline pt-8 font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-snug text-balance">{e.aff[l]}</p>
            {arc && (
              <Link href={`/matrix/style/${k}`} className="group mt-12 grid items-center gap-7 sm:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
                <Shot src={arc.look} sizes="(min-width: 640px) 340px, 92vw" className="aspect-[4/5] w-full rounded-[22px]" />
                <span><span className="block font-display text-[clamp(1.9rem,4vw,2.8rem)] leading-tight">{t("styleT")}</span><span className="mt-2 block text-[18px] text-gold">{arc.words}</span><span className="mt-3 block text-[17.5px] leading-relaxed">{arc.line}</span><span className="mt-6 inline-flex min-h-13 items-center gap-3 rounded-full border border-gold px-6 text-[17px] transition-colors group-hover:bg-gold/15">{t("styleGo")}<Icon name="arrow" className="h-4 w-4" /></span></span>
              </Link>
            )}
            <div className="mt-12 border-t border-hairline pt-8">
              <h2 className="font-display text-[1.9rem] leading-tight">{t("where")}</h2>
              <p className="mt-2 max-w-2xl text-[17.5px] leading-relaxed">{t("whereText")}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/matrix" className="inline-flex min-h-13 items-center gap-3 rounded-full bg-ink px-6 text-[17px] text-bg"><Icon name="matrix" className="h-4 w-4" />{t("calc")}</Link>
                <Link href="/numbers" className="inline-flex min-h-13 items-center gap-3 rounded-full border border-hairline px-6 text-[17px] hover:border-gold"><Icon name="search" className="h-4 w-4" />{t("search")}</Link>
              </div>
            </div>
          </div>
        </div>
        <nav className="mt-14 flex items-center justify-between gap-3 border-t border-hairline pt-6 text-[16.5px]">
          <Link href={`/matrix/energy/${prev}`} className="inline-flex min-h-11 items-center gap-2 hover:text-gold"><Icon name="arrow" className="h-4 w-4 rotate-180" />{t("prev")} · {prev}</Link>
          <Link href={`/matrix/energy/${next}`} className="inline-flex min-h-11 items-center gap-2 hover:text-gold">{next} · {t("next")}<Icon name="arrow" className="h-4 w-4" /></Link>
        </nav>
        <div className="hov-scroll-x mt-6 flex gap-2 pb-2">
          {Array.from({ length: 22 }, (_, i) => i + 1).map((x) => (
            <Link key={x} href={`/matrix/energy/${x}`} aria-current={x === k ? "page" : undefined} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border font-display text-lg ${x === k ? "border-gold bg-gold text-bg" : "border-hairline hover:border-gold"}`}>{x}</Link>
          ))}
        </div>
      </article>
      {s.gen.on && (await sectionOn("reports")) && shop.length > 0 && (
        <section className="mx-auto max-w-[1440px] hov-x pb-20">
          <h2 className="font-display text-3xl">{t("deep")}</h2>
          <p className="mt-2 max-w-2xl text-muted">{t("deepText")}</p>
          <div className="mt-8"><SiteReportShop items={shop} launch={s.gen.launch} compact /></div>
        </section>
      )}
      <NextPages page="energies" tight />
    </>
  );
}
