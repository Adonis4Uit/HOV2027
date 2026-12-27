"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { type BagItem, useBag } from "@/components/bag/BagProvider";
import { useNotice } from "@/components/ui/Notices";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { Price } from "./Price";

/** Name, price and bag stay in reach once the main button (id «buy») has gone up out of sight; it leaves again near the footer. */
export function BuyBar({ item }: { item: BagItem }) {
  const on = useFeature("buyBar"), t = useTranslations("Bag"), { add, has, setOpen, enabled, open } = useBag(), notice = useNotice(), [show, setShow] = useState(false);
  useEffect(() => {
    const el = document.getElementById("buy"), foot = document.querySelector("footer");
    if (!el || !on) return;
    // Measured on scroll: an observer says nothing when the button jumps from below the screen to above it.
    let id = 0;
    const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "") && innerWidth < 768; // the keyboard needs the room
    const look = () => { id = 0; setShow(!typing() && el.getBoundingClientRect().bottom < 60 && !(foot && foot.getBoundingClientRect().top < innerHeight)); };
    const on2 = () => { if (!id) id = requestAnimationFrame(look); };
    look(); addEventListener("scroll", on2, { passive: true }); addEventListener("resize", on2); addEventListener("focusin", on2); addEventListener("focusout", on2);
    return () => { cancelAnimationFrame(id); removeEventListener("scroll", on2); removeEventListener("resize", on2); removeEventListener("focusin", on2); removeEventListener("focusout", on2); };
  }, [on]);
  // The round buttons in the corner step up while the bar is there (globals.css).
  useEffect(() => { document.documentElement.toggleAttribute("data-buybar", show && !open); return () => document.documentElement.removeAttribute("data-buybar"); }, [show, open]);
  if (!on || !enabled) return null;
  const inBag = has(item.id), up = show && !open;
  return (
    <div aria-hidden={!up} inert={!up} className={cn("hov-buybar fixed inset-x-3 z-[44] transition-[transform,opacity] duration-500 ease-[var(--hov-ease)] md:inset-x-auto md:left-1/2 md:w-[min(44rem,calc(100vw-12rem))] md:-translate-x-1/2", up ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[160%] opacity-0")}>
      <div className="flex items-center gap-3 rounded-2xl border border-hairline bg-bg p-2 pr-2 shadow-[0_18px_50px_-18px_rgba(0,0,0,.5)]">
        {item.image && <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg"><Image src={item.image} alt="" fill sizes="44px" className="object-cover" /></span>}
        <span className="min-w-0 flex-1"><span className="block truncate font-display text-lg leading-tight">{item.title}</span><span className="block font-mono text-[15px]"><Price pln={item.price} eur={item.priceEur} /></span></span>
        <button type="button" onClick={() => { if (inBag) setOpen(true); else { add(item); notice("bag_added", { title: item.title }); } }} className="h-12 shrink-0 rounded-xl bg-ink px-4 text-[15px] font-medium text-bg transition-colors hover:bg-plum sm:px-6 dark:hover:bg-gold">{t(inBag ? "barIn" : "barAdd")}</button>
      </div>
    </div>
  );
}
