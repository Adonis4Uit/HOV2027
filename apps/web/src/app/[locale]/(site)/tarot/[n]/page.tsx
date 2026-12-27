import { Sense } from "@/components/ui/Sense";
import { pageMeta } from "@/lib/page-meta";
import { Price } from "@/components/shop/Price";
import { MyCardNote } from "@/components/tarot/CardNotebook";
import { MyCardPhoto } from "@/components/tarot/CardPhotos";
import { ClassicMeaning } from "@/components/tarot/ClassicMeaning";
import { CardOpen } from "@/components/tarot/CardSigns";
import { MinorPage } from "@/components/tarot/MinorPage";
import { parseMinor } from "@/lib/minor";
import { minorCard } from "@/lib/minor-server";
import { PageTitle } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SaveCard } from "@/components/mine/SaveCard";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { DeckFace, DeckText } from "@/components/matrix/DeckBits";
import { Link } from "@/i18n/navigation";
import { available } from "@/lib/catalog";
import { productImage } from "@/lib/media";
import { getOracleHelpers } from "@/lib/oracle";
import { getSettings, sectionOn } from "@/lib/settings";
import { PALETTES } from "@/lib/style";
import { pickLang } from "@/lib/tarot";

export const revalidate = 3600;
const num = (s: string) => (/^\d{1,2}$/.test(s) && Number(s) >= 1 && Number(s) <= 22 ? Number(s) : null);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; n: string }> }): Promise<Metadata> {
  const { locale, n } = await params;
  const minor = parseMinor(n);
  if (minor) {
    const c = await minorCard(minor.suit, minor.rank, pickLang(locale));
    return pageMeta(`${c.name} · House of Venus`, c.meaning, locale);
  }
  const k = num(n);
  if (!k) return {};
  const o = await getOracleHelpers();
  const a = o.arcanum(k);
  const lang = pickLang(locale);
  return pageMeta(`${a.numeral} · ${a.name[lang]} · House of Venus`, a.style[lang], locale);
}

