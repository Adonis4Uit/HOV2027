"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { CardBack } from "@/components/matrix/CardBack";
import { CardImage } from "@/components/matrix/CardImage";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { GROW, GROW_MAX, type Room, type Spread } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { chance, type Drawn, type Face, ROOM_BTN, ROOM_GHOST, rustle, shuffle, packOf } from "./kit";
import { PhotoSpread } from "./PhotoSpread";
import { Board } from "./RoomTable";

/** N88 (26/12): what the reading room can do beyond laying a spread: the deck cleaned (E56), the visitor's own real deck (E36), one more card (E34, E46), the note of the Full Moon (E43). */
const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── the faces of a deck, asked for once ── */
const store = new Map<string, Promise<Face[]>>();
export function useFaces(room: Room, deck: string | undefined, on = true) {
  const lang = pickLang(useLocale()), [f, setF] = useState<Face[]>([]), key = `${room}.${deck}.${lang}`;
  useEffect(() => {
    if (!on) return; let off = false;
    if (!store.has(key)) store.set(key, fetch(`/api/tarot-read?room=${room}&deck=${deck ?? ""}&lang=${lang}`).then((r) => (r.ok ? (r.json() as Promise<Face[]>) : Promise.reject(new Error(String(r.status))))));
    store.get(key)!.then((x) => { if (!off) setF(x); }, () => store.delete(key));
    return () => { off = true; };
  }, [key, on, room, deck, lang]);
  return f;
}

/** The whole deck face up, to point at the card that came out of the real one. */
export function FaceGrid({ faces, used, ratio, contain, onPick }: { faces: Face[]; used: number[]; ratio: number; contain: boolean; onPick: (c: Drawn) => void }) {
  const t = useTranslations("TarotRoom"), [q, setQ] = useState(""), [suit, setSuit] = useState(-1), [rev, setRev] = useState(false), hit = finder(q), full = faces.length > 22;
  const list = faces.filter((f) => (suit < 0 || (suit === 0 ? f.n <= 22 : f.n > 22 && Math.floor((f.n - 23) / 14) === suit - 1)) && (!hit || hit(f.name)));
  const chip = (on: boolean) => cn("min-h-11 shrink-0 rounded-full border px-4 text-[16px] transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]");
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 basis-64"><span className="sr-only">{t("own.find")}</span><Icon name="search" className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-white/60" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("own.find")} className="h-12 w-full rounded-full border border-white/25 bg-black/25 pr-4 pl-11 text-[17px] outline-none placeholder:text-white/50 focus:border-[#C9A46A]" /></label>
        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-[16.5px]"><input type="checkbox" checked={rev} onChange={(e) => setRev(e.target.checked)} className="h-5 w-5 accent-[#C9A46A]" />{t("own.rev")}</label>
      </div>
      {full && <div className="hov-noscrollbar -mx-5 mt-4 flex scroll-px-5 gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">{(["all", "major", "cups", "wands", "pentacles", "swords"] as const).map((k, i) => <button key={k} type="button" aria-pressed={suit === i - 1} onClick={() => setSuit(i - 1)} className={chip(suit === i - 1)}>{t(`own.${k}`)}</button>)}</div>}
      <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(78px,1fr))] gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(98px,1fr))]">
        {list.map((f) => { const off = used.includes(f.n); return (
          <li key={f.n}><button type="button" disabled={off} onClick={() => { onPick({ n: f.n, rev }); setRev(false); setQ(""); }} className="group block w-full text-center disabled:opacity-25">
            <span className={cn("relative block w-full overflow-hidden rounded-[7px] bg-[#F3EEE6] ring-1 ring-white/15 transition duration-300 group-enabled:group-hover:-translate-y-1.5 group-enabled:group-hover:ring-[#F0D9A4]", rev && "rotate-180")} style={{ aspectRatio: ratio }}><CardImage src={f.img} alt="" sizes="110px" fit={contain ? "contain" : "cover"} /></span>
            <span className="mt-2 block text-[14.5px] leading-snug text-white/85">{f.name}</span>
          </button></li>
        ); })}
      </ul>
      {!list.length && <p className="py-14 text-center text-[17px] text-white/75">{t(faces.length ? "own.none" : "wait")}</p>}
    </div>
  );
}

