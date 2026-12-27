"use client";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CardBack } from "@/components/matrix/CardBack";
import { CardImage } from "@/components/matrix/CardImage";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import type { Spread } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { chance, type Drawn, type Face, FigureLines, layout, type Reading, ROOM_BTN, ROOM_GHOST, rustle, shuffle, type Step, packOf } from "./kit";

const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The cloth: a circle of the sky sewn in gold thread. Decoration only. */
export function Cloth() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(90%_75%_at_50%_42%,#5a1c40_0%,#34122a_42%,#170b14_82%)]" />
      <svg viewBox="-300 -300 600 600" className="absolute top-1/2 left-1/2 h-[min(150vh,1300px)] w-[min(150vh,1300px)] -translate-x-1/2 -translate-y-1/2 animate-[hov-spin_340s_linear_infinite] text-[#C9A46A] opacity-25 motion-reduce:animate-none" fill="none" stroke="currentColor" strokeWidth=".7">
        <circle r="286" /><circle r="278" strokeDasharray="2 5" /><circle r="212" /><circle r="205" strokeDasharray="1 7" /><circle r="118" strokeDasharray="10 5" />
        {Array.from({ length: 12 }, (_, i) => <g key={i} transform={`rotate(${i * 30})`}><path d="M0-278V-212M0-205 L10-118M0-205 L-10-118" /><path d="M0-250 l3.4 6.6 6.6 3.4-6.6 3.4L0-230l-3.4-6.6-6.6-3.4 6.6-3.4z" transform="rotate(15 0 0)" fill="currentColor" stroke="none" /></g>)}
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_46%,rgba(255,214,150,.16),transparent_70%)]" />
    </div>
  );
}

/** Stir the cards with your hand: they move away from the finger and spin. Sometimes one jumps out by itself (`onJump`). */
export function Wash({ back, ratio, sound, onDone, onJump, tell, hand, title, text }: { /** Live table: where my hand passes (0–1), and the hand of the other person moving my cards. */ tell?: (x: number, y: number) => void; hand?: React.RefObject<((x: number, y: number) => void) | null>; title?: string; text?: string; back?: string | null; ratio: number; sound: boolean; onDone: () => void; onJump?: () => void }) {
  const t = useTranslations("TarotRoom"), box = useRef<HTMLDivElement>(null), els = useRef<(HTMLSpanElement | null)[]>([]), [moved, setMoved] = useState(0), N = 26, jump = useRef(onJump);
  const say = useRef(tell); useEffect(() => { jump.current = onJump; say.current = tell; }, [onJump, tell]);
  useEffect(() => {
    const el = box.current!; let W = el.clientWidth, H = el.clientHeight, raf = 0, last = 0;
    const still = calm(), cw = Math.min(110, W / 4.4), ch = cw / ratio;
    const c = Array.from({ length: N }, (_, i) => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.5, y: H / 2 + (Math.random() - 0.5) * H * 0.4, r: Math.random() * 360, vx: 0, vy: 0, vr: 0, i }));
    els.current.forEach((e) => { if (e) { e.style.width = `${cw}px`; e.style.height = `${ch}px`; } });
    const put = () => c.forEach((k) => { const e = els.current[k.i]; if (e) e.style.transform = `translate3d(${(k.x - cw / 2).toFixed(1)}px,${(k.y - ch / 2).toFixed(1)}px,0) rotate(${k.r.toFixed(1)}deg)`; });
    const push = (px: number, py: number, dx: number, dy: number) => { const R = Math.max(120, W * 0.16); for (const k of c) { const ax = k.x - px, ay = k.y - py, d = Math.hypot(ax, ay); if (d < R) { const f = (1 - d / R) * 0.55; k.vx += dx * f + (ax / (d || 1)) * f * 2; k.vy += dy * f + (ay / (d || 1)) * f * 2; k.vr += (dx - dy) * f * 0.22; } } };
    let lx = 0, ly = 0, has = false, travel = 0; const at = 900 + Math.random() * 700;
    const move = (e: PointerEvent) => { const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (has) { const dx = Math.max(-40, Math.min(40, x - lx)), dy = Math.max(-40, Math.min(40, y - ly)); push(x, y, dx, dy); travel += Math.hypot(dx, dy); if (travel - last > 160) { last = travel; rustle(sound); setMoved(Math.min(100, Math.round(travel / 26))); if (travel > at && jump.current) { jump.current(); jump.current = undefined; } } } lx = x; ly = y; has = true; };
    const out = () => { has = false; };
    let hx = -1, hy = -1; if (hand) hand.current = (x, y) => { const px = x * W, py = y * H; if (hx >= 0) push(px, py, Math.max(-40, Math.min(40, px - hx)), Math.max(-40, Math.min(40, py - hy))); hx = px; hy = py; };
    const show = (e: PointerEvent) => { const b = el.getBoundingClientRect(); say.current?.((e.clientX - b.left) / W, (e.clientY - b.top) / H); }; el.addEventListener("pointermove", show);
    const tick = (now: number) => {
      const cx = W / 2, cy = H / 2;
      for (const k of c) {
        const a = now / 2400 + k.i * 1.7; k.vx += Math.cos(a) * 0.05 + (cx - k.x) * 0.0006; k.vy += Math.sin(a * 1.13) * 0.05 + (cy - k.y) * 0.0008;
        k.x += k.vx; k.y += k.vy; k.r += k.vr; k.vx *= 0.94; k.vy *= 0.94; k.vr *= 0.95;
        if (k.x < cw / 3 || k.x > W - cw / 3) { k.vx *= -0.6; k.x = Math.min(W - cw / 3, Math.max(cw / 3, k.x)); }
        if (k.y < ch / 3 || k.y > H - ch / 3) { k.vy *= -0.6; k.y = Math.min(H - ch / 3, Math.max(ch / 3, k.y)); }
      }
      put(); raf = requestAnimationFrame(tick);
    };
    put(); if (!still) raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(() => { W = el.clientWidth; H = el.clientHeight; }); ro.observe(el);
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", out); el.addEventListener("pointerup", out);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); if (hand) hand.current = null; el.removeEventListener("pointermove", show); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", out); el.removeEventListener("pointerup", out); };
  }, [ratio, sound, hand]);
  return (
    <>
      <div ref={box} className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing">
        {Array.from({ length: N }, (_, i) => <span key={i} ref={(e) => { els.current[i] = e; }} className="absolute top-0 left-0 will-change-transform"><CardBack src={back} /></span>)}
      </div>
      <Bar title={title ?? t("shuffle")} text={text ?? (title ? undefined : t("shuffleText"))}>
        {!title && <button type="button" onClick={onDone} className={ROOM_BTN}>{t(moved > 25 ? "enough" : "gather")}</button>}
      </Bar>
    </>
  );
}

