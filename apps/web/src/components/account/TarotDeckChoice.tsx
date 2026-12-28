"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { CardBack } from "@/components/matrix/CardBack";
import { deckRatio, isClassic, withDeck, type Deck } from "@/lib/decks";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { pickLang } from "@/lib/tarot";

/** The two cards shown face up beside the back: the Empress (Venus) and the Star. */
const FACES = [3, 17];

/** Account › Settings › Tarot (and the app, Me): the deck seen on the whole site and in the readings. A tap opens it as a fan. */
export function TarotDeckChoice({ app = false }: { app?: boolean }) {
  const t = useTranslations("DeckChoice"), lang = pickLang(useLocale());
  const { decks, siteDeck, setSiteDeck, plain } = useOracle();
  const page = useFeature("deckPage");
  const [open, setOpen] = useState<string | null>(null), [said, setSaid] = useState<"" | "ok" | "no">("");
  if (decks.length < 2) return <p className="text-[15px] text-muted">{t("one")}</p>;
  const nameOf = (d: Deck) => d.name[lang] || d.name.en || d.slug, shown = open ?? siteDeck?.slug;
  const pick = async (d: Deck) => { setOpen(d.slug); if (d.slug === siteDeck?.slug) return; setSaid(""); setSaid((await setSiteDeck(d.slug === decks[0]?.slug ? null : d.slug)) ? "ok" : "no"); };
  return (
    <div>
      <p className={cn("max-w-2xl text-[15px] leading-relaxed", app ? "text-white/75" : "text-muted")}>{t("lead")}</p>
      <div role="radiogroup" aria-label={t("title")} className="mt-6 grid gap-x-4 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {decks.map((d) => {
          const on = siteDeck?.slug === d.slug, fan = shown === d.slug, all = withDeck(plain, d), face = (n: number) => all.find((a) => a.n === n)!;
          // Closed: a small pile. Open: the back on the left, two cards of the deck beside it.
          const at = [["rotate(-15deg) translate(-60%, -4%)", "rotate(-3deg)"], ["rotate(0deg) translateY(-7%)", "rotate(1.5deg) translate(1%,-1%)"], ["rotate(15deg) translate(60%, -4%)", "rotate(4deg) translate(2%,-2%)"]] as const;
          return (
            <button key={d.slug} type="button" role="radio" aria-checked={on} onClick={() => void pick(d)} className={cn("group flex flex-col items-center rounded-[22px] border px-3 pt-8 pb-5 transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A]/10" : app ? "border-white/15" : "border-hairline hover:border-gold")}>
              <span className="relative block w-[34%] max-w-[118px] [perspective:900px]" style={{ aspectRatio: deckRatio(d) }}>
                {[<CardBack key="b" src={d.back} />, ...FACES.map((n) => <CardImage key={n} src={face(n).image} alt="" sizes="130px" fit={isClassic(d) ? "contain" : "cover"} className={isClassic(d) ? "bg-[#F3EEE6]" : undefined} />)].map((card, i) => (
                  <span key={i} aria-hidden className="absolute inset-0 overflow-hidden rounded-[9px] shadow-[0_14px_28px_-12px_rgba(0,0,0,.75)] ring-1 ring-black/15 transition-transform duration-700 ease-[cubic-bezier(.2,1.25,.35,1)] motion-reduce:transition-none" style={{ transform: at[i]![fan ? 0 : 1], transitionDelay: `${fan ? i * 70 : (2 - i) * 40}ms`, zIndex: fan ? (i === 1 ? 3 : i === 0 ? 1 : 2) : 3 - i }}>{card}</span>
                ))}
              </span>
              <span className="mt-10 font-display text-[1.35rem] leading-tight">{nameOf(d)}</span>
              <span className={cn("mt-2 min-h-6 text-[14px]", on ? "text-[#A8782F] dark:text-[#E3C98F]" : app ? "text-white/60" : "text-muted")}>{on ? `✓ ${t("on")}` : t("tap")}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-6 flex min-h-12 flex-wrap items-center gap-4">
        {siteDeck?.slug !== decks[0]?.slug && <button type="button" onClick={() => void pick(decks[0]!)} className={cn("min-h-11 rounded-full border px-5 text-[15px]", app ? "border-white/25" : "border-hairline hover:border-gold")}>{t("back")}</button>}
        {page && <Link href={app ? "/hovapp/decks" : "/tarot/decks"} className="inline-flex min-h-11 items-center text-[16px] underline decoration-[#C9A46A] underline-offset-4">{t("seeDecks")}</Link>}
        <p role="status" className="text-[15px]">{said === "ok" && siteDeck ? t("done", { deck: nameOf(siteDeck) }) : said === "no" ? t("fail") : ""}</p>
      </div>
    </div>
  );
}