/** E36: the visitor shuffled at home; here she says which cards came out and where they lie. */
export function OwnCards({ photo, room, spread, faces, drawn, taken, setDrawn, ratio, contain, back, onRead }: { /** E37: the spread may be photographed. */ photo: boolean; room: Room; spread: Spread; faces: Face[]; drawn: Drawn[]; taken: number[]; setDrawn: (d: Drawn[]) => void; ratio: number; contain: boolean; back?: string | null; onRead: () => void }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), next = spread.pos[drawn.length], many = spread.pos.length > 5;
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-3 pb-16 sm:px-8">
      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
        <div className="lg:sticky lg:top-3 lg:self-start">
          <Board spread={spread} drawn={drawn} open={spread.pos.map(() => true)} reading={null} faces={faces} back={back} ratio={ratio} contain={contain} max={130} className={cn("w-full", many ? "h-[clamp(230px,56vw,440px)]" : "h-[clamp(150px,38vw,300px)]")} />
        </div>
        <div className="min-w-0">
          {photo && !drawn.length && faces.length > 0 && <><PhotoSpread room={room} spread={spread} faces={faces} taken={taken} onDone={setDrawn} /><p className="mt-9 border-t border-white/15 pt-7 text-[17px] text-[#E3C98F]">{t("photo.or")}</p></>}
          <div className="sticky top-0 z-10 -mx-5 bg-[#1d0d18]/95 px-5 py-4 backdrop-blur sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none" aria-live="polite">
            <p className="font-display text-[clamp(1.5rem,4.4vw,2.2rem)] leading-tight">{next ? t("drawFor", { p: next.name[lang] }) : t("allDrawn")}</p>
            <p className="mt-1 text-[16px] text-white/75">{next ? t("own.pick") : t("own.check")}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {!next && <button type="button" onClick={onRead} className={ROOM_BTN}>{t("read")}</button>}
              {drawn.length > 0 && <button type="button" onClick={() => setDrawn(drawn.slice(0, -1))} className={ROOM_GHOST}>{t("own.undo")}</button>}
            </div>
          </div>
          {next && <div className="mt-4"><FaceGrid faces={faces} used={[...drawn.map((c) => c.n), ...taken]} ratio={ratio} contain={contain} onPick={(c) => setDrawn([...drawn, c])} /></div>}
        </div>
      </div>
    </div>
  );
}

