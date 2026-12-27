"use client";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { isClassic } from "@/lib/decks";
import { cn } from "@/lib/cn";
import { pickLang } from "@/lib/tarot";
import { CardImage } from "./CardImage";
import { CardName } from "./CardName";
import { useOracle } from "./OracleProvider";

/**
 * Pieces of a card for the pages made on the server: they follow the deck the visitor chose, live (picture, name and
 * number change at once, without reloading). Put DeckFace inside a positioned box with its own proportions.
 */
export function DeckFace({ n, sizes, className, priority }: { n: number; sizes: string; className?: string; priority?: boolean }) {
  const { arcanum, deck } = useOracle();
  const lang = pickLang(useLocale());
  const a = arcanum(n);
  const classic = isClassic(deck);
  return <CardImage src={a.image} alt={`${a.mark ?? a.numeral} · ${a.full[lang]}`} sizes={sizes} priority={priority} fit={classic ? "contain" : "cover"} className={cn(classic && "bg-[#F3EEE6]", className)} />;
}

/** The name of a card in the chosen deck: «title» writes both when the deck has names of its own (N97). */
export function DeckText({ n, field, hideSame }: { n: number; field: "title" | "name" | "numeral"; /** Nothing when the deck has no name of its own (title = classic name). */ hideSame?: boolean }) {
  const { arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const a = arcanum(n);
  if (field === "numeral") return <>{a.mark ?? a.numeral}</>;
  if (field === "name") return <>{a.name[lang]}</>;
  if (hideSame) return a.title[lang] === a.name[lang] ? null : <>{a.title[lang]}</>;
  return <CardName t={a.full[lang]} />;
}

/** Where a card opens: with the deck picked on this page, when it is not the one of the whole site. */
export function useCardHref() { const { deck, siteDeck } = useOracle(); return (n: number) => `/tarot/${n}${deck && deck.slug !== siteDeck?.slug ? `?deck=${deck.slug}` : ""}`; }

/** The 22 arcana, each with its own page. */
export function ArcanaGallery() {
  const { arcana } = useOracle(), to = useCardHref();
  const lang = pickLang(useLocale());
  return (
    <ul className="mt-10 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-11">
      {arcana.map((a) => (
        <li key={a.n}>
          <Link href={to(a.n)} className="group block">
            <span className="relative block aspect-[2/3] overflow-hidden rounded-xl ring-1 ring-hairline transition group-hover:-translate-y-1 group-hover:ring-gold"><DeckFace n={a.n} sizes="(min-width:1280px) 9vw, (min-width:768px) 16vw, 33vw" /></span>
            <span className="mt-2 block text-center text-[13px] leading-snug text-balance"><span className="font-mono text-[11.5px] text-gold">{a.mark ?? a.numeral}</span> <CardName t={a.full[lang]} /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
