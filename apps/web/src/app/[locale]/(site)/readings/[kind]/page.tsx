import { EmergencyNote } from "@/components/ui/EmergencyNote";
import { AwayNote } from "@/components/ui/AwayNote";
import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import { Price } from "@/components/shop/Price";
import { eurOf } from "@/lib/money";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Icon } from "@/components/icons/Icon";
import { ReadingOrder, Timeline } from "@/components/readings/ReadingOrder";
import { PageHero, heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { READING_KINDS, getSettings, sectionOn, type ReadingKind } from "@/lib/settings";
import { getSiteImages, getUiMedia } from "@/lib/site-media";

const isKind = (k: string): k is ReadingKind => (READING_KINDS as string[]).includes(k);

export const revalidate = 300;
export function generateStaticParams() {
  return READING_KINDS.map((kind) => ({ kind }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; kind: string }> }): Promise<Metadata> {
  const { locale, kind } = await params;
  if (!isKind(kind)) return {};
  const t = await getTranslations({ locale, namespace: "Readings" });
  const d = await getTranslations({ locale, namespace: "ReadingDetail" });
  return pageMeta(`${t(`kinds.${kind}.title`)} · House of Venus`, d(`k.${kind}.lead`), locale);
}

/** One reading in full: what it holds, how it works, questions, and the order panel right there. */
export default async function ReadingDetail({ params }: { params: Promise<{ locale: string; kind: string }> }) {
  const { locale, kind } = await params;
  setRequestLocale(locale);
  if (!isKind(kind) || !(await sectionOn("readings"))) notFound();
  const [t, d, fmt, s, ui, imgs] = await Promise.all([getTranslations("Readings"), getTranslations("ReadingDetail"), getFormatter(), getSettings(), getUiMedia(), getSiteImages()]);
  const money = Object.fromEntries(
    READING_KINDS.flatMap((k) => (["PLN", "EUR"] as const).map((c) => [`${k}-${c}`, fmt.number(c === "EUR" ? eurOf(s.readingPrices[k].PLN, s.readingPrices[k].EURfix, s.fx.eur_pln) : s.readingPrices[k].PLN, { style: "currency", currency: c, minimumFractionDigits: 0, maximumFractionDigits: 2 })])),
  );
  const chapters = d.raw(`k.${kind}.chapters`) as { t: string; d: string }[];
  const faq = d.raw("faq") as { q: string; a: string }[];
  const needs = [d("needsDate"), ...(kind === "astral" || kind === "complete" ? [d("needsTime")] : []), ...(kind === "numerology" || kind === "complete" ? [d("needsName")] : [])];
  const cover = ui[`kind.${kind}`] ?? imgs.pages.readings;
  return (
    <>
      <PageHero
        image={cover}
        kicker={d("kicker")}
        title1={t(`kinds.${kind}.title`)}
        title2=""
        lead={d(`k.${kind}.lead`)}
        className="mb-16"
      >
        <a href="#order" className={heroBtn}><Icon name="reading" className="h-4 w-4" /> {d("orderNow")} · <Price pln={s.readingPrices[kind].PLN} eur={eurOf(s.readingPrices[kind].PLN, s.readingPrices[kind].EURfix, s.fx.eur_pln)} /></a>
        <Link href="/readings" className={heroBtnGhost}>← {d("back")}</Link>
      </PageHero>

      {/* What is inside */}
      <section className="mx-auto max-w-[1440px] hov-x">
        <div className="grid gap-12 lg:grid-cols-[1fr_380px]">
          <div>
            <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{d("inside")}</p>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2" data-stagger>
              {chapters.map((c, i) => (
                <li key={c.t} className="group relative overflow-hidden border border-hairline p-6 transition-all duration-500 hover:-translate-y-0.5 hover:border-gold" style={{ ["--i" as string]: i }}>
                  <span aria-hidden className="absolute -top-4 -right-1 font-display text-[6rem] leading-none text-gold/10 transition-colors duration-700 group-hover:text-gold/25">{String(i + 1).padStart(2, "0")}</span>
                  <p className="relative font-display text-2xl leading-tight">{c.t}</p>
                  <p className="relative mt-3 text-sm leading-relaxed text-muted">{c.d}</p>
                </li>
              ))}
            </ol>
          </div>
          <aside className="h-fit space-y-8 border-l-2 border-gold bg-gold/5 p-7" data-reveal="rise">
            <div>
              <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{d("forWho")}</p>
              <p className="mt-3 font-display text-xl leading-snug italic">{d(`k.${kind}.forWho`)}</p>
            </div>
            <div>
              <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{d("needs")}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {needs.map((n) => <li key={n} className="flex gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{n}</li>)}
              </ul>
            </div>
            <p className="flex items-center gap-2 text-sm"><Icon name="moon" className="h-4 w-4 text-gold" /> {d("ready")}</p>
          </aside>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-[1440px] hov-x pt-24">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{d("how")}</p>
        <Timeline active={0} />
      </section>

      {/* Order */}
      <section className="mx-auto grid max-w-[1440px] gap-12 hov-x pt-24 lg:grid-cols-[1fr_440px]">
        <div>
          <h2 className="font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]" data-reveal="mask">{d("faqTitle")}</h2>
          <div className="mt-8 divide-y divide-hairline border-y border-hairline">
            {faq.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl">
                  {f.q}
                  <span className="text-gold transition-transform duration-500 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-4 text-[11px] tracking-[0.32em] text-muted uppercase">{d("orderTitle")}</p>
          <Suspense>
            <AwayNote place="readings" className="mb-8" /><EmergencyNote k="pay" className="mb-8" />
            <ReadingOrder single prices={s.readingPrices} payment={s.payment} money={money} initialKind={kind} />
          </Suspense>
        </div>
      </section>

      {/* The others */}
      <section className="mx-auto max-w-[1440px] hov-x pt-24 pb-4 md:pb-10">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{d("others")}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3" data-stagger>
          {READING_KINDS.filter((k) => k !== kind).map((k, i) => (
            <Link key={k} href={`/readings/${k}`} className="group relative block overflow-hidden border border-hairline transition-colors hover:border-gold" style={{ ["--i" as string]: i }}>
              <span className="relative block aspect-[16/9] overflow-hidden bg-[#0C0B0D]">
                {ui[`kind.${k}`] && <Image src={ui[`kind.${k}`]!} alt="" fill sizes="(min-width: 640px) 30vw, 100vw" className="object-cover opacity-85 transition-transform duration-[1400ms] group-hover:scale-105" />}
              </span>
              <span className="flex items-baseline justify-between gap-3 p-5">
                <span className="font-display text-xl">{t(`kinds.${k}.title`)}</span>
                <span className="font-mono text-sm"><Price pln={s.readingPrices[k].PLN} eur={eurOf(s.readingPrices[k].PLN, s.readingPrices[k].EURfix, s.fx.eur_pln)} /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      <NextPages page="readings" />
    </>
  );
}