/** One more card: from the fan, or from the visitor's own deck. It covers the reading and closes by itself. */
export function PickOne({ title, text, own, faces: allFaces, size, minors, used, reversed, ratio, contain, back, sound, onPick, onClose }: { title: string; text?: string; own: boolean; faces: Face[]; size: 22 | 78; minors?: boolean; used: number[]; reversed: number; ratio: number; contain: boolean; back?: string | null; sound: boolean; onPick: (c: Drawn) => void; onClose: () => void }) {
  const faces = minors ? allFaces.filter((f) => f.n > 22) : allFaces, t = useTranslations("TarotRoom"), [order] = useState(() => shuffle(packOf(size, minors).filter((n) => !used.includes(n)))), [got, setGot] = useState<number | null>(null), fan = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), [fw, setFw] = useState(0);
  useEffect(() => { box.current?.focus(); const el = fan.current; if (!el) return; const f = () => setFw(el.clientWidth); f(); const ro = new ResizeObserver(f); ro.observe(el); const id = requestAnimationFrame(() => { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; }); return () => { ro.disconnect(); cancelAnimationFrame(id); }; }, []);
  const cw = Math.min(118, Math.max(72, fw * 0.18)), step = Math.max(fw < 760 ? 27 : 12, order.length > 1 ? (Math.min(fw, 1240) - cw - 48) / (order.length - 1) : 0), W = step * (order.length - 1) + cw + 48;
  const take = (i: number) => { if (got !== null) return; rustle(sound, 0.14); setGot(i); setTimeout(() => onPick({ n: order[i]!, rev: chance(100) < reversed }), calm() ? 60 : 520); };
  return (
    <div ref={box} tabIndex={-1} className="absolute inset-0 z-30 flex flex-col overflow-y-auto overscroll-contain bg-[#170b14]/97 outline-none backdrop-blur-sm" role="group" aria-label={title}>
      <div className="mx-auto w-full max-w-[1280px] px-5 pt-8 sm:px-8 sm:pt-14">
        <div className="flex items-start gap-4"><div className="min-w-0 flex-1"><h3 className="max-w-2xl font-display text-[clamp(1.8rem,5vw,3rem)] leading-[1.05] text-balance">{title}</h3>{text && <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-white/80">{text}</p>}</div><button type="button" data-over onClick={onClose} aria-label={t("x.leave")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/25 hover:border-[#C9A46A]"><Icon name="close" className="h-5 w-5" /></button></div>
        {own && <div className="mt-8 pb-16"><FaceGrid faces={faces} used={used} ratio={ratio} contain={contain} onPick={onPick} /></div>}
      </div>
      {!own && <div className="my-auto py-8">
        <div ref={fan} className="hov-noscrollbar overflow-x-auto overflow-y-hidden overscroll-x-contain">
          <div className="relative mx-auto" style={{ width: W, height: cw / ratio + 70 }}>
            {fw > 0 && order.map((_, i) => { const u = order.length > 1 ? (i / (order.length - 1)) * 2 - 1 : 0; return <button key={i} type="button" aria-label={t("take", { n: i + 1 })} onClick={() => take(i)} className={cn("hov-room-fan absolute top-8 origin-[50%_180%] transition-[translate,opacity] duration-500", got === i ? "-translate-y-40 opacity-0" : "hover:-translate-y-5 focus-visible:-translate-y-5")} style={{ left: 24 + i * step, width: cw, aspectRatio: ratio, rotate: `${(u * 5).toFixed(2)}deg`, marginTop: Math.round(u * u * 22), zIndex: i, animationDelay: `${i * 6}ms` }}><CardBack src={back} /></button>; })}
          </div>
        </div>
        <p className="mt-2 text-center"><button type="button" onClick={() => take(chance(order.length))} className={ROOM_GHOST}>{t("chooseForMe")}</button></p>
      </div>}
    </div>
  );
}

