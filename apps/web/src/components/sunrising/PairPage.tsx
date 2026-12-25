import { RULER_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { H2 } from "@/components/cycles/look";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { lightImg } from "@/lib/light-img";
import { apart, decanSign, pairSlug, sunHouse } from "@/lib/sun-rising";
import { sheetData } from "@/lib/venus-sheet";
import { threeMoons } from "@/lib/brain/three-read";
import { AllPairs, FindPair, YourSky } from "./Mine";
import { ThreeVoices } from "./ThreeVoices";

type Loose = ((k: string, v?: Record<string, string | number>) => string) & { raw: (k: string) => unknown };
const book = async (locale: string) => (await getTranslations({ locale, namespace: "SunRisingBook" })) as unknown as Loose;
/** The names of the 144 pairs, for lists and links. */
export async function pairTitles(locale: string): Promise<Record<string, string>> {
  const p = (await book(locale)).raw("p") as Record<Sign, Record<Sign, { t: string }>>;
  return Object.fromEntries(SIGNS.flatMap((s) => SIGNS.map((r) => [pairSlug(s, r), p[s][r].t])));
}

/** /astrology/sun-rising and /hovapp/sun-rising. */
export async function SunRisingHome({ locale, app }: { locale: string; app?: boolean }) {
  const [{ signs }, titles, t] = await Promise.all([signNames(), pairTitles(locale), getTranslations("SunRising")]);
  return (
    <div className="space-y-16 md:space-y-24">
      <FindPair signs={signs} titles={titles} app={app} />
      <section><h2 className={H2}>{t("howT")}</h2><dl className="mt-7 grid gap-x-12 md:grid-cols-3">{(["sun", "rising", "both"] as const).map((k) => <div key={k} className={cn("border-t py-6", app ? "border-white/15" : "border-hairline")}><dt className="font-display text-2xl leading-tight">{t(`how.${k}.t`)}</dt><dd className="mt-3 text-[17px] leading-relaxed opacity-85">{t(`how.${k}.x`)}</dd></div>)}</dl></section>
      <AllPairs signs={signs} titles={titles} app={app} />
    </div>
  );
}

/** One of the 144 pairs. */
export async function SunRisingPair({ locale, sun, rising, app, venus = true }: { locale: string; sun: Sign; rising: Sign; app?: boolean; venus?: boolean }) {
  const [b, t, tr, { signs, signsIn }, d, titles, moons] = await Promise.all([book(locale), getTranslations("SunRising"), getTranslations("Rising"), signNames(), sheetData(locale), pairTitles(locale), threeMoons(sun, rising, locale)]);
  const base = app ? "/hovapp/sun-rising" : "/astrology/sun-rising", line = app ? "border-white/15" : "border-hairline", k = pairSlug(sun, rising), n = apart(sun, rising), house = sunHouse(sun, rising), low = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
  const two: [IconName, string, string, string][] = [["heart", t("heart"), b(`sun.${sun}.heart`), b(`rise.${rising}.heart`)], ["venus", t("love"), b(`sun.${sun}.love`), b(`rise.${rising}.love`)]];
  const one: [IconName, string, string][] = [["star", t("gift"), b(`sun.${sun}.gift`)], ["shield", t("shadow"), b(`sun.${sun}.shadow`)], ["sun", t("houseT", { n: house }), b(`house.${house}`)], ["ascendant", t("age"), b(`rise.${rising}.age`)]];
  const tag = "mb-1 block text-[15px] text-gold";
  return (
    <div className="space-y-16 md:space-y-24">
      <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] text-[#F3E9DD] md:grid md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="order-2 grid aspect-[5/4] w-full grid-cols-2 gap-px md:aspect-auto md:min-h-[540px]">{([[d.pics[sun].portrait, sun, t("inside")], [d.pics[rising].look, rising, t("outside")]] as const).map(([src, s, cap], i) => <figure key={i} className="relative min-w-0 overflow-hidden">{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(src, 640)} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_15%]" /><span aria-hidden className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/75 to-transparent" /><figcaption className="absolute inset-x-0 bottom-0 flex items-center gap-2.5 p-4 text-[15px] leading-tight text-white"><SignGlyph sign={s} variant="line" className="h-6 w-6 shrink-0 text-[#E8CB8F]" /><span className="min-w-0">{cap}<span className="block text-[17px]">{signs[s]}</span></span></figcaption></figure>)}</div>
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">
          <Link href={base} className="inline-flex min-h-11 w-fit items-center text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("back")}</Link>
          <h1 className="mt-3"><span className="block text-[clamp(1.05rem,3vw,1.25rem)] text-white/80">{t("pair", { sun: signs[sun], rising: signs[rising] })}</span><span className="mt-3 block font-display text-[clamp(2.6rem,8vw,4.8rem)] leading-[0.96] text-balance">{titles[k]}</span></h1>
          <p className="mt-6 max-w-lg font-display text-[clamp(1.3rem,3.4vw,1.65rem)] leading-snug text-white/90">{b(`p.${sun}.${rising}.x`)}</p>
        </div>
      </div>
      <section>
        <h2 className={H2}>{t("twoT")}</h2>
        <div className="mt-7 grid gap-x-14 md:grid-cols-2">
          <div className={cn("border-t py-6", line)}><h3 className="flex items-center gap-3 font-display text-2xl leading-tight"><SignGlyph sign={sun} variant="line" className="h-6 w-6 text-gold" />{t("insideOf", { sign: signs[sun] })}</h3><p className="mt-3 text-[17px] leading-relaxed">{b(`sun.${sun}.core`)}</p></div>
          <div className={cn("border-t py-6", line)}><h3 className="flex items-center gap-3 font-display text-2xl leading-tight"><SignGlyph sign={rising} variant="line" className="h-6 w-6 text-gold" />{t("outsideOf", { sign: signs[rising] })}</h3><p className="mt-3 text-[17px] leading-relaxed">{tr(`${rising}.seen`)}</p></div>
        </div>
        <p className={cn("border-y py-7 font-display text-[clamp(1.35rem,3.6vw,1.8rem)] leading-snug", line)}>{b(`talk.${n}`)}</p>
      </section>
      <dl className="grid gap-x-14 md:grid-cols-2">
        {two.map(([ic, h, x, y]) => <div key={h} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3.5 border-t py-6", line)}><Icon name={ic} className="mt-1 h-5 w-5 text-gold" /><div className="min-w-0"><dt className="font-display text-2xl leading-tight">{h}</dt><dd className="mt-3 space-y-4 text-[17px] leading-relaxed"><p><span className={tag}>{t("inside")}</span>{x}</p><p><span className={tag}>{t("outside")}</span>{y}</p></dd></div></div>)}
        {one.map(([ic, h, x]) => <div key={h} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3.5 border-t py-6", line)}><Icon name={ic} className="mt-1 h-5 w-5 text-gold" /><div className="min-w-0"><dt className="font-display text-2xl leading-tight">{h}</dt><dd className="mt-3 text-[17px] leading-relaxed">{x}</dd></div></div>)}
      </dl>
      <ThreeVoices sun={sun} rising={rising} signs={signs} signsIn={signsIn} moons={moons} app={app} />
      <YourSky sun={sun} rising={rising} signs={signs} signsIn={signsIn} app={app} />
      <section>
        <h2 className={H2}>{t("decT", { sign: signs[sun] })}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("decX")}</p>
        <ol className="mt-7 grid gap-x-12 md:grid-cols-3">{[0, 1, 2].map((i) => { const s = decanSign(sun, i); return <li key={i} className={cn("border-t py-6", line)}><p className="flex items-center justify-between gap-3 font-display text-2xl leading-tight">{t("decN", { a: i * 10, b: i * 10 + 10 })}<SignGlyph sign={s} variant="line" className="h-6 w-6 text-gold" /></p><p className="mt-3 text-[17px] leading-relaxed opacity-85">{t("decLed", { who: t(`dec.${RULER_OF[s]}` as "dec.Sun") })}</p></li>; })}</ol>
      </section>
      <section className={cn("border-t pt-8", line)}>
        <h2 className={H2}>{t("wearT")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed">{t("wear", { cut: low(tr(`${rising}.cut`)), day: low(tr(`${rising}.day`)) })}</p>
        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2">{!app && <Link href={`/portrait/rising/${rising}`} className="inline-flex min-h-12 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]">{t("wearMore", { sign: signs[rising] })}<Icon name="arrow" className="h-4 w-4" /></Link>}{venus && <Link href={app ? "/hovapp/venus/mine" : "/calculator"} className="inline-flex min-h-12 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]">{t("wearVenus")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div>
      </section>
      <nav aria-label={t("sameSun", { sign: signs[sun] })}>
        <h2 className={H2}>{t("sameSun", { sign: signs[sun] })}</h2>
        <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">{SIGNS.filter((x) => x !== rising).map((x) => <li key={x}><Link href={`${base}/${pairSlug(sun, x)}`} className={cn("flex min-h-14 items-center gap-3 rounded-2xl border px-4 text-[16px] transition-colors hover:border-gold", line)}><SignGlyph sign={x} variant="line" className="h-5 w-5 shrink-0 text-gold" /><span className="min-w-0 truncate"><span className="sr-only">{t("sunIs")}: {signs[sun]}, </span>{signs[x]}</span></Link></li>)}</ul>
        {sun !== rising && <p className="mt-6"><Link href={`${base}/${pairSlug(rising, sun)}`} className="inline-flex min-h-12 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]">{t("mirror", { pair: t("pair", { sun: signs[rising], rising: signs[sun] }) })}<Icon name="arrow" className="h-4 w-4" /></Link></p>}
      </nav>
    </div>
  );
}
