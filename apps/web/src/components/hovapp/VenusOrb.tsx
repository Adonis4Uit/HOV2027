import { cn } from "@/lib/cn";

/** Venus as a lit planet in violet and bordeaux, breathing light, with her gold sign. Pure CSS. */
export function VenusOrb({ className, glyph = true }: { className?: string; glyph?: boolean }) {
  return (
    <span className={cn("relative block aspect-square", className)} aria-hidden>
      <span className="absolute -inset-[45%] animate-[hov-venus-halo_5s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgb(var(--app-halo)/.45),rgb(var(--app-tint)/.22)_42%,transparent_68%)]" />
      <span className="absolute -inset-[14%] animate-[hov-venus-ring_9s_linear_infinite] rounded-full border border-[color:var(--app-rose)]/30 [border-top-color:rgba(255,226,170,.8)]" />
      <span className="absolute inset-0 overflow-hidden rounded-full bg-[radial-gradient(circle_at_32%_28%,#FCE3F2_0%,#E39BCB_14%,#B04A8E_36%,#7A1E4E_62%,#3A0A22_84%,#1A0410_100%)] shadow-[inset_-14px_-18px_30px_rgba(20,2,12,.75),inset_6px_8px_18px_rgba(255,220,240,.35),0_0_40px_rgb(var(--app-halo)/.65),0_0_90px_rgb(var(--app-tint)/.55)]">
        <span className="absolute -inset-x-1/2 inset-y-0 animate-[hov-venus-clouds_14s_linear_infinite] bg-[repeating-linear-gradient(-14deg,transparent_0_9%,rgba(255,214,236,.16)_11%,transparent_15%,rgba(90,10,45,.22)_19%,transparent_24%)] mix-blend-soft-light" />
        <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_70%_78%,rgba(255,170,120,.28),transparent_45%)]" />
      </span>
      {glyph && (
        <svg viewBox="0 0 40 40" className="absolute inset-[24%] h-[52%] w-[52%] drop-shadow-[0_0_6px_rgba(255,226,170,.9)]">
          <defs>
            <linearGradient id="hov-orb-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFF1CF" />
              <stop offset=".55" stopColor="#E3C27E" />
              <stop offset="1" stopColor="#B98A3E" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="14.5" r="8.5" fill="none" stroke="url(#hov-orb-gold)" strokeWidth="2.4" />
          <path d="M20 23v13M14 30.5h12" fill="none" stroke="url(#hov-orb-gold)" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
