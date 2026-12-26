"use client";
/* eslint-disable @next/next/no-img-element */
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { SUITS } from "@/lib/minor";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import type { SignsAsk } from "./CardSigns";

type Sign = { id: string; x: number; y: number; name: string; text: string };
type Sheet = { n: number; deck: string; img: string; name: string; title: string; words: string[]; spots: Sign[] };
const memo = new Map<string, Sheet>();
const page = (n: number) => (n < 23 ? `/tarot/${n}` : `/tarot/${SUITS[Math.floor((n - 23) / 14)]}-${((n - 23) % 14) + 1}`);

export function SignsViewer({ ask, app, onClose }: { ask: SignsAsk; app: boolean; onClose: () => void }) {
  const t = useTranslations("CardSigns"), lang = pickLang(useLocale()), { decks } = useOracle(), path = usePathname(), box = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(ask.n), [deck, setDeck] = useState(ask.deck ?? decks[0]?.slug ?? "venus"), key = `${lang}.${deck}.${n}`;
  const [got, setGot] = useState<{ key: string; sheet: Sheet | null } | null>(null), sheet = memo.get(key) ?? (got?.key === key ? got.sheet : undefined);
  const [on, setOn] = useState<number | null>(null), [seen, setSeen] = useState<number[]>([]), [marks, setMarks] = useState(true), [room, setRoom] = useState({ w: 0, h: 0 }), [ratio, setRatio] = useState<number | null>(null);
  useEffect(() => { const d = box.current; if (d && !d.open) { d.showModal(); d.focus(); } track("card-signs"); const e = document.documentElement, o = e.style.overflow; e.style.overflow = "hidden"; return () => { e.style.overflow = o; }; }, []);
  useEffect(() => {
    if (memo.has(key)) return;
    let live = true;
    fetch(`/api/signs?n=${n}&l=${lang}&d=${deck}`).then(async (r) => (r.ok ? ((await r.json()) as Sheet) : null)).catch(() => null).then((s) => { if (s) memo.set(key, s); if (live) setGot({ key, sheet: s }); });
    return () => { live = false; };
  }, [key, n, lang, deck]);
  useEffect(() => { const e = stage.current; if (!e) return; const see = () => setRoom({ w: e.clientWidth, h: e.clientHeight }); see(); const o = new ResizeObserver(see); o.observe(e); return () => o.disconnect(); }, []);
  const go = useCallback((d: number) => { setN((v) => ((v - 1 + d + 78) % 78) + 1); setOn(null); setSeen([]); }, []);
  const pick = (i: number | null) => { setOn((v) => (v === i ? null : i)); if (i !== null) { setMarks(true); setSeen((v) => (v.includes(i) ? v : [...v, i])); } };
  const r = ratio ?? 2 / 3, h = Math.min(room.h, room.w / r), w = h * r, spots = sheet?.spots ?? [], cur = on === null ? null : spots[on] ?? null, Z = 1.55;
  const words = cur ? <div key={cur.id} className="hov-rise"><h3 className="font-display text-[1.75rem] leading-tight text-[#F4DDA6]">{cur.name}</h3><p className="mt-2 text-[17px] leading-relaxed text-white/90">{cur.text}</p></div> : <p className="text-[17px] leading-relaxed text-white/80">{sheet === null ? t("bad") : !sheet ? t("wait") : spots.length ? t("hint", { n: spots.length }) : t("none")}</p>;
  const round = "grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/25 transition-colors hover:border-[#F4DDA6] hover:text-[#F4DDA6]";
  return (
    <dialog ref={box} tabIndex={-1} onClose={onClose} onKeyDown={(e) => { if ((e.target as HTMLElement).tagName === "SELECT") return; if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }} aria-label={sheet?.name ?? t("open")} className="m-0 h-dvh max-h-none outline-none w-screen max-w-none animate-[hov-fade-in_.3s_both] bg-[#0F0A12] p-0 text-[#F3E9DD] [color-scheme:dark] backdrop:bg-[#0F0A12]">
      <div className="flex h-full flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <div className="flex shrink-0 items-center gap-3 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 lg:hidden">
          <p className="min-w-0 flex-1 font-display text-[1.5rem] leading-tight">{sheet?.name}</p>
          <button type="button" onClick={() => box.current?.close()} aria-label={t("close")} className={round}><Icon name="close" className="h-4 w-4" /></button>
        </div>
        <div className="relative min-h-0 flex-1 px-4 pb-2 lg:px-24 lg:py-8">
          <div ref={stage} className="grid h-full w-full place-items-center">
            <div className="relative overflow-hidden rounded-[14px] bg-[#1d141c] shadow-[0_40px_90px_-30px_rgba(0,0,0,1)]" style={{ width: w || undefined, height: h || undefined }}>
              {sheet && (
                <div key={key} className="absolute inset-0 transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transformOrigin: cur ? `${cur.x}% ${cur.y}%` : "50% 50%", transform: cur ? `scale(${Z})` : "none" }}>
                  <img src={sheet.img} alt={sheet.name} onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} onClick={() => setOn(null)} className="absolute inset-0 h-full w-full select-none" draggable={false} />
                  {marks && ratio && spots.map((s, i) => (
                    <button key={s.id + i} type="button" onClick={() => pick(i)} aria-label={s.name} aria-pressed={i === on} className={cn("absolute grid h-11 w-11 place-items-center", i === on && "z-[1]")} style={{ left: `${s.x}%`, top: `${s.y}%`, transform: `translate(-50%, -50%) scale(${cur ? 1 / Z : 1})` }}>
                      <span aria-hidden className={cn("block rounded-full transition-all duration-300", i === on ? "h-10 w-10 border-2 border-[#FFE9B8] shadow-[0_0_0_2px_rgba(15,10,18,.6),0_0_22px_rgba(255,226,160,.85)]" : seen.includes(i) ? "h-4 w-4 border-2 border-white/85 bg-[#0F0A12]/45 shadow-[0_0_0_1.5px_rgba(15,10,18,.55)]" : "h-6 w-6 border-[2.5px] border-[#FFE3A0] bg-[#0F0A12]/35 shadow-[0_0_0_2px_rgba(15,10,18,.55),0_0_14px_rgba(244,221,166,.6)]")} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <button type="button" onClick={() => go(-1)} aria-label={t("prev")} className={cn(round, "absolute top-1/2 left-6 hidden -translate-y-1/2 lg:grid")}><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
          <button type="button" onClick={() => go(1)} aria-label={t("next")} className={cn(round, "absolute top-1/2 right-6 hidden -translate-y-1/2 lg:grid")}><Icon name="arrow" className="h-4 w-4" /></button>
        </div>
        <div className="flex max-h-[46dvh] shrink-0 flex-col border-t border-white/12 bg-[#181019] lg:max-h-none lg:min-h-0 lg:border-t-0 lg:border-l">
          <div className="hidden items-start gap-4 px-9 pt-8 lg:flex">
            <div className="min-w-0 flex-1"><h2 className="font-display text-[2.6rem] leading-[1.02] text-balance">{sheet?.name ?? "…"}</h2>{sheet?.title && <p className="mt-2 text-[17px] text-[#F4DDA6]">{sheet.title}</p>}{sheet && <p className="mt-2 text-[16px] text-white/65">{sheet.words.join(", ")}</p>}</div>
            <button type="button" onClick={() => box.current?.close()} aria-label={t("close")} className={round}><Icon name="close" className="h-4 w-4" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 lg:px-9 lg:pt-7">
            <div className="min-h-[7.6rem] lg:min-h-[10.5rem]" aria-live="polite">{words}</div>
            {spots.length > 0 && <ul className="mt-4 flex flex-wrap gap-2 pb-4">{spots.map((s, i) => <li key={s.id + i}><button type="button" aria-pressed={i === on} onClick={() => pick(i)} className={cn("min-h-11 rounded-full border px-4 text-left text-[15.5px] leading-tight transition-colors", i === on ? "border-[#F4DDA6] bg-[#F4DDA6] text-[#1A0F17]" : seen.includes(i) ? "border-white/45 text-white" : "border-white/20 text-white/80 hover:border-[#F4DDA6]")}>{s.name}</button></li>)}</ul>}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 border-t border-white/12 px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:px-9 lg:py-5">
            <button type="button" onClick={() => go(-1)} aria-label={t("prev")} className={cn(round, "lg:hidden")}><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
            {decks.length > 1 && <label className="min-w-0 flex-1 lg:flex-none"><span className="sr-only">{t("deck")}</span><select value={decks.some((d) => d.slug === deck) ? deck : ""} onChange={(e) => { setDeck(e.target.value); setOn(null); setSeen([]); setRatio(null); }} className="h-12 w-full min-w-0 truncate rounded-full border border-white/25 bg-[#181019] px-4 text-[16px] lg:w-52">{!decks.some((d) => d.slug === deck) && <option value="">…</option>}{decks.map((d) => <option key={d.slug} value={d.slug}>{d.name[lang] || d.name.en || d.slug}</option>)}</select></label>}
            {spots.length > 0 && <button type="button" onClick={() => { setMarks((v) => !v); setOn(null); }} aria-pressed={!marks} aria-label={t(marks ? "clean" : "marks")} title={t(marks ? "clean" : "marks")} className={round}><Icon name="eye" className={cn("h-5 w-5", !marks && "opacity-45")} /></button>}
            {!app && !path.endsWith(page(n)) && <Link href={page(n)} onClick={() => box.current?.close()} className="hidden min-h-12 items-center gap-2.5 rounded-full px-3 text-[16px] underline decoration-white/30 underline-offset-4 hover:decoration-[#F4DDA6] lg:inline-flex">{t("page")}</Link>}
            <button type="button" onClick={() => go(1)} aria-label={t("next")} className={cn(round, "ml-auto lg:hidden")}><Icon name="arrow" className="h-4 w-4" /></button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
