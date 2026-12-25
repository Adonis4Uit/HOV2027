import { moonPhase } from "@hov/astro";
import { longitudeOf } from "@hov/astro/cycles";
import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { signAt } from "@/lib/born";
import { withDeck } from "@/lib/decks";
import { getOracle } from "@/lib/oracle";
import { getSettings } from "@/lib/settings";
import { arcanumIn, type Lang } from "@/lib/tarot";

const HOURS = 6, DAYS = 15;
/**
 * GET /api/hovapp/widget?l=pl|en|it&d=<deck>: what the home-screen widgets of the Android app keep on the phone (native/android, HomeWidgets.java):
 * the names and words of the 22 cards and the Moon of the next two weeks, every six hours. Nothing about the person: today's card is worked out there.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, l: Lang = q.get("l") === "en" || q.get("l") === "it" ? (q.get("l") as Lang) : "pl";
  const [s, o, t, tin, ta] = await Promise.all([getSettings(), getOracle(), getTranslations({ locale: l, namespace: "HovApp.homeWidget" }), getTranslations({ locale: l, namespace: "SignsIn" }), getTranslations({ locale: l, namespace: "Astrology" })]);
  if (s.features.homeWidget === false) return NextResponse.json({ off: true, moon: [], cards: [] }, { headers: { "Cache-Control": "no-store" } });
  const all = withDeck(o.arcana, o.decks.find((d) => d.slug === q.get("d")) ?? o.decks[0]), phases = ta.raw("phases") as string[], from = Math.floor(Date.now() / (HOURS * 3_600_000)) * HOURS * 3_600_000;
  const cards = Array.from({ length: 22 }, (_, i) => { const a = arcanumIn(all, i + 1); return { t: a.title[l], w: a.keywords[l].slice(0, 3).join(", ") }; });
  const moon = Array.from({ length: (DAYS * 24) / HOURS }, (_, i) => {
    const at = from + i * HOURS * 3_600_000, d = new Date(at + (HOURS * 3_600_000) / 2), p = moonPhase(d);
    return { t: at, a: Math.round(p.angle), s: t("moonIn", { sign: tin(signAt(longitudeOf("Moon", d))) }), p: phases[Math.round(p.angle / 45) % 8] };
  });
  return NextResponse.json({ cards, moon }, { headers: { "Cache-Control": "public, max-age=3600" } });
}
