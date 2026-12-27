import { cn } from "@/lib/cn";

/**
 * The name of a card on the page (N97). A deck with names of its own shows both, «The Bloom (The Empress)»: the classic one is smaller and goes to the next
 * line in one piece. `t` is `a.full[lang]`, or a text that begins with it; a card with one name only stays as it is.
 */
export function CardName({ t, className }: { t: string; className?: string }) {
  const m = /^([^()]+?) (\([^()]+\))([\s\S]*)$/.exec(t);
  if (!m) return <>{t}</>;
  return <span>{m[1]} <span className={cn("inline-block text-[max(.72em,min(1em,13px))] leading-tight opacity-75", className)}>{m[2]}</span>{m[3]}</span>;
}
