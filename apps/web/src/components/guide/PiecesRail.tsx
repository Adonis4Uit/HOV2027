"use client";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { ProductCard, type ProductCardLabels } from "@/components/ui/ProductCard";
import { Link } from "@/i18n/navigation";
import type { Product } from "@/lib/catalog";

import Image, { type StaticImageData } from "next/image";
import { useTranslations } from "next-intl";

type Extra = { href: string; title: string; text: string; icon: "shop" | "gift" | "scan"; image?: StaticImageData | string };

/** Horizontal rail of pieces: drag with the mouse, swipe, or the arrows; a gold line shows the progress. */
export function PiecesRail({ pieces, prices, was, signsIn, labels, extras, hint, forYou }: { pieces: Product[]; prices: Record<string, string>; was: Record<string, string>; signsIn: Record<string, string>; labels: ProductCardLabels; extras: Extra[]; hint: string; forYou: string }) {
  const ta = useTranslations("A11y");
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  const { profile } = useAuth();
  const mine = profile?.venus_sign ?? null;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = () => setP(el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth));
    on();
    el.addEventListener("scroll", on, { passive: true });
    // Drag to scroll with a mouse.
    let down = false, x0 = 0, s0 = 0, moved = false;
    const dn = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; };
    const mv = (e: PointerEvent) => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 4) moved = true; el.scrollLeft = s0 - dx; };
    const up = () => { down = false; };
    const clk = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    el.addEventListener("pointerdown", dn);
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    el.addEventListener("click", clk, true);
    return () => {
      el.removeEventListener("scroll", on);
      el.removeEventListener("pointerdown", dn);
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("click", clk, true);
    };
  }, []);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div>
      <div ref={ref} className="hov-noscrollbar flex cursor-grab snap-x snap-mandatory gap-5 overflow-x-auto pb-6 active:cursor-grabbing" data-lenis-prevent-horizontal data-no-arrows data-own-drag>
        {pieces.map((x) => (
          <div key={x.slug} className="w-[68vw] shrink-0 snap-start sm:w-[42vw] md:w-[30vw] lg:w-[23vw]">
            <ProductCard product={x} price={prices[x.slug] ?? ""} was={was[x.slug]} signsIn={signsIn} labels={labels} mine={mine && x.venus.includes(mine as never) && !x.sold ? { label: forYou, rank: x.venus[0] === mine ? 1 : 2 } : null} />
          </div>
        ))}
        {extras.map((e, i) => (
          <Link key={e.href} href={e.href} className="group relative flex aspect-[3/4] w-[68vw] shrink-0 snap-start flex-col justify-between overflow-hidden bg-[#0C0B0D] p-7 text-[#EDE6DA] sm:w-[42vw] md:w-[30vw] lg:w-[23vw]">
            {e.image && <Image src={e.image} alt="" fill sizes="(min-width: 1024px) 23vw, 68vw" placeholder={typeof e.image === "string" ? "empty" : "blur"} className="object-cover opacity-55 transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-110" />}
            <span className={`absolute inset-0 ${i === 0 ? "bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/60 to-[#0C0B0D]/20" : i === 1 ? "bg-gradient-to-t from-[#3b1d2c] via-[#3b1d2c]/55 to-transparent" : "bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/50 to-transparent"}`} />
            <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-[#C9A46A]/50 bg-[#0C0B0D]/40 backdrop-blur">
              <Icon name={e.icon === "gift" ? "gift" : e.icon === "scan" ? "search" : "shop"} className="h-6 w-6 text-[#C9A46A] transition-transform duration-700 group-hover:rotate-12" />
            </span>
            <div className="relative">
              <p className="font-display text-3xl leading-tight">{e.title}</p>
              <p className="mt-3 text-sm text-[#EDE6DA]/75">{e.text}</p>
              <p className="mt-6 inline-flex items-center gap-2 border-b border-[#C9A46A] pb-1 text-[10px] tracking-[0.28em] uppercase">→</p>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-6">
        <div className="relative h-px flex-1 bg-hairline">
          <span className="absolute inset-y-0 left-0 bg-gold transition-[width] duration-200" style={{ width: `${Math.max(8, p * 100)}%`, height: 2, top: -0.5 }} />
        </div>
        <span className="hidden text-[10px] tracking-[0.24em] text-muted uppercase sm:inline">{hint}</span>
        <div className="hidden gap-2 md:flex">
          <button type="button" aria-label={ta("prev")} onClick={() => go(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline transition hover:border-ink disabled:opacity-30" disabled={p <= 0.01}>←</button>
          <button type="button" aria-label={ta("next")} onClick={() => go(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline transition hover:border-ink disabled:opacity-30" disabled={p >= 0.99}>→</button>
        </div>
      </div>
    </div>
  );
}
