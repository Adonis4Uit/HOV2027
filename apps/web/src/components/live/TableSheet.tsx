/** N94: a reading of the live table with its cards: all of them in a row, then each one beside its words, and the answer apart. On the dark table and on the pages of the account. */
import { cn } from "@/lib/cn";
import type { SheetRound } from "@/lib/live-sheet";

const Card = ({ img, rev, alt, className }: { img: string; rev?: boolean; alt: string; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <span className={cn("block overflow-hidden rounded-[10px] ring-1 ring-[#C9A46A]/70", className)}><img src={img} alt={alt} loading="lazy" className={cn("block w-full bg-[#F3EEE6]", rev && "rotate-180")} /></span>
);
export function TableSheet({ rounds, dark, className }: { rounds: SheetRound[]; dark?: boolean; className?: string }) {
  const gold = dark ? "text-[#E3C98F]" : "text-gold", line = dark ? "border-white/15" : "border-hairline";
  return (
    <div className={cn("space-y-20", className)}>
      {rounds.map((r, i) => (
        <div key={i}>
          {r.parts.filter((x) => x.kind === "round" || x.kind === "quote").map((x, k) => (x.kind === "round" ? <h2 key={k} className={cn("text-center font-display text-[1.6rem] leading-tight", gold)}>{x.title}</h2> : <p key={k} className="mx-auto mt-3 max-w-2xl text-center font-display text-[clamp(1.6rem,4.4vw,2.5rem)] leading-[1.15] text-balance italic">{x.title}</p>))}
          {/* The spread as it lay, slightly opened like a hand of cards. */}
          {r.cards.some((c) => c.img) && <ul aria-hidden className="mx-auto mt-9 flex max-w-4xl justify-center break-inside-avoid px-3">{r.cards.map((c, k) => { const mid = (r.cards.length - 1) / 2, u = mid ? (k - mid) / mid : 0; return <li key={c.p} className="min-w-0 basis-[clamp(64px,24%,150px)]" style={{ marginInline: r.cards.length > 5 ? "-1.6%" : "0.6%", transform: `translateY(${Math.round(u * u * 14)}px) rotate(${(u * 4).toFixed(1)}deg)`, zIndex: k }}>{c.img && <Card img={c.img} rev={c.rev} alt="" className="shadow-[0_18px_40px_-12px_rgba(0,0,0,.55)]" />}</li>; })}</ul>}
          <div className="mt-14">
            {r.parts.filter((x) => x.kind === "card" || x.kind === "text").map((x, k) => (x.kind === "card" ? (
              <section key={k} className={cn("grid grid-cols-[clamp(104px,30vw,132px)_minmax(0,1fr)] items-start gap-x-6 gap-y-4 border-t py-9 sm:grid-rows-[auto_1fr] sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-x-10 sm:py-11", line)}>
                <div className="break-inside-avoid sm:row-span-2">{x.img && <Card img={x.img} rev={x.rev} alt={x.name ?? ""} className="shadow-[0_20px_44px_-16px_rgba(0,0,0,.6)]" />}</div>
                <header className="self-center sm:self-start"><p className={cn("text-[16.5px] leading-snug", gold)}>{x.place}</p><h3 className="mt-1 font-display text-[clamp(1.6rem,4vw,2.3rem)] leading-[1.08] text-balance">{x.name}</h3></header>
                <div className="col-span-2 space-y-4 text-[17px] leading-relaxed sm:col-span-1 sm:col-start-2">{x.paras.map((p, n) => <p key={n} className="whitespace-pre-line">{p}</p>)}</div>
              </section>
            ) : (
              <section key={k} className={cn(x.last ? cn("mt-6 rounded-[24px] px-6 py-9 text-center sm:px-14 sm:py-12", dark ? "bg-[#C9A46A]/14 ring-1 ring-[#C9A46A]/50" : "bg-gold/10 ring-1 ring-gold/40") : cn("border-t py-9 sm:py-11", line))}>
                {x.title && <h3 className={cn("font-display text-[clamp(1.6rem,4vw,2.2rem)] leading-tight", x.last && gold)}>{x.title}</h3>}
                <div className={cn("mt-4 space-y-4 leading-relaxed", x.last ? "mx-auto max-w-2xl font-display text-[clamp(1.25rem,3vw,1.55rem)] leading-[1.45]" : "text-[17px]")}>{x.paras.map((p, n) => <p key={n} className="whitespace-pre-line">{p}</p>)}</div>
              </section>
            )))}
          </div>
        </div>
      ))}
    </div>
  );
}
