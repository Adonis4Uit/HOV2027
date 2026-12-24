/**
 * The profile picture made with the emblem of a sign (idea 38). It is kept as a short word instead of a file, «emblem:libra:night», so a new emblem
 * loaded in Admin › Images shows at once everywhere. Where it lives: `user_metadata.avatar` of the account (header, menu, HOV APP) and, for those
 * who are in the Salon, `community_profiles.avatar_url`. A photo is a plain address of the «avatars» storage.
 */
import { SIGNS, type Sign } from "@hov/astro/zodiac";

export const FACE_BG = ["night", "ivory", "wine", "blue", "own"] as const;
export type FaceBg = (typeof FACE_BG)[number];
export type EmblemFace = { sign: Sign; bg: FaceBg };

/** Dark middle, darker rim; «own» takes the colours of the sign (lib/venus-traits.ts). */
export const FACE_FILL: Record<Exclude<FaceBg, "own">, string> = {
  night: "radial-gradient(circle at 50% 35%, #2B2136, #0C0B0D 78%)",
  ivory: "radial-gradient(circle at 50% 35%, #FFFDF7, #EADFC9 88%)",
  wine: "radial-gradient(circle at 50% 35%, #8A2F50, #3F1024 85%)",
  blue: "radial-gradient(circle at 50% 35%, #35508C, #101A38 85%)",
};

export const faceValue = (sign: Sign, bg: FaceBg) => `emblem:${sign}:${bg}`;
export function parseFace(v: unknown): EmblemFace | null {
  if (typeof v !== "string" || !v.startsWith("emblem:")) return null;
  const [, s, b] = v.split(":");
  const sign = SIGNS.find((x) => x === s);
  return sign ? { sign, bg: FACE_BG.find((x) => x === b) ?? "night" } : null;
}
/** Only an emblem or a picture of our own storage: anything else written in the account is ignored. */
export const safeFace = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  if (parseFace(v)) return v;
  return /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/avatars\/[\w./%-]+$/i.test(v) ? v : null;
};
