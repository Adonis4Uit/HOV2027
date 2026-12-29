"use client";
import Image from "next/image";
import { useFormatter } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { NetworkMark, networkName } from "@/components/icons/SocialIcons";
import { cn } from "@/lib/cn";
import { ExternalGate } from "@/components/legal/ExternalGate";
import { igEmbed, postHref, shortCaption, ttEmbed, type SocialMedia, type SocialPost } from "@/lib/social";

export type FeedLabels = { all: string; open: string; pinned: string; video: string; reel: string; carousel: string; close: string; house: string; openLink: string };

const tall = (p: SocialPost) => p.network === "tiktok" || p.kind === "reel" || p.kind === "video";
const isMotion = (p: SocialPost) => p.kind === "reel" || p.kind === "video" || p.kind === "gif" || (p.media ?? []).some((m) => m.type !== "image");

/** The /social wall: filter by source, masonry of previews; a tap opens the post in a viewer (pictures, videos, GIFs). */
export function SocialFeed({ posts, labels }: { posts: SocialPost[]; labels: FeedLabels }) {
  const fmt = useFormatter();
  const nets = useMemo(() => [...new Set(posts.map((p) => p.network))], [posts]);
  const [net, setNet] = useState<string>("all");
  const [open, setOpen] = useState<number | null>(null);
  const shown = net === "all" ? posts : posts.filter((p) => p.network === net);
  return (
    <div>
      {nets.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {["all", ...nets].map((n) => (
            <button key={n} type="button" onClick={() => setNet(n)} aria-pressed={net === n} className={cn("inline-flex h-10 items-center gap-2 rounded-full border px-5 text-[11px] tracking-[0.2em] uppercase transition-colors", net === n ? "border-ink bg-ink text-bg" : "border-hairline hover:border-ink")}>
              {n !== "all" && <NetworkMark network={n as "house"} className="h-3.5 w-3.5" />}
              {n === "all" ? labels.all : n === "house" ? labels.house : networkName(n as "instagram")}
              <span className="font-mono text-[11px] opacity-60">{n === "all" ? posts.length : posts.filter((p) => p.network === n).length}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="mt-10 columns-2 gap-3 sm:gap-4 md:columns-3 lg:columns-4">
        {shown.map((p, i) => (
          <li key={p.id} className="mb-3 break-inside-avoid sm:mb-4" style={{ animation: `hov-card .7s ${Math.min(i, 12) * 50}ms both` }}>
            <button type="button" onClick={() => setOpen(i)} className="group block w-full overflow-hidden rounded-2xl border border-hairline bg-surface text-left transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)] active:scale-[.98]">
              <div className={cn("relative overflow-hidden bg-[#0C0B0D]", tall(p) ? "aspect-[9/14]" : "aspect-[4/5]")}>
                {!p.image && igEmbed(p) && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_30%_110%,#FFD776,#F56040_30%,#C13584_60%,#5851DB)] text-white">
                    <NetworkMark network="instagram" className="h-10 w-10" />
                    <span className="rounded-full bg-black/30 px-4 py-1.5 text-[11px] tracking-[0.16em] uppercase backdrop-blur">{labels.openLink}</span>
                  </span>
                )}
                {p.image && <Image src={p.image} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" loading={i < 4 ? "eager" : "lazy"} unoptimized={p.image.endsWith(".gif")} className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
                <span className="absolute top-3 left-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"><NetworkMark network={p.network} className="h-4 w-4" /></span>
                <span className="absolute top-3 right-3 flex gap-1.5">
                  {p.pinned && <span className="rounded-full bg-[#C9A46A] px-2.5 py-1 text-[11px] tracking-[0.09em] text-black uppercase">{labels.pinned}</span>}
                  {(p.media?.length ?? 0) > 1 && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] tracking-[0.09em] text-black uppercase">{labels.carousel} · {p.media!.length}</span>}
                </span>
                {isMotion(p) && <span className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur transition-transform duration-500 group-hover:scale-110">▶︎</span>}
                {p.title && <p className="absolute inset-x-0 bottom-0 p-4 font-display text-xl leading-tight text-white">{p.title}</p>}
              </div>
              {(p.caption || p.posted_at) && (
                <div className="p-4">
                  <p className="font-mono text-[11px] tracking-[0.13em] text-muted uppercase">{fmt.dateTime(new Date(p.posted_at), { day: "numeric", month: "short", year: "numeric" })}</p>
                  {p.caption && <p className="mt-2 line-clamp-4 text-[13px] leading-relaxed">{shortCaption(p.caption, 180)}</p>}
                </div>
              )}
            </button>
          </li>
        ))}
      </ul>
      {open != null && shown[open] && <Viewer posts={shown} index={open} onIndex={setOpen} labels={labels} />}
    </div>
  );
}

/** Full-screen viewer: swipe or arrows between posts, every picture / video / GIF of the post, link to the original. */
export function Viewer({ posts, index, onIndex, labels, play }: { posts: SocialPost[]; index: number; onIndex: (i: number | null) => void; labels: FeedLabels; play?: boolean }) {
  const p = posts[index]!;
  // Instagram and TikTok posts play in their official player (TikTok always, Instagram when asked or without a cover).
  const embed = ttEmbed(p) ?? (play ? igEmbed(p) : null);
  const media: SocialMedia[] = embed ? [] : p.media?.length ? p.media : p.image ? [{ url: p.image, type: "image" }] : [];
  const [m, setM] = useState(0);
  const href = postHref(p);
  const fmt = useFormatter();
  useEffect(() => setM(0), [index]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onIndex(null);
      if (e.key === "ArrowRight") m < media.length - 1 ? setM(m + 1) : index < posts.length - 1 && onIndex(index + 1);
      if (e.key === "ArrowLeft") m > 0 ? setM(m - 1) : index > 0 && onIndex(index - 1);
    };
    window.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.documentElement.style.overflow = "";
    };
  }, [m, media.length, index, posts.length, onIndex]);
  const cur = media[m];
  return createPortal(
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[120] flex animate-[hov-fade-in_.3s_both] flex-col bg-[#0C0B0D]/96 text-[#EDE6DA] backdrop-blur-md md:flex-row">
      <button type="button" onClick={() => onIndex(null)} aria-label={labels.close} className="absolute top-4 right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-xl hover:bg-white/20">×</button>
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-4 pt-16 md:p-10">
        {!cur && (embed ?? igEmbed(p)) && (
          <ExternalGate provider={p.network === "tiktok" ? "TikTok" : "Instagram (Meta)"} className="flex h-full max-h-[86svh] w-full max-w-[540px] items-center justify-center rounded-xl bg-white/5 p-6 text-[#EDE6DA]">
          <iframe
            key={p.id}
            title={p.network === "tiktok" ? "TikTok" : "Instagram"}
            src={(embed ?? igEmbed(p))!}
            loading="lazy"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            className={cn("h-full max-h-[86svh] w-full animate-[hov-swap-in_.4s_both] rounded-xl border-0", p.network === "tiktok" ? "aspect-[9/16] max-w-[min(420px,calc(86svh*9/16))] bg-black" : "max-w-[540px] bg-white")}
          />
          </ExternalGate>
        )}
        {cur && (
          <div key={`${p.id}-${m}`} className="relative flex h-full w-full animate-[hov-swap-in_.4s_both] items-center justify-center">
            {cur.type === "video" ? (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video src={cur.url} poster={cur.poster} controls autoPlay muted playsInline loop className="max-h-full max-w-full rounded-xl" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cur.url} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
            )}
          </div>
        )}
        {media.length > 1 && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:bottom-6">
            {media.map((_, k) => <button key={k} type="button" onClick={() => setM(k)} aria-label={`${k + 1}`} className={cn("h-1.5 rounded-full transition-all", k === m ? "w-6 bg-[#C9A46A]" : "w-1.5 bg-white/40")} />)}
          </div>
        )}
        <button type="button" aria-label="‹" onClick={() => (m > 0 ? setM(m - 1) : index > 0 && onIndex(index - 1))} className="absolute top-1/2 left-2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl hover:bg-white/20 md:left-6">‹</button>
        <button type="button" aria-label="›" onClick={() => (m < media.length - 1 ? setM(m + 1) : index < posts.length - 1 && onIndex(index + 1))} className="absolute top-1/2 right-2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl hover:bg-white/20 md:right-6">›</button>
      </div>
      <aside className="max-h-[38svh] shrink-0 overflow-y-auto border-t border-white/10 p-6 md:max-h-none md:w-[380px] md:border-t-0 md:border-l md:p-8">
        <p className="flex items-center gap-2 text-[11px] tracking-[0.22em] text-[#C9A46A] uppercase"><NetworkMark network={p.network} className="h-4 w-4" /> {p.network === "house" ? labels.house : networkName(p.network)} · {fmt.dateTime(new Date(p.posted_at), { day: "numeric", month: "long", year: "numeric" })}</p>
        {p.title && <h3 className="mt-4 font-display text-3xl leading-tight">{p.title}</h3>}
        {p.caption && <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-[#EDE6DA]/80">{p.caption}</p>}
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#EDE6DA] px-5 text-[11px] tracking-[0.2em] text-[#0C0B0D] uppercase hover:bg-[#C9A46A]">
            {p.network === "house" ? labels.openLink : labels.open.replace("{network}", networkName(p.network))} ↗
          </a>
        )}
      </aside>
    </div>,
    document.body,
  );
}
