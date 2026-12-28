"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { Icon, ELEMENT_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useOracle } from "@/components/matrix/OracleProvider";
import { isClassic } from "@/lib/decks";
import { lightImg } from "@/lib/light-img";
import { deckMinor, SUIT, SUITS, type Suit } from "@/lib/minor";
import type { MinorFace } from "@/lib/minor-server";
import type { Lang } from "@/lib/tarot";

/** The 56 minor arcana by suit: a tap on the suit shows its fourteen cards, each with its own page. */
export function MinorGallery({ cards, lang, lead, first = "cups", current }: { cards: MinorFace[]; lang: Lang; /** One line per suit. */ lead: Record<Suit, string>; first?: Suit; current?: string }) {
  const [suit, setSuit] = useState<Suit>(first), { deck } = useOracle(), old = isClassic(deck);
  return (
    <div>
      <div role="tablist" className="flex flex-wrap gap-2">
        {SUITS.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === suit} onClick={() => setSuit(s)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[13px] transition-colors", s === suit ? "border-gold bg-gold/10" : "border-hairline hover:border-gold")}>
            <Icon name={ELEMENT_ICONS[SUIT[s].element]} className="h-4 w-4 text-gold" /> {SUIT[s].name[lang]}
          </button>
        ))}
      </div>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{lead[suit]}</p>
      <ul key={suit} className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-7">
        {cards.filter((c) => c.suit === suit).map((c) => (
          <li key={c.slug}>
            <Link href={`/tarot/${c.slug}`} aria-current={c.slug === current ? "page" : undefined} className="group block">
              <span className={cn("relative block aspect-[2/3] overflow-hidden rounded-lg bg-[#F3EEE6] ring-1 transition group-hover:-translate-y-1 group-hover:ring-gold", c.slug === current ? "ring-2 ring-gold" : "ring-hairline")}>
                <img {...lightImg(deckMinor(deck, c.suit, c.rank, c.image), 190)} alt="" loading="lazy" decoding="async" className={cn("absolute inset-0 h-full w-full", old ? "object-contain" : "object-cover")} />
              </span>
              <span className="mt-2 block text-center text-[12px] leading-tight">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
