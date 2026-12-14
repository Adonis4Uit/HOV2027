/** Slow editorial ribbon. Duplicated track so the loop is seamless; paused on hover. */
export function Marquee({ words, className = "" }: { words: string[]; className?: string }) {
  const track = (
    <div className="flex shrink-0 items-center gap-10 pr-10" aria-hidden>
      {words.map((w, i) => (
        <span key={i} className="flex items-center gap-10 whitespace-nowrap">
          <span className={i % 2 ? "font-display italic" : "font-display"}>{w}</span>
          <span className="h-1.5 w-1.5 rotate-45 bg-gold" />
        </span>
      ))}
    </div>
  );
  return (
    <div className={`group overflow-hidden border-y border-hairline py-6 ${className}`}>
      <p className="sr-only">{words.join(", ")}</p>
      <div className="hov-marquee flex w-max text-[clamp(1.8rem,3.4vw,3rem)] leading-none group-hover:[animation-play-state:paused]">
        {track}
        {track}
      </div>
    </div>
  );
}
