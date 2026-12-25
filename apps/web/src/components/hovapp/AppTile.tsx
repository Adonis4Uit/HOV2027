import type { CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/**
 * One tile of the app's grids (Today › Tools, More): always the same frame, so icons, titles and lines sit at the same
 * height in every tile of a row. Title and line keep two lines each, cut with an ellipsis if longer.
 */
export function AppTile({ href, icon, title, text, external, style, className, badge }: { href: string; icon: IconName; title: string; text: string; external?: boolean; style?: CSSProperties; className?: string; /** Small label of the area level (Premium, Venus Point, soon). */ badge?: string }) {
  return (
    <Link
      href={href}
      style={style}
      className={cn("app-tile group relative flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 transition-[border-color,transform] duration-300 hover:border-[color:var(--app-gold)]/55 active:scale-[0.985] sm:p-4", className)}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--app-gold)]/12 text-[color:var(--app-glow)] ring-1 ring-[color:var(--app-gold)]/25 ring-inset">
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
        <span aria-hidden className="mt-1 flex h-6 w-6 items-center justify-center rounded-full text-[color:var(--app-ink)]/40 transition-colors group-hover:text-[color:var(--app-glow)]">
          <Icon name={external ? "external" : "arrow"} className="h-3.5 w-3.5" />
        </span>
      </span>
      {badge && <span className="absolute top-3 right-10 rounded-full border border-[color:var(--app-gold)]/45 bg-black/40 px-2 py-0.5 text-[11px] tracking-[0.08em] text-[color:var(--app-glow)] uppercase">{badge}</span>}
      <span className="mt-3 line-clamp-2 min-h-[2.3em] font-display text-[clamp(0.9rem,3.7vw,1.08rem)] leading-[1.15] break-words text-balance">{title}</span>
      <span className="mt-1.5 line-clamp-2 min-h-[2.7em] text-[11.5px] leading-[1.35] text-[color:var(--app-ink)]/58 sm:text-xs">{text}</span>
    </Link>
  );
}
