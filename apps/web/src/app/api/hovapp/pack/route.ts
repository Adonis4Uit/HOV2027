import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { getMessages } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { LESSONS } from "@/lib/venus-school";
import { FULL_SETS, RASTER_SETS, TAB_KEYS } from "@/components/icons/TabIcons";
import { resolveLook } from "@/lib/app-brand";
import { localCard } from "@/lib/decks";
import { clothOf } from "@/lib/fabrics";
import { i18nVersion } from "@/lib/i18n-store";
import { getOracle } from "@/lib/oracle";
import { getSettings } from "@/lib/settings";
import { getEmblemOverrides, getUiMedia } from "@/lib/site-media";
import { localTraits } from "@/lib/venus-traits-server";
import { createPublicClient } from "@/lib/supabase/public";
import { isTexture, texUrl } from "@/lib/textures";

export const dynamic = "force-dynamic";

/** The pages of the app that work without internet (after the language and /hovapp). */
const PAGES = ["", "/new", "/evening", "/pocket", "/memories", "/plain-portrait", "/arc-people", "/birth-hour", "/missing-number", "/year-agenda", "/stains", "/question", "/vintage", "/paths", "/words", "/houses", "/loved", "/books", "/ask", "/labels", "/letters", "/year", "/saved", "/venus", "/venus/mine", "/portrait", "/venus/looks", "/venus/machine", "/venus/lookbook", "/venus/beauty", "/venus/school", ...LESSONS.map((x) => `/venus/school/${x}`), ...SIGNS.flatMap((s) => [`/venus/${s}`, `/venus/${s}/looks`, `/venus/${s}/beauty`]), "/sheet", "/aspects", "/closet", "/oracle", "/couture", "/numbers-couture", "/matrix-couture", "/library", "/me", "/more", "/moon", "/returns", "/together", "/famous", "/two-minutes", "/lilith", "/animal", "/pet", "/starmap", "/flower", "/after", "/season", "/numbers", "/months", "/tonight", "/jupiter", "/chart", "/chart-couture", "/ruler", "/empty", "/sidereal", "/transits", "/chapter", "/goddesses", "/change", "/sun-rising", "/my-style", "/colours", "/five", "/day", "/travel", "/answers", "/images", "/family", "/home-number", "/court", "/year-cards", "/buy", "/line", "/feast", "/venus-mars", "/life", "/mercury", "/mars", "/world", "/moon-return", "/year-house", "/home-away", "/generations", "/pairings", "/fabrics", "/mending", "/five-pieces", "/necklines", "/dress-for", "/bedroom", "/occasions", "/uniform", "/work", "/mother", "/cabin", "/guest", "/styles", "/rituals", "/diary", "/course", "/course/numbers", "/sos", "/plan", "/suitcase", "/week", "/play", "/wheel", "/audio", "/boards", "/solar", "/sky", "/widget", "/twin", "/scanner", "/scanner/wardrobe", "/self", "/studio", "/reports", "/login"];

let build: { id: string; files: string[]; pics?: string[]; bytes: number } | null = null;
async function programFiles() {
  if (build) return build;
  try {
    build = JSON.parse(await readFile(join(process.cwd(), "public/app-pack.json"), "utf8"));
  } catch {
    build = { id: "", files: [], bytes: 0 };
  }
  return build!;
}

/**
 * What the phone keeps to work without internet: pages, program files and pictures, and `rev`, which changes when the
 * site is published again or something the app shows is edited in the dashboard. Read by lib/offline/pack.ts.
 */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("l") ?? "pl";
  const locale = ["pl", "en", "it"].includes(l) ? l : "pl";
  const [b, i18n, s, oracle, ui, emblems, texts] = await Promise.all([
    programFiles(), getMessages({ locale }).then((m) => i18nVersion(locale, m as Record<string, unknown>)), getSettings(), getOracle(), getUiMedia(), getEmblemOverrides(),
    createPublicClient().from("site_content").select("updated_at").order("updated_at", { ascending: false }).limit(1).maybeSingle().then((r) => (r.data as { updated_at?: string } | null)?.updated_at ?? "", () => ""),
  ]);
  const off = s.appOffline;
  if (s.features.offline === false) return NextResponse.json({ off: true }, { headers: { "Cache-Control": "no-store" } });
  const pics = new Set<string>();
  const add = (...u: (string | null | undefined)[]) => u.forEach((x) => { if (typeof x === "string" && /^(\/|https:\/\/)/.test(x)) pics.add(x); });
  add("/brand/hovapp-192.png", "/brand/hovapp-512.png", s.appBrand.icon, s.hovApp.logo);
  add(...(b.pics ?? []));
  const look = resolveLook(s.appBrand);
  if (RASTER_SETS.includes(look.icons)) add(...[...TAB_KEYS, ...(FULL_SETS.includes(look.icons) ? ["fitting", "scanner"] : [])].map((k) => `/media/tabs/${look.icons}/${k}.webp`));
  if (isTexture(look.bg)) add(texUrl(look.bg, "dark"));
  if (off.decks) for (const d of oracle.decks) add(d.back, d.cover, ...Object.values(d.cards ?? {}).map((c) => localCard(c) ?? c));
  if (off.fabrics) for (const sign of SIGNS) for (const f of localTraits(s.venusTraits, sign, locale).fabrics) { const c = clothOf(f); add(c.flat, c.photo); }
  const raw: string[] = [];
  if (off.fitting && s.hovApp.scan) raw.push(...[s.hovApp.scanFemale, s.hovApp.scanMale].map((u) => u.replace(/^https:\/\/(www\.)?houseofvenus\.pl(?=\/)/, "")));
  const seen = [b.id, i18n, texts, off, s.appBrand, s.hovApp, s.features, s.extras, s.venusTraits, s.appPlans, s.appAreas, s.appPromo, s.sections, s.notices, s.zodiacStyle, s.legal, oracle, ui, emblems];
  const rev = createHash("sha1").update(JSON.stringify(seen)).digest("hex").slice(0, 16);
  return NextResponse.json(
    {
      rev, build: b.id, locale, hours: off.hours,
      docs: [...PAGES, ...(off.fitting ? ["/fitting"] : [])].map((p) => `/${locale}/hovapp${p}`),
      files: [...b.files, `/i18n/${i18n}.js`, "/brand/hov-logo-1.svg"], pics: [...pics], raw, skip: off.fabrics ? [] : ["/media/fabrics/"],
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
