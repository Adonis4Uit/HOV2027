"use client";
// HOV APP › The playroom: a wall of tiles, one per game; the address (#puzzle…) opens one directly.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useOracle } from "@/components/matrix/OracleProvider";
import { PlanetChandelier } from "@/components/astrology/PlanetChandelier";
import { MatrixTree } from "@/components/matrix/MatrixTree";
import { PopUpBook } from "@/components/venus/PopUpBook";
import { Astrolabe } from "./Astrolabe";
import { CardPuzzle } from "./CardPuzzle";
import { ColourGame } from "./ColourGame";
import { DeckCompare } from "./DeckCompare";
import { FabricGlobe } from "./FabricGlobe";
import { Labyrinth } from "./Labyrinth";
import { LearnCard } from "./LearnCard";
import { MissingNumbers } from "./MissingNumbers";
import { MoonTide } from "./MoonTide";
import { NameStars } from "./NameStars";
import { NightSpread } from "./NightSpread";
import { OutfitCompass } from "./OutfitCompass";
import { PaletteFan } from "./PaletteFan";
import { Pigments } from "./Pigments";
import { PlanetRecords } from "./PlanetRecords";
import { ShadowCard } from "./ShadowCard";
import { SigilMaker } from "./SigilMaker";
import { SkyMusic } from "./SkyMusic";
import { TrueFalse } from "./TrueFalse";
import { WishCandle } from "./WishCandle";
import { WaxSeal } from "./WaxSeal";

const ROOM = {
  learn: [LearnCard, "XVII", "#4a2b45,#1a0f1f"], puzzle: [CardPuzzle, "▦", "#5b3a1d,#1d1109"], music: [SkyMusic, "♪", "#25345f,#0b0f1f"], tide: [MoonTide, "☽", "#1c3f55,#08131c"],
  tree: [MatrixTree, "❦", "#3a4a2d,#0f1409"], chandelier: [PlanetChandelier, "❉", "#4a2a44,#0f070d"], globe: [FabricGlobe, "◍", "#1b3557,#070b14"], book: [PopUpBook, "❏", "#7d5630,#22150a"],
  astrolabe: [Astrolabe, "☌", "#27324f,#0A0D18"], pigments: [Pigments, "❀", "#7a3f2a,#1f0f0a"], fan: [PaletteFan, "❋", "#6b2f55,#1b0c16"], candle: [WishCandle, "✶", "#7a4a12,#140a04"], compass: [OutfitCompass, "✥", "#4a2d40,#19111B"], records: [PlanetRecords, "◉", "#5A3319,#170c06"],
  night: [NightSpread, "☁", "#232a56,#090A16"],
  labyrinth: [Labyrinth, "◎", "#2F4A3C,#0D1713"], colours: [ColourGame, "◐", "#7a3148,#200b13"], shadow: [ShadowCard, "☾", "#35234a,#0C0912"], stars: [NameStars, "✦", "#3A2350,#0d0817"],
  seal: [WaxSeal, "✉", "#8E1426,#25070d"], sigil: [SigilMaker, "✧", "#7A2338,#1d070f"], missing: [MissingNumbers, "9", "#4d4420,#15120a"], compare: [DeckCompare, "❖", "#54401f,#171006"], fabrics: [TrueFalse, "✓", "#6B2A3C,#1C0C13"],
} as const;
export type Game = keyof typeof ROOM;

export function PlayRoom({ games }: { games: Game[] }) {
  const t = useTranslations("PlayRoom"), tn = useTranslations("PageNav");
  const { decks } = useOracle();
  // With a single deck there is nothing to compare.
  const list = games.filter((g) => g !== "compare" || decks.length > 1);
  const [now, setNow] = useState<Game | null>(null), top = useRef<HTMLDivElement>(null);
  useEffect(() => { const read = () => { const h = location.hash.slice(1) as Game; setNow(games.includes(h) ? h : null); }; read(); window.addEventListener("hashchange", read); return () => window.removeEventListener("hashchange", read); }, [games]);
  const go = (g: Game | null) => { setNow(g); history.replaceState(history.state, "", g ? `#${g}` : location.pathname + location.search); top.current?.scrollIntoView({ block: "start" }); };
  const name = (g: Game) => (g === "fabrics" ? t("fabrics") : tn(g));
  if (now) {
    const View = ROOM[now][0] as () => React.ReactNode, next = list[(list.indexOf(now) + 1) % list.length]!, pill = "min-h-11 rounded-full border border-[color:var(--app-ink)]/25 px-5 text-[14px]";
    return (
      <div ref={top} className="scroll-mt-24">
        <button type="button" onClick={() => go(null)} className={pill}>← {t("all")}</button>
        <div key={now} className="mt-6 animate-[hov-fade-in_.4s_both]"><View /></div>
        {next !== now && <div className="mt-8 text-center"><button type="button" onClick={() => go(next)} className={pill}>{t("next")} {name(next)} →</button></div>}
      </div>
    );
  }
  return (
    <div ref={top} className="grid scroll-mt-24 grid-cols-2 gap-3 sm:grid-cols-3">
      {list.map((g) => <button key={g} type="button" onClick={() => go(g)} className="flex min-h-[8.5rem] flex-col justify-between rounded-2xl p-4 text-left text-[#F8EBDD] ring-1 ring-white/10 transition active:scale-[.98]" style={{ background: `radial-gradient(110% 120% at 80% 0%,${ROOM[g][2]})` }}><span aria-hidden className="font-display text-3xl leading-none text-[#E8C27A]">{ROOM[g][1]}{"\uFE0E"}</span><span className="font-display text-[19px] leading-tight">{name(g)}</span></button>)}
    </div>
  );
}
