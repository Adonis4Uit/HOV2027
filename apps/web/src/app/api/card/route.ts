import { NextResponse } from "next/server";
import { brainFix } from "@/lib/brain/fix";
import { SYMBOLS } from "@/lib/brain/tarot-lore";
import { classicPatches, classicWith, minorOf, revWay, toneOf } from "@/lib/brain/tarot-read";
import { SIGNS } from "@/lib/brain/tarot-signs";
import { CORE, KEEP } from "@/lib/brain/tarot-whole";
import { spotsOf } from "@/lib/card-spots";
import type { CardSheetData } from "@/lib/live-suggest";
import { SUIT } from "@/lib/minor";
import { minorBase, minorPatches } from "@/lib/minor-server";
import { getOracle } from "@/lib/oracle";
import { arcanumIn, type Lang } from "@/lib/tarot";

/** GET ?n=9&lang=it&deck= → everything we know about one card, for whoever reads at the live table (N95). The same for everyone: no name and no question come here. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, n = Number(q.get("n")), g = q.get("lang"), lang: Lang = g === "en" || g === "it" ? g : "pl";
  if (!Number.isInteger(n) || n < 1 || n > 78) return NextResponse.json({ error: "card" }, { status: 400 });
  const [{ arcana }, minors, patches] = await Promise.all([getOracle(), minorPatches(), classicPatches(), brainFix()]), m = minorOf(n), p = patches[String(n)], c = classicWith(n, lang, p);
  const kw = m ? (minors[`${m.suit}-${m.rank}`]?.keywords?.[lang]?.length ? minors[`${m.suit}-${m.rank}`]!.keywords![lang]! : minorBase(m.suit, m.rank, lang).keywords) : arcanumIn(arcana, n).keywords[lang];
  const spots = spotsOf(String(q.get("deck") ?? "").slice(0, 40), n), signs = spots.length ? spots.flatMap(([id]) => SIGNS.filter((s) => s.id === id)) : [];
  const data: CardSheetData = {
    kw, core: CORE[String(n)] ? [CORE[String(n)]![0][lang], CORE[String(n)]![1][lang]] : null, up: c.up, rev: c.rev, ways: [revWay(n, "inner", lang, p), revWay(n, "slow", lang, p)],
    love: c.love, work: c.work, money: c.money, self: c.self, tip: c.tip, keep: KEEP[String(n)]?.[lang] ?? "", element: m ? SUIT[m.suit].element : null, bright: toneOf(n, false),
    signs: [...signs, ...SYMBOLS.filter((s) => s.cards.includes(n) && !signs.some((x) => x.name.en === s.name.en))].slice(0, 6).map((s) => ({ name: s.name[lang], text: s.text[lang] })),
  };
  return NextResponse.json(data, { headers: { "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" } });
}
