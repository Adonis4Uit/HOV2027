import { cn } from "@/lib/cn";

const tones = {
  ink: "from-[#1d1a1f] via-[#2a2530] to-[#0c0b0d]",
  plum: "from-[#5e3f52] via-[#3b2734] to-[#1a1218]",
  gold: "from-[#d9c3a0] via-[#a8834f] to-[#4a3a24]",
  celeste: "from-[#dfe6ee] via-[#9db0c3] to-[#4b5a6a]",
} as const;

/** Stand-in for Higgsfield imagery: a soft studio gradient with a hairline frame. */
export function Placeholder({
  tone = "ink",
  className,
  label,
  children,
}: {
  tone?: keyof typeof tones;
  className?: string;
  label?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-b", tones[tone], className)}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(255,255,255,0.18),transparent_60%)]" />
      {label && (
        <span className="absolute bottom-3 left-3 font-mono text-[11px] tracking-widest text-white/60 uppercase">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}
