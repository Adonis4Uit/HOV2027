"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { EMOJI_GROUPS, HOUSE_EMOJI } from "@/lib/emoji";

/** A small tray of emoji: the house set first (our gold glyphs), then the usual ones. Same on phone and desktop. */
export function EmojiPicker({ onPick }: { onPick: (s: string) => void }) {
  const t = useTranslations("Salon");
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("house");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);
  const tabs = ["house", ...EMOJI_GROUPS.map((g) => g.key)];
  const first: Record<string, string> = { house: "♀", ...Object.fromEntries(EMOJI_GROUPS.map((g) => [g.key, g.list[0]])) };
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-label={t("emoji")} onClick={() => setOpen((o) => !o)} className={cn("flex h-11 w-11 items-center justify-center rounded-full border text-lg transition-all", open ? "rotate-12 border-gold text-gold" : "border-hairline hover:border-gold")}>
        ☺
      </button>
      {open && (
        <div className="absolute bottom-full left-0 z-40 mb-2 w-[min(330px,calc(100vw-3rem))] animate-[hov-pop_.35s_ease-out] overflow-hidden rounded-2xl border border-hairline bg-bg shadow-[0_30px_80px_-30px_rgba(0,0,0,.45)]">
          <div className="flex border-b border-hairline" role="tablist">
            {tabs.map((k) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("relative flex h-11 flex-1 items-center justify-center text-lg transition-colors", tab === k ? "text-gold" : "opacity-60 hover:opacity-100")}>
                {k === "house" ? <span className="font-display text-xl text-gold">♀</span> : first[k]}
                {tab === k && <span className="absolute inset-x-3 bottom-0 h-px bg-gold" />}
              </button>
            ))}
          </div>
          <p className="px-4 pt-3 text-[10px] tracking-[0.22em] text-muted uppercase">{t(`emojiTab.${tab}` as "emojiTab.house")}</p>
          <div className="grid max-h-56 grid-cols-7 gap-1 overflow-y-auto p-3">
            {tab === "house"
              ? HOUSE_EMOJI.map((e) => (
                  <button key={e.code} type="button" title={`:${e.code}:`} onClick={() => onPick(`:${e.code}:`)} className="flex aspect-square items-center justify-center rounded-lg text-gold transition-transform hover:scale-125 hover:bg-surface active:scale-90">
                    <Icon name={e.icon} className="h-5 w-5" />
                  </button>
                ))
              : EMOJI_GROUPS.find((g) => g.key === tab)!.list.map((e) => (
                  <button key={e} type="button" onClick={() => onPick(e)} className="flex aspect-square items-center justify-center rounded-lg text-xl transition-transform hover:scale-125 hover:bg-surface active:scale-90">
                    {e}
                  </button>
                ))}
          </div>
          <p className="border-t border-hairline px-4 py-2.5 text-[11px] leading-snug text-muted">{t("emojiTip")}</p>
        </div>
      )}
    </div>
  );
}
