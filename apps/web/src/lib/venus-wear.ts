import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { signsForColor } from "./look";
import type { Garment, GarmentFinish } from "./tryon";

/**
 * What each Venus sign reaches for in a wardrobe: the cloths it loves. Used by the fitting room to say whether
 * a piece is in tune with a sign, and to dress the mannequin in a look for that sign.
 */
export const SIGN_FABRICS: Record<Sign, readonly GarmentFinish[]> = {
  aries: ["leather", "denim", "patent", "cotton"],
  taurus: ["velvet", "wool", "silk", "knit"],
  gemini: ["cotton", "linen", "chiffon", "silk"],
  cancer: ["silk", "knit", "pearl", "satin"],
  leo: ["velvet", "satin", "sequin", "metal"],
  virgo: ["linen", "cotton", "wool", "herringbone"],
  libra: ["silk", "chiffon", "satin", "pearl"],
  scorpio: ["leather", "velvet", "satin", "patent"],
  sagittarius: ["denim", "knit", "leather", "wool"],
  capricorn: ["wool", "tweed", "herringbone", "leather"],
  aquarius: ["metal", "patent", "sequin", "denim"],
  pisces: ["chiffon", "silk", "pearl", "satin"],
};
const fabricOf = (f: GarmentFinish): GarmentFinish => (f === "matte" ? "cotton" : f);
/** Black, white, ivory, grey: colours every sign can wear. */
export function isNeutral(hex: string): boolean {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16), mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx - mn < 26 || (mx > 215 && mx - mn < 40);
}
export type Verdict = "tune" | "ok" | "off";
export type PieceReading = { score: number; verdict: Verdict; /** Why: named in the dashboard for this sign, its colour, its cloth, a neutral. */ why: ("named" | "colour" | "fabric" | "neutral")[] };
/** How far one piece agrees with a Venus sign (0–8). */
export function readPiece(g: Garment, sign: Sign): PieceReading {
  const why: PieceReading["why"] = [];
  let score = 0;
  const own = (g.venus ?? []).filter((s): s is Sign => (SIGNS as readonly string[]).includes(s)), at = own.indexOf(sign);
  if (at >= 0) { score += 3 - Math.min(2, at); why.push("named"); }
  const rank = signsForColor(g.color).indexOf(sign);
  if (rank >= 0 && rank < 4) { score += rank === 0 ? 3 : rank === 1 ? 2 : 1; why.push("colour"); }
  else if (isNeutral(g.color)) { score += 1; why.push("neutral"); }
  if (SIGN_FABRICS[sign].includes(fabricOf(g.finish))) { score += 2; why.push("fabric"); }
  return { score, verdict: score >= 4 ? "tune" : score >= 2 ? "ok" : "off", why };
}
/** The whole look against a sign, 0–100 (clothes weigh twice what accessories do). */
export function lookScore(wear: Garment[], sign: Sign): number {
  let s = 0, w = 0;
  for (const g of wear) { const k = g.category === "hat" || g.category === "shoes" || g.category === "jewelry" ? 1 : 2; s += Math.min(6, readPiece(g, sign).score) * k; w += 6 * k; }
  return w ? Math.round((s / w) * 100) : 0;
}
/**
 * A look for a sign from the pieces at hand: the dress, or the top and the bottom, that agree with it most; a
 * jacket or coat and a hat when they truly belong; the best shoes and one jewel.
 */
export function lookFor(sign: Sign, garments: Garment[], gender: "female" | "male"): string[] {
  const ok = garments.filter((g) => g.visible !== false && (g.gender === gender || g.gender === "unisex"));
  const best = (cat: string, min = 0) => ok.filter((g) => g.category === cat).map((g) => ({ g, s: readPiece(g, sign).score })).sort((a, b) => b.s - a.s || a.g.sort - b.g.sort).find((x) => x.s >= min) ?? null;
  const dress = gender === "female" ? best("dress") : null, top = best("top"), bottom = [best("trousers"), best("skirt")].filter((x): x is NonNullable<typeof x> => !!x && (gender === "female" || x.g.category !== "skirt")).sort((a, b) => b.s - a.s)[0] ?? null;
  const out: string[] = [];
  const two = (top?.s ?? 0) + (bottom?.s ?? 0);
  if (dress && (!bottom || dress.s * 2 >= two)) out.push(dress.g.slug);
  else { if (top) out.push(top.g.slug); if (bottom) out.push(bottom.g.slug); }
  const outer = [best("jacket", out.length ? 3 : 0), best("coat", out.length ? 3 : 0)].filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.s - a.s)[0];
  if (outer) out.push(outer.g.slug);
  const shoes = best("shoes"), hat = best("hat", 3), jewel = best("jewelry", 1);
  if (shoes) out.push(shoes.g.slug);
  if (hat) out.push(hat.g.slug);
  if (jewel) out.push(jewel.g.slug);
  return out;
}
/** The unworn piece that would do most for a sign in place of the one that agrees least. */
export function swapFor(sign: Sign, wear: Garment[], garments: Garment[], gender: "female" | "male"): { out: Garment; in: Garment } | null {
  const worst = wear.map((g) => ({ g, s: readPiece(g, sign).score })).sort((a, b) => a.s - b.s)[0];
  if (!worst || worst.s >= 4) return null;
  const worn = new Set(wear.map((g) => g.slug));
  const cand = garments.filter((g) => g.visible !== false && !worn.has(g.slug) && g.category === worst.g.category && (g.gender === gender || g.gender === "unisex")).map((g) => ({ g, s: readPiece(g, sign).score })).sort((a, b) => b.s - a.s)[0];
  return cand && cand.s > worst.s + 1 ? { out: worst.g, in: cand.g } : null;
}
