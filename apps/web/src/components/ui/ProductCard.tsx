import { Price } from "@/components/shop/Price";
import Image from "next/image";
import { useLocale } from "next-intl";
import { NotAway } from "./AwayNote";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { productImage } from "@/lib/media";
import { TrialPhoto, TrialTitle } from "@/components/shop/PieceTrial";
import { QuickLook } from "@/components/shop/QuickLook";
import { Placeholder } from "./Placeholder";

export type ProductCardLabels = {
  forVenus: string; // contains {sign}
  sold: string;
  isNew: string;
  photosSoon: string;
  oneOfOne: string;
  fastShip?: string;
};

/** A boutique piece: photo (or a tonal stand-in), the Venus it is for, and why it resonates on hover. */
export function ProductCard({
  product: p,
  price,
  was,
  signsIn,
  labels,
  priority,
  className,
  mine,
  sign: forSign,
}: {
  product: Product;
  price: string;
  /** Original price, formatted, when the piece is on sale. */
  was?: string;
  signsIn: Record<string, string>;
  labels: ProductCardLabels;
  priority?: boolean;
  className?: string;
  /** The piece is chosen for the visitor's own Venus: gold ring and a personal badge. */
  mine?: { label: string; rank: 1 | 2 } | null;
  /** Show this Venus sign on the badge (the one the piece was chosen for) instead of its first sign. */
  sign?: Product["venus"][number];
}) {
  const locale = useLocale();
  const image = productImage(p);
  const sign = forSign && p.venus.includes(forSign) ? forSign : p.venus[0]!;
  const off = p.onSale && p.was ? Math.round((1 - p.price / p.was) * 100) : 0;
  return (
    <div className={cn("group/q relative", className)}>
    <Link href={`/shop/${p.slug}`} className="group block" data-cursor="view">
      <div className={cn("@container relative overflow-hidden", mine && "ring-1 ring-gold/70 ring-offset-2 ring-offset-bg")} data-reveal="curtain">
        {mine && (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] flex items-center justify-center gap-1.5 bg-gradient-to-t from-black/70 to-transparent pt-8 pb-2.5 text-[11px] tracking-[0.13em] text-[#F3E3BC] uppercase transition-opacity duration-500 group-hover:opacity-0">
            <span className="animate-[hov-twinkle_2.4s_ease-in-out_infinite] text-[#C9A46A]">✦</span> {mine.label}
          </span>
        )}
        {image ? (
          <div className="relative aspect-[3/4] bg-[#0C0B0D]">
            <Image
              src={image}
              alt={p.title}
              fill
              placeholder={typeof image === "string" ? "empty" : "blur"}
              preload={priority}
              sizes="(min-width: 1024px) 25vw, 50vw"
              className={cn(
                "object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.05]",
                p.sold && "grayscale-[60%]",
              )}
            />
            {!p.sold && <TrialPhoto slug={p.slug} className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.05]" />}
          </div>
        ) : (
          <Placeholder tone={p.tone} className="aspect-[3/4]">
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-white/85 transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.04]">
              <Icon name={ZODIAC_ICONS[sign]} className="h-9 w-9 opacity-70" />
              <p className="font-display text-2xl leading-tight italic">{p.title}</p>
              <p className="font-mono text-[11px] tracking-[0.17em] uppercase opacity-60">{labels.photosSoon}</p>
            </div>
          </Placeholder>
        )}
        <span className="absolute top-3 left-3 flex items-center gap-1.5 bg-bg/90 px-2 py-1 font-mono text-[11px] tracking-wider text-ink">
          <Icon name={ZODIAC_ICONS[sign]} className="h-3.5 w-3.5 text-gold" />
          {/* Narrow cards (phone, tablet, small laptop) keep only the glyph, so the badge never runs into the 1 of 1 label. */}
          <span className="sr-only @[18rem]:not-sr-only">{labels.forVenus.replace("{sign}", signsIn[sign] ?? sign)}</span>
        </span>
        {off > 0 && !p.sold ? (
          <span className="hov-sale-tag absolute top-3 right-3 flex flex-col items-end overflow-hidden bg-plum px-2.5 py-1 text-white shadow-lg">
            <span className="font-mono text-[11px] font-semibold tracking-wider">−{off}%</span>
            {p.saleLabel && <span className="max-w-[9rem] truncate text-[10px] tracking-[0.10em] uppercase opacity-85">{p.saleLabel}</span>}
          </span>
        ) : p.upcomingOff && !p.sold && p.saleStartsAt ? (
          <span className="absolute top-3 right-3 border border-white/40 bg-black/45 px-2.5 py-1 font-mono text-[11px] tracking-wider text-white backdrop-blur">
            −{p.upcomingOff}% · {new Date(p.saleStartsAt).toLocaleDateString(locale, { day: "numeric", month: "short" })}
          </span>
        ) : (
          <span className="absolute top-3 right-3 max-w-[calc(100%-5rem)] truncate bg-bg/90 px-2 py-1 font-mono text-[11px] leading-[14px] tracking-wider text-ink uppercase">
            {p.sold ? labels.sold : p.isNew ? labels.isNew : labels.oneOfOne}
          </span>
        )}
        {p.fastShip && !p.sold && labels.fastShip && (
          <NotAway>
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] tracking-[0.09em] text-white uppercase backdrop-blur"><Icon name="bolt" className="h-3.5 w-3.5" />{labels.fastShip}</span>
          </NotAway>
        )}
        {/* Why it resonates: slides up on hover. */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-bg/92 p-4 backdrop-blur-sm transition-transform duration-700 ease-[var(--hov-ease)] group-hover:translate-y-0">
          <p className="font-display text-[15px] leading-snug text-ink italic">{p.note}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-t border-hairline pt-3 lg:gap-x-4">
        {/* Phone: the line of facts takes the whole width, the price stands beside the title. */}
        <p className="col-span-2 truncate text-[11px] tracking-[0.08em] text-muted uppercase lg:col-span-1 lg:tracking-[0.2em]">
          {p.era} · {p.origin} · {p.size}
        </p>
        <h3 className="col-start-1 mt-1 min-w-0 font-display text-lg leading-snug"><TrialTitle slug={p.slug} title={p.title} count /></h3>
        <p className={cn("col-start-2 mt-2 flex flex-col items-end lg:row-span-2 lg:row-start-1 lg:mt-0 font-mono text-xs whitespace-nowrap", p.sold && "text-muted line-through")}>
          <span className={cn(off > 0 && !p.sold && "font-semibold text-plum dark:text-gold")}>{p.priceEur ? <Price pln={p.price} eur={p.priceEur} /> : price}</span>
          {off > 0 && !p.sold && was && <span className="text-[11px] text-muted line-through">{p.was && p.wasEur ? <Price pln={p.was} eur={p.wasEur} /> : was}</span>}
        </p>
      </div>
    </Link>
    <QuickLook p={p} />
    </div>
  );
}
