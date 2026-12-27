"use client";
/** N96 (G1): the reading seen again as a film, on the dark table: cards turning over, words in their order, play, pause, three paces and a line to move along. */
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { CardBack } from "@/components/matrix/CardBack";
import { PlayMark } from "@/components/ui/PlayMark";
import { PaceButtons, usePlayer } from "@/components/ui/Player";
import { cn } from "@/lib/cn";
import type { SceneId } from "@/lib/live-cfg";
import { type FilmScene, filmLength } from "@/lib/live-film";
import type { SheetRound } from "@/lib/live-sheet";
import { Scene } from "./Scene";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export function ReadingFilm({ rounds, film, backs, scene, reader, lang }: { rounds: SheetRound[]; film: FilmScene[]; /** The back of the deck of every question. */ backs: (string | null)[]; scene: SceneId; reader?: string; lang: string }) {
  const t = useTranslations("Film"), [open, setOpen] = useState(false), len = filmLength(film), cover = rounds[0]?.cards.slice(0, 5) ?? [];
  if (film.length < 3) return null;
  return (
    <>
      <section className="relative isolate mx-auto mt-14 max-w-4xl overflow-hidden rounded-[26px] bg-[#170b14] text-[#F3E9DD] print:hidden"><Scene id={scene} level={55} move={false} className="-z-10" /><div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#170b14_18%,rgba(23,11,20,.55)_62%,rgba(23,11,20,.25))]" />
        <div className="flex flex-wrap items-center gap-x-10 gap-y-7 p-6 sm:p-9"><div className="min-w-0 flex-1 basis-64"><h2 className="font-display text-[clamp(1.8rem,4.6vw,2.6rem)] leading-[1.05] text-balance">{t("title")}</h2><p className="mt-3 text-[16.5px] leading-relaxed text-white/85">{t("text", { m: Math.max(1, Math.round(len / 60)) })}</p>
          <button type="button" onClick={() => setOpen(true)} className="mt-6 inline-flex min-h-13 items-center gap-3 rounded-full bg-[#E3C27E] px-7 text-[16.5px] text-[#170f0a] transition-colors hover:bg-[#F0D59B]"><PlayMark on={false} className="h-3.5 w-3.5" />{t("open")}</button></div>
          <div aria-hidden className="mx-auto flex justify-center pr-2">{cover.map((c, i) => { const u = i - (cover.length - 1) / 2; return <span key={c.p} className="relative -mx-2.5 block w-[74px] overflow-hidden rounded-[9px] shadow-[0_18px_40px_-12px_rgba(0,0,0,.8)] ring-1 ring-[#C9A46A]/70 sm:w-[92px]" style={{ transform: `rotate(${u * 6}deg) translateY(${Math.abs(u) * 7}px)`, zIndex: i }}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={c.img} alt="" loading="lazy" className={cn("block w-full bg-[#F3EEE6]", c.rev && "rotate-180")} /></span>; })}</div></div>
      </section>
      {open && <Stage {...{ rounds, film, backs, scene, reader, lang, len }} onClose={() => setOpen(false)} />}
    </>
  );
}

