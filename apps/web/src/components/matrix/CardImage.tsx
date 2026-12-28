"use client";
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { CLASSIC_DECKS, isReadyCard, localCard } from "@/lib/decks";
import { cn } from "@/lib/cn";
import { placeholderFor } from "@/lib/tarot";

const idOf = (s: StaticImageData | string) => (typeof s === "string" ? s : s.src);

/** The old decks are narrower and print their own frame: always the whole card, on its paper, also where the place has the shape of our cards. */
const whole = (id: string) => CLASSIC_DECKS.some((d) => id.includes(`/decks/${d}/`));

/**
 * A tarot card face, with the small copy if the large one fails. When the deck changes the old picture must go at once:
 * browsers keep showing the previous picture until the new one has arrived, which on a phone looked as if the deck had not
 * changed (owner, 22/12). So every picture has its own <img> (`key`), the wait shows a card being turned, and the new card
 * turns in. Files of our own decks go straight to the visitor, without the image optimiser.
 */
export function CardImage({ src, alt, sizes, className, fit = "cover", priority }: { src: StaticImageData | string; alt: string; sizes: string; className?: string; fit?: "cover" | "contain"; priority?: boolean }) {
  // Only a failed picture is remembered: when the deck changes the new picture shows at once.
  const [failed, setFailed] = useState<StaticImageData | string | null>(null);
  const [first] = useState(() => idOf(src));
  const [loaded, setLoaded] = useState<string | null>(null);
  const s = failed !== null && failed === src && typeof src === "string" ? (localCard(src) ?? src) : src;
  const id = idOf(s);
  const swapped = id !== first;
  return (
    <>
      {swapped && loaded !== id && (
        <span aria-hidden className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#2A1A26,#0C0B0D)]"><span className="animate-pulse text-3xl text-[#C6A15B] motion-reduce:animate-none">♀︎</span></span>
      )}
      <Image
        key={id}
        src={s}
        alt={alt}
        fill
        sizes={sizes}
        preload={priority && !swapped}
        loading={priority && swapped ? "eager" : undefined}
        quality={75}
        unoptimized={isReadyCard(s)}
        placeholder={swapped ? "empty" : placeholderFor(s)}
        onLoad={() => setLoaded(id)}
        onError={() => setFailed(src)}
        className={cn(fit === "contain" || whole(id) ? "object-contain" : "object-cover", whole(id) && "bg-[#F3EEE6]", className, swapped && (loaded === id ? "hov-card-in" : "opacity-0"))}
      />
    </>
  );
}
