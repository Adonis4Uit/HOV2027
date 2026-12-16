"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";

/**
 * One live preview for the whole dashboard: the real page in an iframe at the real size of a device
 * (so the site's phone/tablet layouts really switch on), scaled to fit the column.
 * Device lists, rotation, zoom, custom size, open in a new tab. Choice remembered per browser.
 */
export type DevKind = "phone" | "tablet" | "desktop";
type Dev = { id: string; name: string; w: number; h: number; kind: DevKind };

export const DEVICES: Dev[] = [
  { id: "se", name: "iPhone SE", w: 375, h: 667, kind: "phone" },
  { id: "ip15", name: "iPhone 15", w: 393, h: 852, kind: "phone" },
  { id: "and", name: "Android (Pixel / Galaxy)", w: 412, h: 915, kind: "phone" },
  { id: "max", name: "iPhone Pro Max", w: 430, h: 932, kind: "phone" },
  { id: "fold", name: "Galaxy Fold (aperto)", w: 673, h: 841, kind: "phone" },
  { id: "mini", name: "iPad mini", w: 744, h: 1133, kind: "tablet" },
  { id: "tab", name: "Galaxy Tab", w: 800, h: 1280, kind: "tablet" },
  { id: "air", name: "iPad Air / Pro 11″", w: 834, h: 1194, kind: "tablet" },
  { id: "pro", name: "iPad Pro 12.9″", w: 1024, h: 1366, kind: "tablet" },
  { id: "lap", name: "Laptop 1280", w: 1280, h: 800, kind: "desktop" },
  { id: "mac", name: "MacBook 1440", w: 1440, h: 900, kind: "desktop" },
  { id: "fhd", name: "Full HD 1920", w: 1920, h: 1080, kind: "desktop" },
];
/** Defaults: a little wider than the classic phone and tablet sizes. */
const DEFAULT: Record<DevKind, string> = { phone: "and", tablet: "air", desktop: "mac" };

const T = {
  it: { phone: "Telefono", tablet: "Tablet", desktop: "Computer", rotate: "Ruota", fit: "Adatta", reload: "Ricarica", open: "Apri", custom: "Su misura", w: "Largo", h: "Alto", scale: "Scala", chrome: "Cornice" },
  en: { phone: "Phone", tablet: "Tablet", desktop: "Desktop", rotate: "Rotate", fit: "Fit", reload: "Reload", open: "Open", custom: "Custom", w: "Width", h: "Height", scale: "Scale", chrome: "Frame" },
  pl: { phone: "Telefon", tablet: "Tablet", desktop: "Komputer", rotate: "Obróć", fit: "Dopasuj", reload: "Odśwież", open: "Otwórz", custom: "Własny", w: "Szer.", h: "Wys.", scale: "Skala", chrome: "Ramka" },
} as const;

const KEY = "hov-admin-preview";
type Saved = { kind: DevKind; ids: Record<DevKind, string>; land: boolean; custom?: { w: number; h: number } | null; chrome: boolean };

function load(def: DevKind): Saved {
  const base: Saved = { kind: def, ids: { ...DEFAULT }, land: false, custom: null, chrome: true };
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (v && typeof v === "object") return { ...base, ...v, kind: v.kind ?? def }; } catch { /* first visit */ }
  return base;
}