/** One major arcanum of the Venus Tarot: its card, meaning, shadow, the energy in the matrix, colours and pieces. */
export default async function ArcanumPage({ params }: { params: Promise<{ locale: string; n: string }> }) {
  const { locale, n } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("tarot"))) notFound();
  const minor = parseMinor(n);
  if (minor) return <MinorPage suit={minor.suit} rank={minor.rank} locale={locale} />;
  const k = num(n);
  if (!k) notFound();
  const [o, t, tm, settings] = await Promise.all([getOracleHelpers(), getTranslations("ArcanumPage"), getTranslations("MatrixPro"), getSettings()]);
  const lang = pickLang(locale);
  const a = o.arcanum(k);
  const prev = k === 1 ? 22 : k - 1;
  const next = k === 22 ? 1 : k + 1;
  // Pieces closest in colour to the card's palette (the same idea as «Today»).
  const products = settings.shopEnabled ? await available(locale) : [];
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const dist = (x: string, y: string) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!); };
  const score = (signs: string[]) => Math.min(...signs.flatMap((s) => (PALETTES[s as keyof typeof PALETTES] ?? []).flatMap((c) => a.palette.map((d) => dist(c, d)))), 999);
  const pieces = [...products].sort((x, y) => score(x.venus) - score(y.venus)).slice(0, 4);
  const field = (label: string, text: string) => (
    <div className="border-t border-hairline pt-4">
      <p className="text-[11px] tracking-[0.21em] text-gold uppercase">{label}</p>
      <p className="mt-2 text-[15px] leading-relaxed"><Sense>{text}</Sense></p>
    </div>
  );
  return (
    <div>
      <section className="relative overflow-hidden bg-[#0F0C16] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(55% 70% at 75% 30%, ${a.palette[1]}, transparent 70%)` }} />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-10 hov-x pt-6 pb-12 md:grid-cols-[minmax(0,300px)_1fr] md:pt-10 md:pb-16">
          <div className="relative mx-auto aspect-[2/3] w-56 overflow-hidden rounded-2xl shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)] ring-1 ring-[#C6A15B]/40 md:w-full">
            <DeckFace n={k} sizes="300px" priority />
            <CardOpen n={k} name={a.full[lang]} />
          </div>
          <div className="min-w-0">
            <PageTitle
              tone="dark"
              up={["tarot"]}
              kicker={<span className="font-mono text-sm tracking-[0.3em]"><DeckText n={k} field="numeral" /> · {k}</span>}
              title={<DeckText n={k} field="title" />}
            />
            <p className="mt-5 flex flex-wrap gap-2">{a.keywords[lang].map((w) => <span key={w} className="rounded-full border border-white/20 px-3 py-1 text-[11px] tracking-[0.14em] uppercase">{w}</span>)}</p>
            <div className="mt-6 flex items-center gap-2">{a.palette.map((c) => <span key={c} className="h-9 w-9 rounded-full ring-1 ring-white/20" style={{ background: c }} title={c} />)}</div>
            <SaveCard n={k} className="mt-7" />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] space-y-14 hov-x pt-14">
        <ClassicMeaning n={k} lang={lang} />
        <MyCardPhoto n={k} /><MyCardNote n={k} />
        <section className="grid gap-6 md:grid-cols-2">
          {field(t("style"), a.style[lang])}
          {field(t("shadow"), a.shadow[lang])}
        </section>
        <section>
          <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-none">{t("inMatrix")}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{t("inMatrixLead", { n: k })}</p>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {field(tm("light"), tm(`energy.${k}.light` as "energy.1.light"))}
            {field(tm("shadow"), tm(`energy.${k}.shadow` as "energy.1.shadow"))}
            {field(tm("advice"), tm(`energy.${k}.advice` as "energy.1.advice"))}
          </div>
        </section>
        {pieces.length > 0 && (
          <section>
            <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-none">{t("pieces")}</h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {pieces.map((p) => {
                const im = productImage(p);
                return (
                  <li key={p.slug}>
                    <Link href={`/shop/${p.slug}`} className="group block">
                      <span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-[#0C0B0D]">{im && <Image src={im} alt={p.title} fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />}</span>
                      <span className="mt-2 block truncate text-sm">{p.title}</span>
                      <span className="block text-xs text-muted"><Price pln={p.price} eur={p.priceEur} /></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-8">
          <Link href={`/tarot/${prev}`} className="inline-flex min-h-11 max-w-[48%] items-center gap-2 rounded-full border border-hairline px-5 py-2 text-[15px] leading-tight hover:border-ink"><span aria-hidden>←</span> <span>{o.arcanum(prev).numeral} · <DeckText n={prev} field="title" /></span></Link>
          <Link href={`/tarot/${next}`} className="inline-flex min-h-11 max-w-[48%] items-center gap-2 rounded-full border border-hairline px-5 py-2 text-[15px] leading-tight hover:border-ink"><span className="text-right">{o.arcanum(next).numeral} · <DeckText n={next} field="title" /></span> <span aria-hidden>→</span></Link>
        </section>
        <section className="flex flex-col items-start gap-4 rounded-[28px] border border-hairline p-6 md:flex-row md:items-center md:justify-between md:p-10">
          <p className="max-w-xl font-display text-2xl leading-tight">{t("cta")}</p>
          <Link href="/tarot" className="inline-flex min-h-12 shrink-0 items-center gap-2 bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum"><Icon name="tarot" className="h-4 w-4" /> {t("ctaBtn")}</Link>
        </section>
        <section>
          <h2 className="text-[11px] tracking-[0.24em] text-muted uppercase">{t("all")}</h2>
          <ul className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-11">
            {Array.from({ length: 22 }, (_, i) => i + 1).map((x) => (
              <li key={x}>
                <Link href={`/tarot/${x}`} aria-current={x === k ? "page" : undefined} className={`block overflow-hidden rounded-lg ring-1 transition hover:ring-gold ${x === k ? "ring-2 ring-gold" : "ring-hairline"}`}>
                  <span className="relative block aspect-[2/3]"><DeckFace n={x} sizes="90px" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <NextPages page="tarot" here="/tarot" />
    </div>
  );
}
