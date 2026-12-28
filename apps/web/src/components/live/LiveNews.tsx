"use client";
/** N100 (28/12/2026): what happens at the live table is seen at once, from both sides. Who sits down (large, with the face and the name), and a notice for every word, answer or request: touched, it takes there. */
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { StaffFace } from "@/components/team/Staff";
import { ROOM_BTN } from "@/components/tarot-room/kit";
import { cn } from "@/lib/cn";
import type { LiveLine, LiveView } from "@/lib/live";

export type Other = { name: string; photo?: string | null; titles?: string[] };
/** Where a notice takes: a card (its place) or the talk; `line` lights up on arrival. */
export type Jump = { n: number; to: "talk" | number; line?: number };
type News = { id: string; text: string; more?: string; to?: "talk" | number; line?: number };

let ac: AudioContext | null = null;
/** Two soft notes. */
export function ting() {
  try {
    ac ??= new AudioContext(); if (ac.state === "suspended") void ac.resume(); const t = ac.currentTime;
    [659.3, 987.8].forEach((f, i) => { const o = ac!.createOscillator(), g = ac!.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.13); g.gain.exponentialRampToValueAtTime(0.07, t + i * 0.13 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.13 + 0.7); o.connect(g).connect(ac!.destination); o.start(t + i * 0.13); o.stop(t + i * 0.13 + 0.75); });
  } catch { /* no sound before the first touch */ }
}

