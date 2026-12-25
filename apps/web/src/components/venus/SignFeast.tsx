// C23 (switch «signFeast»): a festive page for the sign the Sun is in. It changes by itself, at the hour the Sun changes sign.
import { getFormatter, getTranslations } from "next-intl/server";
import { CopyCode } from "@/components/extras/CopyCode";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { ProductCard } from "@/components/ui/ProductCard";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { forSign } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { feastYear } from "@/lib/feast-year";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { lightImg } from "@/lib/light-img";
import { feastCode } from "@/lib/perks";
import { getSettings } from "@/lib/settings";
import { sheetData } from "@/lib/venus-sheet";
import { WishButton } from "./WishButton";

/** The hanging flags, cut from the colours of the sign. */
function Garland({ colours, className }: { colours: string[]; className?: string }) {
  const n = 17, y = (x: number) => 14 + 46 * (1 - ((x - 600) / 600) ** 2);
  return <svg viewBox="0 0 1200 130" preserveAspectRatio="xMidYMin slice" aria-hidden="true" className={cn("block h-24 w-full sm:h-32", className)}><path d="M0 14Q600 106 1200 14" fill="none" stroke="#E8CB8F" strokeWidth="2.5" />{Array.from({ length: n }, (_, i) => { const x = 36 + i * ((1200 - 72) / (n - 1)), t = y(x); return <path key={i} d={`M${x - 25} ${(y(x - 25)).toFixed(1)}L${x + 25} ${(y(x + 25)).toFixed(1)}L${x} ${(t + 58).toFixed(1)}Z`} fill={colours[i % colours.length]} className="origin-top animate-[hov-flag_4.5s_ease-in-out_infinite_alternate] [transform-box:fill-box] motion-reduce:animate-none" style={{ animationDelay: `${-(i * 0.55).toFixed(2)}s` }} />; })}</svg>;
}
export async function SignFeast({ locale, app }: { locale: string; app?: boolean }) {
  const [t, f, s, { signs, signsIn }, d, labels] = await Promise.all([getTranslations("SignFeast"), getFormatter(), getSettings(), signNames(), sheetData(locale), productCardLabels()]);
  const year = feastYear(), now = year[0]!, next = year[1]!, sign = now.sign, line = app ? "border-white/15" : "border-hairline", colours = d.traits[sign].colours.filter((c) => !c.img && !c.fx).slice(0, 6);
  const pieces = s.shopEnabled ? (await forSign(sign, locale)).slice(0, 4) : [], money = priceFormatter(locale), day = (x: Date) => f.dateTime(x, { day: "numeric", month: "long", timeZone: "Europe/Warsaw" }), cfg = s.signFeast, open = cfg.on && s.shopEnabled && new Date() < new Date(cfg.until || 0);
  const more = "inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]";
  return (
    <div className="space-y-16 md:space-y-24">
      <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(120%_100%_at_80%_0%,#4a1a34_0%,#160d14_62%)] text-[#F3E9DD]">
        <Garland colours={colours.map((c) => c.hex)} />
        <div className="grid items-end gap-8 px-6 sm:px-10 md:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] md:gap-12 lg:px-14">
          <div className="min-w-0 pb-2 pt-3 md:pb-14"><SignGlyph sign={sign} variant="line" className="h-14 w-14 text-[#E8CB8F]" /><h1 className="mt-4 font-display text-[clamp(2.9rem,9vw,5.6rem)] leading-[0.92] text-balance">{t("title", { sign: signs[sign] })}</h1><p className="mt-5 text-[17.5px] text-white/80">{t("until", { date: day(now.to) })}</p><p className="mt-7 text-[16px] text-[#E8CB8F]">{t("wishT")}</p><p className="mt-1.5 max-w-xl text-[clamp(1.3rem,3.6vw,1.75rem)] leading-snug">{t(`s.${sign}.wish`)}</p><WishButton text={t(`s.${sign}.wish`)} label={t("send")} done={t("sent")} /></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...lightImg(d.pics[sign].look, 828)} alt="" className="mx-auto aspect-[4/5] w-full max-w-[340px] rounded-t-[200px] object-cover object-top" />
        </div>
      </div>
      <dl className="grid gap-x-16 gap-y-10 md:grid-cols-2">{([["giftT", "gift"], ["partyT", "party"]] as const).map(([k, x]) => <div key={k}><dt className={H2}>{t(k)}</dt><dd className="mt-4 text-[19px] leading-relaxed">{t(`s.${sign}.${x}`)}</dd></div>)}</dl>
      {open && <section className="relative grid items-center gap-6 rounded-[24px] bg-[#F4ECDF] p-7 text-[#2A1A20] sm:p-10 md:grid-cols-[minmax(0,1fr)_auto] md:gap-14"><div><h2 className={H2}>{t("codeT")}</h2><p className="mt-3 max-w-xl text-[18px] leading-relaxed">{t("code", { n: cfg.percent, date: day(now.to) })}</p></div><CopyCode code={feastCode(sign, cfg.percent)} /></section>}
      {!!colours.length && <section><h2 className={H2}>{t("wearT")}</h2><ul className="mt-7 grid grid-cols-3 gap-4 sm:grid-cols-6 sm:gap-6">{colours.map((c) => <li key={c.hex + c.name} className="min-w-0"><span aria-hidden className="block aspect-square w-full rounded-full border border-black/10" style={{ background: c.hex }} /><span className="mt-3 block text-center text-[15.5px] leading-tight">{c.name}</span></li>)}</ul></section>}
      {!!pieces.length && <section><h2 className={H2}>{t("piecesT")}</h2><ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">{pieces.map((p) => <li key={p.slug} className="min-w-0"><ProductCard product={p} price={money.format(p.price)} was={p.onSale && p.was ? money.format(p.was) : undefined} signsIn={signsIn} labels={labels} /></li>)}</ul><Link href={`/shop?venus=${sign}`} className={cn(more, "mt-6")}>{t("all")}<Icon name="arrow" className="h-4 w-4" /></Link></section>}
      <section><h2 className={H2}>{t("yearT")}</h2><ol className="mt-7 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">{year.map((y, i) => <li key={y.sign} aria-current={i ? undefined : "date"} className={cn("grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-4 border-t py-4", line)}><SignGlyph sign={y.sign} variant="line" className="h-8 w-8 text-gold" /><div className="min-w-0"><p className="font-display text-2xl leading-tight">{signs[y.sign]}{i === 1 && <span className="ml-3 text-[15px] text-gold [font-family:inherit]">{t("nextT")}</span>}</p><p className="text-[15.5px] opacity-75">{t("from", { from: day(y.from), to: day(y.to) })}</p></div></li>)}</ol>
        <p className="sr-only">{t("nextT")}: {signs[next.sign]}</p>
        <div className="mt-6 flex flex-wrap gap-x-8">{s.sections.gifts !== false && !app && <Link href="/gifts" className={more}>{t("gifts")}<Icon name="arrow" className="h-4 w-4" /></Link>}{s.features.birthdaySurprise !== false && <Link href="/birthday" className={more}>{t("birthday")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div></section>
    </div>
  );
}