export function DevicePreview({
  src, title, locale, initial = "phone", frameRef, onLoad, reloadKey = 0, maxHeight = 760, note, actions, crop,
}: {
  src: string; title: string; locale: string; initial?: DevKind; frameRef?: RefObject<HTMLIFrameElement | null>; onLoad?: () => void;
  /** Change it to reload the page (after "Save"). */ reloadKey?: number;
  maxHeight?: number; note?: ReactNode; actions?: ReactNode;
  /** Show only the top part of the page (px of the device), e.g. the header. */ crop?: number;
}) {
  const t = T[locale as keyof typeof T] ?? T.en;
  const [s, setS] = useState<Saved>(() => ({ kind: initial, ids: { ...DEFAULT }, land: false, custom: null, chrome: true }));
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState(600);
  const [k, setK] = useState(0);
  const [loading, setLoading] = useState(true);
  const host = useRef<HTMLDivElement>(null);
  const own = useRef<HTMLIFrameElement>(null);
  const ref = frameRef ?? own;

  useEffect(() => { setS(load(initial)); setReady(true); }, [initial]);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } }, [s, ready]);
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox(Math.max(260, Math.floor(e!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { setLoading(true); }, [k, reloadKey, s.kind, s.ids, s.land, s.custom]);

  const dev = DEVICES.find((d) => d.id === s.ids[s.kind]) ?? DEVICES.find((d) => d.id === DEFAULT[s.kind])!;
  let w = s.custom?.w ?? dev.w;
  let h = s.custom?.h ?? dev.h;
  if (s.land && !s.custom) [w, h] = [h, w];
  const viewH = crop ? Math.min(crop, h) : h;
  const pad = s.chrome ? (dev.kind === "desktop" ? 10 : dev.kind === "tablet" ? 16 : 12) : 0;
  const top = s.chrome && dev.kind === "desktop" ? 26 : 0;
  const scale = Math.min(1, (box - pad * 2) / w, (maxHeight - pad * 2 - top) / viewH);
  const outerW = Math.round(w * scale + pad * 2);
  const outerH = Math.round(viewH * scale + pad * 2 + top);
  const pick = (kind: DevKind) => setS((x) => ({ ...x, kind, custom: null }));
  const chip = "rounded-full px-3 py-1 text-xs transition";
  const on = "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black";
  const off = "text-black/55 hover:bg-black/5 dark:text-white/55 dark:hover:bg-white/10";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <p className="mr-auto text-[11px] font-medium tracking-[0.12em] text-black/50 uppercase dark:text-white/50">{title}</p>
        {(["phone", "tablet", "desktop"] as DevKind[]).map((x) => (
          <button key={x} type="button" onClick={() => pick(x)} className={cn(chip, s.kind === x && !s.custom ? on : off)}>{t[x]}</button>
        ))}
        <button type="button" onClick={() => setK((x) => x + 1)} className={cn(chip, off)} title={t.reload}>↻</button>
        <a href={src} target="_blank" rel="noreferrer" className={cn(chip, off)} title={t.open}>↗</a>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <select
          value={s.custom ? "custom" : dev.id}
          onChange={(e) => e.target.value === "custom" ? setS((x) => ({ ...x, custom: { w, h } })) : setS((x) => { const d = DEVICES.find((y) => y.id === e.target.value)!; return { ...x, kind: d.kind, ids: { ...x.ids, [d.kind]: d.id }, custom: null }; })}
          className="h-8 rounded-md border border-black/10 bg-transparent px-2 dark:border-white/15"
        >
          {(["phone", "tablet", "desktop"] as DevKind[]).map((g) => (
            <optgroup key={g} label={t[g]}>
              {DEVICES.filter((d) => d.kind === g).map((d) => <option key={d.id} value={d.id}>{d.name} · {d.w}×{d.h}</option>)}
            </optgroup>
          ))}
          <option value="custom">{t.custom}…</option>
        </select>
        {s.custom && (
          <>
            <label className="flex items-center gap-1">{t.w}<NumInput type="number" min={280} max={2560} value={s.custom.w} onChange={(e) => setS((x) => ({ ...x, custom: { w: Math.max(280, +e.target.value || 280), h: x.custom!.h } }))} className="h-8 w-20 rounded-md border border-black/10 bg-transparent px-2 dark:border-white/15" /></label>
            <label className="flex items-center gap-1">{t.h}<NumInput type="number" min={400} max={2000} value={s.custom.h} onChange={(e) => setS((x) => ({ ...x, custom: { w: x.custom!.w, h: Math.max(400, +e.target.value || 400) } }))} className="h-8 w-20 rounded-md border border-black/10 bg-transparent px-2 dark:border-white/15" /></label>
          </>
        )}
        {!s.custom && dev.kind !== "desktop" && <button type="button" onClick={() => setS((x) => ({ ...x, land: !x.land }))} className={cn(chip, "border border-black/10 dark:border-white/15", s.land && on)}>⟳ {t.rotate}</button>}
        <button type="button" onClick={() => setS((x) => ({ ...x, chrome: !x.chrome }))} className={cn(chip, "border border-black/10 dark:border-white/15", s.chrome && "bg-black/5 dark:bg-white/10")}>{t.chrome}</button>
        <span className="ml-auto font-mono text-[11px] text-black/45 dark:text-white/45">{w}×{h} · {t.scale} {Math.round(scale * 100)}%</span>
        {actions}
      </div>
      <div ref={host} className="w-full">
        <div
          className={cn(
            "relative mx-auto overflow-hidden bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)] transition-[width,height] duration-500 ease-out",
            s.chrome ? (dev.kind === "phone" ? "rounded-[34px] bg-[#111]" : dev.kind === "tablet" ? "rounded-[26px] bg-[#111]" : "rounded-xl bg-[#1d1c21]") : "rounded-md",
          )}
          style={{ width: outerW, height: outerH, padding: pad, paddingTop: pad + top }}
        >
          {s.chrome && dev.kind === "desktop" && (
            <div className="absolute inset-x-0 top-0 flex h-[26px] items-center gap-1.5 px-3">
              <i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-3 truncate rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white/60">houseofvenus.pl{src}</span>
            </div>
          )}
          {s.chrome && dev.kind === "phone" && !s.land && <span className="absolute top-[18px] left-1/2 z-10 h-[16px] w-[70px] -translate-x-1/2 rounded-full bg-[#111]" style={{ transform: `translateX(-50%) scale(${Math.max(0.6, scale * 1.4)})` }} />}
          <div className="relative overflow-hidden bg-white" style={{ width: w * scale, height: viewH * scale, borderRadius: s.chrome ? (dev.kind === "phone" ? 24 : dev.kind === "tablet" ? 14 : 4) : 0 }}>
            <div className="origin-top-left" style={{ width: w, height: h, transform: `scale(${scale})` }}>
              <iframe
                key={`${k}-${reloadKey}-${w}x${h}`}
                ref={ref}
                src={src}
                title={title}
                onLoad={() => { setLoading(false); onLoad?.(); }}
                className="h-full w-full border-0 bg-white"
              />
            </div>
            {loading && (
              <div className="absolute inset-0 grid place-items-center bg-white/70 backdrop-blur-[2px] dark:bg-black/40">
                <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#C6A15B] border-t-transparent" />
              </div>
            )}
          </div>
        </div>
      </div>
      {note && <div className="mt-3 text-xs text-black/50 dark:text-white/50">{note}</div>}
    </div>
  );
}
