"use client";
import { DeckBack } from "@/components/matrix/CardBack";
import { type Laid, MiniCard } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
/** One card that lies face down and turns when it is touched. Shut (no `onTurn`): it stays down and is not a button. */
export function Flip({ c, up, label, onTurn, mark, sizes, className }: { c: Laid; up: boolean; label: string; onTurn?: () => void; mark?: React.ReactNode; sizes: string; className?: string }) {
  return (
    <div className={cn("[perspective:1000px]", className)}><div className="grid transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none" style={{ transform: up ? "rotateY(180deg)" : "none" }}>
      {onTurn && !up ? <button type="button" onClick={onTurn} aria-label={label} className="relative col-start-1 row-start-1 block aspect-[2/3] w-full rounded-[10px] outline-offset-4 [backface-visibility:hidden]"><DeckBack mark={mark} /></button>
        : <span role={up ? undefined : "img"} aria-label={up ? undefined : label} aria-hidden={up || undefined} className="relative col-start-1 row-start-1 block aspect-[2/3] w-full rounded-[10px] [backface-visibility:hidden]"><DeckBack mark={mark} /></span>}
      <div aria-hidden={!up} className="col-start-1 row-start-1 [backface-visibility:hidden] [transform:rotateY(180deg)]">{up && <MiniCard c={c} sizes={sizes} />}</div>
    </div></div>
  );
}
