import { Icon } from "@/components/icons/Icon";
import { tokens } from "@/lib/emoji";

/** Member text with typed faces as emoji and house codes (:venus:, :leo:…) drawn as gold glyphs. */
export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={className}>
      {tokens(text).map((p, i) =>
        "t" in p ? <span key={i}>{p.t}</span> : <Icon key={i} name={p.icon} title={p.code} className="mx-[0.08em] inline-block h-[1.15em] w-[1.15em] -translate-y-[0.08em] align-middle text-gold" />,
      )}
    </span>
  );
}
