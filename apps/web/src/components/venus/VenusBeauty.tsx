import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { secretOf } from "@/lib/brain/style-read";
import { signNames } from "@/lib/i18n-helpers";
import { lightImg } from "@/lib/light-img";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";
import { BodyPoint, BodyPoints, type PointWords } from "./BodyPoint";
import { MyLooks } from "./LooksParts";

const H2 = "font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]", DARK = "bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] text-[#F3E9DD]";

/** /venus/beauty: the twelve points of the body on the mannequin, then the door to each sign. */
export async function BeautyIndex({ locale, app }: { locale: string; app?: boolean }) {
  const [t, b, tr, { signs, signsIn }, d, s] = await Promise.all([getTranslations("VenusBeauty"), getTranslations("BeautyOf"), getTranslations("SignRitual"), signNames(), sheetData(locale), getSettings()]), base = app ? "/hovapp/venus" : "/venus";
  const words = Object.fromEntries(SIGNS.map((x) => [x, { point: b(`${x}.point`), focus: tr(`${x}.focus`), day: b(`${x}.day`) }])) as PointWords;
  return (
    <div className="space-y-16 md:space-y-24">
      <div className={cn("rounded-[26px] p-5 sm:p-10 lg:p-14", DARK)}><h1 className="max-w-3xl font-display text-[clamp(2.7rem,8.5vw,5.4rem)] leading-[0.93]">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p><MyLooks label={t.raw("mine") as string} names={signsIn} base={base} looks="/beauty" /><div className="mt-9"><BodyPoints body={s.hovApp.scanFemale} signs={signs} words={words} base={base} t={{ point: t.raw("pointT") as string, hint: t("hint"), day: t("day"), open: t("open") }} /></div></div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">{SIGNS.map((x) => <li key={x}><Link href={`${base}/${x}/beauty`} className="group block"><span className="block overflow-hidden rounded-[20px] bg-current/[0.05]">{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(d.pics[x].portrait, 390)} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover object-[50%_15%] transition-transform duration-700 group-hover:scale-[1.04]" /></span><span className="mt-3 flex items-center gap-2.5 font-display text-[clamp(1.35rem,4vw,1.7rem)] leading-tight"><SignGlyph sign={x} variant="line" className="h-5 w-5 shrink-0 text-gold" />{signs[x]}</span><span className="mt-1 block text-[15px] opacity-75">{words[x].point}</span></Link></li>)}</ul>
    </div>
  );
}

