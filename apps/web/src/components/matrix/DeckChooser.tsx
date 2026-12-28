"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { deckRatio, isClassic } from "@/lib/decks";
import { pickLang } from "@/lib/tarot";
import { CardImage } from "./CardImage";
import { useOracle } from "./OracleProvider";
import { CardBack } from "./CardBack";

/**
 * «Which deck do you want to see?», before the first card (owner's request 22/12): the decks switched on in the dashboard,
 * with the note that the choice changes the cards of this page and of the whole site, and is remembered on this device.
 */
export function DeckChooser({ className }: { className?: string }) {
  const t = useTranslations("Tarot");
  const { decks, deck, setDeck, old } = useOracle();
  const lang = pickLang(useLocale());
  const page = useFeature("deckPage");
  const [done, setDone] = useState(false);
  useEffect(() => { if (!done) return; const id = setTimeout(() => setDone(false), 3200); return () => clearTimeout(id); }, [done, deck?.slug]);
  if (decks.length < 2) return null;
  const nameOf = (d: (typeof decks)[number]) => d.name[lang] || d.name.en;
  return (
    <section id="decks" aria-labelledby="deck-choice" className={cn("mx-auto max-w-[1200px] scroll-mt-28 hov-x", className)}>
      <div className="rounded-[24px] border border-hairline bg-surface/60 px-5 py-7 text-center md:px-10 md:py-9">
        <h2 id="deck-choice" className="font-display text-[clamp(1.7rem,3.6vw,2.6rem)] leading-tight">{t("pickTitle")}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted">{t(old ? "pickNote" : "noteHere")}{!old && <> <Link href="/account/settings#tarot" className="text-ink underline decoration-gold underline-offset-4">{t("everywhere")}</Link></>}</p>
        <div role="radiogroup" aria-labelledby="deck-choice" className="hov-noscrollbar -mx-5 mt-6 flex snap-x items-start gap-4 scroll-px-5 overflow-x-auto px-5 pt-2 pb-2 md:mx-0 md:flex-wrap md:justify-center md:gap-7 md:px-0">
          {decks.map((d) => {
            const on = deck?.slug === d.slug;
            return (
              <button key={d.slug} type="button" role="radio" aria-checked={on} onClick={() => { if (on) return; setDeck(d.slug); setDone(true); }} className="group w-24 shrink-0 snap-center first:ml-auto last:mr-auto md:w-28 md:first:ml-0 md:last:mr-0">
                <span style={{ aspectRatio: deckRatio(d) }} className={cn("relative block w-full overflow-hidden rounded-[8px] bg-[#1A1320] ring-2 transition duration-500", on ? "-translate-y-1 ring-gold shadow-[0_18px_40px_-16px_rgba(198,161,91,.7)]" : "opacity-75 ring-transparent group-hover:opacity-100")}>
                  {d.cover ? <CardImage src={d.cover} alt="" sizes="120px" fit={isClassic(d) ? "contain" : "cover"} className={isClassic(d) ? "bg-[#F3EEE6]" : undefined} /> : <CardBack src={d.back} />}
                  {on && <span aria-hidden className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-gold text-[12px] text-black">✓</span>}
                </span>
                <span className={cn("mt-3 block text-[13px] leading-tight", on ? "text-ink" : "text-muted")}>{nameOf(d)}</span>
              </button>
            );
          })}
        </div>
        <p role="status" className={cn("mt-4 text-sm text-gold transition-opacity duration-500", done ? "opacity-100" : "opacity-0")}>{deck ? t(old ? "pickDone" : "doneHere", { deck: nameOf(deck) ?? "" }) : ""}</p>
        {page && <Link href="/tarot/decks" className="mt-1 inline-flex min-h-11 items-center text-[16px] text-ink underline decoration-gold underline-offset-4">{t("seeDecks")}</Link>}
      </div>
    </section>
  );
}
