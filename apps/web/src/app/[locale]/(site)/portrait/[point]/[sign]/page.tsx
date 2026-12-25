import { pageMeta } from "@/lib/page-meta";
import { SIGNS } from "@hov/astro/zodiac";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Pillars } from "@/components/portrait/Pillars";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NextPages } from "@/components/ui/NextPages";
import { pairTitles } from "@/components/sunrising/PairPage";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { tensionOf } from "@/lib/lab";
import { lightImg, lightUrl } from "@/lib/light-img";
import { pageOn } from "@/lib/places";
import { coloursFor } from "@/lib/portrait-colours";
import { getSettings } from "@/lib/settings";
import { pairSlug } from "@/lib/sun-rising";
import { oneSign, sheetData } from "@/lib/venus-sheet";
import { swatchStyle } from "@/lib/venus-traits";

type P = { params: Promise<{ locale: string; point: string; sign: string }> };
export const generateStaticParams = () => ["rising", "midheaven"].flatMap((point) => SIGNS.map((sign) => ({ point, sign })));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, point, sign } = await params, s = oneSign(sign);
  if (!s) return {};
  const [t, tx, tin] = await Promise.all([getTranslations({ locale, namespace: "Portrait" }), getTranslations({ locale, namespace: point === "rising" ? "Rising" : "MidSky" }), getTranslations({ locale, namespace: "SignsIn" })]);
  return pageMeta(`${t(point === "rising" ? "risingOf" : "mcOf", { sign: tin(s) })} · House of Venus`, tx(`${s}.${point === "rising" ? "seen" : "known"}`), locale);
}