/** /venus/[sign]/beauty: the point of the body, make-up in five minutes, hair, nails, photos and the entrance of one Venus. */
export async function VenusBeauty({ sign: s, locale, app }: { sign: Sign; locale: string; app?: boolean }) {
  const [t, b, tr, tm, { signs, signsIn }, d, set, more] = await Promise.all([getTranslations("VenusBeauty"), getTranslations("BeautyOf"), getTranslations("SignRitual"), getTranslations("SignPage"), signNames(), sheetData(locale), getSettings(), secretOf("beauty", s, locale)]);
  const base = app ? "/hovapp/venus" : "/venus", line = app ? "border-white/15" : "border-hairline", cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1), end = (v: string) => (/[.!?]$/.test(v) ? cap(v) : `${cap(v)}.`), point = b(`${s}.point`), i = SIGNS.indexOf(s);
  const Steps = ({ k }: { k: "mk" | "hair" }) => <ol className="mt-6">{(b.raw(`${s}.${k}`) as string[]).map((x, n) => <li key={n} className={cn("grid grid-cols-[2.75rem_minmax(0,1fr)] items-baseline gap-x-3 border-t py-4", line)}><span aria-hidden className="font-display text-3xl leading-none text-gold tabular-nums">{n + 1}</span><span className="text-[17.5px] leading-relaxed">{end(x)}</span></li>)}</ol>;
  const photo: [string, IconName][] = [["pose", "account"], ["eyes", "eye"], ["hands", "atelier"], ["light", "sun"]];
  return (
    <div className="space-y-16 md:space-y-24">
      <div className={cn("overflow-hidden rounded-[26px] p-5 sm:p-10 lg:p-14", DARK)}>
        <h1 className="max-w-4xl font-display text-[clamp(2.5rem,7.4vw,4.7rem)] leading-[0.95]">{t("of", { sign: signsIn[s] })}</h1>
        <div className="mt-8 grid items-center gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14">
          <BodyPoint sign={s} body={set.hovApp.scanFemale} signs={signs} label={t("pointT", { point })} hint={t("hint")} />
          <div className="min-w-0"><h2 className="font-display text-[clamp(1.9rem,5vw,3rem)] leading-[1.02]">{t("pointT", { point })}</h2><p className="mt-4 font-display text-[clamp(1.3rem,3.4vw,1.6rem)] leading-snug text-[#E8CB8F]">{tr(`${s}.focus`)}</p>
            <dl className="mt-6">{(["day", "night", "quiet"] as const).map((k) => <div key={k} className="border-t border-white/15 py-4"><dt className="text-[15px] text-white/65">{t(k)}</dt><dd className="mt-1 text-[17.5px] leading-relaxed">{end(b(`${s}.${k}`))}</dd></div>)}</dl></div>
        </div>
      </div>
      <section className="grid gap-12 md:grid-cols-2 md:gap-14"><div><h2 className={H2}>{t("mkT")}</h2><Steps k="mk" /></div><div><h2 className={H2}>{t("hairT")}</h2><Steps k="hair" /><div className={cn("border-t pt-5", line)}><h3 className="font-display text-2xl">{t("nailsT")}</h3><p className="mt-1.5 text-[17.5px] leading-relaxed">{end(b(`${s}.nails`))}</p></div><div className={cn("mt-5 border-t pt-5", line)}><h3 className="font-display text-2xl">{tm("scent")}</h3><p className="mt-1.5 text-[17.5px] leading-relaxed">{tr(`${s}.scent`)}</p></div></div></section>
      {/* D11 (25/12): the chapter «make-up and hair» of the brain (Admin › Astrology › Secrets of Venus). */}
      <section><h2 className={H2}>{t("goodT")}</h2><dl className="mt-7">{(["day", "evening", "hair", "drop"] as const).map((k) => more[k] && <div key={k} className={cn("grid gap-x-14 gap-y-2 border-t py-6 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:py-7", line)}><dt className="font-display text-[clamp(1.35rem,3.6vw,1.8rem)] leading-tight text-gold">{t(`good.${k}`)}</dt><dd className="max-w-2xl text-[17.5px] leading-relaxed md:text-[18.5px]">{more[k]}</dd></div>)}</dl></section>
      <section className="grid items-start gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...lightImg(d.pics[s].portrait, 828)} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-[24px] object-cover object-[50%_15%]" />
        <div className="min-w-0"><h2 className={H2}>{t("photoT")}</h2><dl className="mt-6">{photo.map(([k, ic]) => <div key={k} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-4 border-t py-5", line)}><Icon name={ic} className="mt-1 h-6 w-6 text-gold" /><div><dt className="font-display text-2xl leading-tight">{t(`photo.${k}` as "photo.pose")}</dt><dd className="mt-1.5 text-[17.5px] leading-relaxed">{end(b(`${s}.photo.${k}`))}</dd></div></div>)}</dl></div>
      </section>
      <section className="rounded-[26px] bg-[#7A1E4E] p-7 text-[#FBEFE6] sm:p-12"><h2 className="text-[16px] text-white/75">{t("enterT")}</h2><p className="mt-3 max-w-4xl font-display text-[clamp(1.9rem,5.4vw,3.4rem)] leading-[1.08]">{b(`${s}.enter`)}</p></section>
      <nav aria-label={t("title")} className="grid grid-cols-2 gap-4">{([[(i + 11) % 12, false], [(i + 1) % 12, true]] as const).map(([n, right]) => <Link key={n} href={`${base}/${SIGNS[n]}/beauty`} className={cn("flex min-h-14 items-center gap-3 font-display text-[clamp(1.25rem,4vw,1.8rem)] leading-tight hover:text-gold", right && "justify-end text-right")}>{!right && <span aria-hidden>←</span>}{signs[SIGNS[n]!]}{right && <span aria-hidden>→</span>}</Link>)}</nav>
    </div>
  );
}
