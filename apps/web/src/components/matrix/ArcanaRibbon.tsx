import Image from "next/image";
import { ARCANA, placeholderFor, type Lang } from "@/lib/tarot";
import { cn } from "@/lib/cn";

/**
 * A ribbon of the 22 arcana that drifts under a heading: tilted cards on one track, their house
 * names on a thin line beneath, moving the other way. Pauses on hover; still for reduced motion.
 */
export function ArcanaRibbon({ locale, className, dark }: { locale: string; className?: string; dark?: boolean }) {
  const lang = (["en", "pl", "it"].includes(locale) ? locale : "en") as Lang;
  const cards = (
    <div className="flex shrink-0 items-center gap-5 pr-5" aria-hidden>
      {ARCANA.map((a, i) => (
        <figure key={a.n} className="hov-float relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-[6px] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] ring-1 ring-gold/30 md:w-28" style={{ ["--r" as string]: `${i % 2 ? 3 : -3}deg`, animationDelay: `${(i % 5) * 0.7}s` }}>
          <Image src={a.image} alt="" fill sizes="112px" placeholder={placeholderFor(a.image)} className="object-cover" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent pt-4 pb-1 text-center font-mono text-[9px] text-white/80">{a.numeral}</span>
        </figure>
      ))}
    </div>
  );
  const names = (
    <div className="flex shrink-0 items-center gap-8 pr-8" aria-hidden>
      {ARCANA.map((a) => (
        <span key={a.n} className="flex items-center gap-8 whitespace-nowrap">
          <span className="font-display text-lg italic">{a.title[lang]}</span>
          <span className="h-1 w-1 rotate-45 bg-gold" />
        </span>
      ))}
    </div>
  );
  return (
    <div className={cn("group relative overflow-hidden py-8", className)}>
      <div className={cn("pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r md:w-40", dark ? "from-[#0C0B0D]" : "from-bg")} />
      <div className={cn("pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l md:w-40", dark ? "from-[#0C0B0D]" : "from-bg")} />
      <div className="hov-drift flex w-max py-3 group-hover:[animation-play-state:paused]">
        {cards}
        {cards}
      </div>
      <div className={cn("hov-drift-rev mt-4 flex w-max border-y py-3 group-hover:[animation-play-state:paused]", dark ? "border-white/10 text-[#EDE6DA]/70" : "border-hairline text-muted")}>
        {names}
        {names}
      </div>
    </div>
  );
}
