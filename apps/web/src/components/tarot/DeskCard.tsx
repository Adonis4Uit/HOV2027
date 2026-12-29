"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { MiniCard, Opening, useCardName } from "@/components/mine/kit";
import { PrintButton } from "@/components/ui/PrintButton";
import { useMyBirth } from "@/components/tarot/useDeskStart";
import { cn } from "@/lib/cn";
import { pickLang } from "@/lib/tarot";

const FORMATS = ["tent", "four", "mark"] as const;
type Format = (typeof FORMATS)[number];
const PAPER = ["cream", "night", "rose"] as const;
const SKIN = { cream: "bg-[#F6EEDD] text-[#2B1B14]", night: "bg-[#21101c] text-[#F3E9DD]", rose: "bg-[#EBD3CF] text-[#3a1420]" } as const;

/** H12 (switch «deskCard»): a card to print and fold for the desk, four small ones, or three bookmarks. `texts` = the advice of the 78 cards. */
export function DeskCard({ texts, names, app }: { texts: string[]; names: string[]; app?: boolean }) {
  const t = useTranslations("DeskCard"), lang = pickLang(useLocale()), { load } = useCardName(), start = useMyBirth(), [n, setN] = useState(17), [f, setF] = useState<Format>("tent"), [paper, setPaper] = useState<(typeof PAPER)[number]>("cream"), [say, setSay] = useState<string | null>(null), line = app ? "border-white/20" : "border-ink/20";
  useEffect(() => { void load(); const c = Number(new URLSearchParams(window.location.search).get("card")); if (c >= 1 && c <= 78) setN(c); else if (start) setN(start); }, [load, start]);
  const text = say ?? texts[n - 1] ?? "", skin = SKIN[paper];
  const side = (flip?: boolean) => <div className={cn("flex h-1/2 w-full items-center gap-[6%] px-[7%]", skin, flip && "rotate-180")}><span className="block w-[31%] shrink-0"><MiniCard c={{ n }} sizes="340px" className="rounded-[2%] shadow-none" /></span><span className="min-w-0 flex-1"><span className="block font-display text-[length:var(--n)] leading-tight opacity-75">{names[n - 1]}</span><span className="mt-[4%] block font-display text-[length:var(--t)] leading-[1.2] [overflow-wrap:anywhere]">{text}</span></span></div>;
  const pill = (on: boolean) => cn("min-h-12 rounded-full border px-5 text-[16.5px] leading-tight transition-colors", on ? "border-gold bg-gold/15" : cn(line, "hover:border-gold/60"));
  return (
    <div className="space-y-14 md:space-y-20">
      <Opening title={t("title")} lead={t("lead")} pic="tile.deskcard" glow="#4a2517" />
      <div className="grid items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-9">
          <label className="block"><span className="font-display text-[1.6rem]">{t("card")}</span><select value={n} onChange={(e) => { setN(Number(e.target.value)); setSay(null); }} className={cn("mt-3 block h-14 w-full rounded-xl border bg-transparent px-4 text-[17px] [&>option]:text-black", line)}>{names.map((x, i) => <option key={i} value={i + 1}>{x}</option>)}</select></label>
          <label className="block"><span className="font-display text-[1.6rem]">{t("words")}</span><textarea rows={3} maxLength={160} value={text} onChange={(e) => setSay(e.target.value)} className={cn("mt-3 block w-full resize-y rounded-2xl border bg-transparent px-4 py-3 text-[17.5px] leading-relaxed", line)} />{say !== null && <button type="button" onClick={() => setSay(null)} className="mt-1 min-h-11 text-[15.5px] underline underline-offset-[6px]">{t("back")}</button>}</label>
          <fieldset><legend className="font-display text-[1.6rem]">{t("format")}</legend><div className="mt-3 flex flex-wrap gap-2.5">{FORMATS.map((k) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={pill(f === k)}>{t(`f.${k}`)}</button>)}</div></fieldset>
          <fieldset><legend className="font-display text-[1.6rem]">{t("paper")}</legend><div className="mt-3 flex flex-wrap gap-2.5">{PAPER.map((k) => <button key={k} type="button" aria-pressed={paper === k} onClick={() => setPaper(k)} className={cn(pill(paper === k), "inline-flex items-center gap-2.5")}><i className={cn("h-5 w-5 rounded-full ring-1 ring-current/25", SKIN[k])} />{t(`p.${k}`)}</button>)}</div></fieldset>
          <div><PrintButton className="h-14 border-gold bg-gold px-8 text-[17px] tracking-normal text-[#1A0A14] normal-case hover:text-[#1A0A14]" /><ol className="mt-6 max-w-md list-decimal space-y-2 pl-5 text-[16.5px] leading-relaxed opacity-85">{(["1", "2", "3"] as const).map((k) => <li key={k}>{t(`how.${f}.${k}`)}</li>)}</ol></div>
        </div>
        <div className="mx-auto w-full max-w-[460px] lg:sticky lg:top-28"><p className="mb-3 text-[15.5px] opacity-70">{t("sheet")}</p>
          <div data-print-area className="hov-a4 [container-type:inline-size] relative aspect-[210/297] w-full overflow-hidden bg-white shadow-[0_30px_70px_-34px_rgba(0,0,0,.55)]" lang={lang}>
            {f === "tent" ? <div className="h-full w-full [--n:3cqw] [--t:4.6cqw]">{side(true)}{side()}<span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-dashed border-black/35" /></div>
            : f === "four" ? <div className="grid h-full w-full grid-cols-2 grid-rows-2">{[0, 1, 2, 3].map((k) => <div key={k} className={cn("flex flex-col items-center justify-center gap-[5%] border border-dashed border-black/20 p-[8%] text-center", skin)}><span className="block w-[46%]"><MiniCard c={{ n }} sizes="260px" className="rounded-[2%] shadow-none" /></span><span className="font-display text-[2.9cqw] leading-[1.25] [overflow-wrap:anywhere]">{text}</span></div>)}</div>
            : <div className="grid h-full w-full grid-cols-3">{[0, 1, 2].map((k) => <div key={k} className={cn("flex h-full flex-col items-center gap-[4%] border-x border-dashed border-black/20 px-[12%] pt-[24%] text-center", skin)}><span aria-hidden className="h-[2.6cqw] w-[2.6cqw] rounded-full border border-current/40" /><span className="block w-full"><MiniCard c={{ n }} sizes="260px" className="rounded-[2%] shadow-none" /></span><span className="font-display text-[2.4cqw] leading-tight opacity-75">{names[n - 1]}</span><span className="font-display text-[2.9cqw] leading-[1.3] [overflow-wrap:anywhere]">{text}</span></div>)}</div>}
          </div></div>
      </div>
    </div>
  );
}
