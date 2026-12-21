"use client";
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { localCard } from "@/lib/decks";
import { cn } from "@/lib/cn";
import { placeholderFor } from "@/lib/tarot";

/** A tarot card face: whole card (contain) on its own ratio, with the local copy if the HD scan fails. */
export function CardImage({ src, alt, sizes, className, fit = "cover", priority }: { src: StaticImageData | string; alt: string; sizes: string; className?: string; fit?: "cover" | "contain"; priority?: boolean }) {
  // Only a failed picture is remembered: when the deck changes the new picture shows at once.
  const [failed, setFailed] = useState<StaticImageData | string | null>(null);
  const s = failed !== null && failed === src && typeof src === "string" ? (localCard(src) ?? src) : src;
  return (
    <Image
      src={s}
      alt={alt}
      fill
      sizes={sizes}
      preload={priority}
      quality={90}
      placeholder={placeholderFor(s)}
      onError={() => setFailed(src)}
      className={cn(fit === "contain" ? "object-contain" : "object-cover", className)}
    />
  );
}