function Stage({ rounds, film, backs, scene, reader, lang, len, onClose }: { rounds: SheetRound[]; film: FilmScene[]; backs: (string | null)[]; scene: SceneId; reader?: string; lang: string; len: number; onClose: () => void }) {
  const t = useTranslations("Film"), [at, setAt] = useState(0), p = usePlayer({ at, set: setAt, min: 0, max: len, secs: len, step: 0.1, loop: false }), shut = useRef<HTMLButtonElement>(null), end = useRef(onClose), play = useRef(p.toggle); end.current = onClose; play.current = p.toggle;
  useEffect(() => { const old = document.body.style.overflow, back = document.activeElement as HTMLElement | null; document.body.style.overflow = "hidden"; shut.current?.focus({ preventScroll: true }); play.current(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") end.current(); }; document.addEventListener("keydown", k); return () => { document.body.style.overflow = old; document.removeEventListener("keydown", k); back?.focus?.({ preventScroll: true }); }; }, []);
  const i = useMemo(() => { let k = 0; film.forEach((f, n) => { if (f.at <= at + 0.001) k = n; }); return k; }, [film, at]), now = film[i]!, round = rounds[now.round]!, up = new Set(film.slice(0, i + 1).filter((f) => f.k === "turn" && f.round === now.round).map((f) => f.p)), n = round.cards.length, focus = now.p, jump = (k: number) => setAt(film[Math.min(film.length - 1, Math.max(0, k))]!.at);
  const big = round.cards.find((c) => c.p === focus && up.has(c.p));
  const card = (c: SheetRound["cards"][number], cls: string, turned: boolean) => (
    <span className={cn("relative block aspect-[5/8.6] [perspective:900px]", cls)}><span className={cn("absolute inset-0 transition-transform duration-[1100ms] ease-[cubic-bezier(.3,.7,.2,1)] [transform-style:preserve-3d] motion-reduce:duration-0", turned && "[transform:rotateY(180deg)]")}>
      <span className="absolute inset-0 [backface-visibility:hidden]"><CardBack src={backs[now.round]} /></span>
      <span className="absolute inset-0 grid place-items-center overflow-hidden rounded-[9px] bg-[#F3EEE6] ring-1 ring-[#C9A46A]/80 [backface-visibility:hidden] [transform:rotateY(180deg)]">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={c.img} alt={turned ? c.name : ""} className={cn("h-full w-full object-contain", c.rev && "rotate-180")} /></span></span></span>
  );
  return createPortal(
    <div role="dialog" aria-modal aria-label={t("title")} className="fixed inset-0 z-[110] flex h-dvh flex-col bg-[#170b14] text-[#F3E9DD] [color-scheme:dark]">
      <Scene id={scene} level={80} /><div aria-hidden className="absolute inset-0 bg-[radial-gradient(75%_60%_at_50%_42%,rgba(18,9,17,.35),rgba(18,9,17,.82))]" />
      <header className="relative z-10 flex shrink-0 items-center gap-4 px-4 pt-[calc(0.7rem+env(safe-area-inset-top))] sm:px-7"><p className="min-w-0 flex-1 truncate font-display text-[1.3rem]">{t("title")}</p>{rounds.length > 1 && <p className="text-[15.5px] text-white/75">{t("round", { n: now.round + 1, m: rounds.length })}</p>}<button ref={shut} type="button" onClick={onClose} aria-label={t("close")} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button></header>
      <div lang={lang} className="relative z-10 flex min-h-0 flex-1 flex-col">
        <ul className="flex shrink-0 justify-center gap-[clamp(4px,1vw,14px)] px-4 pt-3 sm:pt-5">{round.cards.map((c) => <li key={`${now.round}.${c.p}`} className={cn("transition-[transform,opacity] duration-700 motion-reduce:duration-0", focus !== undefined && focus !== c.p && up.has(c.p) && "opacity-55", focus === c.p && "z-10 -translate-y-0.5 scale-[1.08]")} style={{ width: `min(${n > 7 ? 9 : n > 5 ? 11.5 : 15}vw, ${n > 7 ? 78 : 104}px)` }}>{card(c, "w-full", up.has(c.p))}</li>)}</ul>
        <div className="grid min-h-0 flex-1 items-center justify-items-center gap-6 overflow-y-auto px-5 py-5 sm:px-10 md:grid-cols-[auto_minmax(0,44rem)] md:justify-center md:gap-14" aria-live="polite">
          {big && now.k !== "open" ? <div key={`b${now.round}.${big.p}`} className="hov-two-in">{card(big, "h-[min(29dvh,250px)] md:h-[min(46vh,430px)]", true)}</div> : <span aria-hidden className="max-md:hidden" />}
          <div key={i} className={cn("hov-film-in w-full", !(big && now.k !== "open") && "md:col-span-2 md:max-w-3xl md:text-center")}>
            {(now.place || now.name) && <p className="text-[17px] text-[#E8C27A]">{now.place && <>{now.place}<br /></>}<span className="font-display text-[clamp(1.6rem,5vw,2.5rem)] leading-tight text-[#FBF3E8]">{now.name}</span></p>}
            {now.k === "ask" && <p className="text-[16px] text-[#E8C27A]">{t("you")}</p>}
            {now.text && <p className={cn("whitespace-pre-line", now.k === "open" || now.k === "end" ? "font-display text-[clamp(1.6rem,5.4vw,2.9rem)] leading-[1.2] text-balance italic" : "mt-3 text-[clamp(1.1rem,3.6vw,1.45rem)] leading-[1.6]")}>{now.text}</p>}
          </div>
        </div>
      </div>
      <footer className="relative z-10 shrink-0 bg-[#120911]/70 px-4 pt-3 pb-[calc(0.9rem+env(safe-area-inset-bottom))] sm:px-7"><div className="mx-auto max-w-5xl">
        <div className="relative"><input type="range" min={0} max={len} step={0.1} value={at} aria-label={t("line")} aria-valuetext={mmss(at)} onChange={(e) => setAt(Number(e.target.value))} className="block h-8 w-full accent-[#E3C27E]" /></div>
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2"><div className="flex items-center gap-1.5"><button type="button" onClick={() => jump(at - now.at > 1.2 ? i : i - 1)} aria-label={t("back")} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><Icon name="arrow" className="h-5 w-5 rotate-180" /></button><button type="button" onClick={p.toggle} aria-label={t(p.on ? "pause" : "play")} className="grid h-14 w-14 place-items-center rounded-full bg-[#E3C27E] text-[#170f0a] hover:bg-[#F0D59B]"><PlayMark on={p.on} className="h-4.5 w-4.5" /></button><button type="button" onClick={() => jump(i + 1)} aria-label={t("next")} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><Icon name="arrow" className="h-5 w-5" /></button><span className="ml-2 text-[15.5px] text-white/75 tabular-nums">{mmss(at)} / {mmss(len)}</span></div>
          <div className="flex items-center gap-4">{reader && <p className="text-[15.5px] text-white/75 max-sm:hidden">{t("by", { n: reader })}</p>}<PaceButtons pace={p.pace} setPace={p.setPace} /></div></div>
      </div></footer>
    </div>, document.body);
}
