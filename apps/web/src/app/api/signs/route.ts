import { NextResponse } from "next/server";
import { brainFix } from "@/lib/brain/fix";
import { signTexts } from "@/lib/brain/sign-texts";
import { spotsOf, type OwnSigns } from "@/lib/card-spots";
import { faceChanged, faceOf, suitOf } from "@/lib/deck-face";
import { getDecks, isPrinted } from "@/lib/decks";
import { minorCard } from "@/lib/minor-server";
import { getOracleHelpers } from "@/lib/oracle";
import { getSettings } from "@/lib/settings";
import { homeUrl } from "@/lib/home-url";
import { createPublicClient } from "@/lib/supabase/public";
import type { Lang } from "@/lib/tarot";

/** One big card with its signs to touch (E50): the picture of that deck, where the signs are and what they say. Asked for only by who opens the card. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, l = (["pl", "en", "it"].includes(q.get("l") ?? "") ? q.get("l") : "pl") as Lang, n = Number(q.get("n")), want = q.get("d") ?? "venus";
  // The names alone, for the dashboard.
  if (q.get("list")) {
    const [{ data }] = await Promise.all([createPublicClient().from("site_settings").select("value").eq("key", "card_spots").maybeSingle(), brainFix(true)]);
    return NextResponse.json([...signTexts((data?.value as OwnSigns | undefined)?.own)].map(([id, s]) => [id, s.name[l]] as const).sort((a, b) => a[1].localeCompare(b[1], l)), { headers: { "Cache-Control": "no-store" } });
  }
  if (!Number.isInteger(n) || n < 1 || n > 78) return NextResponse.json({ error: "n" }, { status: 400 });
  const db = createPublicClient();
  const [decks, o, set, { data: rows }, { data: own }] = await Promise.all([getDecks(), getOracleHelpers(), getSettings(), db.from("site_content").select("key, value").like("key", "tarot.%"), db.from("site_settings").select("value").eq("key", "card_spots").maybeSingle(), brainFix()]);
  if (set.features.cardSymbols === false) return NextResponse.json({ error: "off" }, { status: 404 });
  const patches = Object.fromEntries((rows ?? []).map((r) => [String(r.key), r.value])), mine = (own?.value ?? null) as OwnSigns | null;
  const asked = decks.find((d) => d.slug === want), house = decks.find((d) => d.slug === "venus") ?? decks[0]!;
  // A deck without this card (the 56 minor ones of a deck of 22): the card of House of Venus, as everywhere on the site.
  const deck = asked && faceOf(asked, n, patches) ? asked : house;
  const img = faceOf(deck, n, patches);
  if (!img) return NextResponse.json({ error: "card" }, { status: 404 });
  const texts = signTexts(mine?.own), put = mine?.decks?.[deck.slug]?.[n] !== undefined;
  // Another picture was put on this card: our places no longer match, only those of the dashboard count.
  const spots = (put || !faceChanged(deck, n, patches) ? spotsOf(deck.slug, n, mine?.decks) : []).flatMap(([id, x, y]) => { const t = texts.get(id); return t ? [{ id, x, y, name: t.name[l], text: t.text[l] }] : []; });
  const m = suitOf(n), a = m ? null : o.arcanum(n), c = m ? await minorCard(m.suit, m.rank, l) : null, title = a ? deck.titles?.[String(n)]?.[l]?.trim() || (deck.slug === "venus" ? a.title[l] : a.name[l]) : c!.name;
  return NextResponse.json({ n, deck: deck.slug, img: homeUrl(img), name: a ? a.name[l] : c!.name, title: a && title !== a.name[l] && !isPrinted(deck) ? title : "", words: a ? a.keywords[l] : c!.keywords, spots }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=86400" } });
}