/** E56: half a minute before the reading. The hand takes the dust off the cards, then three knocks on the deck. */
export function CleanDeck({ back, ratio, sound, onDone }: { back?: string | null; ratio: number; sound: boolean; onDone: () => void }) {
  const t = useTranslations("TarotRoom"), N = 24, box = useRef<HTMLDivElement>(null), els = useRef<(HTMLSpanElement | null)[]>([]), glow = useRef<HTMLSpanElement>(null), [clean, setClean] = useState<boolean[]>(() => Array(N).fill(false)), [knock, setKnock] = useState(0), all = clean.every(Boolean), [closed, setClosed] = useState(false);
  useEffect(() => { if (!all) return; const id = setTimeout(() => setClosed(true), calm() ? 100 : 700); return () => clearTimeout(id); }, [all]);
  useEffect(() => { if (knock < 3) return; const id = setTimeout(onDone, calm() ? 200 : 1100); return () => clearTimeout(id); }, [knock, onDone]);
  const move = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect(); if (glow.current) { glow.current.style.transform = `translate(${e.clientX - b.left}px,${e.clientY - b.top}px)`; glow.current.style.opacity = "1"; }
    let hit = false; const next = clean.map((c, i) => { if (c) return c; const r = els.current[i]?.getBoundingClientRect(); if (!r) return c; const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); if (d < Math.max(58, r.width * 0.75)) { hit = true; return true; } return c; });
    if (hit) { rustle(sound, 0.16, 0.025); setClean(next); }
  };
  const step = closed ? "knock" : "dust";
  return (
    <div ref={box} onPointerMove={closed ? undefined : move} onPointerDown={closed ? undefined : move} className="absolute inset-0 touch-none overflow-hidden">
      <span ref={glow} aria-hidden className={cn("pointer-events-none absolute top-0 left-0 z-10 -mt-32 -ml-32 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(255,232,180,.5),rgba(255,214,150,.14)_45%,transparent_70%)] opacity-0 transition-opacity", closed && "hidden")} />
      <div className="absolute inset-x-0 top-0 bottom-[34%] grid place-items-center px-4 sm:bottom-[28%]">
        <div className="relative grid w-full max-w-[980px] grid-cols-6 gap-2 sm:grid-cols-8 sm:gap-3.5" style={{ maxWidth: `min(980px, calc(58dvh * ${(ratio * (typeof window !== "undefined" && window.innerWidth < 640 ? 6 / 4 : 8 / 3)).toFixed(2)}))` }}>
          {clean.map((c, i) => <span key={i} ref={(e) => { els.current[i] = e; }} className="relative block transition-all duration-700 motion-reduce:duration-0" style={{ aspectRatio: ratio, ...(closed ? { opacity: 0, transform: "scale(.5)" } : {}) }}><CardBack src={back} /><span aria-hidden className={cn("absolute inset-0 rounded-[9px] bg-[#6d6572]/70 backdrop-grayscale transition-opacity duration-700", c && "opacity-0")} /></span>)}
        </div>
        {closed && <button type="button" onClick={() => { rustle(sound, 0.07, 0.12); setKnock((k) => Math.min(3, k + 1)); }} aria-label={t("clean.knock")} className="absolute w-[clamp(110px,28vw,170px)] active:scale-[.97]" style={{ aspectRatio: ratio }}>
          {[4, 3, 2, 1, 0].map((k) => <span key={k} className="absolute inset-0" style={{ transform: `translate(${k * 1.8}px, ${k * 2.6}px)` }}><CardBack src={back} /></span>)}
          {knock > 0 && <span key={knock} aria-hidden className="absolute top-1/2 left-1/2 -mt-24 -ml-24 h-48 w-48 rounded-full border-2 border-[#F0D9A4] motion-safe:animate-[hov-ring_1s_ease-out_forwards]" />}
        </button>}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-[linear-gradient(to_top,rgba(16,7,13,.94)_40%,transparent)] px-5 pt-16 pb-[calc(1.4rem+env(safe-area-inset-bottom))] text-center" aria-live="polite">
        <p className="font-display text-[clamp(1.7rem,5vw,2.4rem)] leading-tight">{t(`clean.${step}`)}</p>
        <p className="mx-auto mt-2 max-w-md text-[16.5px] leading-relaxed text-white/80">{t(`clean.${step}Text`)}</p>
        {closed && <p aria-hidden className="mt-4 flex justify-center gap-3">{[1, 2, 3].map((k) => <span key={k} className={cn("h-3 w-3 rounded-full border border-[#C9A46A] transition-colors", knock >= k && "bg-[#F0D9A4]")} />)}</p>}
        <button type="button" onClick={onDone} className={cn(ROOM_GHOST, "pointer-events-auto mt-5")}>{t("clean.skip")}</button>
      </div>
    </div>
  );
}

