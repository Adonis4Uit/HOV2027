"use client";
/** N95: writing at full screen. The text in the middle; on one side what the client sees at this moment, on the other the ready texts. On a phone the three are one touch apart. */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { l } from "@/components/desk/kit";
import { Icon } from "@/components/icons/Icon";
import type { Face } from "@/components/tarot-room/kit";
import { StaffFace } from "@/components/team/Staff";
import { cn } from "@/lib/cn";
import { type LiveCard, type LiveLine, type LiveView, TOGETHER } from "@/lib/live";
import type { LiveCfg } from "@/lib/live-cfg";
import type { Idea } from "@/lib/live-suggest";
import { IdeaList } from "./CardSheet";
import { Scene } from "./Scene";
import { Stage, Strip } from "./Stage";

const T = {
  write: l("Piszę", "Writing", "Scrivo"), see: l("Co widzi {n}", "What {n} sees", "Che cosa vede {n}"), ideas: l("Gotowe teksty", "Ready texts", "Testi pronti"), close: l("Zamknij pełny ekran", "Close full screen", "Chiudi lo schermo intero"), prev: l("Poprzednie", "Previous", "Precedente"), next: l("Następne", "Next", "Successivo"),
  meaning: l("Znaczenie karty", "The meaning of the card", "Significato della carta"), notSent: l("To, co piszesz, zobaczy dopiero po wysłaniu.", "What you are writing appears there only once you send it.", "Quello che stai scrivendo compare lì solo dopo l'invio."), words: l("{n} słów", "{n} words", "{n} parole"),
};
type G = "pl" | "en" | "it";
export type RoomLook = { places: number[]; cards: LiveCard[]; faces: Face[]; back: string | null; ratio: number; name: (p: number) => string; lines: LiveLine[] };

/** The small screen of the client: the same pieces she has, with the text not sent yet already in its place. */
export function ClientScreen({ v, at, text, look, cfg, client, reversed, className }: { v: LiveView; at: number; text: string; look: RoomLook; cfg: LiveCfg; client: string; reversed: string; className?: string }) {
  const t = useTranslations("LiveTable"), told = v.lang;
  const lines: LiveLine[] = text.trim() ? [...look.lines, { id: -1, side: "reader", body: text.trim(), card: at, at: new Date().toISOString() } as LiveLine] : look.lines;
  return (
    <div className={cn("relative flex flex-col overflow-hidden rounded-[30px] bg-[#0f0812] text-[#FBF3E8] ring-[7px] ring-black/85 shadow-[0_24px_70px_rgba(0,0,0,.6)]", className)} lang={told} aria-label={client}>
      <Scene id={cfg.scene} level={cfg.level} move={false} />
      <div className="relative flex shrink-0 items-center gap-2.5 px-4 pt-4 pb-1.5"><StaffFace c={{ name: v.reader?.name ?? "", photo: v.reader?.photo ?? null }} className="h-9 w-9 text-[1.1rem]" /><p className="truncate font-display text-[1.1rem]">{v.reader?.name || t("reader")}</p></div>
      <div className="relative min-h-0 flex-1"><Stage phone v={{ ...v, side: "host" }} cur={at} live={at} other={v.reader?.name || t("reader")} writing={false} hint="" reversed={reversed} {...look} lines={lines} /></div>
      <div className="relative shrink-0 border-t border-white/12 bg-[#120911]/55"><Strip {...look} lines={lines} cur={at} ends small onPick={() => {}} className="pointer-events-none origin-bottom pb-1 [zoom:.8]" /></div>
    </div>
  );
}

