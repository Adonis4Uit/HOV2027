"use client";
import { useEffect, useState } from "react";
import { SocialIcon } from "@/components/icons/SocialIcons";

/**
 * Instagram's official profile embed (instagram.com/<user>/embed): the latest posts of the profile,
 * drawn by Instagram itself, no account type or token needed. Loaded only when asked, with the house
 * progress bar; "Open on Instagram" stays as a way out if the frame is blocked by the visitor's browser.
 */
export function InstagramLive({ handle, url, labels }: { handle: string; url: string; labels: { title: string; lead: string; load: string; note: string; open: string } }) {
  const [on, setOn] = useState(false);
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const user = handle.replace(/^@/, "");
  useEffect(() => {
    if (!on) return;
    let target = 30;
    setPct(5);
    const tick = window.setInterval(() => setPct((p) => (p < target ? p + Math.max(0.4, (target - p) * 0.08) : p)), 80);
    const glide = window.setInterval(() => (target = Math.min(92, target + 4)), 700);
    const safety = window.setTimeout(() => {
      setPct(100);
      setReady(true);
    }, 12000);
    (window as unknown as { __hovIg?: () => void }).__hovIg = () => {
      target = 100;
      setPct(100);
      window.setTimeout(() => setReady(true), 400);
    };
    return () => {
      window.clearInterval(tick);
      window.clearInterval(glide);
      window.clearTimeout(safety);
    };
  }, [on]);
  return (
    <div className="relative overflow-hidden rounded-3xl border border-hairline bg-surface">
      {!on ? (
        <div className="grid items-center gap-6 p-8 md:grid-cols-[1fr_auto] md:p-12">
          <div>
            <p className="flex items-center gap-2 text-[11px] tracking-[0.28em] text-muted uppercase"><SocialIcon network="instagram" className="h-4 w-4" /> {handle}</p>
            <p className="mt-3 font-display text-3xl md:text-4xl">{labels.title}</p>
            <p className="mt-3 max-w-lg text-muted">{labels.lead}</p>
          </div>
          <button type="button" onClick={() => setOn(true)} className="inline-flex h-12 items-center gap-3 rounded-full bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-transform hover:scale-[1.03] active:scale-95">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E1306C] opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#E1306C]" /></span>
            {labels.load}
          </button>
        </div>
      ) : (
        <div className="relative flex min-h-[520px] justify-center p-4">
          {!ready && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-surface/95 backdrop-blur-sm" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
              <span className="relative flex h-20 w-20 items-center justify-center">
                <span className="absolute inset-0 animate-[hov-spin_3s_linear_infinite] rounded-full border border-dashed border-gold/50" />
                <SocialIcon network="instagram" className="h-7 w-7 text-gold" />
              </span>
              <span className="font-display text-5xl tabular-nums">{Math.round(pct)}<span className="text-2xl text-gold">%</span></span>
              <span className="relative h-[3px] w-64 max-w-[70vw] overflow-hidden rounded-full bg-hairline">
                <span className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-plum via-gold to-[#F3E3BC] shadow-[0_0_14px_rgba(201,164,106,.8)] transition-[width] duration-200" style={{ width: `${pct}%` }} />
              </span>
              <span className="text-[10px] tracking-[0.3em] text-muted uppercase">{handle}</span>
            </div>
          )}
          <iframe
            title={`Instagram · ${handle}`}
            src={`https://www.instagram.com/${encodeURIComponent(user)}/embed/`}
            loading="lazy"
            onLoad={() => (window as unknown as { __hovIg?: () => void }).__hovIg?.()}
            className="h-[640px] w-full max-w-[560px] rounded-2xl border-0 bg-white"
            allowTransparency
          />
        </div>
      )}
      <p className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-8 py-3 text-[11px] text-muted md:px-12">
        <span>{labels.note}</span>
        <a href={url} target="_blank" rel="noopener noreferrer" className="tracking-[0.2em] uppercase hover:text-ink">{labels.open} ↗</a>
      </p>
    </div>
  );
}
