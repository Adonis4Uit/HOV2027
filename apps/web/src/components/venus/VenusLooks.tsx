import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { lightImg } from "@/lib/light-img";
import { ACCESSORIES, AESTHETICS, AGES, capsuleOf, HIM, OCCASIONS, SEASONS4, seasonColours, VOLUMES } from "@/lib/venus-looks";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";
import { swatchStyle } from "@/lib/venus-traits";
import { LookbookOf } from "./Lookbook";
import { Capsule, Loudness, MyLooks } from "./LooksParts";

const H2 = "font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]", DARK = "bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] text-[#F3E9DD]";
const ICONS: Record<(typeof OCCASIONS)[number], IconName> = { day: "sun", work: "orders", date: "heart", party: "star", travel: "globe", wedding: "gift" };

/** Row of the twelve signs; the one in view is lit. */
function Strip({ now, base, names, label }: { now?: Sign; base: string; names: Record<string, string>; label: string }) {
  return <nav aria-label={label} className="grid grid-cols-6 gap-2 md:grid-cols-12">{SIGNS.map((s) => <Link key={s} href={`${base}/${s}/looks`} aria-current={s === now ? "page" : undefined} title={names[s]} aria-label={names[s]} className={cn("grid min-h-14 place-items-center rounded-2xl border transition-colors", s === now ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-white/20 hover:border-[#C9A46A]")}><SignGlyph sign={s} variant="line" className="h-6 w-6 text-[#D9B36A]" /></Link>)}</nav>;
}
async function Aesthetics({ keys, app, all }: { keys: string[]; app?: boolean; all?: boolean }) {
  const [t, ta, { signs }] = await Promise.all([getTranslations("VenusLooks"), getTranslations("Aesthetics"), signNames()]), base = app ? "/hovapp/venus" : "/venus", line = app ? "border-white/15" : "border-hairline";
  return <ul className="mt-7 grid gap-x-10 md:grid-cols-2">{keys.map((k) => <li key={k} className={cn("border-t py-6", line)}><h3 className="font-display text-[clamp(1.6rem,4.4vw,2rem)] leading-tight">{ta(`${k}.name`)}</h3><p className="mt-2 text-[17px] leading-relaxed">{ta(`${k}.line`)}</p><p className="mt-1.5 text-[16px] leading-relaxed opacity-75">{ta(`${k}.wear`)}</p>{all && <p className="mt-3 flex flex-wrap items-center gap-2" aria-label={t("aesFor")}>{AESTHETICS[k]!.map((s) => <Link key={s} href={`${base}/${s}/looks`} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-[15px] hover:border-gold", line)}><SignGlyph sign={s} variant="line" className="h-4 w-4 text-gold" />{signs[s]}</Link>)}</p>}</li>)}</ul>;
}

/** /venus/looks: choose a Venus, then the twelve aesthetics with the Venuses close to each. */
export async function LooksIndex({ locale, app }: { locale: string; app?: boolean }) {
  const [t, { signs, signsIn }, d, tst] = await Promise.all([getTranslations("VenusLooks"), signNames(), sheetData(locale), getTranslations("Style")]), base = app ? "/hovapp/venus" : "/venus";
  return (
    <div className="space-y-16 md:space-y-24">
      <div className={cn("rounded-[26px] p-6 sm:p-10 lg:p-14", DARK)}><h1 className="max-w-3xl font-display text-[clamp(2.7rem,8.5vw,5.4rem)] leading-[0.93]">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p><MyLooks label={t.raw("mine") as string} names={signsIn} base={base} /></div>
      <section><h2 className={H2}>{t("pick")}</h2><ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">{SIGNS.map((s) => <li key={s}><Link href={`${base}/${s}/looks`} className="group block"><span className="block overflow-hidden rounded-[20px] bg-current/[0.05]">{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(d.pics[s].look, 390)} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]" /></span><span className="mt-3 flex items-center gap-2.5 font-display text-[clamp(1.35rem,4vw,1.7rem)] leading-tight"><SignGlyph sign={s} variant="line" className="h-5 w-5 shrink-0 text-gold" />{signs[s]}</span><span className="mt-1 block text-[15px] opacity-75">{tst(`${s}.archetype`)}</span></Link></li>)}</ul></section>
      <section id="aesthetics" className="scroll-mt-32"><h2 className={H2}>{t("aesT")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("aesX")}</p><Aesthetics keys={Object.keys(AESTHETICS)} app={app} all /></section>
    </div>
  );
}

/** /venus/[sign]/looks: one Venus dressed for real life. */
export async function VenusLooks({ sign: s, locale, app }: { sign: Sign; locale: string; app?: boolean }) {
  const [t, x, { signs, signsIn }, d, tst, tm, set] = await Promise.all([getTranslations("VenusLooks"), getTranslations("LooksOf"), signNames(), sheetData(locale), getTranslations("Style"), getTranslations("LookMachine"), getSettings(app ? "app-sign-looks" : "venus-sign-looks")]);
  const book = set.features.venusLookbook !== false, machine = set.features.lookMachine !== false, base = app ? "/hovapp/venus" : "/venus", line = app ? "border-white/15" : "border-hairline", tr = d.traits[s], pic = d.pics[s], cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1), say = (k: string) => cap(x(`${s}.${k}`)), seasons = seasonColours(tr.colours.slice(0, 6)), near = Object.keys(AESTHETICS).filter((k) => AESTHETICS[k]!.includes(s));
  const cta = "inline-flex min-h-12 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]";
  return (
    <div className="space-y-16 md:space-y-24">
      <div className={cn("overflow-hidden rounded-[26px]", DARK)}>
        <div className="md:grid md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="order-2 aspect-[4/5] max-h-[68svh] w-full overflow-hidden md:aspect-auto md:max-h-none md:min-h-[520px]">{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(pic.look, 828)} alt="" className="h-full w-full object-cover object-[50%_10%]" /></div>
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14"><h1 className="font-display text-[clamp(2.7rem,8vw,4.9rem)] leading-[0.95]">{t("of", { sign: signsIn[s] })}</h1><p className="mt-5 font-display text-2xl text-[#E8CB8F] italic">{tst(`${s}.archetype`)}</p><p className="mt-2 max-w-md text-[17.5px] leading-relaxed text-white/85">{tst(`${s}.essence`)}</p></div>
        </div>
        <div className="border-t border-white/12 p-4 sm:px-10 sm:py-6"><Strip now={s} base={base} names={signs} label={t("other")} /></div>
      </div>

      <section><h2 className={H2}>{t("occT")}</h2>{book && <div className="mt-7 empty:hidden"><LookbookOf sign={s} locale={locale} app={app} /></div>}<ul className="mt-7 grid gap-x-12 md:grid-cols-2">{OCCASIONS.map((k) => <li key={k} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-4 border-t py-5", line)}><Icon name={ICONS[k]} className="mt-1 h-6 w-6 text-gold" /><div className="min-w-0"><h3 className="font-display text-[clamp(1.45rem,4vw,1.8rem)] leading-tight">{t(`occ.${k}`)}</h3><p className="mt-1.5 text-[17px] leading-relaxed">{say(`occ.${k}`)}.</p></div></li>)}</ul></section>

      <section><h2 className={H2}>{t("volT")}</h2><p className="mt-3 text-[17px] opacity-80">{t("volX")}</p><div className="mt-7"><Loudness key={s} colours={tr.colours.slice(0, 6)} words={VOLUMES.map((k) => say(`vol.${k}`))} names={VOLUMES.map((k) => t(`vol.${k}`))} label={t("volT")} app={app} /></div></section>

      <section id="capsule" className="scroll-mt-32"><h2 className={H2}>{t("capT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("capX")}</p><div className="mt-7"><Capsule key={s} sign={s} pieces={capsuleOf(s)} colours={tr.colours.slice(0, 6)} shop={d.shop} app={app} /></div>{machine && <Link href={`${base}/machine?sign=${s}`} className={cn("group mt-6 flex items-center justify-between gap-5 rounded-[24px] p-6 sm:p-8", DARK)}><span className="font-display text-[clamp(1.6rem,5vw,2.4rem)] leading-[1.05]">{tm("door")}</span><span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#C9A46A] text-[#1A0A14] transition-transform group-hover:translate-x-1"><Icon name="arrow" className="h-5 w-5" /></span></Link>}</section>

      <section><h2 className={H2}>{t("seaT")}</h2><ul className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">{SEASONS4.map((k) => <li key={k} className={cn("overflow-hidden rounded-[22px] border", line)}><span aria-hidden className="flex h-28 sm:h-36">{seasons[k].map((c, i) => <span key={i} className={i ? "flex-1" : "flex-[1.7]"} style={swatchStyle(c)} />)}</span><div className="p-4 sm:p-5"><h3 className="font-display text-2xl leading-tight">{t(`sea.${k}`)}</h3><p className="mt-1.5 text-[16px] leading-relaxed">{say(`sea.${k}`)}.</p></div></li>)}</ul></section>

      <section><div className="grid items-start gap-8 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...lightImg(pic.still, 640)} alt="" loading="lazy" className="aspect-square w-full rounded-[24px] object-cover" />
        <div className="min-w-0"><h2 className={H2}>{t("accT")}</h2><dl className="mt-6 grid gap-x-10 sm:grid-cols-2">{ACCESSORIES.map((k) => <div key={k} className={cn("border-t py-4", line)}><dt className="text-[15px] text-gold">{t(`acc.${k}`)}</dt><dd className="mt-1 text-[17px] leading-relaxed">{say(`acc.${k}`)}.</dd></div>)}</dl></div>
      </div></section>

      <section><h2 className={H2}>{t("ageT")}</h2><p className="mt-3 text-[17px] opacity-80">{t("ageX")}</p><ol className="mt-7 grid gap-8 md:grid-cols-3 md:gap-10">{AGES.map((k) => <li key={k} className={cn("border-t pt-5", line)}><h3 className="font-display text-[clamp(2.2rem,6vw,3.2rem)] leading-none text-gold">{t(`age.${k}`)}</h3><p className="mt-3 text-[18px] leading-relaxed">{say(`age.${k}`)}.</p></li>)}</ol></section>

      <section className={cn("grid gap-8 rounded-[26px] p-6 sm:p-10 md:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] md:gap-14 lg:p-14", DARK)}><div><h2 className={H2}>{t("himT")}</h2><p className="mt-4 text-[17px] leading-relaxed text-white/80">{t("himX")}</p><p className="mt-6 flex gap-2.5">{tr.colours.slice(0, 5).map((c, i) => <span key={i} title={c.name} className="h-11 w-11 rounded-full border border-white/20" style={swatchStyle(c)} />)}</p></div><dl>{HIM.map((k) => <div key={k} className="border-t border-white/15 py-5 first:border-0 first:pt-0"><dt className="text-[15px] text-[#E8CB8F]">{t(`him.${k}`)}</dt><dd className="mt-1.5 font-display text-[clamp(1.4rem,3.8vw,1.8rem)] leading-snug">{say(`him.${k}`)}.</dd></div>)}</dl></section>

      <section><h2 className={H2}>{t("aesT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("aesX")}</p><Aesthetics keys={near} app={app} /><p className="flex flex-wrap gap-x-8"><Link href={`${base}/looks#aesthetics`} className={cta}>{t("aesAll")}<Icon name="arrow" className="h-4 w-4" /></Link><Link href={`${base}/${s}`} className={cta}>{t("deeper")}<Icon name="arrow" className="h-4 w-4" /></Link><Link href={app ? "/hovapp/sheet" : `/venus/style?sign=${s}`} className={cta}>{t("sheet")}<Icon name="arrow" className="h-4 w-4" /></Link></p></section>
    </div>
  );
}

/** The doors to the looks and to the beauty of a Venus, on her page (site and HOV APP). */
export async function LooksDoor({ sign: s, app, looks = true, beauty = true, className }: { sign: Sign; app?: boolean; looks?: boolean; beauty?: boolean; className?: string }) {
  const [t, tb, { signsIn }] = await Promise.all([getTranslations("VenusLooks"), getTranslations("VenusBeauty"), signNames()]), base = `${app ? "/hovapp" : ""}/venus/${s}`;
  const doors = [...(looks ? [["looks", t("of", { sign: signsIn[s] }), [t("occT"), t("seaT"), t("capT"), t("ageT"), t("himT")].join(" · ")]] : []), ...(beauty ? [["beauty", tb("of", { sign: signsIn[s] }), [tb("mkT"), tb("hairT"), tb("photoT"), tb("enterT")].join(" · ")]] : [])] as [string, string, string][];
  return doors.length ? (
    <section className={className}><div className={cn("grid gap-4", !app && doors.length > 1 && "md:grid-cols-2")}>{doors.map(([k, n, x]) => (
      <Link key={k} href={`${base}/${k}`} className={cn("group flex h-full flex-col justify-between rounded-[24px] p-6 sm:p-9", DARK)}>
        <span className="flex items-start justify-between gap-5"><span className="min-w-0 font-display text-[clamp(1.8rem,4.6vw,2.6rem)] leading-[1.02]">{n}</span><span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#C9A46A] text-[#1A0A14] transition-transform group-hover:translate-x-1"><Icon name="arrow" className="h-5 w-5" /></span></span>
        <span className="mt-6 block text-[16px] leading-relaxed text-white/80">{x}</span>
      </Link>
    ))}</div></section>
  ) : null;
}
