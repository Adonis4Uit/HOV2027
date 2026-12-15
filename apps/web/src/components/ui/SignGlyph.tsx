"use client";
import Image from "next/image";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { useSiteUi } from "./SiteUi";

export const emblemSrc = (sign: Sign) => `/media/emblems/${sign}.webp`;

/**
 * A zodiac sign drawn either as the house line icon (SVG) or as the gilded emblem, as chosen in
 * Admin › Sections. `variant` forces one; `large` lets big placements follow the dashboard choice
 * while small chips keep the crisp line icon.
 */
export function SignGlyph({ sign, className, variant, large, title }: { sign: Sign; className?: string; variant?: "line" | "emblem"; large?: boolean; title?: string }) {
  const { zodiacStyle } = useSiteUi();
  const style = variant ?? (large ? zodiacStyle : "line");
  if (style === "emblem")
    return (
      <span className={cn("relative inline-block shrink-0", className)} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
        <Image src={emblemSrc(sign)} alt="" fill sizes="160px" className="object-contain drop-shadow-[0_6px_18px_rgba(201,164,106,0.25)]" />
      </span>
    );
  return <Icon name={ZODIAC_ICONS[sign]} className={className} title={title} />;
}
