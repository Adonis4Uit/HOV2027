"use client";
/**
 * The waiting ring of the scanners: a circle that fills with a percentage while the AI reads the photo.
 * The AI gives no real progress, so the ring follows the usual time of an answer (fast at first, slower near the end,
 * never past 96%) and jumps to 100% the moment the answer is here (`done`). Under it, the step being done.
 * `since` = when the request left (ms), so a ring shown late starts from the right point.
 */
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";

const STEPS = {
  en: { garment: ["Sending the photo", "The AI is looking at the piece", "Reading colours and fabric", "Naming cut, era and style", "Writing what it saw"], face: ["Sending the photo", "The AI is looking at your colours", "Reading skin, hair and eyes", "Checking the season", "Writing the notes"], done: "Done", wait: "Almost there: the AI is taking a little longer" },
  it: { garment: ["Invio la foto", "L'IA sta guardando il capo", "Leggo colori e tessuto", "Riconosco taglio, epoca e stile", "Scrivo quello che ha visto"], face: ["Invio la foto", "L'IA sta guardando i tuoi colori", "Leggo pelle, capelli e occhi", "Controllo la stagione", "Scrivo le note"], done: "Fatto", wait: "Ci siamo quasi: l'IA ci mette un po' di più" },
  pl: { garment: ["Wysyłam zdjęcie", "AI ogląda rzecz", "Czytam kolory i tkaninę", "Rozpoznaję krój, epokę i styl", "Zapisuję, co zobaczyło"], face: ["Wysyłam zdjęcie", "AI ogląda Twoje kolory", "Czytam skórę, włosy i oczy", "Sprawdzam typ urody", "Zapisuję notatki"], done: "Gotowe", wait: "Już prawie: AI potrzebuje chwili dłużej" },
};

/** Percentage after `ms`, for an answer that usually takes `expect` ms. */
const curve = (ms: number, expect: number) => Math.min(96, 100 * (1 - Math.exp(-ms / (expect * 0.55))) * 0.97);

export function ScanRing({ done, kind = "garment", expect = 11_000, since, size = 132, tone = "light", className }: { done: boolean; kind?: "garment" | "face"; expect?: number; since?: number; size?: number; tone?: "light" | "dark"; className?: string }) {
  const locale = useLocale();
  const t = STEPS[(locale in STEPS ? locale : "en") as keyof typeof STEPS];
  const t0 = useRef(since ?? Date.now());
  const [p, setP] = useState(() => curve(Date.now() - t0.current, expect));
  useEffect(() => {
    if (done) {
      // The answer is here: run to 100 in a moment.
      let raf = 0;
      const from = p, start = performance.now();
      const step = (now: number) => { const k = Math.min(1, (now - start) / 420); setP(from + (100 - from) * k); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
      return () => cancelAnimationFrame(raf);
    }
    const id = window.setInterval(() => setP(curve(Date.now() - t0.current, expect)), 120);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, expect]);
  const steps = t[kind];
  const label = done ? t.done : p >= 95.5 ? t.wait : steps[Math.min(steps.length - 1, Math.floor((p / 96) * steps.length))]!;
  const small = size < 80;
  const r = 44, c = 2 * Math.PI * r;
  const ink = tone === "dark" ? "#F3E3BC" : "#17151A";
  const gid = `hov-ring-${kind}`;
  return (
    <div className={`flex items-center gap-3 ${small ? "flex-row" : "flex-col"} ${className ?? ""}`} role="status" aria-live="polite">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E7C98E" /><stop offset="0.55" stopColor="#C9A46A" /><stop offset="1" stopColor="#9B6BB3" /></linearGradient></defs>
          <circle cx="50" cy="50" r={r} fill="none" stroke={tone === "dark" ? "rgba(255,255,255,.14)" : "rgba(0,0,0,.1)"} strokeWidth="5" />
          <circle cx="50" cy="50" r={r} fill="none" stroke={`url(#${gid})`} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)} style={{ filter: "drop-shadow(0 0 4px rgba(231,201,142,.75))" }} />
        </svg>
        {/* A light dot that keeps turning, so the ring never looks stuck. */}
        {!done && <span className="absolute inset-0 animate-spin [animation-duration:1.6s]" aria-hidden><span className="absolute top-0 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#F3E3BC] shadow-[0_0_8px_2px_rgba(231,201,142,.9)]" /></span>}
        <span className="absolute inset-0 flex items-center justify-center font-mono font-medium tabular-nums" style={{ color: ink, fontSize: Math.max(11, size * 0.2) }}>{Math.round(p)}<span style={{ fontSize: Math.max(8, size * 0.1) }}>%</span></span>
      </div>
      <p className={`min-w-0 leading-snug ${small ? "text-left text-xs" : "max-w-[15rem] text-center text-[11px] tracking-[0.14em] uppercase"}`} style={{ color: ink }}>{label}</p>
    </div>
  );
}
