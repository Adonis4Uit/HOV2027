import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { getOracle } from "@/lib/oracle";
import { getSettings } from "@/lib/settings";
import { addDays, skySentence, warsawIso } from "@/lib/sky-sentence";
import { applyArcanaPatches } from "@/lib/tarot";

/** C29 · What the Monday letter says (hov-mail reads it): one line for each of the seven days, the card of the week. Nothing personal in here. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, l = q.get("l"), locale = l === "en" || l === "it" ? l : "pl";
  const [s, o, t] = await Promise.all([getSettings(), getOracle(), getTranslations({ locale, namespace: "SkyLineDay" })]);
  if (s.features.mondayLetter === false) return NextResponse.json({ off: true }, { status: 404 });
  const today = warsawIso(), dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7, monday = addDays(today, -dow);
  const days = Array.from({ length: 7 }, (_, i) => {
    const iso = addDays(monday, i), x = skySentence(iso);
    return { d: new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }), say: s.skyLines.own[iso]?.[locale] ?? t(x.text as "back.0") };
  });
  // The same card for the whole house: a number from the week, never the one of the week before.
  const week = Math.floor(Date.parse(`${monday}T12:00:00Z`) / 604_800_000), a = applyArcanaPatches(o.patches.tarot).find((x) => x.n === ((week * 7) % 22) + 1);
  const site = "https://houseofvenus.pl", pic = a && typeof a.image === "string" ? (a.image.startsWith("http") ? a.image : `${site}${a.image}`) : `${site}/media/tarot/${String(a?.n ?? 1).padStart(2, "0")}.jpg`;
  return NextResponse.json({ week: monday, days, card: s.sections.tarot && a ? { name: a.name[locale], image: pic, text: a.style[locale] } : null }, { headers: { "Cache-Control": "public, max-age=600", "X-Robots-Tag": "noindex" } });
}
