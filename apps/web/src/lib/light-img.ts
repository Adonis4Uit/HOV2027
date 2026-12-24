/**
 * The right size of a picture for a plain <img>: `<img {...lightImg(src, 180)} alt="" />`, where 180 is how wide it is shown.
 * The site makes the light copy (WebP) and keeps it; addresses it cannot resize (drawings, a photo just taken) pass as they are.
 * The offline copy of the HOV APP knows these addresses too (public/sw.js, fromPack).
 */
const WIDTHS = [64, 96, 128, 192, 256, 384, 390, 640, 828, 1080, 1440, 1920]; // next.config.ts: imageSizes + deviceSizes
const HOUSE = "https://houseofvenus.pl";
/** The house's pictures in Storage: asked through /gen, which gives the copy of the site server (lib/home-url.ts). */
const GEN_FAR = /^https:\/\/kwtphyuywrnlxulanqsd\.supabase\.co\/storage\/v1\/object\/public\/media\/gen\//;
const CAN = /^(?:\/(?:media|_next\/static\/media)\/|https:\/\/houseofvenus\.pl\/(?:files|gen)\/|https:\/\/kwtphyuywrnlxulanqsd\.supabase\.co\/storage\/v1\/object\/public\/)[^?#]+\.(?:jpe?g|png|webp)$/i;

export function lightUrl(src: string, width: number, q: 40 | 75 | 85 | 90 = 75): string {
  const u = src.replace(/^https:\/\/www\.houseofvenus\.pl/, HOUSE).replace(/^\/(files|gen)\//, `${HOUSE}/$1/`).replace(GEN_FAR, `${HOUSE}/gen/`);
  return CAN.test(u) ? `/_next/image?url=${encodeURIComponent(u)}&w=${WIDTHS.find((w) => w >= width) ?? 1920}&q=${q}` : src;
}

export function lightImg(src: string | undefined, width: number): { src: string | undefined; srcSet?: string } {
  if (!src) return { src };
  const one = lightUrl(src, width), two = lightUrl(src, width * 2);
  return one === src ? { src } : { src: one, srcSet: one === two ? undefined : `${one} 1x, ${two} 2x` };
}

/** A map of a planet for a 3D scene: a quarter of the weight on phones, where the globe is small. */
export const planetMap = (url: string, big = false) => lightUrl(url, matchMedia("(pointer: coarse)").matches ? (big ? 1440 : 1080) : 1920);
