"use client";
/**
 * Effects of a dashboard picture («Images 2.0», 22/12): light, contrast, colour, warmth, vignette, turn and mirror, with
 * ready looks. The picture you see is drawn with the same sums used for saving, so what you see is what is saved. «Save as
 * new» uploads a NEW file and never touches the original; «Use it here» puts it in the place the sheet was opened from.
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { uploadImage } from "@/lib/files/upload";

type Loc = "pl" | "en" | "it";
type Fx = { light: number; contrast: number; colour: number; warm: number; fade: number; vignette: number; turn: number; mirror: boolean };
const ZERO: Fx = { light: 0, contrast: 0, colour: 0, warm: 0, fade: 0, vignette: 0, turn: 0, mirror: false };
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  title: l("Efekty", "Effects", "Effetti"),
  lead: l("Oryginał zostaje nietknięty: zapisujesz nowe zdjęcie.", "The original stays as it is: you save a new picture.", "L'originale resta com'è: salvi un'immagine nuova."),
  light: l("Jasność", "Light", "Luce"), contrast: l("Kontrast", "Contrast", "Contrasto"), colour: l("Kolor", "Colour", "Colore"), warm: l("Ciepło", "Warmth", "Calore"), fade: l("Wyblakłe", "Faded", "Sbiadito"), vignette: l("Winieta", "Vignette", "Vignettatura"),
  turn: l("Obróć", "Turn", "Ruota"), mirror: l("Odbij", "Mirror", "Specchia"), reset: l("Wróć do oryginału", "Back to the original", "Torna all'originale"),
  save: l("Zapisz jako nowe", "Save as new", "Salva come nuova"), saving: l("Zapisuję…", "Saving…", "Salvo…"), saved: l("Zapisano w bibliotece.", "Saved in the library.", "Salvata nella libreria."),
  use: l("Użyj tutaj", "Use it here", "Usala qui"), open: l("Otwórz", "Open", "Apri"), compare: l("Przytrzymaj: oryginał", "Hold: original", "Tieni premuto: originale"),
  noRead: l("Tego zdjęcia nie da się edytować: inna strona na to nie pozwala.", "This picture cannot be edited: the other website does not allow it.", "Questa immagine non si può modificare: l'altro sito non lo permette."),
};
const LOOKS: { n: ReturnType<typeof l>; v: Partial<Fx> }[] = [
  { n: l("Atelier", "Atelier", "Atelier"), v: { light: 6, contrast: 10, warm: 14, vignette: 18 } },
  { n: l("Noir", "Noir", "Noir"), v: { colour: -100, contrast: 26, vignette: 34 } },
  { n: l("Księżyc", "Moon", "Luna"), v: { warm: -24, light: 4, colour: -14, contrast: 6 } },
  { n: l("Złota godzina", "Golden hour", "Ora d'oro"), v: { warm: 34, light: 8, colour: 12 } },
  { n: l("Pudrowe", "Powder", "Cipria"), v: { fade: 30, light: 8, colour: -16, warm: 8 } },
  { n: l("Żywe", "Vivid", "Vivace"), v: { colour: 28, contrast: 14 } },
];

/** Draws the picture with its effects on a canvas whose longer side is `max`. */
function paint(cv: HTMLCanvasElement, im: HTMLImageElement, f: Fx, max: number) {
  const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
  const side = f.turn % 2 === 1;
  cv.width = side ? h : w; cv.height = side ? w : h;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.translate(cv.width / 2, cv.height / 2);
  if (f.mirror) c.scale(-1, 1);
  c.rotate((f.turn * Math.PI) / 2);
  c.drawImage(im, -w / 2, -h / 2, w, h);
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (!(f.light || f.contrast || f.colour || f.warm || f.fade || f.vignette)) return;
  const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
  const add = f.light * 1.1, con = 1 + f.contrast / 100, sat = 1 + f.colour / 100, wr = f.warm * 0.55, lift = f.fade * 0.9, squeeze = 1 - f.fade / 260;
  const cx = cv.width / 2, cy = cv.height / 2, vg = f.vignette / 100;
  for (let y = 0, i = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++, i += 4) {
    let r = p[i]!, g = p[i + 1]!, b = p[i + 2]!;
    r = (r - 128) * con + 128 + add + wr; g = (g - 128) * con + 128 + add + wr * 0.25; b = (b - 128) * con + 128 + add - wr;
    const m = 0.299 * r + 0.587 * g + 0.114 * b;
    r = m + (r - m) * sat; g = m + (g - m) * sat; b = m + (b - m) * sat;
    if (f.fade) { r = r * squeeze + lift * 0.55; g = g * squeeze + lift * 0.5; b = b * squeeze + lift * 0.52; }
    if (vg) { const q = Math.max(0, Math.hypot((x - cx) / cx, (y - cy) / cy) - 0.55); const s = 1 - vg * Math.min(1, q * q * 1.6); r *= s; g *= s; b *= s; }
    p[i] = r; p[i + 1] = g; p[i + 2] = b;
  }
  c.putImageData(d, 0, 0);
}

