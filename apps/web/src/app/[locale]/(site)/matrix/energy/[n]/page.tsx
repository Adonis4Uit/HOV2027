import { CardName } from "@/components/matrix/CardName";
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
  const blocks: [string, string, string][] = [["heart", t("love"), e.love[l]], ["chart", t("money"), e.money[l]], ["moon", t("body"), e.body[l]]];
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
          <div className="min-w-0 space-y-6">
            <section className="rounded-xl border border-hairline p-6 md:p-8">
              <h2 className="flex items-center gap-3 text-[11px] tracking-[0.28em] text-gold uppercase"><Icon name="sun" className="h-4 w-4" />{t("plus")}</h2>
              <p className="mt-3 text-lg leading-relaxed">{e.plus[l]}</p>
            </section>
            <section className="rounded-xl border border-hairline bg-ink/[0.03] p-6 md:p-8">
              <h2 className="flex items-center gap-3 text-[11px] tracking-[0.28em] text-muted uppercase"><Icon name="moon" className="h-4 w-4" />{t("minus")}</h2>
              <p className="mt-3 text-lg leading-relaxed">{e.minus[l]}</p>
            </section>
            <div className="grid gap-4 sm:grid-cols-3">
              {blocks.map(([ic, h, x]) => (
                <section key={h} className="rounded-xl border border-hairline p-5">
                  <h3 className="flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase"><Icon name={ic as "heart"} className="h-4 w-4 text-gold" />{h}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{x}</p>
                </section>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="rounded-xl border border-hairline p-5">
                <h3 className="text-[11px] tracking-[0.22em] uppercase">{t("crystal")}</h3>
                <p className="mt-2 font-display text-2xl capitalize">{e.crystal[l]}</p>
              </section>
              <section className="rounded-xl border border-hairline p-5">
                <h3 className="text-[11px] tracking-[0.22em] uppercase">{t("chakra")}</h3>
                <p className="mt-2 font-display text-2xl">{CHAKRA_NAME[e.chakra]?.[l] ?? e.chakra}</p>
              </section>
            </div>
            <section className="rounded-xl bg-[#0C0B0D] p-8 text-center text-[#EDE6DA]">
              <h3 className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{t("aff")}</h3>
              <p className="mt-3 font-display text-3xl leading-snug italic md:text-4xl">“{e.aff[l]}”</p>
            </section>
            <section className="rounded-xl border border-hairline p-6">
              <h3 className="text-[11px] tracking-[0.22em] uppercase">{t("where")}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t("whereText")}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/matrix" className="inline-flex min-h-11 items-center gap-2 bg-ink px-5 text-[11px] tracking-[0.2em] text-bg uppercase"><Icon name="matrix" className="h-4 w-4" />{t("calc")}</Link>
                <Link href="/numbers" className="inline-flex min-h-11 items-center gap-2 border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase"><Icon name="search" className="h-4 w-4" />{t("search")}</Link>
              </div>
            </section>
          </div>
        </div>
        <nav className="mt-14 flex items-center justify-between gap-3 border-t border-hairline pt-6 text-sm">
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
