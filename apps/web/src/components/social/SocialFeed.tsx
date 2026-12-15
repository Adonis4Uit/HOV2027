"use client";
import Image from "next/image";
import { useFormatter } from "next-intl";
import { useMemo, useState } from "react";
import { SocialIcon, SOCIAL_NAMES } from "@/components/icons/SocialIcons";
import { cn } from "@/lib/cn";
import { shortCaption, type SocialPost } from "@/lib/social";

/** The /social wall: filter by network, masonry of still previews, each opens the original post. */
export function SocialFeed({ posts, labels }: { posts: SocialPost[]; labels: { all: string; open: string; pinned: string; video: string; reel: string; carousel: string } }) {
  const fmt = useFormatter();
  const nets = useMemo(() => [...new Set(posts.map((p) => p.network))], [posts]);
  const [net, setNet] = useState<string>("all");
  const shown = net === "all" ? posts : posts.filter((p) => p.network === net);
  return (
    <div>
      {nets.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {["all", ...nets].map((n) => (
            <button key={n} type="button" onClick={() => setNet(n)} aria-pressed={net === n} className={cn("inline-flex h-10 items-center gap-2 rounded-full border px-5 text-[11px] tracking-[0.2em] uppercase transition-colors", net === n ? "border-ink bg-ink text-bg" : "border-hairline hover:border-ink")}>
              {n !== "all" && <SocialIcon network={n as "instagram"} className="h-3.5 w-3.5" />}
              {n === "all" ? labels.all : SOCIAL_NAMES[n as "instagram"]}
              <span className="font-mono text-[10px] opacity-60">{n === "all" ? posts.length : posts.filter((p) => p.network === n).length}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="mt-10 columns-2 gap-3 sm:gap-4 md:columns-3 lg:columns-4">
        {shown.map((p, i) => (
          <li key={p.id} className="mb-3 break-inside-avoid sm:mb-4" style={{ animation: `hov-card .7s ${Math.min(i, 12) * 50}ms both` }}>
            <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={labels.open.replace("{network}", SOCIAL_NAMES[p.network])} className="group block overflow-hidden rounded-2xl border border-hairline bg-surface transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)]">
              <div className={cn("relative overflow-hidden bg-[#0C0B0D]", p.network === "tiktok" || p.kind === "reel" ? "aspect-[9/14]" : "aspect-[4/5]")}>
                {p.image && <Image src={p.image} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" loading={i < 4 ? "eager" : "lazy"} className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
                <span className="absolute top-3 left-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 backdrop-blur"><SocialIcon network={p.network} className="h-4 w-4 text-white" /></span>
                <span className="absolute top-3 right-3 flex gap-1.5">
                  {p.pinned && <span className="rounded-full bg-[#C9A46A] px-2.5 py-1 text-[9px] tracking-[0.16em] text-black uppercase">{labels.pinned}</span>}
                  {(p.kind === "reel" || p.kind === "video" || p.kind === "carousel") && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[9px] tracking-[0.16em] text-black uppercase">{p.kind === "carousel" ? labels.carousel : p.kind === "reel" ? labels.reel : labels.video}</span>}
                </span>
                {(p.kind === "reel" || p.kind === "video") && <span className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white opacity-0 backdrop-blur transition-opacity duration-500 group-hover:opacity-100">▶</span>}
              </div>
              {(p.caption || p.posted_at) && (
                <div className="p-4">
                  <p className="font-mono text-[10px] tracking-[0.16em] text-muted uppercase">{fmt.dateTime(new Date(p.posted_at), { day: "numeric", month: "short", year: "numeric" })}</p>
                  {p.caption && <p className="mt-2 line-clamp-4 text-[13px] leading-relaxed">{shortCaption(p.caption, 180)}</p>}
                </div>
              )}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
