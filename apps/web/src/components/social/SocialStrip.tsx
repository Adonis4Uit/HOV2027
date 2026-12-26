"use client";
import Image from "next/image";
import { useState } from "react";
import { SocialIcon } from "@/components/icons/SocialIcons";
import type { SocialPost } from "@/lib/social";
import { Viewer, type FeedLabels } from "./SocialFeed";

/**
 * Instagram or TikTok on /social, from the house: the posts added by link in Admin › Social (cover, caption),
 * as a sideways strip of small cards with two lines of caption at the foot. A tap opens the full-screen viewer:
 * Instagram shows the picture saved in the dashboard with the whole text (the official embed breaks on many posts),
 * TikTok plays in its official player.
 */
export function SocialStrip({ network, posts, handle, url, labels, feed }: { network: "instagram" | "tiktok"; posts: SocialPost[]; handle: string; url: string; labels: { title: string; lead: string; open: string }; feed: FeedLabels }) {
  const [open, setOpen] = useState<number | null>(null);
  const tall = network === "tiktok";
  return (
    <div className="overflow-hidden rounded-[2rem] border border-hairline bg-surface/60">
      <div className="flex flex-wrap items-end justify-between gap-4 p-7 pb-2 md:p-10 md:pb-4">
        <div>
          <p className="flex items-center gap-2 text-[11px] tracking-[0.3em] text-muted uppercase"><SocialIcon network={network} className="h-5 w-5" /> {handle}</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] leading-none">{labels.title}</h2>
          <p className="mt-3 max-w-lg text-[15px] text-muted">{labels.lead}</p>
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[11px] tracking-[0.19em] text-bg uppercase transition-colors hover:bg-plum">
          <SocialIcon network={network} className="h-4 w-4" /> {labels.open} ↗
        </a>
      </div>
      <ul className="hov-noscrollbar flex snap-x gap-3 scroll-px-7 overflow-x-auto px-7 pt-4 pb-8 md:scroll-px-10 md:gap-4 md:px-10">
        {posts.map((p, i) => (
          <li key={p.id} className={`${tall ? "w-36 sm:w-44 md:w-52" : "w-44 sm:w-52 md:w-60"} shrink-0 snap-start`} style={{ animation: `hov-card .6s ${Math.min(i, 8) * 60}ms both` }}>
            <button type="button" onClick={() => setOpen(i)} className={`group relative block w-full overflow-hidden rounded-2xl bg-[#0C0B0D] text-left shadow-[0_18px_40px_-24px_rgba(0,0,0,.7)] ${tall ? "aspect-[9/16]" : "aspect-[4/5]"}`}>
              {p.image && <Image src={p.image} alt="" fill sizes="240px" className="object-cover transition-transform duration-[1200ms] ease-[var(--hov-ease)] group-hover:scale-[1.06]" />}
              <span className="absolute top-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"><SocialIcon network={network} className="h-4 w-4" /></span>
              {(tall || p.kind === "reel" || p.kind === "video") && (
                <span className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md transition-transform duration-500 group-hover:scale-110">
                  <svg viewBox="0 0 24 24" className="ml-0.5 h-6 w-6" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
                </span>
              )}
              {(p.title || p.caption) && (
                // Two lines at most, on a veil at the foot of the picture: the whole text is in the viewer.
                <span className="absolute inset-x-0 bottom-0 bg-black/45 px-3 py-2.5 text-white backdrop-blur-[6px]">
                  <span className="line-clamp-2 text-[11px] leading-snug text-white/90">{p.title || p.caption}</span>
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {open !== null && posts[open] && <Viewer posts={posts} index={open} onIndex={setOpen} labels={feed} play={network === "tiktok"} />}
    </div>
  );
}