/** E33: the card is on the floor; look at it now, read it with the others. */
export function JumpShow({ card, room, deck, ratio, contain, back, onDone }: { card: Drawn; room: Room; deck?: string; ratio: number; contain: boolean; back?: string | null; onDone: () => void }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), [f, setF] = useState<Face | null>(null), [up, setUp] = useState(false);
  useEffect(() => { let off = false; fetch(`/api/tarot-read?room=${room}&deck=${deck ?? ""}&lang=${lang}&n=${card.n}`).then((r) => r.json() as Promise<Face[]>).then((x) => { if (!off && x[0]) setF(x[0]); }).catch(() => {}); return () => { off = true; }; }, [room, deck, lang, card.n]);
  return (
    <div className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-[#120810]/80 px-5 py-8 backdrop-blur-[3px]" role="status">
      <div className="text-center">
        <button type="button" onClick={() => setUp(true)} disabled={!f || up} aria-label={t("x.jumpTurn")} className="hov-room-jump relative mx-auto block w-[clamp(140px,40vw,210px)] [perspective:1100px]" style={{ aspectRatio: ratio }}>
          <span className="absolute inset-0 transition-transform duration-[850ms] ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d] motion-reduce:duration-0" style={{ transform: up ? "rotateY(180deg)" : "none" }}>
            <span className="absolute inset-0 [backface-visibility:hidden]"><CardBack src={back} /></span>
            <span className="absolute inset-0 overflow-hidden rounded-[9px] bg-[#F3EEE6] [backface-visibility:hidden]" style={{ transform: `rotateY(180deg)${card.rev ? " rotate(180deg)" : ""}` }}>{f && <CardImage src={f.img} alt="" sizes="210px" fit={contain ? "contain" : "cover"} />}</span>
          </span>
        </button>
        <p className="mt-7 font-display text-[clamp(1.7rem,5vw,2.5rem)] leading-tight text-balance">{up && f ? `${f.name}${card.rev ? `, ${t("reversed")}` : ""}` : t("x.jump")}</p>
        <p className="mx-auto mt-2 max-w-md text-[17px] leading-relaxed text-white/85">{t(up ? "x.jumpKept" : "x.jumpText")}</p>
        <button type="button" onClick={up ? onDone : () => (f ? setUp(true) : onDone())} className={cn(ROOM_BTN, "mt-6")}>{t(up ? "x.goOn" : "x.jumpTurn")}</button>
      </div>
    </div>
  );
}

/** E46: which place to open next. */
export function GrowNext({ asks, onAsk }: { asks: string[]; onAsk: (k: string) => void }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), left = Object.keys(GROW).filter((k) => !asks.includes(k)), full = asks.length >= GROW_MAX - 1;
  return (
    <section className="mt-16 rounded-[24px] border border-[#C9A46A]/50 bg-black/25 p-6 sm:p-9">
      <h3 className="font-display text-[clamp(1.7rem,4.4vw,2.5rem)] leading-tight">{t(full ? "x.growFull" : "x.grow")}</h3>
      <p className="mt-2 max-w-xl text-[17px] leading-relaxed text-white/80">{t(full ? "x.growFullText" : "x.growText")}</p>
      {!full && <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{left.map((k) => <li key={k}><button type="button" onClick={() => onAsk(k)} className="group flex min-h-20 w-full items-center gap-4 rounded-[16px] border border-white/20 px-5 py-3.5 text-left transition-colors hover:border-[#C9A46A]"><span className="min-w-0 flex-1"><span className="block font-display text-[1.35rem] leading-tight">{GROW[k]!.name[lang]}</span><span className="mt-0.5 block text-[15.5px] text-white/75">{GROW[k]!.hint[lang]}</span></span><Icon name="arrow" className="h-4 w-4 shrink-0 text-[#C9A46A] transition-transform group-hover:translate-x-1" /></button></li>)}</ul>}
    </section>
  );
}

