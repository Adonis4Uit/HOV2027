"use client";
/** The small round button on a colour: into the drawer, out of the drawer (C34). */
import { useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { colourRef, HEX, useMyColours } from "@/lib/my-colours";
import { track } from "@/lib/track";

export function KeepColour({ hex, name, from, className, words, named }: { hex: string; name: string; from?: string; className?: string; /** With its words, not only the sign. */ words?: boolean; /** Several pills together: each says its colour. */ named?: boolean }) {
  const on = useFeature("colourDrawer");
  if (!HEX.test(hex)) return null;
  if (!on) return words ? <span aria-hidden className="inline-block h-7 w-7 rounded-full border border-current/20" style={{ background: hex }} /> : null;
  return <Inner hex={hex} name={name} from={from} className={className} words={words} named={named} />;
}
function Inner({ hex, name, from, className, words, named }: { hex: string; name: string; from?: string; className?: string; words?: boolean; /** Several pills together: each says its colour. */ named?: boolean }) {
  const t = useTranslations("ColourDrawer"), { items, put, drop } = useMyColours(), ref = colourRef(hex), has = !!items?.some((x) => x.ref === ref);
  const go = (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); if (has) void drop(ref); else { track("colour.keep"); void put(ref, { hex: ref, name: name.slice(0, 80), ...(from ? { from: from.slice(0, 80) } : {}) }); } };
  const label = t(has ? "kept" : "keep", { name: name || hex });
  const n = parseInt(ref.replace(/^#/, "").slice(0, 6), 16), light = ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 165;
  // With its words: one quiet pill, the colour itself inside it (never a second round beside the swatch that looks like another colour).
  if (words) return (
    <button type="button" onClick={go} disabled={!items} aria-pressed={has} title={label}
      className={cn("inline-flex min-h-11 items-center gap-3 rounded-full border py-1.5 pr-4 pl-1.5 text-left text-[15px] leading-tight no-underline transition-colors duration-300 active:scale-[.98]", has ? "border-[#C9A46A] bg-[#C9A46A]/15" : "border-current/20 hover:border-[#C9A46A]", className)}>
      <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-current/15" style={{ background: hex }}>
        {has && <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={light ? "#17120F" : "#fff"} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
      </span>
      <span>{named && <>{name} · </>}{t(has ? "inDrawer" : "toDrawer")}</span>
    </button>
  );
  return (
    <button type="button" onClick={go} disabled={!items} aria-pressed={has} aria-label={label} title={label} className={cn("grid h-11 w-11 place-items-center no-underline transition-transform active:scale-90", className)}>
      <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border shadow-[0_2px_8px_-2px_rgba(0,0,0,.5)]", has ? "border-[#C9A46A] bg-[#C9A46A] text-[#17120F]" : "border-black/10 bg-white/90 text-[#17120F]")} aria-hidden>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={has ? "m5 12.5 4.5 4.5L19 7.5" : "M12 5v14M5 12h14"} /></svg>
      </span>
    </button>
  );
}