/** One of the twelve Ascendants (how people see you) or of the twelve Midheavens (what you are remembered for); the Ascendant with each of the twelve Venuses. */
export default async function PointPage({ params }: P) {
  const { locale, point, sign } = await params, s = oneSign(sign), rising = point === "rising";
  if (!s || (!rising && point !== "midheaven")) notFound();
  setRequestLocale(locale);
  const set = await getSettings("portrait");
  if (!pageOn("/portrait", set.features, set.placeOff)) notFound();
  const [t, tr, tm, ts, tl, { signs, signsIn }, d] = await Promise.all([getTranslations("Portrait"), getTranslations("Rising"), getTranslations("MidSky"), getTranslations("Sheet"), getTranslations("Lab.tension"), signNames(), sheetData(locale)]);
  const [tp, titles] = await Promise.all([getTranslations("SunRising"), pairTitles(locale)]);
  const i = SIGNS.indexOf(s), prev = SIGNS[(i + 11) % 12]!, next = SIGNS[(i + 1) % 12]!, cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), base = `/portrait/${point}`;
  const rows: [IconName, string, string][] = rising
    ? [["shop", t("wearFirst"), tr(`${s}.first`)], ["ascendant", t("rows.line"), cap(tr(`${s}.cut`))], ["shop", t("day"), cap(tr(`${s}.day`))], ["moon", t("rows.hair"), tr(`${s}.hair`)], ["eye", t("rows.face"), tr(`${s}.face`)], ["star", t("entry"), tr(`${s}.entry`)], ["shield", t("trap"), tr(`${s}.trap`)]]
    : [["shop", t("uniform"), cap(tm(`${s}.work`))], ["users", t("talk"), tm(`${s}.talk`)], ["eye", t("call"), tm(`${s}.call`)], ["shield", t("pubTrap"), tm(`${s}.trap`)]];
  const cols = coloursFor(d.traits[s], rising ? "rising" : "mc");
  return (
    <>
      <div className="mx-auto max-w-[1200px] space-y-16 hov-x pt-6 md:space-y-24 md:pt-10">
        <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] text-[#F3E9DD] md:grid md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="order-2 aspect-[4/5] max-h-[70svh] w-full overflow-hidden md:aspect-auto md:max-h-none md:min-h-[540px]">{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(rising ? d.pics[s].look : d.pics[s].portrait, 828)} alt="" className="h-full w-full object-cover object-[50%_12%]" /></div>
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">
            <Link href="/portrait" className="inline-flex min-h-11 w-fit items-center text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t(`p.${rising ? "rising" : "mc"}.ask`)}</Link>
            <h1 className="mt-3 font-display text-[clamp(2.7rem,8vw,5rem)] leading-[0.95]">{t(rising ? "risingOf" : "mcOf", { sign: signsIn[s] })}</h1>
            <p className="mt-6 max-w-lg font-display text-[clamp(1.35rem,3.4vw,1.75rem)] leading-snug text-white/90">{rising ? tr(`${s}.seen`) : tm(`${s}.known`)}</p>
          </div>
        </div>
        <dl className="grid gap-x-14 md:grid-cols-2">{rows.map(([ic, k, x]) => <div key={k} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3.5 border-t border-hairline py-6"><Icon name={ic} className="mt-1 h-5 w-5 text-gold" /><div className="min-w-0"><dt className="font-display text-2xl leading-tight">{k}</dt><dd className="mt-2 text-[17px] leading-relaxed">{x}</dd></div></div>)}</dl>
        <section>
          <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{t(rising ? "coloursRising" : "coloursMc")}</h2>
          <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6">{cols.map((c, k) => <li key={k} className="min-w-0"><span className="block h-28 rounded-2xl border border-hairline sm:h-36" style={swatchStyle(c)} /><span className="mt-2 block text-[15px] leading-tight">{c.name || c.hex}</span></li>)}</ul>
          {set.features.styleSheet !== false && <Link href={`/venus/style?sign=${s}&place=${rising ? "rising" : "mc"}`} className="mt-6 inline-flex min-h-12 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]">{t("sheet")}<Icon name="arrow" className="h-4 w-4" /></Link>}
        </section>
        {rising && (
          <section>
            <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{t("pairsT")}</h2>
            <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("pairsX")}</p>
            <div className="mt-7 border-b border-hairline">{SIGNS.map((v) => { const kind = tensionOf(s, v), tv = d.traits[v]; return (
              <details key={v} name="venus" className="group border-t border-hairline">
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden"><SignGlyph sign={v} variant="line" className="h-6 w-6 shrink-0 text-gold" /><span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:justify-between sm:gap-6"><span className="block font-display text-[clamp(1.3rem,4vw,1.7rem)] leading-tight">{t("sameVenus", { sign: signsIn[v] })}</span><span className="block text-[15px] opacity-70">{tl(`kind.${kind}.label`)}</span></span><Icon name="arrow" className="h-4 w-4 shrink-0 rotate-90 opacity-60 transition-transform group-open:-rotate-90" /></summary>
                <div className="grid gap-6 pb-8 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-9 sm:pl-10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={lightUrl(d.pics[v].still, 414)} alt="" loading="lazy" className="aspect-square w-full max-w-40 rounded-2xl object-cover" />
                  <div className="min-w-0 space-y-4 text-[17px] leading-relaxed"><p>{tl(`kind.${kind}.text`)}</p><p><span className="text-gold">{t("from.rising")}: </span>{tr(`${s}.cut`)}.</p><p><span className="text-gold">{t("from.venus")}: </span>{tv.fabrics.slice(0, 3).map((x) => x.name.toLowerCase()).join(", ")}; {ts(`signs.${v}.jewels` as "signs.aries.jewels")}.</p><p className="flex flex-wrap gap-2">{tv.colours.slice(0, 6).map((c, k) => <span key={k} title={c.name} className="h-10 w-10 rounded-full border border-hairline" style={swatchStyle(c)} />)}</p><p className="font-display text-xl leading-snug">{tl(`kind.${kind}.bridge`)}</p></div>
                </div>
              </details>
            ); })}</div>
          </section>
        )}
        {rising && set.features.sunRising !== false && (
          <section>
            <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{tp("withSuns")}</h2>
            <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{tp("withSunsX")}</p>
            <ul className="mt-6 grid border-b border-hairline md:grid-cols-2 md:gap-x-12">{SIGNS.map((x) => <li key={x} className="border-t border-hairline"><Link href={`/astrology/sun-rising/${pairSlug(x, s)}`} className="group flex min-h-[4.5rem] items-center gap-4 py-3"><SignGlyph sign={x} variant="line" className="h-6 w-6 shrink-0 text-gold" /><span className="min-w-0 flex-1"><span className="block text-[15px] opacity-70">{tp("sunIs")}: {signs[x]}</span><span className="block font-display text-[clamp(1.25rem,4vw,1.5rem)] leading-tight group-hover:text-gold">{titles[pairSlug(x, s)]}</span></span><Icon name="arrow" className="h-4 w-4 shrink-0 opacity-50" /></Link></li>)}</ul>
          </section>
        )}
        <Pillars cta />
        <nav className="grid grid-cols-2 gap-4 border-t border-hairline pt-6">{([[prev, "text-left"], [next, "text-right"]] as const).map(([x, al], k) => <Link key={x} href={`${base}/${x}`} className={`group flex min-h-14 items-center gap-3 font-display text-[clamp(1.25rem,4vw,1.8rem)] leading-tight hover:text-gold ${al} ${k ? "justify-end" : ""}`}>{!k && <span aria-hidden>←</span>}{signs[x]}{!!k && <span aria-hidden>→</span>}</Link>)}</nav>
      </div>
      <NextPages page="quiz" here="/portrait" />
    </>
  );
}
