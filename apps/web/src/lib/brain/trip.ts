import "server-only";
import type { TripCard } from "@/components/venus/TripMode";
import type { Lang } from "@/lib/tarot";
import { classicPatches, classicWith } from "./tarot-read";

/** The 22 major arcana in one language, as light as they can be: travel mode carries them on the page so that it works without a network. */
export async function tripCards(locale: string): Promise<Record<number, TripCard>> {
  const l: Lang = locale === "en" || locale === "it" ? locale : "pl", p = await classicPatches();
  return Object.fromEntries(Array.from({ length: 22 }, (_, i) => { const x = classicWith(i + 1, l, p[i + 1]); return [i + 1, { up: x.up, rev: x.rev, tip: x.tip }]; }));
}
