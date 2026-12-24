/**
 * Idea 40: the look a member chooses for herself (Account › Settings, HOV APP › Me): one of the skins of the site and one pair of
 * typefaces, kept in `profiles.look` = { skin, font }. What members may choose is decided in Admin › Theme Site (`member_look`).
 */
import type { L3 } from "@/lib/app-brand";

export type MyLook = { skin?: string; font?: string; voice?: Voice };
/** Idea 36: how the horoscope and the card of the day speak to her (texts: namespace `Voice`). Nothing chosen = the voice of the house. */
export const VOICES = ["soft", "direct", "wry"] as const;
export type Voice = (typeof VOICES)[number];
export const isVoice = (v: unknown): v is Voice => VOICES.includes(v as Voice);
export type MemberLook = { /** null = all of them */ skins: string[] | null; fonts: string[] | null };
export const MEMBER_LOOK: MemberLook = { skins: null, fonts: null };

const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
/** Titles and text: the families are already declared by lib/app-fonts.ts; a browser downloads only the ones it shows. */
export type MyFont = { id: string; name: L3; faces: string; display: string; body: string; /** Keeps wide capitals inside the lines written for Bodoni. */ adjust?: string };
export const MY_FONTS: MyFont[] = [
  { id: "romantic", name: l("Romantyczny", "Romantic", "Romantico"), faces: "Playfair Display · Jost", display: "var(--font-app-playfair)", body: "var(--font-app-jost)" },
  { id: "literary", name: l("Literacki", "Literary", "Letterario"), faces: "Cormorant Garamond · Manrope", display: "var(--font-app-cormorant)", body: "var(--font-app-manrope)" },
  { id: "modern", name: l("Nowoczesny", "Modern", "Moderno"), faces: "Inter Tight · Manrope", display: "var(--font-app-inter)", body: "var(--font-app-manrope)", adjust: ".44" },
  { id: "geometric", name: l("Geometryczny", "Geometric", "Geometrico"), faces: "Jost · Jost", display: "var(--font-app-jost)", body: "var(--font-app-jost)" },
  { id: "classical", name: l("Klasyczny", "Classical", "Classico"), faces: "Cinzel · Jost", display: "var(--font-app-cinzel)", body: "var(--font-app-jost)", adjust: ".42" },
];

const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 40) : null);
export const normalizeMemberLook = (v: unknown): MemberLook => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { skins: list(o.skins), fonts: list(o.fonts) };
};
export const normalizeMyLook = (v: unknown): MyLook => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, id = (x: unknown) => (typeof x === "string" && /^[a-z0-9-]{1,24}$/.test(x) ? x : undefined);
  return { ...(id(o.skin) ? { skin: id(o.skin) } : {}), ...(id(o.font) ? { font: id(o.font) } : {}), ...(isVoice(o.voice) ? { voice: o.voice } : {}) };
};
/** Only what the house still offers. */
export const allowedLook = (m: MyLook, a: MemberLook): MyLook => ({
  ...(m.skin && (!a.skins || a.skins.includes(m.skin)) ? { skin: m.skin } : {}),
  ...(m.font && MY_FONTS.some((f) => f.id === m.font) && (!a.fonts || a.fonts.includes(m.font)) ? { font: m.font } : {}),
  ...(m.voice ? { voice: m.voice } : {}),
});
export const myFontVars = (id?: string): Record<string, string> | null => {
  const f = MY_FONTS.find((x) => x.id === id);
  return f ? { "--font-bodoni": f.display, "--font-inter-tight": f.body } : null;
};
export const myFontCss = (id?: string): string => {
  const f = MY_FONTS.find((x) => x.id === id);
  return f ? `html:root{--font-bodoni:${f.display};--font-inter-tight:${f.body}}${f.adjust ? `.font-display{font-size-adjust:${f.adjust}}` : ""}` : "";
};
