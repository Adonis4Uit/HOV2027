import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { PRODUCT_IMAGES } from "@/lib/media";
import { Placeholder } from "./Placeholder";

export function ProductCard({
  slug,
  title,
  maker,
  era,
  size,
  price,
  match,
  tone,
  matchLabel,
  note,
}: {
  slug: string;
  title: string;
  maker: string;
  era: string;
  size: string;
  price: string;
  match: number;
  tone: "ink" | "plum" | "gold" | "celeste";
  matchLabel: string;
  note: string;
}) {
  const image = PRODUCT_IMAGES[slug];
  return (
    <Link href={`/shop/${slug}`} className="group block">
      <div className="relative overflow-hidden">
        {image ? (
          <div className="relative aspect-[3/4] bg-[#0C0B0D]">
            <Image
              src={image}
              alt={title}
              fill
              placeholder="blur"
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.05]"
            />
          </div>
        ) : (
          <Placeholder
            tone={tone}
            className="aspect-[3/4] transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.05]"
          />
        )}
        <span className="absolute top-3 left-3 bg-bg/90 px-2 py-1 font-mono text-[10px] tracking-wider text-ink">
          {match}% {matchLabel}
        </span>
        <span className="absolute top-3 right-3 font-mono text-[10px] tracking-widest text-white/80 uppercase">1/1</span>
        {/* Why it resonates: slides up on hover. */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-bg/92 p-4 backdrop-blur-sm transition-transform duration-700 ease-[var(--hov-ease)] group-hover:translate-y-0">
          <p className="font-display text-[15px] leading-snug text-ink italic">{note}</p>
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4 border-t border-hairline pt-3">
        <div>
          <p className="text-[11px] tracking-[0.2em] text-muted uppercase">
            {era} · {maker} · {size}
          </p>
          <h3 className="mt-1 font-display text-lg leading-snug">{title}</h3>
        </div>
        <p className="font-mono text-xs whitespace-nowrap">{price}</p>
      </div>
    </Link>
  );
}
