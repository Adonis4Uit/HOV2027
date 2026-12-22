"use client";
// HOV APP › Oracle › the 56 minor arcana (22/12): the suits as tabs, the cards in a grid; a tap opens the card in place with its
// meaning, its style and its trap. Arrows (and the keyboard) go to the next card of the suit.
import { lightImg } from "@/lib/light-img";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ELEMENT_ICONS, Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { SUIT, SUITS, type Suit } from "@/lib/minor";
import type { MinorSheet } from "@/lib/minor-server";
import type { Lang } from "@/lib/tarot";
import { track } from "@/lib/track";

const round = "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/20";

export function AppMinor({ cards, lang }: { cards: MinorSheet[]; lang: Lang }) {
  const t = useTranslations("MinorArcana");
  const ta = useTranslations("A11y");
  const on = useFeature("appMinor");
  const [suit, setSuit] = useState<Suit>("cups");
  const [open, setOpen] = useState<number | null>(null);
  const list = cards.filter((c) => c.suit === suit), n = list.length;
  const c = open === null ? null : list[open] ?? null;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? null : (i + d + n) % n)), [n]);
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.documentElement.style.overflow = ""; };
  }, [open, go]);
  if (!on || !n) return null;
  // The sheet goes to the body, but inside the skin of the app (its colours live on that element).
  const root = typeof document === "undefined" ? null : document.querySelector("[data-app-skin]") ?? document.body;
  return (
    <div>
      <h2 className="font-display text-3xl leading-tight">{t("all")}</h2>
      <div role="tablist" className="mt-4 grid grid-cols-4 gap-2">
        {SUITS.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === suit} onClick={() => { setSuit(s); setOpen(null); }} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border px-1 text-[13px] transition-colors", s === suit ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/12 text-[color:var(--app-glow)]" : "border-white/15")}>
            <Icon name={ELEMENT_ICONS[SUIT[s].element]} className="h-4 w-4 text-[color:var(--app-gold)]" />{SUIT[s].name[lang]}
          </button>
        ))}
      </div>
      <p className="mt-4 text-[14px] leading-relaxed opacity-80">{t(`suit.${suit}`)}</p>
      <ul key={suit} className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
        {list.map((x, i) => (
          <li key={x.slug}>
            <button type="button" onClick={() => { setOpen(i); track("appMinor"); }} className="block w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="block aspect-[0.57] overflow-hidden rounded-lg bg-[#F3EEE6] ring-1 ring-white/15"><img {...lightImg(x.image, 96)} alt="" loading="lazy" className="h-full w-full object-cover" /></span>
              <span className="mt-2 block text-center text-[12px] leading-tight">{x.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {c && root && createPortal(
        <div role="dialog" aria-modal="true" aria-label={c.name} onClick={() => setOpen(null)} className="fixed inset-0 z-[140] flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-6">
          <div onClick={(e) => e.stopPropagation()} className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl border border-white/10 bg-[color:var(--app-panel)] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-[color:var(--app-ink)] sm:rounded-3xl">
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => go(-1)} aria-label={ta("prev")} className={round}>‹</button>
              <p className="min-w-0 text-center font-display text-2xl leading-tight">{c.name}</p>
              <div className="flex gap-2"><button type="button" onClick={() => go(1)} aria-label={ta("next")} className={round}>›</button><button type="button" onClick={() => setOpen(null)} aria-label={ta("close")} className={round}><Icon name="close" className="h-4 w-4" /></button></div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={c.slug} {...lightImg(c.image, 192)} alt={c.name} className="mx-auto mt-5 aspect-[0.57] w-40 rounded-xl bg-[#F3EEE6] object-cover shadow-[0_20px_50px_-20px_rgba(0,0,0,.9)] [animation:hov-app-in_.4s_backwards]" />
            <p className="mt-5 flex flex-wrap justify-center gap-2">{c.keywords.map((k) => <span key={k} className="rounded-full border border-white/15 px-3 py-1 text-[12px]">{k}</span>)}</p>
            <p className="mt-5 text-[15px] leading-relaxed">{c.meaning}</p>
            <p className="mt-4 text-[13px] text-[color:var(--app-gold)]">{t("style")}</p><p className="mt-1 font-display text-lg leading-snug">{c.style}</p>
            <p className="mt-4 text-[13px] text-[color:var(--app-gold)]">{t("shadow")}</p><p className="mt-1 text-[14px] leading-relaxed opacity-85">{c.shadow}</p>
          </div>
        </div>, root)}
    </div>
  );
}
