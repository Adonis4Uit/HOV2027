"use client";
/**
 * Full-screen viewer for the studio's images: pinch / wheel / double-tap zoom, drag to pan, swipe or arrows for the
 * next image, and an optional info panel (the same image sheet everywhere). Light and dark.
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

const T = {
  en: { close: "Close", info: "Info", fit: "Fit", prev: "Previous", next: "Next", dl: "Download" },
  it: { close: "Chiudi", info: "Info", fit: "Adatta", prev: "Precedente", next: "Successiva", dl: "Scarica" },
  pl: { close: "Zamknij", info: "Info", fit: "Dopasuj", prev: "Poprzedni", next: "Następny", dl: "Pobierz" },
};

export type ViewItem = { url: string; key?: string };

export function ZoomViewer<I extends ViewItem>({ items, index, onIndex, onClose, info, infoOpen }: { items: I[]; index: number; onIndex: (i: number) => void; onClose: () => void; info?: (item: I) => React.ReactNode; infoOpen?: boolean }) {
  const locale = useLocale();
  const t = T[(locale in T ? locale : "en") as keyof typeof T];
  const [z, setZ] = useState(1);
  const [p, setP] = useState({ x: 0, y: 0 });
  const [showInfo, setShowInfo] = useState(() => !!infoOpen && typeof window !== "undefined" && window.innerWidth >= 768);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ d: number; z: number; x: number; y: number; px: number; py: number } | null>(null);
  const swipe = useRef<number | null>(null);
  const item = items[index];
  const reset = useCallback(() => { setZ(1); setP({ x: 0, y: 0 }); }, []);
  const go = useCallback((d: number) => { if (!items.length) return; onIndex((index + d + items.length) % items.length); reset(); }, [index, items.length, onIndex, reset]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); if (e.key === "+") setZ((v) => Math.min(8, v * 1.25)); if (e.key === "-") setZ((v) => Math.max(1, v / 1.25)); };
    window.addEventListener("keydown", k);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = o; };
  }, [go, onClose]);

  if (!item) return null;
  const down = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const v = [...pts.current.values()];
    if (v.length === 2) start.current = { d: Math.hypot(v[0]!.x - v[1]!.x, v[0]!.y - v[1]!.y), z, x: p.x, y: p.y, px: 0, py: 0 };
    else { start.current = { d: 0, z, x: p.x, y: p.y, px: e.clientX, py: e.clientY }; swipe.current = z === 1 ? e.clientX : null; }
  };
  const move = (e: React.PointerEvent) => {
    if (!pts.current.has(e.pointerId) || !start.current) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const v = [...pts.current.values()];
    if (v.length === 2 && start.current.d) setZ(Math.min(8, Math.max(1, start.current.z * (Math.hypot(v[0]!.x - v[1]!.x, v[0]!.y - v[1]!.y) / start.current.d))));
    else if (z > 1) setP({ x: start.current.x + e.clientX - start.current.px, y: start.current.y + e.clientY - start.current.py });
  };
  const up = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    if (swipe.current != null && z === 1 && items.length > 1) { const dx = e.clientX - swipe.current; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); }
    swipe.current = null;
    if (z <= 1.02) reset();
  };
  const btn = "flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3 text-xs text-white backdrop-blur hover:bg-white/20";

  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-black/95 text-white" role="dialog" aria-modal>
      <div className="flex items-center gap-2 p-3">
        <span className="text-xs opacity-70">{index + 1} / {items.length} · {Math.round(z * 100)}%</span>
        <span className="ml-auto flex gap-2">
          <button type="button" onClick={() => setZ((v) => Math.max(1, v / 1.5))} className={btn} aria-label="−">−</button>
          <button type="button" onClick={() => setZ((v) => Math.min(8, v * 1.5))} className={btn} aria-label="+">+</button>
          <button type="button" onClick={reset} className={btn}>{t.fit}</button>
          <a href={item.url} download target="_blank" rel="noreferrer" className={btn} aria-label={t.dl}><Icon name="download" size={16} /></a>
          {info && <button type="button" onClick={() => setShowInfo((s) => !s)} className={`${btn} ${showInfo ? "bg-[#B08D57]" : ""}`}>{t.info}</button>}
          <button type="button" onClick={onClose} className={btn} aria-label={t.close}><Icon name="x" size={16} /></button>
        </span>
      </div>
      <div className="relative flex min-h-0 flex-1">
        <div
          className="relative flex min-w-0 flex-1 touch-none items-center justify-center overflow-hidden select-none"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onWheel={(e) => setZ((v) => Math.min(8, Math.max(1, v * (e.deltaY < 0 ? 1.12 : 1 / 1.12))))}
          onDoubleClick={() => (z > 1 ? reset() : setZ(2.5))}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.url} alt="" draggable={false} className="max-h-full max-w-full object-contain transition-transform duration-75" style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${z})` }} />
          {items.length > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label={t.prev} className={`${btn} absolute top-1/2 left-3 -translate-y-1/2`}>‹</button>
              <button type="button" onClick={() => go(1)} aria-label={t.next} className={`${btn} absolute top-1/2 right-3 -translate-y-1/2`}>›</button>
            </>
          )}
        </div>
        {info && showInfo && (
          <aside className="absolute inset-x-0 bottom-0 max-h-[70%] overflow-y-auto rounded-t-2xl bg-white text-[#1c1424] md:static md:max-h-none md:w-[400px] md:rounded-none dark:bg-[#1c1424] dark:text-white">{info(item)}</aside>
        )}
      </div>
      {items.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto p-2" data-lenis-prevent>
          {items.map((x, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <button key={`${x.key ?? x.url}${i}`} type="button" onClick={() => { onIndex(i); reset(); }} className={`h-14 w-14 shrink-0 overflow-hidden rounded-md ${i === index ? "ring-2 ring-[#B08D57]" : "opacity-60"}`}><img src={x.url} alt="" className="h-full w-full object-cover" /></button>
          ))}
        </div>
      )}
    </div>
  );
}