/** E43: the note of the Full Moon. Written here, torn here or printed and thrown away; nothing is kept. */
export function MoonNote({ card, ratio, contain }: { card: { name: string; img: string; tip: string }; ratio: number; contain: boolean }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), [text, setText] = useState(""), [torn, setTorn] = useState(false), day = useMemo(() => new Date().toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }), [lang]);
  const print = async () => { const { printSheet, escSheet: e } = await import("@/lib/print-sheet"); printSheet(`<div class="note"><p class="k">House of Venus · ${e(day)}</p><h1>${e(t("moon.title"))}</h1><p class="w">${e(text || " ")}</p><p class="c">${e(card.name)}: ${e(card.tip)}</p><p class="f">${e(t("moon.foot"))}</p></div>`, `.note{border:1.5px dashed #8a6a3c;border-radius:14px;padding:12mm;max-width:120mm;margin:12mm auto;text-align:center}h1{font-size:26pt;margin:3mm 0 8mm}.w{font-size:17pt;line-height:1.5;min-height:48mm;white-space:pre-wrap;overflow-wrap:anywhere}.c{margin-top:8mm;font-size:12pt;line-height:1.5}.f{margin-top:6mm;font-size:11pt;color:#555}.k{font-size:11pt;color:#6b5230}`); };
  return (
    <section className="mt-16 grid gap-9 rounded-[24px] bg-[radial-gradient(110%_120%_at_85%_0%,#3d3560,#191428_60%)] p-6 sm:p-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
      <div>
        <h3 className="font-display text-[clamp(1.9rem,4.8vw,3rem)] leading-[1.05] text-balance">{t("moon.title")}</h3>
        <p className="mt-3 max-w-md text-[17px] leading-relaxed text-white/85">{t("moon.text", { c: card.name })}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {torn ? <button type="button" onClick={() => { setTorn(false); setText(""); }} className={ROOM_GHOST}>{t("moon.again")}</button> : <><button type="button" disabled={!text.trim()} onClick={() => setTorn(true)} className={ROOM_BTN}>{t("moon.tear")}</button><button type="button" onClick={() => void print()} className={ROOM_GHOST}><Icon name="journal" className="h-4 w-4" />{t("moon.print")}</button></>}
        </div>
      </div>
      <div className="relative min-h-[270px]" aria-live="polite">
        {torn && <p className="absolute inset-0 grid place-items-center px-6 text-center font-display text-[1.7rem] leading-snug text-balance">{t("moon.done")}</p>}
        {[0, 1].map((k) => <div key={k} aria-hidden={k === 1 || torn} className={cn("bg-[#F5EFE3] text-[#241a20] transition-all duration-[1400ms] ease-in motion-reduce:duration-0", k ? "pointer-events-none absolute inset-0" : "relative min-h-[270px]", torn && (k ? "translate-x-[26%] translate-y-[60%] rotate-[24deg] opacity-0" : "-translate-x-[26%] translate-y-[60%] -rotate-[20deg] opacity-0"))} style={{ clipPath: k ? "polygon(50% 0,100% 0,100% 100%,48% 100%,53% 84%,47% 66%,54% 48%,47% 30%,53% 14%)" : torn ? "polygon(0 0,50% 0,53% 14%,47% 30%,54% 48%,47% 66%,53% 84%,48% 100%,0 100%)" : undefined, visibility: k && !torn ? "hidden" : undefined }}>
          <div className="flex min-h-[270px] flex-col p-6"><p className="text-[15px] text-[#7a5f35]">{day}</p>{k ? <p className="mt-3 flex-1 font-display text-[1.45rem] leading-snug whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</p> : <textarea value={text} disabled={torn} maxLength={280} rows={5} onChange={(e) => setText(e.target.value)} aria-label={t("moon.ph")} placeholder={t("moon.ph")} className="mt-3 w-full flex-1 resize-none bg-transparent font-display text-[1.45rem] leading-snug outline-none placeholder:text-[#241a20]/55" />}
            <p className="mt-3 flex items-center gap-3 border-t border-[#241a20]/15 pt-3 text-[15px] leading-snug"><span className="relative w-8 shrink-0 overflow-hidden rounded-[4px]" style={{ aspectRatio: ratio }}><CardImage src={card.img} alt="" sizes="32px" fit={contain ? "contain" : "cover"} /></span>{card.name}</p></div>
        </div>)}
      </div>
    </section>
  );
}
