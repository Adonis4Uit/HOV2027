import { EmblemFace } from "@/components/ui/Face";
import { cn } from "@/lib/cn";
import { parseFace } from "@/lib/face";

/** A member's picture, or their initial on the house gradient; a gold ring for staff. */
export function Avatar({ src, name, size = 40, className, ring }: { src?: string | null; name: string; size?: number; className?: string; ring?: boolean }) {
  const e = parseFace(src);
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_30%_25%,#F3E3BC,#C9A46A_45%,#6E2340)] font-display text-[#0C0B0D]", ring && "ring-2 ring-gold ring-offset-2 ring-offset-bg", className)} style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {e ? <EmblemFace {...e} sizes={`${size}px`} /> : src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        (name.trim()[0] ?? "♀").toUpperCase()
      )}
    </span>
  );
}

export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5 text-gold", className)} aria-label={`${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="h-[1em] w-[1em]" fill={i <= Math.round(n) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4">
          <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
        </svg>
      ))}
    </span>
  );
}