export function WriteRoom({ v, at, steps, title, place, text, onText, look, cfg, client, reversed, told, ideas, onOther, move, onInfo, onClose, foot, disabled, ph, onTyping, onSend }: {
  v: LiveView; at: number; steps: number[]; title: (k: number) => string; place: string; text: string; onText: (s: string) => void; look: RoomLook; cfg: LiveCfg; client: string; reversed: string; told: G; ideas: Idea[]; onOther?: () => void; move: (k: number) => void; onInfo?: () => void; onClose: () => void; /** The draft, the ready phrases and «Send»: the same as under the small field. */ foot: React.ReactNode; disabled: boolean; ph: string; onTyping: () => void; onSend: () => void;
}) {
  const L = useLocale() as "pl", t = (k: keyof typeof T, n: string = client) => (T[k][L] ?? T[k].en).replace("{n}", n), [tab, setTab] = useState<"write" | "see" | "ideas">("write"), [used, setUsed] = useState<Set<string>>(new Set()), box = useRef<HTMLTextAreaElement>(null), i = steps.indexOf(at), card = look.cards.find((c) => c.p === at), face = card?.up ? look.faces.find((f) => f.n === card.c) : undefined;
  const end = useRef(onClose); end.current = onClose;
  useEffect(() => { box.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector(".hov-sheet-veil")) end.current(); }; document.addEventListener("keydown", k); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", k); document.body.style.overflow = o; }; }, []);
  useEffect(() => { setTab("write"); }, [at]);
  const use = (s: string) => { setUsed((x) => new Set(x).add(s)); onText(text.trim() ? `${text.trim()}\n\n${s}` : s); };
  const count = text.trim() ? text.trim().split(/\s+/).length : 0;
  const arrow = (to: number, k: "prev" | "next") => <button type="button" disabled={steps[to] === undefined} onClick={() => steps[to] !== undefined && move(steps[to]!)} aria-label={t(k)} className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-white/10 disabled:opacity-25"><Icon name="arrow" className={cn("h-5 w-5", k === "prev" && "rotate-180")} /></button>;
  return createPortal(
    <div role="dialog" aria-modal aria-label={title(at)} className="hov-write-in fixed inset-x-0 top-0 z-[125] flex h-dvh flex-col bg-[#170a14] text-[#FBF3E8]">
      <header className="flex shrink-0 items-center gap-1 px-2 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 lg:px-6 lg:pt-4">
        {arrow(i - 1, "prev")}<p className="min-w-0 flex-1 truncate text-center font-display text-[1.3rem] leading-tight">{title(at)}</p>{arrow(i + 1, "next")}
        <button type="button" onClick={onClose} aria-label={t("close")} title={t("close")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/18"><Icon name="close" className="h-5 w-5" /></button>
      </header>
      <div role="tablist" className="mx-3 mb-2 grid shrink-0 grid-cols-3 gap-1 rounded-full bg-white/7 p-1 lg:hidden">{(["write", "see", "ideas"] as const).map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-11 min-w-0 rounded-full px-1.5 text-[15px] leading-tight", tab === k ? "bg-[#C9A46A] text-[#1A0A14]" : "")}>{t(k)}</button>)}</div>
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[320px_minmax(0,1fr)_21rem] lg:gap-8 lg:px-8 xl:grid-cols-[360px_minmax(0,1fr)_25rem] xl:gap-12">
        <div className={cn("min-h-0 flex-col items-center px-5 pb-5 lg:flex lg:px-0", tab === "see" ? "flex flex-1" : "hidden")}>
          <p className="mb-3 text-center text-[16px] text-[#E3C98F] max-lg:hidden">{t("see")}</p>
          <ClientScreen {...{ v, at, text, look, cfg, client, reversed }} className="min-h-0 w-full max-w-[360px] flex-1 lg:max-h-[720px]" /><p className="mt-3 max-w-[340px] text-center text-[14.5px] leading-snug text-white/70">{t("notSent")}</p>
        </div>
        <div className={cn("min-h-0 flex-1 flex-col lg:flex", tab === "write" ? "flex" : "hidden")}>
          <button type="button" onClick={onInfo} disabled={!onInfo} className="mx-4 mb-2 flex shrink-0 items-center gap-3.5 rounded-[16px] bg-white/7 p-2 pr-4 text-left transition-colors enabled:hover:bg-white/12 lg:mx-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {face ? <img src={face.img} alt="" className={cn("h-16 w-auto rounded-[6px] bg-[#F3EEE6]", card?.r && "rotate-180")} /> : <span className="grid h-14 w-11 place-items-center rounded-[6px] bg-[#C9A46A]/15 text-[#F0D9A4]"><Icon name={at === TOGETHER ? "tarot" : "star"} className="h-5 w-5" /></span>}
            <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] text-[#E3C98F]">{place}</span><span className="block text-[16px] leading-snug">{t(face ? "meaning" : "ideas")}</span></span>{onInfo && <Icon name="search" className="h-5 w-5 shrink-0 text-[#F0D9A4]" />}
          </button>
          <textarea ref={box} lang={told} maxLength={4000} value={text} disabled={disabled} aria-label={title(at)} placeholder={ph} onChange={(e) => { onText(e.target.value); onTyping(); }} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onSend(); } }} className="min-h-0 w-full flex-1 resize-none bg-transparent px-5 py-3 text-[18px] leading-[1.65] outline-none placeholder:text-white/45 disabled:opacity-50 lg:rounded-[20px] lg:bg-black/25 lg:px-8 lg:py-7 lg:text-[19px] lg:ring-1 lg:ring-white/14 lg:focus:ring-[#C9A46A]" />
          <div className="shrink-0 border-t border-white/12 px-4 pt-2.5 pb-[calc(0.7rem+env(safe-area-inset-bottom))] lg:border-0 lg:px-0 lg:pb-7">{count > 0 && <p className="mb-2 text-right text-[14.5px] text-white/60 tabular-nums">{t("words", String(count))}</p>}{foot}</div>
        </div>
        <div className={cn("min-h-0 overflow-y-auto overscroll-contain px-5 pb-8 lg:block lg:px-1", tab === "ideas" ? "flex-1" : "hidden")}><h3 className="mb-2 font-display text-[1.6rem] leading-tight max-lg:hidden">{t("ideas")}</h3><IdeaList list={ideas} told={told} used={used} onUse={use} onOther={onOther} whole={at >= TOGETHER} /></div>
      </div>
    </div>, document.body);
}