/** One deck, three piles: the pile you touch goes on top. */
export function Cut({ back, ratio, sound, onDone }: { back?: string | null; ratio: number; sound: boolean; onDone: (pile: 0 | 1 | 2) => void }) {
  const t = useTranslations("TarotRoom"), [open, setOpen] = useState(false), [pick, setPick] = useState<number | null>(null);
  useEffect(() => { if (pick === null) return; const id = setTimeout(() => onDone(pick as 0 | 1 | 2), calm() ? 200 : 1150); return () => clearTimeout(id); }, [pick, onDone]);
  return (
    <>
      <div className="absolute inset-0 grid place-items-center pb-[26vh] sm:pb-[20vh]">
        <div className="relative w-[clamp(88px,24vw,150px)]" style={{ aspectRatio: ratio }}>
          {[0, 1, 2].map((p) => (
            <button key={p} type="button" aria-label={open ? t("pile", { n: p + 1 }) : t("cutOpen")} tabIndex={!open && p !== 1 ? -1 : 0} disabled={pick !== null}
              onClick={() => { rustle(sound, 0.16); if (!open) setOpen(true); else setPick(p); }}
              className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:duration-0"
              style={{ zIndex: pick === p ? 5 : p, transform: open && pick === null ? `translate(${(p - 1) * 122}%, ${p === 1 ? 5 : 0}%) rotate(${(p - 1) * 4}deg)` : pick === p ? "translateY(-7%)" : "none" }}>
              {[4, 3, 2, 1, 0].map((k) => <span key={k} className="absolute inset-0" style={{ transform: `translate(${k * 1.6}px, ${k * 2.4}px)` }}><CardBack src={back} /></span>)}
            </button>
          ))}
        </div>
      </div>
      <Bar title={t(open ? "cutPick" : "cut")} text={t(open ? "cutPickText" : "cutText")}>{!open && <button type="button" onClick={() => { rustle(sound, 0.16); setOpen(true); }} className={ROOM_BTN}>{t("cutOpen")}</button>}</Bar>
    </>
  );
}

