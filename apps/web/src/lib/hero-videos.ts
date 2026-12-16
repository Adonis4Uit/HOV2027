/** Video loops for the home hero (Admin › Site editor › Hero video). Client-safe: no server imports. */
const GEN = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/hero-video";

export type HeroVideoKey = "still" | "halo" | "moon" | "atelier" | "garnet" | "salon" | "garden" | "random" | "none";
export type HeroVideo = {
  key: HeroVideoKey;
  /** Empty for "photo only". */
  src: string;
  /** Picture shown while the video loads; null = the hero photo of the site (Admin › Images). */
  poster: string | null;
  label: { pl: string; en: string; it: string };
  /** Where the subject sits in the frame (object-position). */
  focus: string;
};

export const HERO_VIDEOS: HeroVideo[] = [
  { key: "still", src: "/media/hero/hero-loop.mp4", poster: null, focus: "62% 18%", label: { pl: "Ona nieruchoma, aureola się rozświetla", en: "She stays still, the halo lights up", it: "Lei ferma, alone che si accende" } },
  { key: "halo", src: "/media/hero/hero-loop-halo.mp4", poster: null, focus: "62% 18%", label: { pl: "Jaśniejsza, żywsza aureola", en: "Brighter, livelier halo", it: "Alone luminoso più mosso" } },
  { key: "moon", src: `${GEN}/moon.mp4`, poster: `${GEN}/moon.webp`, focus: "55% 20%", label: { pl: "Aksamit pod księżycem nad Warszawą", en: "Velvet under the moon over Warsaw", it: "Velluto sotto la luna di Varsavia" } },
  { key: "atelier", src: `${GEN}/atelier.mp4`, poster: `${GEN}/atelier.webp`, focus: "50% 30%", label: { pl: "Atelier przy świecach i koło zodiaku", en: "Candle-lit atelier and zodiac wheel", it: "Atelier a lume di candela e ruota dello zodiaco" } },
  { key: "garnet", src: `${GEN}/garnet.mp4`, poster: `${GEN}/garnet.webp`, focus: "50% 40%", label: { pl: "Granaty na mapie nieba", en: "Garnets on a star chart", it: "Granati su una carta del cielo" } },
  { key: "salon", src: `${GEN}/salon.mp4`, poster: `${GEN}/salon.webp`, focus: "40% 25%", label: { pl: "Salon luster i perły", en: "Mirror salon and pearls", it: "Salotto di specchi e perle" } },
  { key: "garden", src: `${GEN}/garden.mp4`, poster: `${GEN}/garden.webp`, focus: "60% 25%", label: { pl: "Szmaragdowy płaszcz wśród planet", en: "Emerald coat among the planets", it: "Cappotto smeraldo tra i pianeti" } },
  { key: "random", src: "", poster: null, focus: "50% 25%", label: { pl: "Za każdym razem inne (losowo)", en: "A different one each visit (shuffle)", it: "Ogni visita uno diverso (a caso)" } },
  { key: "none", src: "", poster: null, focus: "62% 18%", label: { pl: "Tylko zdjęcie, bez wideo", en: "Photo only, no video", it: "Solo foto, senza video" } },
];

export const HERO_KEYS = HERO_VIDEOS.map((v) => v.key);
export const heroVideoOf = (k: string | undefined) => HERO_VIDEOS.find((v) => v.key === k) ?? HERO_VIDEOS[0]!;

/** "random" picks one of the loops (not the photo-only choice) for this visit. */
export function pickHeroVideo(k: string | undefined): HeroVideo {
  if (k === "random") {
    const pool = HERO_VIDEOS.filter((v) => v.src);
    return pool[Math.floor(Math.random() * pool.length)]!;
  }
  return heroVideoOf(k);
}
