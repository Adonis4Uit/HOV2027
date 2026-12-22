/**
 * Photographic backgrounds of the skins (site: Admin › Theme Site; app: Admin › HOV APP › Design › Backdrop).
 * Each one has a light and a dark picture in /public/media/textures, on the same ground colour as its skin, so the
 * strength can be turned down to nothing without the page changing colour.
 */
export const TEXTURES = ["marble", "nacre", "silk", "damask", "linen"] as const;
export type TextureId = (typeof TEXTURES)[number];
export const isTexture = (v: unknown): v is TextureId => (TEXTURES as readonly string[]).includes(String(v));
export const texUrl = (id: TextureId, mode: "light" | "dark") => `/media/textures/${id}-${mode}.webp`;
/** How strong each one is by default (0–1), light and dark: quiet enough to read on. */
export const TEX_K: Record<TextureId, [number, number]> = { marble: [0.75, 0.85], nacre: [0.6, 0.6], silk: [0.42, 0.5], damask: [0.36, 0.42], linen: [0.5, 0.7] };
export const TEX_NAME: Record<TextureId, Record<"pl" | "en" | "it", string>> = {
  marble: { pl: "Marmur", en: "Marble", it: "Marmo" },
  nacre: { pl: "Masa perłowa", en: "Mother-of-pearl", it: "Madreperla" },
  silk: { pl: "Jedwab", en: "Silk", it: "Seta" },
  damask: { pl: "Adamaszek", en: "Damask", it: "Damasco" },
  linen: { pl: "Len", en: "Linen", it: "Lino" },
};
