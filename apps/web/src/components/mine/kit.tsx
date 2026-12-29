"use client";
// Shared pieces of the pages where a member keeps something (N48): the dark opening, a small card of the deck, where the things are kept.
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect } from "react";
import { appSignIn } from "@/components/hovapp/Gate";
import { CardImage } from "@/components/matrix/CardImage";
import { useFullDeck } from "@/components/tarot/useFullDeck";
import { useSiteUi, useUiMedia } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { pickLang } from "@/lib/tarot";
import { mediaPic } from "@/lib/tile-pics";

export { GOLD_BTN, INPUT, lineOf } from "@/components/cycles/kit";
export { H2 } from "@/components/cycles/look";
export type Laid = { n: number; rev?: boolean };

/** What must stay in sight when the picture is cut to a band (phone). */
export const SEEN: Record<string, string> = { images: "50% 52%", buy: "45% 30%", season: "50% 48%", travel: "40% 72%", day: "60% 52%", year: "50% 40%", change: "60% 30%", family: "50% 42%", home: "60% 48%" };

/**
 * The dark opening of a page. `pic` = a picture of Admin › Images › Openings: on the phone a band on top that melts into the colour, from laptops on
 * it fills the right side. `wide` = what is inside needs the whole width: the picture stays beside the title only.
 */
export function Opening({ title, lead, glow = "#3a1230", art, pic, wide, children }: { title: string; lead: string; glow?: string; art?: React.ReactNode; pic?: string; wide?: boolean; children?: React.ReactNode }) {
  const own = useUiMedia(`open.${pic}`), { media } = useSiteUi(), src = pic?.startsWith("tile.") ? mediaPic(media, pic) : own, side = !!pic && !!src;
  const text = <><h1 className="max-w-3xl font-display text-[clamp(2.7rem,8.5vw,5rem)] leading-[0.95] text-balance">{title}</h1>
    <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{lead}</p></>;
  return (
    <div className="relative overflow-hidden rounded-[26px] text-[#F3E9DD]" style={{ background: `radial-gradient(120% 90% at 85% 0%, ${glow} 0%, #160d14 60%)` }}>
      {side && (
        <div aria-hidden className={cn("hov-open-pic relative aspect-[5/4] w-full sm:aspect-[2/1] lg:absolute lg:top-0 lg:right-0 lg:aspect-auto lg:w-[46%]", wide ? "lg:h-[430px]" : "lg:h-full lg:max-h-[900px]")}>
          <Image src={src} alt="" fill priority sizes="(min-width: 1280px) 552px, (min-width: 1024px) 46vw, 100vw" className="object-cover" style={{ objectPosition: SEEN[pic] }} />
        </div>
      )}
      <div className={cn("relative p-6 sm:p-10 lg:p-14", side && "-mt-10 pt-0 sm:-mt-16 sm:pt-0 lg:mt-0 lg:pt-14", side && !wide && "lg:min-h-[620px]")}>
        <div className={cn("grid items-center gap-10", !!art && "lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]")}>
          <div className="min-w-0">
            {side ? <div className={cn("lg:max-w-[54%]", wide && "lg:min-h-[290px]")}>{text}{!wide && children}</div> : text}
            {(!side || wide) && children}
          </div>
          {art}
        </div>
      </div>
    </div>
  );
}

/** One card, face up, small. The 56 minor ones are read only when they are needed. */
export function MiniCard({ c, className, sizes = "120px", alt }: { c: Laid; className?: string; sizes?: string; alt?: boolean }) {
  const lang = pickLang(useLocale()), { arcanum, classic, load } = useFullDeck(lang), a = arcanum(c.n);
  useEffect(() => { if (c.n > 22) void load(); }, [c.n, load]);
  return <span className={cn("relative block aspect-[2/3] w-full overflow-hidden rounded-[8px] bg-[#F3EEE6] shadow-[0_14px_30px_-16px_rgba(0,0,0,.6)] ring-1 ring-[#C9A46A]/50", c.rev && "rotate-180", className)}>{a.image && <CardImage src={a.image} alt={alt === false ? "" : a.full[lang]} sizes={sizes} fit={classic(c.n) ? "contain" : "cover"} />}</span>;
}
/** The name of a card in the language of the page, «reversed» included. */
export function useCardName() {
  const lang = pickLang(useLocale()), t = useTranslations("ThemeSpreads"), { arcanum, load } = useFullDeck(lang);
  return { arcanum, load, lang, name: (c: Laid) => { const a = arcanum(c.n); return `${a.full[lang]}${c.rev ? ` · ${t("reversed")}` : ""}`; } };
}

/** One quiet line: the things of a visitor stay on this phone until she signs in. */
export function Kept({ signed, where, app, here, className }: { signed: boolean; where: "account" | "device"; app?: boolean; here: string; className?: string }) {
  const t = useTranslations("Mine");
  if (signed && where === "account") return <p className={cn("text-[15px] opacity-70", className)}>{t("account")}</p>;
  return <p className={cn("text-[15px] leading-relaxed opacity-80", className)}>{t(signed ? "device" : "visitor")}{!signed && <> <Link href={app ? appSignIn(here, "login") : `/login?next=${encodeURIComponent(here)}`} className="underline underline-offset-4 hover:text-gold">{t("signIn")}</Link></>}</p>;
}