function Bar({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-[linear-gradient(to_top,rgba(16,7,13,.94)_40%,transparent)] px-5 pt-16 pb-[calc(1.4rem+env(safe-area-inset-bottom))] text-center">
      <p className="font-display text-[clamp(1.7rem,5vw,2.4rem)] leading-tight">{title}</p>
      {text && <p className="mx-auto mt-2 max-w-md text-[16.5px] leading-relaxed text-white/80">{text}</p>}
      {children && <div className="pointer-events-auto mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

/** The spread on the cloth: empty places, cards face down, cards turned. */
export function Board({ spread, drawn, from, open, reading, back, ratio, contain, onTurn, active, max, className, ties, faces }: { /** Neighbours that help or quench each other. */ ties?: Reading["ties"]; /** Faces known without a reading (own deck). */ faces?: Face[]; spread: Spread; drawn: Drawn[]; /** Where each card flies from (page coordinates). */ from?: ({ x: number; y: number } | null)[]; open: boolean[]; reading: Reading | null; back?: string | null; ratio: number; contain?: boolean; onTurn?: (i: number) => void; active?: number | null; max?: number; className?: string }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), figures = useFeature("drawnSpreads"), box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => { const el = box.current!, f = () => setSize({ w: el.clientWidth, h: el.clientHeight }); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const L = useMemo(() => (size.w ? layout(spread.pos, size.w, size.h, ratio, max) : null), [spread, size, ratio, max]), rect = () => box.current!.getBoundingClientRect();
  return (
    <div ref={box} className={cn("relative", className)}>
      {L && spread.figure && figures && <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"><FigureLines figure={spread.figure} sx={L.sx} sy={L.sy} ox={L.ox} oy={L.oy} w={2} live /></svg>}
      {L?.spots.map((s, i) => {
        const c = drawn[i], p = spread.pos[i]!, card = reading?.cards[i], up = open[i], known = faces?.find((x) => x.n === c?.n), face = card ?? known, f = from?.[i], b = f && box.current ? rect() : null;
        const fly = b && f ? { ["--fx" as string]: `${(f.x - b.left - s.left - L.cw / 2).toFixed(0)}px`, ["--fy" as string]: `${(f.y - b.top - s.top - L.ch / 2).toFixed(0)}px` } : {};
        return (
          <div key={i} className="absolute" style={{ left: s.left, top: s.top, width: L.cw, height: L.ch, transform: s.r ? `rotate(${s.r}deg)` : undefined, zIndex: active === i ? 6 : s.r ? 3 : 1 }}>
            {!c && <span className="absolute inset-0 grid place-items-center rounded-[9px] border border-dashed border-[#E3C98F]/60 bg-black/15 p-1 text-center text-[#F3E3BF]"><span className={cn("leading-tight", L.cw < 84 ? "font-display text-[17px]" : "text-[14.5px]")} style={{ transform: s.r ? `rotate(${-s.r}deg)` : undefined }}>{L.cw < 84 ? i + 1 : <><span className="block font-display text-[1.4rem]">{i + 1}</span><span className={p.name[lang].split(" ").some((w) => w.length * 7.4 > L.cw - 10) ? "text-[12.5px]" : undefined}>{p.name[lang]}</span></>}</span></span>}
            {c && (
              <button type="button" disabled={!onTurn || (!reading && !up)} onClick={() => onTurn?.(i)} aria-label={up && face ? `${p.name[lang]}: ${face.name}${c.rev ? `, ${t("reversed")}` : ""}` : t("turnOne", { p: p.name[lang] })}
                className={cn("group absolute inset-0 [perspective:1100px]", f && "hov-room-fly", active === i && "rounded-[9px] ring-2 ring-[#F0D9A4] ring-offset-4 ring-offset-transparent")} style={fly}>
                <span className="absolute inset-0 transition-transform duration-[850ms] ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d] motion-reduce:duration-0" style={{ transform: up && face ? "rotateY(180deg)" : "none" }}>
                  <span className="absolute inset-0 [backface-visibility:hidden]"><CardBack src={back} /></span>
                  <span className="absolute inset-0 overflow-hidden rounded-[9px] bg-[#F3EEE6] shadow-[0_18px_40px_-16px_rgba(0,0,0,.8)] [backface-visibility:hidden]" style={{ transform: `rotateY(180deg)${c.rev ? " rotate(180deg)" : ""}` }}>{face && <CardImage src={face.img} alt="" sizes={`${Math.ceil(L.cw)}px`} fit={contain ? "contain" : "cover"} />}</span>
                </span>
              </button>
            )}
          </div>
        );
      })}
      {L && ties?.map(({ a, b, k }) => {
        const p = L.spots[a]!, q = L.spots[b]!, x0 = p.left + L.cw / 2, y0 = p.top + L.ch / 2, x1 = q.left + L.cw / 2, y1 = q.top + L.ch / 2, d = Math.hypot(x1 - x0, y1 - y0); if (d < 8) return null;
        const h = Math.max(9, L.cw * 0.16), ux = (x1 - x0) / d, uy = (y1 - y0) / d, side = Math.abs(ux) > Math.abs(uy), mx = side ? ((x0 < x1 ? p.left + q.left + L.cw : q.left + p.left + L.cw) / 2) : (x0 + x1) / 2, my = side ? (y0 + y1) / 2 : (p.top + q.top + L.ch) / 2;
        return <svg key={`${a}-${b}`} aria-hidden viewBox="-12 -12 24 24" className={cn("pointer-events-none absolute z-[5] overflow-visible", k === "foe" ? "text-[#E9907F]" : "text-[#F6DFA6]")} style={{ left: mx - h, top: my - h, width: h * 2, height: h * 2, rotate: `${(Math.atan2(uy, ux) * 180) / Math.PI}deg` }}>
          {k === "foe" ? <path d="M-10 0h20" stroke="currentColor" strokeWidth="1.8" strokeDasharray="2.6 3" strokeLinecap="round" /> : <><path d="M-11 0h22" stroke="currentColor" strokeWidth={k === "same" ? 3 : 2} strokeLinecap="round" style={{ filter: "drop-shadow(0 0 4px #ffd98a)" }} /><circle r="2.7" fill="currentColor" style={{ filter: "drop-shadow(0 0 5px #ffd98a)" }} /></>}
        </svg>;
      })}
    </div>
  );
}

/** From the shuffle to the last card turned. Every order is decided by real chance, and the cut really cuts. */
export function RoomTable({ step, setStep, spread, size, reversed, back, ratio, contain, sound, cut, drawn, setDrawn, reading, failed, retry, onRead, jump, onJump, onUnder, taken }: { /** Chance, in %, of a card jumping out while shuffling; the cards already off the deck. */ jump: number; taken: number[]; onJump: (d: Drawn) => void; onUnder: (d: Drawn | null) => void;
  step: Step; setStep: (s: Step) => void; spread: Spread; size: 22 | 78; reversed: number; back?: string | null; ratio: number; contain: boolean; sound: boolean; cut: boolean;
  drawn: Drawn[]; setDrawn: (d: Drawn[]) => void; reading: Reading | null; failed: boolean; retry: () => void; onRead: () => void;
}) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), [order, setOrder] = useState<number[]>(() => { if (step !== "draw" || !drawn.length) return []; const was = new Set([...drawn.map((c) => c.n), ...taken]); return shuffle(packOf(size, spread.minors).filter((n) => !was.has(n))); }), [gone, setGone] = useState<number[]>([]), [from, setFrom] = useState<({ x: number; y: number } | null)[]>([]), [open, setOpen] = useState<boolean[]>([]), need = spread.pos.length, next = spread.pos[drawn.length];
  const deal = useCallback((pile: number | null) => {
    const a = packOf(size, spread.minors).filter((n) => !taken.includes(n));
    for (let k = 0; k < 7; k++) for (let i = a.length - 1; i > 0; i--) { const j = chance(i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; }
    const third = Math.floor(a.length / 3); setOrder(pile === null ? a : [...a.slice(pile * third), ...a.slice(0, pile * third)]);
    setGone([]); setFrom([]); setOpen([]); setDrawn([]); onUnder(null); setStep("draw");
  }, [size, spread.minors, taken, setDrawn, setStep, onUnder]);
  const [jumps] = useState(() => chance(100) < jump), leap = () => { const left = packOf(size, spread.minors).filter((n) => !taken.includes(n)); rustle(sound, 0.2, 0.08); onJump({ n: left[chance(left.length)]!, rev: chance(100) < reversed }); };
  const take = (i: number, el: HTMLElement) => {
    if (gone.includes(i) || drawn.length >= need) return;
    const b = el.getBoundingClientRect(); rustle(sound, 0.12);
    setGone([...gone, i]); setFrom([...from, { x: b.left + b.width / 2, y: b.top + b.height / 2 }]);
    const d = [...drawn, { n: order[i]!, rev: chance(100) < reversed }]; setDrawn(d);
    if (d.length === need) { const rest = order.filter((_, k) => k !== i && !gone.includes(k)); if (rest.length) onUnder({ n: rest[rest.length - 1]!, rev: chance(100) < reversed }); }
    if (d.length === need) setTimeout(() => setStep("turn"), calm() ? 100 : 800);
  };
  const turn = (i: number) => { if (open[i] || !reading) return; rustle(sound, 0.14); setOpen(spread.pos.map((_, k) => k === i || !!open[k])); };
  const all = () => { if (!reading) return; spread.pos.forEach((_, i) => setTimeout(() => { rustle(sound, 0.1, 0.03); setOpen((o) => spread.pos.map((__, k) => k === i || !!o[k])); }, calm() ? 0 : i * 260)); };
  const done = need > 0 && open.filter(Boolean).length === need;
  // The fan: on a phone it slides under the finger, on a wide screen it is one long arc.
  const fan = useRef<HTMLDivElement>(null), [fw, setFw] = useState(0);
  useEffect(() => { if (step !== "draw") return; const el = fan.current!, f = () => setFw(el.clientWidth); f(); const ro = new ResizeObserver(f); ro.observe(el); const id = requestAnimationFrame(() => { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; }); return () => { ro.disconnect(); cancelAnimationFrame(id); }; }, [step]);
  const cw = Math.min(104, Math.max(66, fw * 0.17)), stepX = Math.max(fw < 760 ? 27 : 12, order.length > 1 ? (Math.min(fw, 1240) - cw - 48) / (order.length - 1) : 0), W = stepX * (order.length - 1) + cw + 48;

  if (step === "shuffle") return <Wash back={back} ratio={ratio} sound={sound} onJump={jumps ? leap : undefined} onDone={() => { rustle(sound, 0.3, 0.07); if (cut) setStep("cut"); else deal(null); }} />;
  if (step === "cut") return <Cut back={back} ratio={ratio} sound={sound} onDone={deal} />;
  return (
    <div className="absolute inset-0 flex flex-col">
      <Board spread={spread} drawn={drawn} from={from} open={open} reading={reading} back={back} ratio={ratio} contain={contain} ties={done ? reading?.ties : undefined} onTurn={step === "turn" ? turn : undefined} className="mx-3 mt-3 min-h-0 flex-1 sm:mx-8" />
      {step === "draw" ? (
        <div className="shrink-0 pb-[env(safe-area-inset-bottom)]">
          <div className="px-5 pt-3 text-center" aria-live="polite">
            <p className="font-display text-[clamp(1.35rem,4vw,1.9rem)] leading-tight">{next ? t("drawFor", { p: next.name[lang] }) : t("allDrawn")}</p>
            <p className="mt-1 text-[16px] text-white/75">{next ? next.hint[lang] : ""}</p>
          </div>
          <div ref={fan} className="hov-noscrollbar overflow-x-auto overflow-y-hidden overscroll-x-contain">
            <div className="relative mx-auto" style={{ width: W, height: cw / ratio + 54 }}>
              {order.map((_, i) => { const u = order.length > 1 ? (i / (order.length - 1)) * 2 - 1 : 0, off = gone.includes(i); return (
                <button key={i} type="button" disabled={off || !next} aria-label={t("take", { n: i + 1 })} onClick={(e) => take(i, e.currentTarget)}
                  className={cn("hov-room-fan absolute top-6 origin-[50%_180%] transition-[translate,opacity] duration-300", off ? "pointer-events-none opacity-0" : "hover:-translate-y-5 focus-visible:-translate-y-5")}
                  style={{ left: 24 + i * stepX, width: cw, aspectRatio: ratio, rotate: `${(u * 5).toFixed(2)}deg`, marginTop: Math.round(u * u * 22), zIndex: i, animationDelay: `${Math.round(i * 9)}ms` }}><CardBack src={back} /></button>
              ); })}
            </div>
          </div>
          <div className="flex justify-center pb-4"><button type="button" disabled={!next} onClick={() => { const left = order.map((_, i) => i).filter((i) => !gone.includes(i)), el = fan.current!.querySelectorAll("button"), i = left[chance(left.length)]!; take(i, el[i] as HTMLElement); }} className={ROOM_GHOST}>{t("chooseForMe")}</button></div>
        </div>
      ) : (
        <div className="shrink-0 px-5 pt-4 pb-[calc(1.3rem+env(safe-area-inset-bottom))] text-center">
          <p className="font-display text-[clamp(1.5rem,4.6vw,2.1rem)] leading-tight">{t(failed ? "failed" : done ? "allOpen" : "turn")}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {failed ? <button type="button" onClick={retry} className={ROOM_BTN}>{t("retry")}</button> : done ? <button type="button" onClick={onRead} className={ROOM_BTN}>{t("read")}</button> : <button type="button" disabled={!reading} onClick={all} className={ROOM_BTN}>{t(reading ? "turnAll" : "wait")}</button>}
          </div>
        </div>
      )}
    </div>
  );
}
