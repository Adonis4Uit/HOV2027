"use client";
// H29 (switch «fivePieces»): five things one owns, seven looks for the week, read with her Venus.
import { ELEMENT_OF } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { PrintButton } from "@/components/ui/PrintButton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Piece } from "@/lib/look-machine";
import { useItems } from "@/lib/my-items";
import type { Lang } from "@/lib/tarot";
import { LOOKS7 } from "@/lib/venus-five";
import { kindOf } from "@/lib/venus-rooms";
import { Garment } from "./Garment";
import { type RoomData, RoomTop, useNames, usePick } from "./rooms";

const TOPS = ["shirt", "blouse", "tshirt", "sweater", "turtleneck", "polo", "tank", "body"], BOTTOMS = ["jeans", "trousers", "midiskirt", "miniskirt", "maxiskirt", "shorts"], LAYERS = ["blazer", "cardigan", "trench", "denimjacket", "biker", "coat"];
const SLOTS = [TOPS, TOPS, BOTTOMS, BOTTOMS, LAYERS] as const, INK = ["#f7f4ee", "#e9dcc3", "#b9b6b1", "#111113", "#1f3b77", "#5e3b26", "#b98a55", "#7a1e2e", "#c3222f", "#e8a9b8", "#6d7b3a", "#7fb1dc"];
type Five = { type: string; hex: string }[];
const START: Five = [{ type: "shirt", hex: "#f7f4ee" }, { type: "sweater", hex: "#7a1e2e" }, { type: "jeans", hex: "#1f3b77" }, { type: "midiskirt", hex: "#111113" }, { type: "blazer", hex: "#b98a55" }];
const ok = (x: unknown): x is Five => Array.isArray(x) && x.length === 5 && x.every((p, i) => (SLOTS[i] as readonly string[]).includes(p?.type) && /^#[0-9a-f]{6}$/i.test(p?.hex));

export function FivePieces(d: RoomData & { lang: Lang }) {
  const t = useTranslations("FivePieces"), fmt = useFormatter(), [s, pick, mine, ready] = usePick(), n = useNames(), line = lineOf(d.app), { items, put } = useItems<{ five: Five }>("fivepieces"), [five, setFive] = useState<Five>(START), [at, setAt] = useState(0), [saved, setSaved] = useState(false);
  const kept = items?.[0]?.data.five; useEffect(() => { if (ok(kept)) setFive(kept); }, [kept]);
  const el = ELEMENT_OF[s], piece = (i: number): Piece => ({ id: String(i), kind: kindOf(five[i]!.type), type: five[i]!.type, fabric: "cotton", ink: { hex: five[i]!.hex, name: "" } }), set = (p: Partial<Five[number]>) => { setFive(five.map((x, i) => (i === at ? { ...x, ...p } : x))); setSaved(false); };
  const day = (i: number) => { const x = fmt.dateTime(new Date(Date.UTC(2027, 0, 4 + i, 12)), { weekday: "long", timeZone: "UTC" }); return x.charAt(0).toUpperCase() + x.slice(1); };
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} />
      <section><h2 className={H2}>{t("pickT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed opacity-80">{t("pickX")}</p>
        <div className="mt-8 rounded-[24px] bg-[#F4ECDF] px-3 pt-8 pb-6 text-[#2A1A20] sm:px-8"><span aria-hidden className="block h-1 rounded-full bg-[linear-gradient(90deg,#a87d3c,#ecd49b,#a87d3c)]" />
          <ul className="grid grid-cols-5 gap-1 sm:gap-4">{five.map((_, i) => <li key={i} className="min-w-0"><button type="button" aria-pressed={at === i} onClick={() => setAt(i)} className="block w-full text-center"><span aria-hidden className="mx-auto block h-5 w-px bg-[#a87d3c]" /><span className={cn("block rounded-2xl p-1 ring-2 transition-shadow sm:p-3", at === i ? "ring-[#a87d3c]" : "ring-transparent hover:ring-[#a87d3c]/40")}><Garment p={piece(i)} className="mx-auto aspect-square w-full max-w-32" /></span><span className="mt-2 block text-[16px] leading-tight max-sm:sr-only">{n.name(piece(i))}</span></button></li>)}</ul>
          <div className="mt-6 grid gap-5 border-t border-[#2A1A20]/15 pt-6 sm:grid-cols-2 sm:gap-10"><div role="group" aria-label={t("what")} className="flex flex-wrap content-start gap-2">{SLOTS[at]!.map((x) => <button key={x} type="button" aria-pressed={five[at]!.type === x} onClick={() => set({ type: x })} className={cn("min-h-12 rounded-full border px-4 text-[16px]", five[at]!.type === x ? "border-[#a87d3c] bg-[#a87d3c]/20" : "border-[#2A1A20]/20 hover:border-[#a87d3c]")}>{n.name({ ...piece(at), type: x })}</button>)}</div>
            <div role="group" aria-label={t("colour")} className="grid grid-cols-6 content-start gap-2.5">{INK.map((h, i) => <button key={h} type="button" aria-pressed={five[at]!.hex === h} aria-label={t("shade", { n: i + 1 })} onClick={() => set({ hex: h })} className={cn("aspect-square min-h-11 w-full max-w-14 rounded-full ring-1 ring-black/20 transition", five[at]!.hex === h && "ring-[3px] ring-[#a87d3c] ring-offset-2 ring-offset-[#F4ECDF]")} style={{ background: h }} />)}</div></div></div>
        <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-2"><button type="button" onClick={() => void put("week", { five }).then((x) => setSaved(x))} className="inline-flex min-h-14 items-center rounded-full bg-gold px-8 text-[17px] text-[#1A0A14]">{t("keep")}</button><Link href={d.app ? "/hovapp/closet" : "/account/closet"} className="inline-flex min-h-12 items-center text-[16.5px] underline decoration-gold/60 underline-offset-[6px]">{t("closet")}</Link><span role="status" className="text-[16px] opacity-80">{saved ? t("kept") : ""}</span></div>
      </section>
      <section data-print-area><h2 className={H2}>{t("weekT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed opacity-80">{t("weekX", { sign: d.signsIn[s] })}</p>
        <ol className="mt-8 grid gap-x-14 md:grid-cols-2">{LOOKS7.map((l, i) => { const list = [piece(l.top), piece(2 + l.bottom), ...(l.layer ? [piece(4)] : [])]; return (
          <li key={i} className={cn("grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-center gap-5 border-t py-7 [break-inside:avoid] sm:gap-8", line)}><div aria-hidden className="flex items-end justify-center gap-1 rounded-2xl bg-[#F4ECDF] p-3 sm:p-4">{list.map((p) => <Garment key={p.id} p={p} className="aspect-square min-w-0 flex-1" />)}</div><div className="min-w-0"><h3 className="font-display text-[1.75rem] leading-tight">{day(i)}</h3><p className="mt-1 text-[15.5px] text-gold">{list.map((p, k) => (k ? n.type(p) : n.name(p))).join(", ")}</p><p className="mt-2.5 text-[17px] leading-relaxed">{l.how[el][d.lang]}</p></div></li>); })}
          <li className={cn("flex flex-col justify-center border-t py-7", line)}><p className="font-display text-[1.6rem] leading-snug">{t("eighth")}</p><p className="mt-2 text-[17px] leading-relaxed opacity-80">{t("eighthX")}</p></li></ol>
      </section>
      <div className="flex flex-wrap items-center gap-6"><PrintButton className="h-14 border-gold px-8 text-[17px] tracking-normal normal-case" />{d.shop && <Link href={`/shop?venus=${s}`} className="inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("shop")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div>
    </div>
  );
}
