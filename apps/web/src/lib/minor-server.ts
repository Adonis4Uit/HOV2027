import { createPublicClient } from "./supabase/public";
import { minorImage, minorName, minorSlug, parseMinor, RANKS, SUITS, type MinorPatch, type MinorText, type Suit } from "./minor";
import type { Lang } from "./tarot";
import TEXTS from "./minor-texts.json";

type Raw = Record<Suit, Record<Lang, { k: string[]; m: string; s: string; x: string }>[]>;
const raw = TEXTS as Raw;

/** The built-in text of a card. */
export const minorBase = (s: Suit, r: number, l: Lang): MinorText => { const c = raw[s][r - 1]![l]; return { keywords: c.k, meaning: c.m, style: c.s, shadow: c.x }; };

/** What the owner changed in the dashboard, by card («cups-1»). */
export async function minorPatches(): Promise<Record<string, MinorPatch>> {
  try {
    const { data } = await createPublicClient().from("site_content").select("key, value").like("key", "tarot.%-%");
    return Object.fromEntries((data ?? []).map((r) => [String(r.key).slice(6), r.value as MinorPatch]).filter(([k]) => parseMinor(k as string)));
  } catch {
    return {};
  }
}

export type MinorFace = { slug: string; suit: Suit; rank: number; name: string; image: string; keywords: string[] };
/** The 56 cards for the galleries: name, small picture, three words. */
export async function minorFaces(l: Lang): Promise<MinorFace[]> {
  const p = await minorPatches();
  return SUITS.flatMap((suit) => RANKS.map((rank) => {
    const slug = minorSlug(suit, rank), x = p[slug];
    return { slug, suit, rank, name: x?.name?.[l]?.trim() || minorName(suit, rank)[l], image: x?.image || minorImage(suit, rank, true), keywords: x?.keywords?.[l]?.length ? x.keywords[l]! : minorBase(suit, rank, l).keywords };
  }));
}

export async function minorCard(suit: Suit, rank: number, l: Lang) {
  const x = (await minorPatches())[minorSlug(suit, rank)];
  const b = minorBase(suit, rank, l);
  return {
    suit, rank, slug: minorSlug(suit, rank),
    name: x?.name?.[l]?.trim() || minorName(suit, rank)[l],
    image: x?.image || minorImage(suit, rank),
    /** The 1909 card is narrower than the house's pictures. */
    classic: !x?.image,
    keywords: x?.keywords?.[l]?.length ? x.keywords[l]! : b.keywords,
    meaning: x?.meaning?.[l]?.trim() || b.meaning,
    style: x?.style?.[l]?.trim() || b.style,
    shadow: x?.shadow?.[l]?.trim() || b.shadow,
  };
}

/** The 56 cards with their short texts, for the HOV APP (the card opens in place, also without internet). */
export type MinorSheet = MinorFace & { style: string; shadow: string; meaning: string };
export async function minorSheets(l: Lang): Promise<MinorSheet[]> {
  const [faces, p] = await Promise.all([minorFaces(l), minorPatches()]);
  return faces.map((f) => {
    const b = minorBase(f.suit, f.rank, l), x = p[f.slug];
    return { ...f, meaning: x?.meaning?.[l]?.trim() || b.meaning, style: x?.style?.[l]?.trim() || b.style, shadow: x?.shadow?.[l]?.trim() || b.shadow };
  });
}
