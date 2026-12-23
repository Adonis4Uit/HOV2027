"use client";
/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import type { EnterFx, NavFx } from "@/lib/page-fx";

/**
 * The drawings of the page effects (lists in lib/page-fx.ts, styles in globals.css «Page effects»):
 *  - NavCover: what closes over the old page («in») and opens on the new one («out»). It exists only while it is needed.
 *  - EnterLayer: the light layer some openings lay over the page that comes in; runEnter: the movement of the page itself.
 * No effect is ever a white sheet: the old page stays until the new one is ready.
 */
export type CoverLook = { color?: string; mark?: string; logo?: string };
export type CoverState = "" | "in" | "out";
/** Covers that let the page be seen behind them: the new page may enter as soon as it is there. */
export const SEE_THROUGH = new Set<NavFx>(["orb", "card", "thread", "none"]);

const V = "♀\uFE0E";
const RAYS = Array.from({ length: 18 }, (_, i) => ({ a: `${i * 20 + (i % 3) * 5}deg`, d: `${(i % 6) * 0.07}s`, r: `${26 + ((i * 7) % 5) * 6}vmin`, s: 0.7 + ((i * 5) % 4) * 0.22 }));

export function NavCover({ kind, s, look }: { kind: NavFx; s: CoverState; look?: CoverLook }) {
  if (kind === "none" || !s) return null;
  const mark = look?.logo ? <img src={look.logo} alt="" className="h-20 w-auto max-w-[40vw] object-contain" /> : (look?.mark || V);
  const style = look?.color ? ({ "--cv-c": look.color } as CSSProperties) : undefined;
  return (
    <div aria-hidden className={`hov-cv hov-cv--${kind} ${SEE_THROUGH.has(kind) ? "hov-cv--dim" : ""}`} data-s={s} style={style}>
      {kind === "orb" && <div className="hov-cv__in hov-cv-orb"><i /><i /><b><i /></b><span>{V}</span></div>}
      {kind === "card" && <div className="hov-cv__in hov-cv-card"><div><i /><span>{V}</span></div></div>}
      {kind === "thread" && (
        <svg className="hov-cv__in hov-cv-thread" viewBox="0 0 100 130" fill="none">
          <path pathLength={1} d="M50 74A28 28 0 1 1 50.02 74V118M32 97H68" />
          <g><path d="M-1 0L15 -1.6A1.6 1.6 0 0 1 15 1.6Z" /><animateMotion dur="1.15s" repeatCount="indefinite" rotate="auto" path="M50 74A28 28 0 1 1 50.02 74V118M32 97H68" /></g>
        </svg>
      )}
      {kind === "curtain" && <><span className="hov-cv-velvet hov-cv-velvet--l" /><span className="hov-cv-velvet hov-cv-velvet--r" /><span className="hov-cv-valance" /><span className="hov-cv__mark">{mark}</span></>}
      {kind === "doors" && <><span className="hov-cv-door hov-cv-door--l"><i /></span><span className="hov-cv-door hov-cv-door--r"><i /></span></>}
      {kind === "silk" && <span className="hov-cv-silk" />}
      {kind === "iris" && <><span className="hov-cv-iris" /><span className="hov-cv__mark">{V}</span></>}
      {kind === "stars" && <><span className="hov-cv-night" />{RAYS.map((x, i) => <span key={i} className="hov-cv-ray" style={{ "--a": x.a, "--d": x.d, "--r": x.r, "--k": x.s } as CSSProperties}>✦</span>)}<span className="hov-cv__mark">{V}</span></>}
      {kind === "moon" && <><span className="hov-cv-night" /><span className="hov-cv__in hov-cv-moon"><i /></span></>}
    </div>
  );
}

const LAYERS = new Set<EnterFx>(["light", "iris", "focus", "unroll", "blinds", "stars"]);
/** `n` changes at every page, so the layer plays again. The first one is drawn by the server and plays before any script. */
export function EnterLayer({ kind, n }: { kind: EnterFx; n: number }) {
  if (!LAYERS.has(kind)) return null;
  return (
    <div key={n} aria-hidden className={`hov-en hov-en--${kind}`}>
      {kind === "blinds" && Array.from({ length: 6 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}
      {kind === "stars" && RAYS.map((x, i) => <span key={i} className="hov-cv-ray" style={{ "--a": x.a, "--d": `${(i % 4) * 0.03}s`, "--r": `${46 + ((i * 7) % 5) * 9}vmax`, "--k": x.s } as CSSProperties}>✦</span>)}
      {(kind === "unroll" || kind === "light") && <i />}
    </div>
  );
}

/** Moves the page that has just come in. Never from an empty page: the content is always there from the first frame. */
export function runEnter(kind: EnterFx, back = false, el: HTMLElement | null = Array.from(document.querySelectorAll<HTMLElement>(".hov-page")).pop() ?? null) {
  if (!el?.animate || kind === "none" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const mid = `${Math.round(window.scrollY + window.innerHeight * 0.42)}px`, w = back ? -1 : 1, ease = "cubic-bezier(.2,.75,.2,1)";
  const [from, ms]: [Keyframe, number] =
    kind === "zoom" ? [{ transform: "scale(.94)", transformOrigin: `50% ${mid}`, opacity: 0.6 }, 560]
    : kind === "slide" ? [{ transform: `translate3d(${w * 16}%,0,0)`, opacity: 0.5 }, 520]
    : kind === "turn" ? [{ transform: `perspective(1500px) rotateY(${w * -24}deg)`, transformOrigin: `${back ? 100 : 0}% ${mid}`, opacity: 0.6 }, 680]
    : kind === "rise" ? [{ transform: "translate3d(0,26px,0)", opacity: 0.55 }, 520]
    : [{ transform: "scale(1.015)", transformOrigin: `50% ${mid}` }, 620];
  const to: Keyframe = { transform: kind === "turn" ? "perspective(1500px) rotateY(0deg)" : kind === "slide" || kind === "rise" ? "translate3d(0,0,0)" : "scale(1)", opacity: 1, ...(from.transformOrigin ? { transformOrigin: from.transformOrigin } : {}) };
  el.animate([{ ...from, opacity: from.opacity ?? 1 }, to], { duration: ms, easing: ease });
}
