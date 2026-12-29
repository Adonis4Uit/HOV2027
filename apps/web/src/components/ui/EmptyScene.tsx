"use client";
import Image from "next/image";
import { useUiMedia } from "@/components/ui/SiteUi";
import { mediaPic, type TilePic } from "@/lib/tile-pics";
import { cn } from "@/lib/cn";

/** A room of the client that is still empty: a photograph in an arch (replaceable in Admin › Images › Tiles), a few words and what to do now. */
export function EmptyScene({ pic, title, text, children, className }: { pic: TilePic; title: React.ReactNode; text?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  const mine = useUiMedia(`tile.${pic}`), src = mine ?? mediaPic(undefined, `tile.${pic}`)!;
  return (
    <div className={cn("flex flex-col items-center gap-7 py-4 text-center sm:flex-row sm:items-end sm:gap-10 sm:text-left", className)}>
      <span aria-hidden className="block w-40 shrink-0 overflow-hidden rounded-t-full ring-1 ring-gold/40 sm:w-48"><Image src={src} alt="" width={384} height={480} sizes="192px" className="aspect-[4/5] w-full object-cover" /></span>
      <div className="min-w-0 max-w-lg sm:pb-3">
        <p className="font-display text-[1.7rem] leading-tight text-balance">{title}</p>
        {text && <p className="mt-3 text-[17px] leading-relaxed opacity-80">{text}</p>}
        {children && <div className="mt-6 flex flex-wrap justify-center gap-2.5 sm:justify-start">{children}</div>}
      </div>
    </div>
  );
}
