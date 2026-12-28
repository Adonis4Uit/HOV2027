import type { CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";

/**
 * One tile of the app's grids (Today › Tools, More): always the same frame, so icons, titles and lines sit at the same
 * height in every tile of a row. Title and line keep two lines each, cut with an ellipsis if longer. `pic`: the picture of
 * the tool behind the words (N98).
 */
export function AppTile({ href, icon, title, text, external, style, className, badge, pic }: { href: string; icon: IconName; title: string; text: string; external?: boolean; style?: CSSProperties; className?: string; /** Small label of the area level (Premium, Venus Point, soon). */ badge?: string; pic?: string }) {
  return (
    <Link
      href={href}
      style={style}
      className={cn("app-tile group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 transition-[border-color,transform] duration-300 hover:border-[color:var(--app-gold)]/55 active:scale-[0.985] sm:p-4", pic && "min-h-[13rem] sm:min-h-[14rem]", className)}
    >
      {pic && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...lightImg(pic, 256)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-85 transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]" />
          <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--app-deep)/.12)_0%,rgb(var(--app-deep)/.35)_40%,rgb(var(--app-deep)/.93)_72%,rgb(var(--app-deep)/.98)_100%)]" />
        </>
      )}
      <span className="relative flex items-start justify-between gap-2">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[color:var(--app-glow)] ring-1 ring-inset", pic ? "bg-[rgb(var(--app-deep)/.62)] ring-[color:var(--app-gold)]/40" : "bg-[color:var(--app-gold)]/12 ring-[color:var(--app-gold)]/25")}>
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
        {(!pic || external) && (
          <span aria-hidden className={cn("mt-1 flex h-6 w-6 items-center justify-center rounded-full transition-colors group-hover:text-[color:var(--app-glow)]", pic ? "bg-[rgb(var(--app-deep)/.55)] text-[color:var(--app-ink)]/80" : "text-[color:var(--app-ink)]/40")}>
            <Icon name={external ? "external" : "arrow"} className="h-3.5 w-3.5" />
          </span>
        )}
      </span>
      {badge && <span className={cn("absolute top-3 rounded-full border border-[color:var(--app-gold)]/45 bg-black/40 px-2 py-0.5 text-[11px] tracking-[0.08em] text-[color:var(--app-glow)] uppercase", pic && !external ? "right-3" : "right-10")}>{badge}</span>}
      <span className={cn("relative line-clamp-2 font-display text-[clamp(0.95rem,3.9vw,1.1rem)] leading-[1.15] break-words text-balance", pic ? "mt-auto flex-none pt-3" : "mt-3 min-h-[2.3em]")}>{title}</span>
      <span className={cn("relative mt-1.5 line-clamp-2 min-h-[2.7em] text-[12px] leading-[1.35]", pic ? "text-[color:var(--app-ink)]/78" : "text-[color:var(--app-ink)]/58")}>{text}</span>
    </Link>
  );
}
