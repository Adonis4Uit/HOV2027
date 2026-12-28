import { Sense } from "@/components/ui/Sense";
import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { AspectCheck } from "@/components/aspects/AspectCheck";
import { AspectDial } from "@/components/aspects/AspectDial";
import { HubTiles } from "@/components/ui/HubTiles";
import { InnerHead } from "@/components/ui/InnerHead";
import { Link } from "@/i18n/navigation";
import { aspectDates } from "@/lib/aspect-dates";
import { aspectSlug, DEG, kindsOf, readSlug, toneOf } from "@/lib/aspects";
import { BODY, COLOURS, type PlanetSlug } from "@/lib/planets";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

export const revalidate = 86400;
type P = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params, x = readSlug(slug);
  if (!x) return {};
  const [t, tb] = await Promise.all([getTranslations({ locale, namespace: "Aspects" }), getTranslations({ locale, namespace: "Astrology.bodies" })]);
  return pageMeta(`${t("name", { a: tb(BODY[x.a] as "Sun"), asp: t(`a.${x.kind}.link`), b: tb(BODY[x.b] as "Sun") })} · House of Venus`, t(`p.${x.key}.${toneOf(x.kind)}` as "p.venusMars.m"), locale, { own: true });
}

/** One aspect: the drawing, what it means, how to wear it, whether the visitor has it, when it happens next in the sky. */
export default async function AspectPage({ params }: P) {
  const { locale, slug } = await params, x = readSlug(slug);
  setRequestLocale(locale);
  const s = await getSettings();
  if (!x || !s.sections.astrology || s.features.aspectPages === false) notFound();
  const [t, tb, ui, fmt] = await Promise.all([getTranslations("Aspects"), getTranslations("Astrology.bodies"), getUiMedia(), getFormatter()]);
  const nm = (p: PlanetSlug) => tb(BODY[p] as "Sun"), kinds = kindsOf(x.key), dates = aspectDates(x.a, x.b, x.kind);
  const pics = { [x.a]: ui[`planet.${x.a}`], [x.b]: ui[`planet.${x.b}`] };
  return (
    <div>
      <InnerHead pic="aspects"
        up={["astrology", { href: "/astrology/aspects", label: t("kicker") }]}
        kicker={`${t(`a.${x.kind}.name`)} · ${DEG[x.kind]}°`}
        title={t("name", { a: nm(x.a), asp: t(`a.${x.kind}.link`), b: nm(x.b) })}
        lead={t(`a.${x.kind}.what`)}
        glow={{ light: `radial-gradient(50% 60% at 78% 40%, ${COLOURS[x.a][0]}44, transparent 70%), radial-gradient(40% 50% at 10% 90%, ${COLOURS[x.b][0]}33, transparent 70%)` }}
        asideWidth="minmax(0,440px)"
        aside={<AspectDial a={x.a} b={x.b} kind={x.kind} pics={pics} label={t("dial", { a: nm(x.a), b: nm(x.b), deg: DEG[x.kind] })} className="mx-auto w-full max-w-[420px]" />}
      />
      <div className="mx-auto mt-12 grid max-w-[1200px] gap-12 hov-x md:mt-16 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:gap-20">
        <div className="min-w-0">
          <h2 className="font-display text-3xl leading-tight">{t("means")}</h2>
          <p className="mt-4 font-display text-[clamp(1.45rem,2.6vw,2rem)] leading-snug">{t(`p.${x.key}.${toneOf(x.kind)}` as "p.venusMars.m")}</p>
          {x.kind !== "conjunction" && <p className="mt-5 text-[17px] leading-relaxed text-muted">{t(`p.${x.key}.m` as "p.venusMars.m")}</p>}
          <h2 className="mt-10 font-display text-3xl leading-tight">{t("wear")}</h2>
          <p className="mt-3 text-[17px] leading-relaxed"><Sense>{t(`p.${x.key}.w` as "p.venusMars.w")}</Sense></p>
          <h2 className="mt-10 font-display text-3xl leading-tight">{t("same")}</h2>
          {kinds.length < 5 && <p className="mt-3 text-[15px] leading-relaxed text-muted">{t("only")}</p>}
          <p className="mt-4 flex flex-wrap gap-2">{kinds.filter((y) => y !== x.kind).map((y) => <Link key={y} href={`/astrology/aspects/${aspectSlug(x.key, y)}`} className="inline-flex min-h-11 items-center rounded-full border border-hairline px-4 text-[15px] hover:border-gold hover:text-gold">{t(`a.${y}.name`)} {DEG[y]}°</Link>)}<Link href="/astrology/aspects" className="inline-flex min-h-11 items-center px-2 text-[15px] underline underline-offset-4">{t("all")}</Link></p>
        </div>
        <div className="min-w-0 space-y-12">
          <AspectCheck k={x.key} a={x.a} b={x.b} kind={x.kind} />
          <div><h2 className="font-display text-3xl leading-tight">{t("sky")}</h2>{dates.length ? <ul className="mt-3 divide-y divide-hairline">{dates.map((d) => <li key={d} className="py-3 text-[17px]"><time dateTime={d}>{fmt.dateTime(new Date(d), { day: "numeric", month: "long", year: "numeric" })}</time></li>)}</ul> : <p className="mt-3 text-[15px] text-muted">{t("rare")}</p>}</div>
        </div>
      </div>
      <HubTiles hub="sky" here="/astrology/aspects" />
    </div>
  );
}
