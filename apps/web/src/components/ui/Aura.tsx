import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** 3D idea 43 (22/12): a mist in the colours of the sign that breathes round a badge or a picture. Pure CSS, still with reduced motion. */
export function Aura({ colours, children, className, size = 2.1 }: { colours: readonly string[]; children: ReactNode; className?: string; size?: number }) {
  return (
    <span className={cn("relative isolate inline-flex", className)}>
      {[0, 1, 2].map((i) => {
        const a = colours[i % colours.length], b = colours[(i + 1) % colours.length];
        return <span key={i} aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-square rounded-[46%_54%_58%_42%/48%_42%_58%_52%] opacity-30 blur-[14px] dark:opacity-60 dark:blur-[10px] mix-blend-normal motion-safe:animate-[hovAura_9s_ease-in-out_infinite]" style={{ width: `${size * 100 - i * 26}%`, background: `conic-gradient(from ${i * 120}deg, ${a}, transparent 30%, ${b} 55%, transparent 80%, ${a})`, translate: "-50% -50%", animationDelay: `${i * -2.6}s`, animationDirection: i % 2 ? "reverse" : "normal" } as CSSProperties} />;
      })}
      {children}
    </span>
  );
}
