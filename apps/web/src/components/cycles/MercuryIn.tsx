"use client";
// C19 (switch «mercuryWrites»): how the twelve Mercuries talk and answer; the same dinner invitation written by each of them.
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { SignRing } from "@/components/venus/rooms";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { type InSignData, SkyLine, useInSign, useSkyNow } from "./inSign";
import { H2, lineOf, Night } from "./kit";

/** The hour each one writes at. */
const AT: Record<Sign, string> = { aries: "06:58", taurus: "20:40", gemini: "13:13", cancer: "21:17", leo: "11:30", virgo: "08:05", libra: "17:52", scorpio: "23:59", sagittarius: "14:26", capricorn: "09:00", aquarius: "03:11", pisces: "00:44" };
const PARTS = ["talk", "reply", "slip"] as const, FRIENDS: Record<string, string> = { fire: "air", air: "fire", earth: "water", water: "earth" };
function Bubble({ s, name, text, sent, right, className }: { s: Sign; name: string; text: string; sent: string; right?: boolean; className?: string }) {
  return (
    <figure className={cn("max-w-[30rem]", right && "ml-auto", className)}>
      <blockquote className={cn("rounded-[22px] px-5 py-4 text-[18px] leading-relaxed", right ? "rounded-br-[5px] bg-[#5E7D8C] text-white" : "rounded-bl-[5px] bg-[#EFE8D6] text-[#23201c]")}>{text}</blockquote>
      <figcaption className={cn("mt-2 flex items-center gap-2 text-[14.5px]", right && "justify-end")}><SignGlyph sign={s} variant="line" className="h-4.5 w-4.5 text-gold" /><span>{name}</span><span className="opacity-65">{sent}</span></figcaption>
    </figure>
  );
}
export function MercuryIn({ signs, signsIn, app, fixed, retro }: InSignData & { /** Address of the page on the retrogrades, when it is on. */ retro?: string }) {
  const t = useTranslations("MercuryIn"), { b, mine, pick, sign: s } = useInSign("Mercury", "gemini", fixed), now = useSkyNow("Mercury"), [to, setTo] = useState<Sign | null>(null), line = lineOf(app), you: Sign = to ?? SIGNS[(SIGNS.indexOf(s) + 3) % 12]!;
  useEffect(() => { if (fixed) return; const q = new URLSearchParams(location.search).get("sign"); if (q && q in signs) pick(q as Sign); }, [fixed, pick, signs]);
  const sent = (x: Sign) => t("sent", { time: AT[x] }), bub = (x: Sign, right?: boolean) => <Bubble key={x} s={x} right={right} name={signs[x]} text={t(`s.${x}.msg`)} sent={sent(x)} />;
  const bond = you === s ? "same" : ELEMENT_OF[you] === ELEMENT_OF[s] ? "easy" : FRIENDS[ELEMENT_OF[s]] === ELEMENT_OF[you] ? "good" : "hard";
  const art = <div className="w-full min-w-0 text-[#F3E9DD]" key={s}>{bub(s)}</div>;
  return (
    <div className="space-y-14 md:space-y-20">
      <div>
        {fixed ? (
          <div className="grid items-center gap-8 rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#24434c_0%,#0f1518_62%)] p-6 text-[#F3E9DD] sm:p-10 md:grid-cols-2 lg:p-14"><div className="min-w-0"><h1 className="font-display text-[clamp(2.7rem,8.5vw,4.8rem)] leading-[0.95] text-balance">{t("of", { sign: signsIn[s] })}</h1><Link href="/astrology/mercury" className="mt-7 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("go")}<Icon name="arrow" className="h-4 w-4" /></Link></div>{art}</div>
        ) : <>
          <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#24434c" art={art}>{mine && <div className="mt-4"><p className="font-display text-[clamp(2.7rem,8.5vw,4.8rem)] leading-[0.95] text-balance">{t("of", { sign: signsIn[s] })}</p>{s === mine && <p className="mt-4 text-[16px] text-white/70">{t("mine")}</p>}</div>}</Night>
          <div className="mt-4 rounded-[22px] bg-[#0f1518] p-3 sm:p-4"><SignRing now={s} pick={pick} names={signs} label={t("ring")} mine={mine} /></div>
        </>}
      </div>
      <section aria-live="polite">
        {!fixed && !mine && <h2 className={cn(H2, "mb-8")}>{t("of", { sign: signsIn[s] })}</h2>}
        <dl className="grid gap-x-12 md:grid-cols-3">{PARTS.map((k) => <div key={k} className={cn("border-t py-7", line)}><dt className="font-display text-[1.7rem] leading-tight">{t(`f.${k}`)}</dt><dd className="mt-2.5 text-[18px] leading-relaxed">{t(`s.${s}.${k}`)}</dd></div>)}</dl>
      </section>
      <section>
        <h2 className={H2}>{t("toT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("toL")}</p>
        <div className="mt-6 rounded-[22px] bg-[#0f1518] p-3 sm:p-4"><SignRing now={you} pick={setTo} names={signs} label={t("toT")} /></div>
        <div className="mt-8 grid gap-10 md:grid-cols-2 md:gap-14" aria-live="polite">
          <div className="space-y-5">{bub(s, true)}{you !== s && bub(you)}</div>
          <div className="min-w-0"><h3 className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-[1.05]">{t("of", { sign: signsIn[you] })}</h3><p className="mt-4 text-[19px] leading-relaxed">{t(`s.${you}.to`)}</p><p className={cn("mt-5 border-t pt-5 text-[17.5px] leading-relaxed", line)}>{t(bond)}</p></div>
        </div>
      </section>
      <SkyLine body="Mercury" now={now} app={app} title={t("nowT")} text={(date) => t("now", { sign: signsIn[now!.sign], date })} extra={[now?.rx && t("nowRx"), now?.sign === mine && t("nowSame")].filter(Boolean).join(" ")}>{retro && <Link href={retro} className="mt-2 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("retro")}<Icon name="arrow" className="h-4 w-4" /></Link>}</SkyLine>
      <section><h2 className={H2}>{t("all")}</h2>
        <ul className="mt-9 gap-x-12 md:columns-2">{SIGNS.map((x) => <li key={x} className="mb-9 break-inside-avoid">{app ? bub(x) : <Link href={`/astrology/mercury/${x}`} className="block transition-opacity hover:opacity-80">{bub(x)}</Link>}</li>)}</ul></section>
    </div>
  );
}
