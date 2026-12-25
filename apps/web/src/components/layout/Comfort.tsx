"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { HandChoice } from "./HandMode";
import { LevelChoice } from "./ReadLevel";

export type Comfort = { size: 0 | 1 | 2 | 3; contrast: boolean; motion: boolean; readable: boolean; links: boolean; spacing: boolean };
const DEF: Comfort = { size: 0, contrast: false, motion: false, readable: false, links: false, spacing: false };
const KEY = "hov.comfort";
type Labels = { open: string; title: string; lead: string; size: string; sizes: string[]; contrast: string; motion: string; readable: string; links: string; spacing: string; reset: string; close: string; note: string };

/** Applies the visitor's reading comfort to <html> (also done before paint by the script in the root layout). */
export function applyComfort(c: Comfort) {
  const h = document.documentElement;
  const set = (k: string, on: boolean, v = "1") => (on ? h.setAttribute(k, v) : h.removeAttribute(k));
  set("data-text", c.size > 0, String(c.size));
  set("data-contrast", c.contrast);
  set("data-calm", c.motion);
  set("data-readable", c.readable);
  set("data-links", c.links);
  set("data-spacing", c.spacing);
}

/** "Reading comfort": text size, contrast, calm motion, a plainer font, underlined links, more spacing. Saved in this browser. */
export function ComfortButton({ labels, className }: { labels: Labels; className?: string }) {
  const [open, setOpen] = useState(false);
  const [c, setC] = useState<Comfort>(DEF);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      setC({ ...DEF, ...JSON.parse(localStorage.getItem(KEY) || "{}") });
    } catch {}
    setReady(true);
  }, []);
  const update = (n: Comfort) => {
    const motionChanged = n.motion !== c.motion;
    setC(n);
    applyComfort(n);
    try {
      localStorage.setItem(KEY, JSON.stringify(n));
    } catch {}
    if (motionChanged) setTimeout(() => location.reload(), 350);
  };
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [open]);
  const active = ready && (c.size > 0 || c.contrast || c.motion || c.readable || c.links || c.spacing);
  const Row = ({ k, label }: { k: "contrast" | "motion" | "readable" | "links" | "spacing"; label: string }) => (
    <label className="flex cursor-pointer items-center justify-between gap-4 border-b border-current/10 py-3.5 text-[16px]">
      <span>{label}</span>
      <input type="checkbox" className="sr-only" checked={c[k]} onChange={(e) => update({ ...c, [k]: e.target.checked })} />
      <span aria-hidden className={cn("relative h-6 w-11 shrink-0 rounded-full transition", c[k] ? "bg-[#7A1E4E]" : "bg-current/20")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", c[k] ? "left-[22px]" : "left-0.5")} />
      </span>
    </label>
  );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("inline-flex items-center gap-2 rounded-full border border-hairline px-3 py-1.5 text-[11px] tracking-[0.13em] text-muted uppercase transition-colors hover:border-gold hover:text-ink", active && "border-gold text-ink", className)}>
        <Icon name="eye" className="h-4 w-4" /> {labels.open}
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" onClick={() => setOpen(false)} role="dialog" aria-modal aria-label={labels.title}>
            <div className="max-h-[92svh] w-full overflow-y-auto rounded-t-3xl bg-bg p-6 text-ink shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-8" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-display text-3xl">{labels.title}</p>
                  <p className="mt-1 text-[15.5px] text-muted">{labels.lead}</p>
                </div>
                <button type="button" onClick={() => setOpen(false)} aria-label={labels.close} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-current/15"><Icon name="close" className="h-4 w-4" /></button>
              </div>
              <div className="mt-6"><LevelChoice /></div>
              <p className="mt-7 text-[16px]">{labels.size}</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {labels.sizes.map((s, i) => (
                  <button key={s} type="button" onClick={() => update({ ...c, size: i as Comfort["size"] })} className={cn("h-12 rounded-xl border font-display", c.size === i ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/15")} style={{ fontSize: `${14 + i * 3}px` }}>
                    {s}
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <Row k="contrast" label={labels.contrast} />
                <Row k="motion" label={labels.motion} />
                <Row k="readable" label={labels.readable} />
                <Row k="links" label={labels.links} />
                <Row k="spacing" label={labels.spacing} />
                <HandChoice />
              </div>
              <p className="mt-4 text-[14.5px] text-muted">{labels.note}</p>
              <button type="button" onClick={() => update(DEF)} className="mt-5 h-11 w-full rounded-full border border-current/20 text-[16px]">{labels.reset}</button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