/** Three dots that breathe: somebody is writing. */
export function Dots({ className }: { className?: string }) { return <span aria-hidden className={cn("inline-flex gap-1", className)}>{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-[hov-pulse_1.2s_ease-in-out_infinite] rounded-full bg-current" style={{ animationDelay: `${i * 180}ms` }} />)}</span>; }

/** Everything new that comes from the other person. */
export function useNews({ v, here, other, cardOf, sound }: { v: LiveView; here: boolean; other: Other; cardOf: (k: number) => string; sound: boolean }) {
  const t = useTranslations("LiveTable"), [list, setList] = useState<News[]>([]), [joined, setJoined] = useState(false), two = v.kind === "two", over = v.status === "done" || v.status === "closed";
  const drop = useCallback((id: string) => setList((x) => x.filter((y) => y.id !== id)), []), title = useRef<string | null>(null);
  const tell = useCallback((n: News) => {
    setList((x) => [...x.filter((y) => y.id !== n.id), n].slice(-2)); setTimeout(() => drop(n.id), 9000); if (sound) ting();
    try { navigator.vibrate?.(35); } catch { /* not on this device */ }
    if (document.visibilityState !== "visible") { title.current ??= document.title; document.title = `● ${n.text}`; }
  }, [drop, sound]);
  useEffect(() => { const f = () => { if (document.visibilityState === "visible" && title.current !== null) { document.title = title.current; title.current = null; } }; document.addEventListener("visibilitychange", f); return () => { document.removeEventListener("visibilitychange", f); if (title.current !== null) document.title = title.current; }; }, []);
  // New words and new answers under mine. What was already there when I sat down is not news.
  const known = useRef<Map<number, LiveLine["mark"]> | null>(null), asks = useRef<string | null>(null);
  useEffect(() => {
    const was = known.current; known.current = new Map(v.lines.map((l) => [l.id, l.mark ?? null])); if (!was) return;
    for (const l of v.lines) {
      const at = l.card !== null && (l.round ?? 0) === (v.state.past?.length ?? 0) ? cardOf(l.card) : "";
      if (!was.has(l.id)) { if (l.side !== v.side) tell({ id: `l${l.id}`, text: at ? t("news.card", { n: other.name, c: at }) : t("news.line", { n: other.name }), more: l.body, to: at && l.side === "reader" ? l.card! : "talk", line: l.id }); }
      else if (l.side === v.side && l.mark && l.mark !== was.get(l.id)) tell({ id: `m${l.id}`, text: t(`news.${l.mark}`, { n: other.name }), more: at || l.body, to: at ? l.card! : "talk", line: l.id });
    }
  }, [v.lines]); // eslint-disable-line react-hooks/exhaustive-deps
  // The reader asks for one more card, gives or takes the deck, starts a new question.
  const sign = `${v.state.extra?.length ?? 0}|${v.state.hands ?? "host"}|${v.state.past?.length ?? 0}`;
  useEffect(() => {
    const was = asks.current; asks.current = sign; if (was === null || was === sign || v.side !== "host" || two) return; const [e, h, r] = was.split("|"), [e2, h2, r2] = sign.split("|");
    if (r !== r2) tell({ id: `r${r2}`, text: t("news.round", { n: other.name }), more: v.state.q }); else if (Number(e2) > Number(e)) tell({ id: `e${e2}`, text: t("news.more", { n: other.name }), more: v.state.extra?.at(-1)?.why }); else if (h !== h2) tell({ id: `h${h2}`, text: t(h2 === "reader" ? "news.deck" : "news.deckYou", { n: other.name }) });
  }, [sign]); // eslint-disable-line react-hooks/exhaustive-deps
  // Who sits down: large the first time, a notice when somebody comes back.
  const met = `hov.live.met.${v.code}.${v.side}`, before = useRef(false);
  useEffect(() => {
    if (!here || before.current) { before.current = here; return; } before.current = true; if (over) return; let first = true;
    try { first = sessionStorage.getItem(met) !== other.name; sessionStorage.setItem(met, other.name); } catch { /* storage closed: it comes again, no harm */ }
    if (first) { setJoined(true); if (sound) ting(); if (document.visibilityState !== "visible") { title.current ??= document.title; document.title = `● ${t("join.t", { n: other.name })}`; } } else tell({ id: "back", text: t("news.back", { n: other.name }) });
  }, [here, over]); // eslint-disable-line react-hooks/exhaustive-deps
  return { list, drop, joined, close: useCallback(() => setJoined(false), []) };
}

/** Large, in the middle: this person is at the table with you now. It leaves by itself. */
export function Joined({ other, onClose, onWho, reader }: { other: Other; /** The one who arrived reads the cards. */ reader: boolean; onClose: () => void; onWho?: () => void }) {
  const t = useTranslations("LiveTable"), end = useRef(onClose), b = useRef<HTMLButtonElement>(null); end.current = onClose;
  useEffect(() => { b.current?.focus({ preventScroll: true }); const id = setTimeout(() => end.current(), 12_000), k = (e: KeyboardEvent) => { if (e.key === "Escape") end.current(); }; document.addEventListener("keydown", k); return () => { clearTimeout(id); document.removeEventListener("keydown", k); }; }, []);
  return (
    <div className="hov-sheet-veil fixed inset-0 z-[60] grid place-items-center bg-[#0f0812]/72 p-5" onClick={onClose}>
      <div role="alertdialog" aria-modal aria-label={t("join.t", { n: other.name })} onClick={(e) => e.stopPropagation()} className="hov-join relative w-full max-w-[25rem] overflow-hidden rounded-[32px] bg-[#1d0e19] px-7 pt-11 pb-7 text-center text-[#FBF3E8] shadow-[0_40px_120px_rgba(0,0,0,.7)] ring-1 ring-[#E8C27A]/45">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(60%_90%_at_50%_0%,rgba(232,194,122,.34),transparent_72%)]" />
        <div className="hov-join-face relative mx-auto h-36 w-36"><i aria-hidden /><i aria-hidden /><StaffFace c={{ name: other.name, photo: other.photo ?? null }} className="h-full w-full text-[3.8rem] ring-2 ring-[#E8C27A] ring-offset-[6px] ring-offset-[#1d0e19]" /></div>
        <p className="mt-8 font-display text-[clamp(2rem,8vw,2.6rem)] leading-[1.04] text-balance">{other.name}</p>
        {!!other.titles?.length && <p className="mt-2 text-[16px] leading-snug text-[#E8C27A]">{other.titles.join(" · ")}</p>}
        <p className="mt-4 text-[18px] leading-relaxed text-white/90">{t(reader ? "join.reader" : "join.host")}</p>
        <button ref={b} type="button" onClick={onClose} className={cn(ROOM_BTN, "mt-6 w-full")}>{t("join.ok")}</button>
        {onWho && <button type="button" onClick={onWho} className="mt-1 min-h-12 text-[16.5px] underline underline-offset-[6px]">{t("who.see")}</button>}
      </div>
    </div>
  );
}

/** Under the header: the last two notices. */
export function Notices({ list, other, onGo, onDrop }: { list: News[]; other: Other; onGo: (n: News) => void; onDrop: (id: string) => void }) {
  const t = useTranslations("LiveTable");
  return (
    <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-3 top-[calc(100%+0.4rem)] z-40 mx-auto grid max-w-[30rem] gap-2 lg:right-auto lg:left-6 lg:w-[30rem]">{list.map((n) => (
      <div key={n.id} className="hov-hello pointer-events-auto flex items-center rounded-[22px] bg-[#F6ECDD] text-[#2a1423] shadow-[0_18px_50px_rgba(0,0,0,.55)] ring-2 ring-[#E8C27A]">
        <button type="button" onClick={() => onGo(n)} className="flex min-w-0 flex-1 items-center gap-3.5 rounded-[22px] py-3 pr-1 pl-3.5 text-left"><StaffFace c={{ name: other.name, photo: other.photo ?? null }} className="h-12 w-12 text-[1.3rem]" /><span className="min-w-0 flex-1"><span className="block text-[16px] leading-tight">{n.text}</span>{n.more && <span className="mt-0.5 line-clamp-1 text-[15px] leading-snug text-[#2a1423]/75">{n.more}</span>}</span>{n.to !== undefined && <Icon name="arrow" className="h-4 w-4 shrink-0" />}</button>
        <button type="button" onClick={() => onDrop(n.id)} aria-label={t("close")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-black/8"><Icon name="close" className="h-4 w-4" /></button>
      </div>))}</div>
  );
}

/** After a jump: the line comes into view and lights up. */
export function lightLine(id: number, go: boolean) {
  let n = 0; const f = () => { const el = [...document.querySelectorAll<HTMLElement>(`[data-line="${id}"]`)].find((x) => x.offsetParent !== null); if (!el) { if (n++ < 12) setTimeout(f, 90); return; } if (go) el.scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.remove("hov-lit"); void el.offsetWidth; el.classList.add("hov-lit"); }; setTimeout(f, 60);
}
