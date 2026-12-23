"use client";
// HOV APP › The playroom: one game at a time, chosen from the strip; the address (#puzzle…) opens it directly.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useOracle } from "@/components/matrix/OracleProvider";
import { CardPuzzle } from "./CardPuzzle";
import { DeckCompare } from "./DeckCompare";
import { LearnCard } from "./LearnCard";
import { NameStars } from "./NameStars";
import { ShadowCard } from "./ShadowCard";
import { SigilMaker } from "./SigilMaker";
import { TrueFalse } from "./TrueFalse";

export type Game = "learn" | "puzzle" | "shadow" | "stars" | "sigil" | "compare" | "fabrics";
const VIEW: Record<Game, () => React.ReactNode> = { learn: LearnCard, puzzle: CardPuzzle, shadow: ShadowCard, stars: NameStars, sigil: SigilMaker, compare: DeckCompare, fabrics: TrueFalse };

export function PlayRoom({ games }: { games: Game[] }) {
  const t = useTranslations("PlayRoom"), tn = useTranslations("PageNav");
  const { decks } = useOracle();
  // With a single deck there is nothing to compare.
  const list = games.filter((g) => g !== "compare" || decks.length > 1);
  const [now, setNow] = useState<Game | undefined>(list[0]);
  useEffect(() => { const h = location.hash.slice(1) as Game; if (games.includes(h)) setNow(h); }, [games]);
  if (!now) return null;
  const View = VIEW[now];
  return (
    <div>
      <div role="group" aria-label={t("tabs")} className="flex flex-wrap justify-center gap-2">
        {list.map((g) => <button key={g} type="button" aria-pressed={now === g} onClick={() => { setNow(g); history.replaceState(history.state, "", `#${g}`); }} className={cn("min-h-11 rounded-full border px-4 text-[14px] transition-colors", now === g ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15" : "border-[color:var(--app-ink)]/20")}>{g === "fabrics" ? t("fabrics") : tn(g)}</button>)}
      </div>
      <div key={now} className="mt-8 animate-[hov-fade-in_.4s_both]"><View /></div>
    </div>
  );
}
