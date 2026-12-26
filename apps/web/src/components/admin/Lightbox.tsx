"use client";
/* eslint-disable @next/next/no-img-element */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

type Src = string | { src: string };
type Open = (images: Src[], index?: number) => void;

const Ctx = createContext<Open>(() => {});
const toUrl = (s: Src) => (typeof s === "string" ? s : s.src);

/** Opens any image of the dashboard full screen, with zoom, pan and arrows. */
export const useLightbox = () => useContext(Ctx);

export function LightboxProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ list: string[]; i: number } | null>(null);
  const open = useCallback<Open>((images, index = 0) => {
    const list = images.map(toUrl).filter(Boolean);
    if (list.length) setState({ list, i: Math.min(Math.max(index, 0), list.length - 1) });
  }, []);
  return (
    <Ctx.Provider value={open}>
      {children}
      {state && <Viewer list={state.list} start={state.i} onClose={() => setState(null)} />}
    </Ctx.Provider>
  );
}

/** Small round button laid over a thumbnail; opens the viewer without triggering the tile. */
export function ZoomButton({ images, index = 0, className, label = "Zoom" }: { images: Src[]; index?: number; className?: string; label?: string }) {
  const open = useLightbox();
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        open(images, index);
      }}
      onPointerDown={(e) => e.stopPropagation()}
      draggable={false}
      className={cn("flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-[#B08D57] hover:text-black", className)}
    >
      <Icon name="search" className="h-3.5 w-3.5" />
    </button>
  );
}

function Viewer({ list, start, onClose }: { list: string[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const lastTap = useRef(0);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; z: number } | null>(null);
  const url = list[i]!;

  const go = useCallback((d: number) => {
    setI((n) => (n + d + list.length) % list.length);
    setZoom(1);
    setPos({ x: 0, y: 0 });
    setSize(null);
  }, [list.length]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(z * 1.5, 6));
      else if (e.key === "-") setZoom((z) => (z / 1.5 <= 1.05 ? (setPos({ x: 0, y: 0 }), 1) : z / 1.5));
    };
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [go, onClose]);

  const zoomAt = (clientX: number, clientY: number, next: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const cx = clientX - (r.left + r.width / 2);
    const cy = clientY - (r.top + r.height / 2);
    if (next <= 1) {
      setZoom(1);
      setPos({ x: 0, y: 0 });
      return;
    }
    setPos({ x: -cx * (next - 1), y: -cy * (next - 1) });
    setZoom(next);
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] flex flex-col bg-[#09080B]/95 text-white backdrop-blur" role="dialog" aria-modal="true" data-lenis-prevent>
      <div className="flex items-center gap-2 px-4 py-3 text-xs">
        <span className="font-mono text-white/60">{i + 1} / {list.length}</span>
        {size && <span className="font-mono text-white/40">{size.w} × {size.h}px</span>}
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => setZoom((z) => (z / 1.5 <= 1.05 ? (setPos({ x: 0, y: 0 }), 1) : z / 1.5))} className="h-9 w-9 rounded-full hover:bg-white/10" aria-label="−">−</button>
          <span className="w-12 text-center font-mono text-white/60">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(z * 1.5, 6))} className="h-9 w-9 rounded-full hover:bg-white/10" aria-label="+">+</button>
          <a href={url} target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10" aria-label="Original" title="Original">
            <Icon name="external" className="h-4 w-4" />
          </a>
          <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        className={cn("relative flex-1 touch-none overflow-hidden select-none", zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in")}
        onWheel={(e) => {
          const next = Math.min(Math.max(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 1), 6);
          zoomAt(e.clientX, e.clientY, next < 1.05 ? 1 : next, e.currentTarget);
        }}
        onPointerDown={(e) => {
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pts.current.size === 2) {
            const [a, b] = [...pts.current.values()];
            pinch.current = { d: Math.hypot(a!.x - b!.x, a!.y - b!.y), z: zoom };
            drag.current = null;
            touch.current = null;
            return;
          }
          drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y, moved: false };
          if (e.pointerType === "touch") touch.current = { x: e.clientX, y: e.clientY, t: Date.now() };
        }}
        onPointerMove={(e) => {
          if (pts.current.has(e.pointerId)) pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinch.current && pts.current.size === 2) {
            const [a, b] = [...pts.current.values()];
            const z = Math.min(Math.max((pinch.current.z * Math.hypot(a!.x - b!.x, a!.y - b!.y)) / pinch.current.d, 1), 6);
            setZoom(z);
            if (z === 1) setPos({ x: 0, y: 0 });
            return;
          }
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
          if (zoom > 1) setPos({ x: d.px + dx, y: d.py + dy });
        }}
        onPointerCancel={(e) => {
          pts.current.delete(e.pointerId);
          pinch.current = null;
          drag.current = null;
        }}
        onPointerUp={(e) => {
          pts.current.delete(e.pointerId);
          if (pinch.current) {
            if (pts.current.size < 2) pinch.current = null;
            return;
          }
          const d = drag.current;
          drag.current = null;
          const el = e.currentTarget;
          // Swipe left/right to change image when not zoomed.
          if (touch.current && zoom === 1) {
            const dx = e.clientX - touch.current.x;
            const quick = Date.now() - touch.current.t < 600;
            touch.current = null;
            if (quick && Math.abs(dx) > 60 && list.length > 1) return go(dx < 0 ? 1 : -1);
          }
          if (d?.moved) return;
          const now = Date.now();
          const double = e.pointerType === "touch" && now - lastTap.current < 320;
          lastTap.current = now;
          if (e.pointerType === "touch" && !double) return;
          zoomAt(e.clientX, e.clientY, zoom > 1 ? 1 : 2.5, el);
        }}
      >
        <img
          key={url}
          src={url}
          alt=""
          draggable={false}
          onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})` }}
          className={cn("absolute inset-0 m-auto max-h-full max-w-full object-contain", drag.current ? "" : "transition-transform duration-300 ease-out")}
        />
        {list.length > 1 && (
          <>
            <button type="button" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => go(-1)} className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="←">
              <Icon name="arrow" className="h-5 w-5 rotate-180" />
            </button>
            <button type="button" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => go(1)} className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="→">
              <Icon name="arrow" className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {list.length > 1 && (
        <div className="flex justify-center-safe gap-2 overflow-x-auto hov-noscrollbar px-4 py-3">
          {list.map((u, k) => (
            <button key={u + k} type="button" onClick={() => { setI(k); setZoom(1); setPos({ x: 0, y: 0 }); }} className={cn("h-14 w-11 shrink-0 overflow-hidden rounded ring-2 transition", k === i ? "ring-[#C6A15B]" : "opacity-50 ring-transparent hover:opacity-100")}>
              <img src={u} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}
