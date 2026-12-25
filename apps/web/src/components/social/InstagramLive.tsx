"use client";
import { useEffect, useRef, useState } from "react";
import { SocialIcon } from "@/components/icons/SocialIcons";
import { useAuth } from "@/components/auth/AuthProvider";
import { ExternalGate } from "@/components/legal/ExternalGate";

/**
 * The latest Instagram posts through Instagram's official post embed (instagram.com/p/<code>/embed):
 * it works for any public post, with no Creator account or token. The posts are the ones added by link
 * in Admin › Social (or synced). Loaded only when asked, with the house progress bar.
 * (Instagram has no official embed for a whole profile: that address answers "link broken".)
 */
export function InstagramLive({ handle, url, embeds, labels }: { handle: string; url: string; embeds: string[]; labels: { title: string; lead: string; load: string; note: string; open: string; empty: string } }) {
  const [on, setOn] = useState(false);
  // The "add a link in Admin" note is for the team only.
  const { profile } = useAuth();
  const staff = !!profile && profile.role !== "customer";
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const loaded = useRef(0);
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
      loaded.current += 1;
      target = Math.max(target, Math.round((loaded.current / Math.max(1, embeds.length)) * 100));
      if (loaded.current >= Math.min(embeds.length, 2)) {
        target = 100;
        setPct(100);
        window.setTimeout(() => setReady(true), 400);
      }
    };
    return () => {
      window.clearInterval(tick);
      window.clearInterval(glide);
      window.clearTimeout(safety);
    };
  }, [on, embeds.length]);
  return (
    <div className="relative overflow-hidden rounded-3xl border border-hairline bg-surface">
      {!on ? (
        <div className="grid items-center gap-6 p-8 md:grid-cols-[1fr_auto] md:p-12">
          <div>
            <p className="flex items-center gap-2 text-[11px] tracking-[0.28em] text-muted uppercase"><SocialIcon network="instagram" className="h-4 w-4" /> {handle}</p>
            <p className="mt-3 font-display text-3xl md:text-4xl">{labels.title}</p>
            <p className="mt-3 max-w-lg text-muted">{labels.lead}</p>
          </div>
          {embeds.length ? <button type="button" onClick={() => setOn(true)} className="inline-flex h-12 items-center gap-3 rounded-full bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-transform hover:scale-[1.03] active:scale-95">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E1306C] opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#E1306C]" /></span>
            {labels.load}
          </button> : (
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-3 rounded-full bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-transform hover:scale-[1.03]">
              <SocialIcon network="instagram" className="h-4 w-4" /> {labels.open}
            </a>
          )}
          {!embeds.length && staff && <p className="text-xs text-muted md:col-span-2">{labels.empty}</p>}
        </div>
      ) : (
        <ExternalGate provider="Instagram (Meta)" className="flex min-h-[420px] items-center justify-center p-8">
        <div className="relative grid min-h-[520px] gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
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
              <span className="text-[11px] tracking-[0.24em] text-muted uppercase">{handle}</span>
            </div>
          )}
          {embeds.slice(0, 6).map((src) => (
            <iframe
              key={src}
              title={`Instagram · ${handle}`}
              src={src}
              loading="lazy"
              onLoad={() => (window as unknown as { __hovIg?: () => void }).__hovIg?.()}
              className="h-[560px] w-full rounded-2xl border-0 bg-white"
            />
          ))}
        </div>
        </ExternalGate>
      )}
      <p className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-8 py-3 text-[11px] text-muted md:px-12">
        <span>{labels.note}</span>
        <a href={url} target="_blank" rel="noopener noreferrer" className="tracking-[0.2em] uppercase hover:text-ink">{labels.open} ↗</a>
      </p>
    </div>
  );
}
