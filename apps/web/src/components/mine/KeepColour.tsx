"use client";
/** The small round button on a colour: into the drawer, out of the drawer (C34). */
import { useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { colourRef, HEX, useMyColours } from "@/lib/my-colours";
import { track } from "@/lib/track";

export function KeepColour({ hex, name, from, className, words }: { hex: string; name: string; from?: string; className?: string; /** With its words, not only the sign. */ words?: boolean }) {
  const on = useFeature("colourDrawer");
  if (!on || !HEX.test(hex)) return null;
  return <Inner hex={hex} name={name} from={from} className={className} words={words} />;
}
function Inner({ hex, name, from, className, words }: { hex: string; name: string; from?: string; className?: string; words?: boolean }) {
  const t = useTranslations("ColourDrawer"), { items, put, drop } = useMyColours(), ref = colourRef(hex), has = !!items?.some((x) => x.ref === ref);
  const go = (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); if (has) void drop(ref); else { track("colour.keep"); void put(ref, { hex: ref, name: name.slice(0, 80), ...(from ? { from: from.slice(0, 80) } : {}) }); } };
  const label = t(has ? "kept" : "keep", { name: name || hex });
  return (
    <button type="button" onClick={go} disabled={!items} aria-pressed={has} aria-label={words ? undefined : label} title={label}
      className={cn("transition-transform active:scale-90", words ? "inline-flex min-h-11 items-center gap-2.5 text-[15.5px] underline underline-offset-[6px]" : "grid h-11 w-11 place-items-center", className)}>
      <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[17px] leading-none shadow-[0_2px_8px_-2px_rgba(0,0,0,.5)]", has ? "border-[#C9A46A] bg-[#C9A46A] text-[#17120F]" : "border-black/10 bg-white/90 text-[#17120F]")} aria-hidden>{has ? "✓" : "+"}</span>
      {words && t(has ? "inDrawer" : "toDrawer")}
    </button>
  );
}
