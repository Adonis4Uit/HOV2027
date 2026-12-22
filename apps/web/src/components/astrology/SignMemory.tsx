"use client";
// New idea I5 (22/12): find the pairs, a glyph and its sign. A light game to learn the twelve symbols.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { PALETTES } from "@/lib/style";

type Tile = { id: number; sign: Sign; glyph: boolean };
const mix = <T,>(l: T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
const deal = (): Tile[] => mix(mix([...SIGNS]).slice(0, 8).flatMap((sign, i) => [{ id: i * 2, sign, glyph: true }, { id: i * 2 + 1, sign, glyph: false }]));

export function SignMemory() {
  const t = useTranslations("SignMemory");
  const ts = useTranslations("Signs");
  const [tiles, setTiles] = useState<Tile[] | null>(null);
  const [up, setUp] = useState<number[]>([]);
  const [won, setWon] = useState<Sign[]>([]);
  const [moves, setMoves] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  useEffect(() => setTiles(deal()), []);
  const done = won.length === 8;
  useEffect(() => { if (done) setBest((b) => (b === null ? moves : Math.min(b, moves))); }, [done, moves]);
  useEffect(() => {
    if (up.length < 2 || !tiles) return;
    const [a, b] = up.map((id) => tiles.find((x) => x.id === id)!);
    const hit = a!.sign === b!.sign, w = setTimeout(() => { if (hit) setWon((l) => [...l, a!.sign]); setUp([]); }, hit ? 420 : 950);
    return () => clearTimeout(w);
  }, [up, tiles]);
  const turn = (x: Tile) => { if (up.length > 1 || up.includes(x.id) || won.includes(x.sign)) return; if (up.length === 1) setMoves((m) => m + 1); setUp((u) => [...u, x.id]); };
  const again = () => { setTiles(deal()); setUp([]); setWon([]); setMoves(0); };
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:items-center lg:gap-14">
      <div>
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <p aria-live="polite" className="mt-5 text-[16px]">{done ? t("done", { n: moves }) : t("moves", { n: moves, k: won.length })}{best !== null && <span className="ml-2 text-gold">{t("best", { n: best })}</span>}</p>
        <button type="button" onClick={again} className="mt-4 min-h-12 rounded-full border border-hairline px-6 text-[14px] hover:border-gold">{t("again")}</button>
      </div>
      <ul className="grid grid-cols-4 gap-2 sm:gap-3 [perspective:1000px]">
        {(tiles ?? Array.from({ length: 16 }, (_, i): Tile => ({ id: -i - 1, sign: "aries", glyph: true }))).map((x, i) => {
          const found = won.includes(x.sign), on = up.includes(x.id) || found, [dark, , light] = PALETTES[x.sign];
          return (
            <li key={x.id}>
              <button type="button" disabled={x.id < 0} onClick={() => turn(x)} aria-label={on ? (x.glyph ? t("glyph", { sign: ts(x.sign) }) : ts(x.sign)) : t("closed", { n: i + 1 })} className={cn("relative block aspect-[3/4] w-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none", on ? "[transform:rotateY(180deg)]" : "hover:-translate-y-0.5")}>
                <span className="absolute inset-0 grid place-items-center rounded-xl border border-[#C6A15B]/50 bg-[radial-gradient(circle_at_50%_35%,#3b2a4d,#150d1f)] font-display text-2xl text-[#C6A15B] [backface-visibility:hidden]">✦</span>
                <span className={cn("absolute inset-0 grid place-items-center overflow-hidden rounded-xl border-2 px-1 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]", found ? "border-[#E3BE74]" : "border-transparent")} style={{ background: dark, color: light }}>
                  {on && (x.glyph ? <Icon name={ZODIAC_ICONS[x.sign]} className="h-9 w-9 sm:h-12 sm:w-12" /> : <span className="font-display text-[13px] leading-tight break-words sm:text-lg">{ts(x.sign)}</span>)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