export function PhotoEffects({ src, onUse }: { src: string; onUse?: (url: string) => void }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const cv = useRef<HTMLCanvasElement>(null);
  const [im, setIm] = useState<HTMLImageElement | null>(null);
  const [bad, setBad] = useState(false);
  const [f, setF] = useState<Fx>(ZERO);
  const [hold, setHold] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [out, setOut] = useState("");
  useEffect(() => {
    let on = true;
    const x = new Image();
    x.crossOrigin = "anonymous";
    x.onload = () => on && setIm(x);
    x.onerror = () => on && setBad(true);
    x.src = src.split("#")[0]! + (/^https?:/.test(src) && !src.includes("?") ? "?fx=1" : ""); // not the copy kept without permission to read it
    return () => { on = false; };
  }, [src]);
  useEffect(() => {
    if (!im || !cv.current) return;
    const id = requestAnimationFrame(() => { try { paint(cv.current!, im, hold ? { ...ZERO, turn: f.turn, mirror: f.mirror } : f, 720); } catch { setBad(true); } });
    return () => cancelAnimationFrame(id);
  }, [im, f, hold]);
  const set = useCallback((p: Partial<Fx>) => { setF((o) => ({ ...o, ...p })); setOut(""); }, []);
  const same = JSON.stringify(f) === JSON.stringify(ZERO);
  const save = async () => {
    if (!im) return;
    setBusy(true); setErr(""); setOut("");
    try {
      const big = document.createElement("canvas");
      paint(big, im, f, 2600);
      const blob = await new Promise<Blob | null>((r) => big.toBlob(r, "image/webp", 0.9));
      if (!blob) throw new Error("webp");
      const ext = blob.type === "image/webp" ? "webp" : "png"; // some browsers cannot write WebP and give a PNG
      const base = (src.split("/").pop() ?? "photo").replace(/[#?].*$/, "").replace(/\.[a-z0-9]+$/i, "").replace(/[^a-z0-9-]+/gi, "-").slice(0, 40) || "photo";
      const file = new File([blob], `${base}-fx.${ext}`, { type: blob.type });
      const up = await uploadImage(`effects/${base}-${crypto.randomUUID().slice(0, 8)}.${ext}`, file);
      if (up.ok) setOut(up.url); else setErr(up.error);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  const pill = "min-h-10 rounded-full border border-black/10 px-4 text-xs dark:border-white/15";
  if (bad) return <p className="rounded-xl bg-black/5 p-3 text-sm dark:bg-white/10">{T.noRead[L]}</p>;
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div>
        <div className="grid min-h-40 place-items-center overflow-hidden rounded-2xl bg-[#0C0B0D]"><canvas ref={cv} className="max-h-[46vh] max-w-full" /></div>
        <button type="button" onPointerDown={() => setHold(true)} onPointerUp={() => setHold(false)} onPointerLeave={() => setHold(false)} onContextMenu={(e) => e.preventDefault()} className={cn(pill, "mt-2 w-full touch-none select-none")}>{T.compare[L]}</button>
      </div>
      <div className="min-w-0">
        <p className="text-xs text-black/55 dark:text-white/55">{T.lead[L]}</p>
        <div className="mt-3 flex flex-wrap gap-2">{LOOKS.map((x) => <button key={x.n.en} type="button" onClick={() => set({ ...ZERO, turn: f.turn, mirror: f.mirror, ...x.v })} className={pill}>{x.n[L]}</button>)}</div>
        <div className="mt-4 space-y-1">
          {(["light", "contrast", "colour", "warm", "fade", "vignette"] as const).map((k) => (
            <label key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-xs">
              <span>{T[k][L]}</span>
              <input type="range" min={k === "fade" || k === "vignette" ? 0 : k === "colour" ? -100 : -60} max={k === "fade" || k === "vignette" ? 100 : 60} value={f[k]} onChange={(e) => set({ [k]: Number(e.target.value) })} className="h-9 w-full accent-[#B08D57]" />
              <span className="text-right font-mono text-[11px]">{f[k]}</span>
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => set({ turn: (f.turn + 1) % 4 })} className={pill}>↻ {T.turn[L]}</button>
          <button type="button" aria-pressed={f.mirror} onClick={() => set({ mirror: !f.mirror })} className={cn(pill, f.mirror && "border-[#B08D57] bg-[#B08D57]/15")}>⇋ {T.mirror[L]}</button>
          <button type="button" disabled={same} onClick={() => { setF(ZERO); setOut(""); }} className={cn(pill, "disabled:opacity-40")}>↺ {T.reset[L]}</button>
        </div>
        <button type="button" disabled={same || busy || !im} onClick={() => void save()} className="mt-4 min-h-11 rounded-full bg-[#B08D57] px-6 text-sm text-black disabled:opacity-40">{busy ? T.saving[L] : T.save[L]}</button>
        {err && <p className="mt-2 text-sm text-red-700 dark:text-red-300">{err}</p>}
        {out && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-emerald-700 dark:text-emerald-300">✓ {T.saved[L]}</span>
            {onUse && <button type="button" onClick={() => onUse(out)} className={cn(pill, "border-[#B08D57] font-medium")}>{T.use[L]}</button>}
            <a href={out} target="_blank" rel="noreferrer" className={cn(pill, "inline-flex items-center")}>{T.open[L]} ↗</a>
          </div>
        )}
      </div>
    </div>
  );
}
export const EFFECTS_TITLE = T.title;
