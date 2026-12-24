"use client";
// The back of the cards that lie face down (owner, 24/12/2026): ALWAYS the back of the chosen deck, everywhere. A deck without a back of its own (the original
// 1909 one) gets the striped house back with ♀; the same back can be given to any deck, or to all, in Admin › Oracle › Decks. New card tool = <DeckBack />.
import Image from "next/image";
import { Icon } from "@/components/icons/Icon";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/cn";
import { useOracle } from "./OracleProvider";

/**
 * `src`: a picture; «#frame» = the older drawn back (gold frame, stars); nothing = stripes with ♀. An address ending in «#logo» also gets the official
 * House of Venus logo (the file of the brand, never redrawn) in gold on two small dark plates, top and bottom, upside down at the top.
 */
export function CardBack({ src, className }: { src?: string | null; className?: string }) {
  const frame = src === "#frame", logo = !!src && src.endsWith("#logo"), url = !src || src.startsWith("#") ? null : logo ? src.slice(0, -5) : src;
  return (
    <span className={cn("absolute inset-0 overflow-hidden rounded-[9px] bg-[#1A1320] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.7)] [container-type:inline-size]", className)}>
      {url ? (
        <>
          <Image src={url} alt="" fill sizes="(min-width: 768px) 300px, 60vw" className="object-cover" />
          {logo && ["top-[7%] rotate-180", "bottom-[7%]"].map((pos) => (
            <span key={pos} aria-hidden className={cn("absolute left-1/2 flex -translate-x-1/2 items-center justify-center rounded-full bg-black/55 px-[6cqw] py-[1.8cqw] text-[#E3C98F] ring-1 ring-[#C6A15B]/45", pos)}>
              <Logo className="h-[5.5cqw] w-auto" />
            </span>
          ))}
        </>
      ) : frame ? (
        <>
          <span className="absolute inset-0 opacity-60 [background:radial-gradient(circle_at_50%_40%,#4A2238_0%,transparent_60%),radial-gradient(1px_1px_at_20%_30%,#E3C98F,transparent),radial-gradient(1px_1px_at_70%_20%,#E3C98F,transparent),radial-gradient(1px_1px_at_40%_80%,#E3C98F,transparent),radial-gradient(1px_1px_at_85%_65%,#E3C98F,transparent)]" />
          <span className="absolute inset-[7%] rounded-[5px] border border-[#C6A15B]/70" />
          <span className="absolute inset-[11%] rounded-[3px] border border-[#C6A15B]/30" />
          <span className="absolute inset-0 grid place-items-center"><Icon name="venus" className="h-[28%] w-[28%] text-[#C6A15B]" /></span>
        </>
      ) : (
        <span aria-hidden className="absolute inset-0 grid place-items-center rounded-[inherit] border border-[#C9A46A]/50 bg-[repeating-linear-gradient(45deg,#4a1a3a_0_4.4cqw,#3d1530_4.4cqw_8.8cqw)]"><span className="font-display text-[31cqw] leading-none text-[#E3C287]">♀</span></span>
      )}
    </span>
  );
}

/** The back of the deck in use on this page. Put it in a positioned box. `label` = a line at the bottom, `mark` = a number in the middle. */
export function DeckBack({ className, label, mark }: { className?: string; label?: string; mark?: React.ReactNode }) {
  const { deck } = useOracle();
  return (
    <>
      <CardBack src={deck?.back} className={className} />
      {mark != null && <span aria-hidden className="absolute top-1/2 left-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#140a12]/85 font-display text-xl text-[#F0D9A4] ring-1 ring-[#C9A46A]/70">{mark}</span>}
      {label && <span className="absolute inset-x-3 bottom-3 mx-auto w-fit max-w-[90%] rounded-full bg-[#140a12]/85 px-3 py-1.5 text-center text-[13px] leading-tight text-[#F7E7BE]">{label}</span>}
    </>
  );
}
