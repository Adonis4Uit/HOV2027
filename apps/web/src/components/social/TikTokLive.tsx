"use client";
import { useEffect, useRef, useState } from "react";
import { SocialIcon } from "@/components/icons/SocialIcons";

/**
 * TikTok's official creator widget (embed.js): it shows the profile's latest videos by itself, no API needed.
 * Loaded only when the visitor asks for it, so the page stays light and nothing from TikTok runs before.
 */
export function TikTokLive({ handle, url, labels }: { handle: string; url: string; labels: { title: string; lead: string; load: string; note: string } }) {
  const [on, setOn] = useState(false);
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const user = handle.replace(/^@/, "");
  useEffect(() => {
    if (!on) return;
    // Real steps where we can see them (script loaded, widget frame inserted, frame loaded),
    // a slow glide in between so the bar never stalls.
    let target = 12;
    setPct(4);
    const tick = window.setInterval(() => setPct((p) => (p < target ? p + Math.max(0.4, (target - p) * 0.08) : p)), 80);
    const s = document.createElement("script");
    s.src = "https://www.tiktok.com/embed.js";
    s.async = true;
    s.onload = () => (target = 55);
    box.current?.appendChild(s);
    const glide = window.setInterval(() => (target = Math.min(92, target + 3)), 900);
    const safety = window.setTimeout(() => {
      setPct(100);
      setReady(true);
    }, 15000);
    const mo = new MutationObserver(() => {
      const f = box.current?.querySelector("iframe");
      if (!f) return;
      target = Math.max(target, 75);
      f.addEventListener("load", () => {
        target = 100;
        setPct(100);
        window.setTimeout(() => setReady(true), 450);
      }, { once: true });
      mo.disconnect();
    });
    if (box.current) mo.observe(box.current, { childList: true, subtree: true });
    return () => {
      window.clearInterval(tick);
      window.clearInterval(glide);
      window.clearTimeout(safety);
      mo.disconnect();
    };
  }, [on]);
  return (
    <div className="relative overflow-hidden rounded-3xl border border-hairline bg-surface">
      {!on ? (
        <div className="grid items-center gap-6 p-8 md:grid-cols-[1fr_auto] md:p-12">
          <div>
            <p className="flex items-center gap-2 text-[11px] tracking-[0.28em] text-muted uppercase"><SocialIcon network="tiktok" className="h-4 w-4" /> {handle}</p>
            <p className="mt-3 font-display text-3xl md:text-4xl">{labels.title}</p>
            <p className="mt-3 max-w-lg text-muted">{labels.lead}</p>
          </div>
          <button type="button" onClick={() => setOn(true)} className="inline-flex h-12 items-center gap-3 rounded-full bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-transform hover:scale-[1.03] active:scale-95">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" /></span>
            {labels.load}
          </button>
        </div>
      ) : (
        <div ref={box} className="relative flex min-h-[420px] justify-center p-4">
          {!ready && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-surface/95 backdrop-blur-sm transition-opacity duration-500" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
              <span className="relative flex h-20 w-20 items-center justify-center">
                <span className="absolute inset-0 animate-[hov-spin_3s_linear_infinite] rounded-full border border-dashed border-gold/50" />
                <SocialIcon network="tiktok" className="h-7 w-7 text-gold" />
              </span>
              <span className="font-display text-5xl tabular-nums">{Math.round(pct)}<span className="text-2xl text-gold">%</span></span>
              <span className="relative h-[3px] w-64 max-w-[70vw] overflow-hidden rounded-full bg-hairline">
                <span className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-plum via-gold to-[#F3E3BC] shadow-[0_0_14px_rgba(201,164,106,.8)] transition-[width] duration-200" style={{ width: `${pct}%` }} />
              </span>
              <span className="text-[11px] tracking-[0.24em] text-muted uppercase">{handle}</span>
            </div>
          )}
          <blockquote className="tiktok-embed" cite={url} data-unique-id={user} data-embed-type="creator" style={{ maxWidth: 780, minWidth: 288 }}>
            <section>
              <a target="_blank" rel="noopener noreferrer" href={url}>{handle}</a>
            </section>
          </blockquote>
        </div>
      )}
      <p className="border-t border-hairline px-8 py-3 text-[11px] text-muted md:px-12">{labels.note}</p>
    </div>
  );
}
