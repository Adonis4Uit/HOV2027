"use client";
import { useEffect, useRef, useState } from "react";
import { SocialIcon } from "@/components/icons/SocialIcons";

/**
 * TikTok's official creator widget (embed.js): it shows the profile's latest videos by itself, no API needed.
 * Loaded only when the visitor asks for it, so the page stays light and nothing from TikTok runs before.
 */
export function TikTokLive({ handle, url, labels }: { handle: string; url: string; labels: { title: string; lead: string; load: string; note: string } }) {
  const [on, setOn] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const user = handle.replace(/^@/, "");
  useEffect(() => {
    if (!on) return;
    const s = document.createElement("script");
    s.src = "https://www.tiktok.com/embed.js";
    s.async = true;
    box.current?.appendChild(s);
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
        <div ref={box} className="flex min-h-[420px] justify-center p-4">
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
