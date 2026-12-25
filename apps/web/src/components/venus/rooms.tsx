"use client";
// Shared by the pages «dress with your Venus» (C9–C15): which Venus is shown, the ring of the signs, garments with their names.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { cn } from "@/lib/cn";
import { pieceName } from "@/lib/closet-names";
import { lightImg } from "@/lib/light-img";
import type { Piece } from "@/lib/look-machine";
import type { LocalTraits } from "@/lib/venus-traits";
import type { SheetPics } from "./VenusSheet";

export type RoomData = { signsIn: Record<Sign, string>; signs: Record<Sign, string>; traits: Record<Sign, LocalTraits>; pics: SheetPics; shop?: boolean; app?: boolean };
/** Her own Venus when the birth date is known, otherwise Libra, the home of Venus, until she chooses. */
export function usePick(): [Sign, (s: Sign) => void, Sign | undefined, boolean] {
  const { chart, ready } = useMyChart(), mine = chart?.venus.sign, [s, setS] = useState<Sign | null>(null);
  useEffect(() => { const q = new URLSearchParams(location.search).get("sign"); if (q && (SIGNS as readonly string[]).includes(q)) setS(q as Sign); }, []);
  return [s ?? mine ?? "libra", setS, mine, ready || !!s];
}
export function SignRing({ now, pick, names, label, mine, className }: { now: Sign; pick: (s: Sign) => void; names: Record<Sign, string>; label: string; mine?: Sign; className?: string }) {
  return <div role="group" aria-label={label} className={cn("grid grid-cols-6 gap-2 md:grid-cols-12", className)}>{SIGNS.map((s) => <button key={s} type="button" aria-pressed={s === now} aria-label={names[s]} title={names[s]} onClick={() => pick(s)} className={cn("relative grid min-h-13 place-items-center rounded-2xl border transition-colors", s === now ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-white/20 hover:border-[#C9A46A]")}><SignGlyph sign={s} variant="line" className="h-6 w-6 text-[#D9B36A]" />{s === mine && <span aria-hidden className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E8CB8F]" />}</button>)}</div>;
}
/** The dark opening of these pages: title, picture of the sign, ring of the twelve. */
export function RoomTop({ title, lead, d, sign, pick, mine, label, pic = "look", children }: { title: string; lead: string; d: RoomData; sign: Sign; pick: (s: Sign) => void; mine?: Sign; label: string; pic?: "look" | "portrait" | "still"; children?: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] text-[#F3E9DD]">
      <div className="md:grid md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:p-14"><h1 className="font-display text-[clamp(2.7rem,8vw,4.9rem)] leading-[0.95] text-balance">{title}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{lead}</p>{children}</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="aspect-[5/4] w-full overflow-hidden md:aspect-auto md:min-h-[440px]"><img key={sign + pic} {...lightImg(d.pics[sign][pic], 828)} alt="" className="h-full w-full object-cover object-[50%_18%]" /></div>
      </div>
      <div className="border-t border-white/12 p-4 sm:px-10 sm:py-6"><SignRing now={sign} pick={pick} names={d.signsIn} label={label} mine={mine} /></div>
    </div>
  );
}
/** «Cappotto, cashmere»: the name of a piece and of its cloth, in the words of the wardrobe. */
export function useNames() {
  const lc = useLocale(), tc = useTranslations("Closet"), low = (x: string) => x.split(",")[0]!.trim(), cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const type = (p: Piece) => pieceName(lc, p.type, low(tc(`types.${p.type}` as "types.shirt")));
  return { type, name: (p: Piece) => cap(type(p)), cloth: (p: Piece) => low(tc(`fabrics.${p.fabric}` as "fabrics.silk")).toLowerCase() };
}
