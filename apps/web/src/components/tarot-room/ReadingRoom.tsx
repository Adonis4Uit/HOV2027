"use client";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { deckRatio, isClassic, isPrinted } from "@/lib/decks";
import { setQuestion, useQuestion } from "@/lib/my-question";
import type { Room } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { openSpreads, type TarotRooms } from "@/lib/tarot-rooms";
import { track } from "@/lib/track";
import type { Drawn, Reading, Step } from "./kit";
import { RoomReading } from "./RoomReading";
import { RoomSetup, type Setup } from "./RoomSetup";
import { Cloth, RoomTable } from "./RoomTable";

const STEPS: Step[] = ["setup", "shuffle", "cut", "draw", "turn", "read"];

/**
 * The reading room (N64, 25/12): the whole screen becomes the table of a card reader. Question → spread and deck → stir the cards → cut → draw from the fan → turn → read.
 * The texts come from the house brain on the server (/api/tarot-read): free, no AI. Classic = Tarot, any deck; couture = Tarot Couture, always the House of Venus deck.
 */
export function ReadingRoom({ room, rooms, signs, app, first, onClose }: { room: Room; rooms: TarotRooms; signs: Record<string, string>; app?: boolean; /** Spread already chosen by the link. */ first?: string; onClose: () => void }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), o = useOracle(), q = useQuestion(), cfg = rooms[room], spreads = useMemo(() => openSpreads(rooms, room), [rooms, room]);
  const venus = o.decks.find((d) => d.slug === "venus"), deck = room === "couture" ? venus : o.deck, full = !deck || ["venus", "rws"].includes(deck.slug);
  const [step, setStep] = useState<Step>("setup"), [s, setS] = useState<Omit<Setup, "q">>({ spread: spreads.find((x) => x.id === first)?.id ?? spreads.find((x) => x.pos.length === 3)?.id ?? spreads[0]!.id, topic: "general", size: 78, rev: cfg.reversed > 0 });
  const [drawn, setDrawn] = useState<Drawn[]>([]), [reading, setReading] = useState<Reading | null>(null), [failed, setFailed] = useState(false), [sound, setSound] = useState(cfg.sound), box = useRef<HTMLDivElement>(null), scroll = useRef<HTMLDivElement>(null);
  const spread = spreads.find((x) => x.id === s.spread) ?? spreads[0]!, ratio = deckRatio(deck), back = deck?.back, contain = isClassic(deck) || isPrinted(deck);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, root = document.documentElement, old = root.style.overflow; root.style.overflow = "hidden"; box.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input,textarea,select")].filter((x) => x.offsetParent !== null && x.tabIndex >= 0); if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box.current)) { e.preventDefault(); f[f.length - 1]!.focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0]!.focus(); }
    };
    document.addEventListener("keydown", k, true);
    return () => { document.removeEventListener("keydown", k, true); root.style.overflow = old; before?.focus?.(); };
  }, [onClose]);
  useEffect(() => { scroll.current?.scrollTo({ top: 0 }); }, [step]);

  const load = useCallback(async (cards: Drawn[]) => {
    setFailed(false); setReading(null);
    try {
      const r = await fetch("/api/tarot-read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room, spread: spread.id, topic: s.topic, deck: deck?.slug, lang, q, cards }) });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as Reading; for (const c of j.cards) { const im = new window.Image(); im.src = c.img; }
      setReading(j);
    } catch { setFailed(true); }
  }, [room, spread.id, s.topic, deck?.slug, lang, q]);
  const full22 = full ? s.size : 22;
  const put = useCallback((d: Drawn[]) => { setDrawn(d); if (d.length === spread.pos.length) void load(d); }, [spread.pos.length, load]);
  const start = () => { setDrawn([]); setReading(null); setFailed(false); track("room.start"); setStep(cfg.shuffle ? "shuffle" : cfg.cut ? "cut" : "shuffle"); };
  const now = STEPS.indexOf(step), long = step === "setup" || step === "read";

  return createPortal(
    <div ref={box} role="dialog" aria-modal="true" aria-label={t(`${room}.name`)} tabIndex={-1} className="hov-room fixed inset-0 z-[96] flex h-dvh flex-col bg-[#170b14] text-[#F3E9DD] outline-none" data-room={room}>
      <Cloth />
      <header className="relative z-20 flex shrink-0 items-center gap-3 px-3 pt-[calc(0.6rem+env(safe-area-inset-top))] pb-2 sm:px-6">
        {step !== "setup" ? <button type="button" onClick={() => { setStep("setup"); }} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10" aria-label={t("back")}><Icon name="arrow" className="h-5 w-5 rotate-180" /></button> : <span className="w-3" />}
        <p className="min-w-0 flex-1 truncate font-display text-[1.35rem] leading-tight">{step === "setup" ? t(`${room}.name`) : <><span className="hidden sm:inline">{t(`${room}.name`)}<span className="text-white/60"> · </span></span><span className="sm:text-white/70">{spread.name[lang]}</span></>}</p>
        <span aria-hidden className="hidden items-center gap-2 md:flex">{STEPS.filter((x) => (x !== "cut" || cfg.cut) && (x !== "shuffle" || cfg.shuffle)).map((x) => <span key={x} className={cn("h-1.5 rounded-full transition-all duration-500", x === step ? "w-9 bg-[#F0D9A4]" : STEPS.indexOf(x) < now ? "w-4 bg-[#C9A46A]" : "w-4 bg-white/25")} />)}</span>
        <button type="button" onClick={() => setSound(!sound)} aria-pressed={sound} aria-label={t(sound ? "soundOff" : "soundOn")} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 10v4h3.5L12 18V6L7.500 10z" />{sound ? <path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /> : <path d="M16 10l4 4M20 10l-4 4" />}</svg></button>
        <button type="button" onClick={onClose} aria-label={t("close")} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button>
      </header>
      <div ref={scroll} className={cn("relative z-10 min-h-0 flex-1", long ? "overflow-y-auto overscroll-contain" : "overflow-hidden")}>
        {step === "setup" ? <RoomSetup room={room} spreads={spreads} decks={room === "couture" ? [] : o.decks} deck={deck} setDeck={o.setDeck} v={{ ...s, q }} set={(p) => { const { q: nq, ...rest } = p; if (nq !== undefined) setQuestion(nq); if (Object.keys(rest).length) setS((x) => ({ ...x, ...rest })); }} only22={cfg.majorsOnly} onGo={start} />
          : step === "read" && reading ? <RoomReading room={room} r={reading} spread={spread} drawn={drawn} q={q.trim()} cfg={cfg} back={back} ratio={ratio} contain={contain} app={app} signs={signs} onAgain={() => { setQuestion(""); setStep("setup"); }} onSame={start} />
          : <RoomTable key={`${spread.id}.${full22}`} step={step} setStep={setStep} spread={spread} size={full22} reversed={s.rev ? cfg.reversed || 30 : 0} back={back} ratio={ratio} contain={contain} sound={sound} cut={cfg.cut} drawn={drawn} setDrawn={put} reading={reading} failed={failed} retry={() => void load(drawn)} onRead={() => { track("room.read"); setStep("read"); }} />}
      </div>
    </div>,
    document.body,
  );
}
