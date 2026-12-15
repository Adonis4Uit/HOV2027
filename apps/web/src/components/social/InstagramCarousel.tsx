import Image from "next/image";
import { SocialIcon } from "@/components/icons/SocialIcons";
import type { SocialPost } from "@/lib/social";

/**
 * Instagram on /social, from the house: the posts added by link in Admin › Social (with their cover and
 * caption), as a sideways strip of small cards with the caption over the picture. Opens the post.
 */
export function InstagramCarousel({ posts, handle, url, labels }: { posts: SocialPost[]; handle: string; url: string; labels: { title: string; lead: string; open: string; view: string } }) {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-hairline bg-surface/60">
      <div className="flex flex-wrap items-end justify-between gap-4 p-7 pb-2 md:p-10 md:pb-4">
        <div>
          <p className="flex items-center gap-2 text-[11px] tracking-[0.3em] text-muted uppercase"><SocialIcon network="instagram" className="h-5 w-5" /> {handle}</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] leading-none">{labels.title}</h2>
          <p className="mt-3 max-w-lg text-[15px] text-muted">{labels.lead}</p>
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[10px] tracking-[0.24em] text-bg uppercase transition-colors hover:bg-plum">
          <SocialIcon network="instagram" className="h-4 w-4" /> {labels.open} ↗
        </a>
      </div>
      <ul className="hov-noscrollbar flex snap-x gap-3 overflow-x-auto px-7 pt-4 pb-8 md:gap-4 md:px-10">
        {posts.map((p, i) => (
          <li key={p.id} className="w-44 shrink-0 snap-start sm:w-52 md:w-60" style={{ animation: `hov-card .6s ${Math.min(i, 8) * 60}ms both` }}>
            <a href={p.link || p.url || url} target="_blank" rel="noopener noreferrer" className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[#0C0B0D] shadow-[0_18px_40px_-24px_rgba(0,0,0,.7)]">
              {p.image && <Image src={p.image} alt="" fill sizes="(min-width: 768px) 240px, 208px" className="object-cover transition-transform duration-[1200ms] ease-[var(--hov-ease)] group-hover:scale-[1.06]" />}
              <span className="absolute top-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur"><SocialIcon network="instagram" className="h-4 w-4" /></span>
              {(p.title || p.caption) && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 pt-10 pb-3 text-white">
                  {p.title && <span className="block font-display text-base leading-tight">{p.title}</span>}
                  {p.caption && <span className="mt-1 line-clamp-3 block text-[11px] leading-snug text-white/80">{p.caption}</span>}
                </span>
              )}
              <span className="absolute top-2.5 right-2.5 rounded-full bg-white/85 px-2 py-0.5 text-[9px] tracking-[0.16em] text-black uppercase opacity-0 transition-opacity group-hover:opacity-100">{labels.view} ↗</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
