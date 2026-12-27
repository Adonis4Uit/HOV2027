"use client";
import { CardName } from "@/components/matrix/CardName";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { ARCANA, placeholderFor, type Lang } from "@/lib/tarot";
import { CardOpen } from "@/components/tarot/CardSigns";
import { ArcanumCard } from "./ArcanumCard";
import { useOracle } from "./OracleProvider";

const SPEED = 34; // px per second
const N = ARCANA.length;

/**
 * The 22 arcana drifting under a heading. Pointer over it (or a tap) stops it and lights the card;
 * it can be dragged or stepped with the arrows while stopped; a click (or a second tap) opens the card.
 * Still for reduced motion.
 */
export function ArcanaRibbon({ locale, className, dark, mobileArrows = false }: { locale: string; className?: string; dark?: boolean; mobileArrows?: boolean }) {
  const t = useTranslations("Matrix.ribbon");
  const lang = (["en", "pl", "it"].includes(locale) ? locale : "en") as Lang;
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const x = useRef(0);
  const goal = useRef<number | null>(null);
  const hold = useRef(false); // pointer over the ribbon or a card chosen
  const drag = useRef<{ id: number; start: number; from: number; moved: boolean } | null>(null);
  const dragged = useRef(0); // when the last drag ended: the click that follows it is not a tap
  const ptype = useRef("mouse");
  const idle = useRef<number | undefined>(undefined);
  const [paused, setPaused] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const openRef = useRef<number | null>(null);
  openRef.current = open;
  const step = useRef(132);

  const setX = (v: number) => {
    const el = track.current;
    if (!el) return;
    const W = el.scrollWidth / 2;
    if (W > 0) v = ((v % W) - W) % W;
    x.current = v;
    el.style.transform = `translate3d(${v}px,0,0)`;
  };

  // One loop drives the drift, the glide to a chosen card and the wrap-around.
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const card = track.current?.querySelector("figure");
    if (card) step.current = card.getBoundingClientRect().width + 20;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag.current) {
        if (goal.current !== null) {
          const d = goal.current - x.current;
          if (Math.abs(d) < 0.5) {
            setX(goal.current);
            goal.current = null;
          } else setX(x.current + d * Math.min(1, dt * 9));
        } else if (!hold.current && !reduce) setX(x.current - SPEED * dt);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pause = (v: boolean) => {
    hold.current = v;
    setPaused(v);
  };
  // After a while without touches the ribbon starts drifting again.
  const rest = () => {
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => {
      if (openRef.current !== null) return;
      setSel(null);
      pause(false);
    }, 7000);
  };
  const nudge = (dir: 1 | -1) => {
    pause(true);
    goal.current = (goal.current ?? x.current) - dir * step.current;
    if (sel !== null) setSel((s) => (s === null ? s : (s + dir + 2 * N) % (2 * N)));
    rest();
  };
  const choose = (i: number, touch: boolean) => {
    if (!touch || sel === i) {
      setSel(i);
      setOpen(i % N);
      return;
    }
    setSel(i);
    pause(true);
    // Bring the chosen card toward the middle.
    const el = track.current?.children[i] as HTMLElement | undefined;
    const box = wrap.current?.getBoundingClientRect();
    if (el && box) {
      const r = el.getBoundingClientRect();
      goal.current = x.current - (r.left + r.width / 2 - (box.left + box.width / 2));
    }
    rest();
  };

  const close = useCallback(() => {
    setOpen(null);
    rest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cards = [...ARCANA, ...ARCANA];
  return (
    <div className={cn("relative py-8", className)}>
      <div
        ref={wrap}
        className="group/rib relative touch-pan-y overflow-x-clip select-none"
        onPointerEnter={(e) => e.pointerType === "mouse" && pause(true)}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          setSel(null);
          if (open === null) pause(false);
        }}
        onPointerDown={(e) => {
          ptype.current = e.pointerType;
          drag.current = { id: e.pointerId, start: e.clientX, from: x.current, moved: false };
          goal.current = null;
          pause(true);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = e.clientX - d.start;
          if (!d.moved && Math.abs(dx) > 10) {
            d.moved = true;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }
          if (d.moved) setX(d.from + dx);
        }}
        onPointerUp={() => {
          const d = drag.current;
          drag.current = null;
          if (d?.moved) {
            dragged.current = Date.now();
            rest();
          }
        }}
        // Taps and clicks go through the browser's own click: it forgives a trembling finger.
        onClick={(e) => {
          if (Date.now() - dragged.current < 350) return;
          const fig = (e.target as Element).closest<HTMLElement>("[data-i]");
          const touch = ptype.current !== "mouse";
          if (fig) choose(Number(fig.dataset.i), touch);
          else if (touch) {
            setSel(null);
            pause(false);
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
          rest();
        }}
      >
        <div className={cn("pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r md:w-40", dark ? "from-[#0C0B0D]" : "from-bg")} />
        <div className={cn("pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l md:w-40", dark ? "from-[#0C0B0D]" : "from-bg")} />
        <div ref={track} className="flex w-max items-center gap-5 px-2 pt-9 pb-7 will-change-transform">
          {cards.map((a, i) => {
            const on = sel === i;
            return (
              <figure
                key={i}
                data-i={i}
                aria-hidden={i >= N}
                className={cn(
                  "group/card relative aspect-[2/3] w-24 shrink-0 cursor-pointer transition-all duration-500 ease-[cubic-bezier(.2,.9,.25,1.2)] md:w-28",
                  on ? "z-10 -translate-y-3 scale-[1.18]" : "hover:z-10 hover:-translate-y-2 hover:scale-110",
                  sel !== null && !on && "opacity-50",
                  sel === null && paused && "group-hover/rib:[&:not(:hover)]:opacity-60",
                )}
                style={{ rotate: `${i % 2 ? 3 : -3}deg` }}
              >
                <span className={cn("absolute inset-0 overflow-hidden rounded-[6px] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] ring-1 transition-shadow duration-500", on ? "shadow-[0_24px_60px_-16px_rgba(201,164,106,.7)] ring-2 ring-gold" : "ring-gold/30 group-hover/card:ring-gold")}>
                  <Image src={a.image} alt={i < N ? `${a.numeral} · ${a.full[lang]}` : ""} fill sizes="140px" placeholder={placeholderFor(a.image)} draggable={false} className="pointer-events-none object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent pt-5 pb-1 text-center font-mono text-[9px] text-white/85">{a.numeral}</span>
                </span>
              </figure>
            );
          })}
        </div>
        {/* Arrows: on hover with a mouse; on phones only if switched on in Admin › Sections. */}
        {(["prev", "next"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-label={t(k)}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={() => nudge(k === "next" ? 1 : -1)}
            className={cn(
              "absolute top-1/2 z-20 h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-hairline bg-bg/90 shadow-lg backdrop-blur transition-all duration-300 hover:border-gold md:flex md:opacity-0 md:group-hover/rib:opacity-100",
              mobileArrows ? "flex" : "hidden",
              k === "prev" ? "left-3 md:left-8" : "right-3 md:right-8",
              paused && "md:opacity-100",
            )}
          >
            <Icon name="arrow" className={cn("h-4 w-4", k === "prev" && "rotate-180")} />
          </button>
        ))}
      </div>
      <p className={cn("mt-1 text-center text-[10px] tracking-[0.22em] uppercase transition-colors duration-300", sel !== null ? "text-gold" : dark ? "text-[#EDE6DA]/50" : "text-muted")} aria-live="polite">
        {sel !== null ? (
          <button type="button" onClick={() => setOpen(sel % N)} className="inline-flex animate-[hov-pop_.4s_ease-out] items-center gap-2 tracking-[0.22em] uppercase">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" /> {t("open")} · {ARCANA[sel % N]!.numeral} ↗
          </button>
        ) : (
          <>
            <span className="md:hidden">{t("hintTouch")}</span>
            <span className="hidden md:inline">{t("hint")}</span>
          </>
        )}
      </p>
      <div className={cn("relative mt-4 overflow-hidden", dark ? "text-[#EDE6DA]/70" : "text-muted")}>
        <div className={cn("hov-drift-rev flex w-max border-y py-3", dark ? "border-white/10" : "border-hairline", paused && "[animation-play-state:paused]")}>
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden>
              {ARCANA.map((a) => (
                <span key={a.n} className="flex items-center gap-8 whitespace-nowrap">
                  <span className="font-display text-lg italic"><CardName t={a.full[lang]} /></span>
                  <span className="h-1 w-1 rotate-45 bg-gold" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      {open !== null && typeof document !== "undefined" && createPortal(<CardSheet n={open} lang={lang} onClose={close} onMove={(d) => setOpen((o) => (o === null ? o : (o + d + N) % N))} />, document.body)}
    </div>
  );
}

export function CardSheet({ n, lang, onClose, onMove }: { n: number; lang: Lang; onClose: () => void; onMove: (d: 1 | -1) => void }) {
    const t = useTranslations("Matrix.ribbon");
    const { arcanum } = useOracle();
    const a = arcanum(ARCANA[n]!.n);
    useEffect(() => {
      const k = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
        if (e.key === "ArrowRight") onMove(1);
        if (e.key === "ArrowLeft") onMove(-1);
      };
      window.addEventListener("keydown", k);
      const o = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        window.removeEventListener("keydown", k);
        document.body.style.overflow = o;
      };
    }, [onClose, onMove]);
    return (
      <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={a.full[lang]}>
        <button type="button" aria-label={t("close")} onClick={onClose} className="absolute inset-0 animate-[hov-fade-in_.3s_both] bg-black/60 backdrop-blur-sm" />
        <div key={n} className="relative max-h-[92svh] w-full max-w-4xl animate-[hov-sheet-up_.5s_cubic-bezier(.2,.9,.25,1)_both] overflow-y-auto rounded-t-3xl bg-bg p-6 md:rounded-3xl md:p-10">
          <button type="button" onClick={onClose} aria-label={t("close")} className="absolute top-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-bg hover:border-gold">
            <Icon name="close" className="h-4 w-4" />
          </button>
          <div className="grid gap-8 md:grid-cols-[minmax(0,300px)_1fr] md:items-center">
            <div className="relative mx-auto w-[min(62vw,260px)] md:w-full">
              <ArcanumCard a={a} lang={lang} sizes="300px" priority />
              <CardOpen n={a.n} name={a.full[lang]} mark />
            </div>
            <div>
              <p className="font-mono text-[11px] tracking-[0.3em] text-gold">{a.numeral}</p>
              <h3 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.95]"><CardName t={a.full[lang]} /></h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {a.keywords[lang].map((k) => <span key={k} className="rounded-full border border-hairline px-3 py-1 text-[11px] tracking-[0.12em] uppercase">{k}</span>)}
              </div>
              <p className="mt-6 text-[10px] tracking-[0.24em] text-muted uppercase">{t("style")}</p>
              <p className="mt-2 text-[16px] leading-relaxed">{a.style[lang]}</p>
              <p className="mt-5 text-[10px] tracking-[0.24em] text-muted uppercase">{t("shadow")}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted italic">{a.shadow[lang]}</p>
              <p className="mt-5 text-[10px] tracking-[0.24em] text-muted uppercase">{t("palette")}</p>
              <div className="mt-2 flex gap-2">
                {a.palette.map((c) => <span key={c} title={c} className="h-9 w-9 rounded-full ring-1 ring-hairline" style={{ background: c }} />)}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#calc" onClick={onClose} className="inline-flex h-11 items-center gap-2 bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum"><Icon name="matrix" className="h-4 w-4" /> {t("readMine")}</a>
                <Link href="/tarot" className="inline-flex h-11 items-center gap-2 border border-ink px-6 text-[11px] tracking-[0.22em] uppercase hover:bg-ink hover:text-bg"><Icon name="tarot" className="h-4 w-4" /> {t("tarot")}</Link>
              </div>
            </div>
          </div>
          <div className="mt-8 flex items-center justify-between border-t border-hairline pt-5">
            <button type="button" onClick={() => onMove(-1)} className="inline-flex h-11 items-center gap-2 text-[11px] tracking-[0.2em] uppercase hover:text-gold"><Icon name="arrow" className="h-4 w-4 rotate-180" /> {arcanum(ARCANA[(n - 1 + N) % N]!.n).title[lang]}</button>
            <button type="button" onClick={() => onMove(1)} className="inline-flex h-11 items-center gap-2 text-[11px] tracking-[0.2em] uppercase hover:text-gold">{arcanum(ARCANA[(n + 1) % N]!.n).title[lang]} <Icon name="arrow" className="h-4 w-4" /></button>
          </div>
        </div>
      </div>
    );
  }
