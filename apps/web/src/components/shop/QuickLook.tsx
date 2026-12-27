"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AddToBag } from "@/components/bag/AddToBag";
import { WishlistButton } from "@/components/bag/WishlistButton";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { bagOf } from "@/lib/bag-item";
import type { Product } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { productImage } from "@/lib/media";
import { Price } from "./Price";

/** The eye on a card: photos, facts, bag and heart in one sheet, without leaving the list. The arrows go to the next card of the page. */
export function QuickLook({ p }: { p: Product }) {
  const on = useFeature("quickLook"), t = useTranslations("QuickLook"), [open, setOpen] = useState(false), me = useRef<HTMLButtonElement>(null);
  if (!on || p.sold) return null;
  const go = (d: 1 | -1) => {
    const all = [...document.querySelectorAll<HTMLButtonElement>("button[data-quick]")].filter((b) => b.offsetParent), i = all.indexOf(me.current!), n = all[(i + d + all.length) % all.length];
    if (!n || n === me.current) return;
    setOpen(false); n.click(); n.scrollIntoView({ block: "center" });
  };
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[3/4]">
      <button ref={me} type="button" data-quick={p.slug} onClick={() => setOpen(true)} aria-label={`${t("open")}: ${p.title}`} title={t("open")}
        className="pointer-events-auto absolute right-3 bottom-3 flex h-11 w-11 [@media(hover:hover)]:top-12 [@media(hover:hover)]:bottom-auto items-center justify-center rounded-full bg-bg/92 text-ink shadow-md transition-[opacity,transform,background-color] duration-300 hover:bg-gold hover:text-black focus-visible:translate-y-0 focus-visible:opacity-100 [@media(hover:hover)]:translate-y-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/q:translate-y-0 [@media(hover:hover)]:group-hover/q:opacity-100">
        <Icon name="eye" className="h-5 w-5" />
      </button>
      {open && <Sheet p={p} close={() => { setOpen(false); me.current?.focus({ preventScroll: true }); }} go={go} />}
    </div>
  );
}

function Sheet({ p, close, go }: { p: Product; close: () => void; go: (d: 1 | -1) => void }) {
  const t = useTranslations("QuickLook"), ts = useTranslations("Shop.product");
  const pics = (p.images?.length ? p.images.map((_, i) => productImage(p, i)) : [productImage(p)]).filter((x): x is NonNullable<ReturnType<typeof productImage>> => !!x);
  const [i, setI] = useState(0), strip = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const act = useRef({ close, go }); act.current = { close, go };
  useEffect(() => {
    const o = document.body.style.overflow; document.body.style.overflow = "hidden"; box.current?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") act.current.close(); else if (e.key === "ArrowRight") act.current.go(1); else if (e.key === "ArrowLeft") act.current.go(-1); };
    addEventListener("keydown", k);
    return () => { document.body.style.overflow = o; removeEventListener("keydown", k); };
  }, []);
  const facts: [string, string | undefined][] = [[t("size"), p.size], [ts("measurements"), p.measurements], [ts("fabric"), p.fabric], [ts("color"), p.color], [ts("condition"), p.condition]];
  const round = "flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-bg/92 transition-colors hover:border-gold hover:text-gold";
  return createPortal(
    <div className="pointer-events-auto fixed inset-0 z-[85] flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true" aria-label={p.title}>
      <button type="button" aria-label={t("close")} onClick={close} className="absolute inset-0 animate-[hov-fade-in_.3s_both] bg-black/55" />
      <div ref={box} tabIndex={-1} className="relative flex max-h-[92svh] w-full max-w-[1040px] animate-[hov-sheet-up_.45s_cubic-bezier(.2,.9,.25,1)_both] flex-col overflow-y-auto overscroll-contain rounded-t-3xl bg-bg outline-none md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:overflow-hidden md:rounded-3xl">
        <div className="relative shrink-0 bg-[#0C0B0D]">
          <div ref={strip} data-no-hint onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="flex h-[52svh] snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:h-[min(78svh,720px)]">
            {pics.map((x, k) => <div key={k} className="relative h-full w-full shrink-0 snap-center"><Image src={x} alt={k ? "" : p.title} fill sizes="(min-width: 768px) 520px, 100vw" className="object-cover" /></div>)}
          </div>
          {pics.length > 1 && <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1">{pics.map((_, k) => <button key={k} type="button" aria-label={`${t("photo")} ${k + 1}`} aria-current={k === i} onClick={() => strip.current?.scrollTo({ left: k * strip.current.clientWidth, behavior: "smooth" })} className="flex h-8 w-8 items-center justify-center"><span className={cn("h-2 rounded-full bg-white shadow transition-all duration-300", k === i ? "w-5" : "w-2 opacity-60")} /></button>)}</div>}
        </div>
        <div className="flex min-h-0 flex-col md:h-[min(78svh,720px)]">
          <div className="min-h-0 flex-1 p-6 md:overflow-y-auto md:p-9">
            <p className="text-[15px] text-muted">{[p.era, p.maker, p.origin].filter(Boolean).join(" · ")}</p>
            <h2 className="mt-2 pr-2 font-display text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.02] text-balance">{p.title}</h2>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-3 text-xl"><span className={cn("font-mono", p.onSale && "font-semibold text-plum dark:text-gold")}><Price pln={p.price} eur={p.priceEur} /></span>{p.onSale && p.was && <s className="font-mono text-[15px] text-muted"><Price pln={p.was} eur={p.wasEur} /></s>}</p>
            {p.note && <p className="mt-5 border-l border-gold pl-4 font-display text-xl leading-snug italic">{p.note}</p>}
            <dl className="mt-6 border-t border-hairline">{facts.filter((f) => f[1]).map(([k, v]) => <div key={k} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 border-b border-hairline py-3 text-[15px]"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
          <div className="sticky bottom-0 border-t border-hairline bg-bg p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:static md:px-9 md:py-5">
            <div className="flex gap-2"><div className="min-w-0 flex-1"><AddToBag item={bagOf(p)} state={p.reserved ? "reserved" : "available"} /></div>{p.id && <WishlistButton productId={p.id} />}</div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <Link href={`/shop/${p.slug}`} className="inline-flex min-h-11 items-center text-[16px] underline underline-offset-4 hover:text-gold">{t("all")}</Link>
              <span className="flex gap-2"><button type="button" onClick={() => go(-1)} aria-label={t("prev")} className={round}><Icon name="arrow" className="h-4 w-4 rotate-180" /></button><button type="button" onClick={() => go(1)} aria-label={t("next")} className={round}><Icon name="arrow" className="h-4 w-4" /></button></span>
            </div>
          </div>
        </div>
        <button type="button" onClick={close} aria-label={t("close")} className={cn(round, "absolute top-3 right-3")}><Icon name="close" className="h-4 w-4" /></button>
      </div>
    </div>,
    document.body,
  );
}
