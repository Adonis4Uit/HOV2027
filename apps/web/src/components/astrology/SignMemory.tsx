"use client";
// New idea I5 (22/12): find the pairs, a glyph and its sign. A light game to learn the twelve symbols.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Logo, Mark } from "@/components/brand/Logo";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { PALETTES } from "@/lib/style";

type Tile = { id: number; sign: Sign; glyph: boolean };
const mix = <T,>(l: T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
const deal = (): Tile[] => mix(mix([...SIGNS]).slice(0, 8).flatMap((sign, i) => [{ id: i * 2, sign, glyph: true }, { id: i * 2 + 1, sign, glyph: false }]));

export function SignMemory() {
  const t = useTranslations("SignMemory");
  const ts = useTranslations("Signs"), te = useTranslations("Shop.element");
  // Admin › Extra: the back with the star of the first version instead of the one with the symbol of Venus.
  const star = useFeature("memoryStarBack");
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
          const found = won.includes(x.sign), on = up.includes(x.id) || found, [dark, mid, light] = PALETTES[x.sign];
          return (
            <li key={x.id}>
              <button type="button" disabled={x.id < 0} onClick={() => turn(x)} aria-label={on ? (x.glyph ? t("glyph", { sign: ts(x.sign) }) : ts(x.sign)) : t("closed", { n: i + 1 })} className={cn("relative block aspect-[3/4] w-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none", on ? "[transform:rotateY(180deg)]" : "hover:-translate-y-0.5")}>
                <span className="absolute inset-0 grid place-items-center rounded-xl border border-[#C6A15B]/50 bg-[radial-gradient(circle_at_50%_35%,#3b2a4d,#150d1f)] font-display text-2xl text-[#C6A15B] [backface-visibility:hidden]">{star ? "✦" : <><span aria-hidden className="absolute inset-[5%] rounded-[8px] border border-[#C6A15B]/35" /><span aria-hidden className="absolute inset-[9%] rounded-[6px] border border-[#C6A15B]/15" /><span className="flex h-full w-full flex-col items-center justify-center gap-[7%] pt-[4%]"><Mark className="h-[46%] w-auto" /><Logo className="w-[58%]" title="" /></span></>}</span>
                <span className={cn("absolute inset-0 overflow-hidden rounded-xl border-2 text-center [backface-visibility:hidden] [transform:rotateY(180deg)] transition-shadow duration-500", found ? "border-[#E3BE74] shadow-[0_0_18px_rgba(227,190,116,.65)]" : "border-[#E3BE74]/45")} style={{ background: `radial-gradient(95% 70% at 50% 30%, color-mix(in srgb, ${mid} 62%, ${dark}), ${dark} 78%)`, color: "#FFF4DC" }}>
                  {on && <>
                    <span aria-hidden className="absolute inset-[5%] rounded-[8px] border border-[#E3BE74]/55" />
                    {x.glyph ? (
                      <span className="absolute inset-0 grid place-items-center"><span className="relative grid aspect-square w-[66%] place-items-center rounded-full border border-[#E3BE74]/80 bg-black/25"><span aria-hidden className="absolute inset-[8%] rounded-full border border-dashed border-[#E3BE74]/45" /><Icon name={ZODIAC_ICONS[x.sign]} className="h-[58%] w-[58%] text-[#FBE3AE]" /></span></span>
                    ) : (
                      <span className="absolute inset-0 flex flex-col items-center justify-center gap-[5%] px-[6%]"><Icon name={ZODIAC_ICONS[x.sign]} className="h-[24%] w-auto text-[#FBE3AE]" /><span className="font-display text-[clamp(12px,3.5vw,20px)] leading-[1.05] [text-shadow:0_1px_4px_rgba(0,0,0,.6)]">{ts(x.sign)}</span><span className="text-[clamp(9px,2.3vw,12px)] leading-none opacity-85">{te(ELEMENT_OF[x.sign])}</span></span>
                    )}
                    <span aria-hidden className="absolute inset-x-0 bottom-[8%] flex justify-center gap-1">{[dark, mid, light].map((c, k) => <span key={k} className="h-1.5 w-1.5 rounded-full ring-1 ring-white/50" style={{ background: c }} />)}</span>
                  </>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
