import { SITE_URL } from "./site-url";
/** Video loops for the home hero (Admin › Site editor › Hero video). Client-safe: no server imports. */
const GEN = `${SITE_URL}/gen/hero-video`;
/** Light copies on the site server (0.2–0.5 MB instead of 2.5–3.3; the originals are still in Storage, gen/hero-video). */
const LIGHT = `${SITE_URL}/files/media/gen/hero-video`;

export type HeroVideoKey = "still" | "halo" | "moon" | "atelier" | "garnet" | "salon" | "garden" | "m_home" | "n_home" | "m_gallery" | "m_terrace" | "m_sofa" | "n_moon" | "n_sphere" | "n_curtain" | "random" | "none";
/** Picture-set style of a loop: d1 = modern (bright), d2 = classic (the first, darker loops), d3 = modern classic. */
export type VideoSet = "d1" | "d2" | "d3";
/** Admin › Site editor › Hero video › «Video set»: custom = the choices made one by one (as before); a set = every place
 * plays that style; mix = a style per place (always the same for a place). */
export type VideoPick = "custom" | VideoSet | "mix";
export const VIDEO_PICKS: VideoPick[] = ["custom", "d1", "d2", "d3", "mix"];
export type HeroVideo = {
  key: HeroVideoKey;
  /** Empty for "photo only". */
  src: string;
  /** Picture shown while the video loads; null = the hero photo of the site (Admin › Images). */
  poster: string | null;
  label: { pl: string; en: string; it: string };
  /** Where the subject sits in the frame (object-position). */
  focus: string;
  /** Style set of the loop (default d2, the classic ones). */
  set?: VideoSet;
};

export const HERO_VIDEOS: HeroVideo[] = [
  { key: "still", src: "/media/hero/hero-loop.mp4", poster: null, focus: "62% 18%", label: { pl: "Ona nieruchoma, aureola się rozświetla", en: "She stays still, the halo lights up", it: "Lei ferma, alone che si accende" } },
  { key: "halo", src: "/media/hero/hero-loop-halo.mp4", poster: null, focus: "62% 18%", label: { pl: "Jaśniejsza, żywsza aureola", en: "Brighter, livelier halo", it: "Alone luminoso più mosso" } },
  { key: "moon", src: `${GEN}/moon.mp4`, poster: `${GEN}/moon.webp`, focus: "55% 20%", label: { pl: "Aksamit pod księżycem nad Warszawą", en: "Velvet under the moon over Warsaw", it: "Velluto sotto la luna di Varsavia" } },
  { key: "atelier", src: `${GEN}/atelier.mp4`, poster: `${GEN}/atelier.webp`, focus: "50% 30%", label: { pl: "Atelier przy świecach i koło zodiaku", en: "Candle-lit atelier and zodiac wheel", it: "Atelier a lume di candela e ruota dello zodiaco" } },
  { key: "garnet", src: `${GEN}/garnet.mp4`, poster: `${GEN}/garnet.webp`, focus: "50% 40%", label: { pl: "Granaty na mapie nieba", en: "Garnets on a star chart", it: "Granati su una carta del cielo" } },
  { key: "salon", src: `${GEN}/salon.mp4`, poster: `${GEN}/salon.webp`, focus: "40% 25%", label: { pl: "Salon luster i perły", en: "Mirror salon and pearls", it: "Salotto di specchi e perle" } },
  { key: "garden", src: `${GEN}/garden.mp4`, poster: `${GEN}/garden.webp`, focus: "60% 25%", label: { pl: "Szmaragdowy płaszcz wśród planet", en: "Emerald coat among the planets", it: "Cappotto smeraldo tra i pianeti" } },
  { key: "m_home", set: "d1", src: `${LIGHT}/m-home.light.mp4`, poster: `${GEN}/m-home.jpg`, focus: "35% 30%", label: { pl: "Nowoczesna: płaszcz w słońcu", en: "Modern: cream coat in the sun", it: "Moderno: cappotto chiaro al sole" } },
  { key: "n_home", set: "d3", src: `${LIGHT}/n-home.light.mp4`, poster: `${GEN}/n-home.jpg`, focus: "30% 25%", label: { pl: "Nowoczesna klasyka: złota aureola", en: "Modern classic: golden halo", it: "Classico moderno: aureola dorata" } },
  { key: "m_gallery", set: "d1", src: `${LIGHT}/p-m1.light.mp4`, poster: `${GEN}/p-m1.jpg`, focus: "45% 30%", label: { pl: "Nowoczesna: galeria i złota kula", en: "Modern: white gallery, golden sphere", it: "Moderno: galleria bianca e sfera dorata" } },
  { key: "m_terrace", set: "d1", src: `${LIGHT}/p-m2.light.mp4`, poster: `${GEN}/p-m2.jpg`, focus: "60% 30%", label: { pl: "Nowoczesna: taras nad miastem", en: "Modern: rooftop over the city", it: "Moderno: terrazza sulla città" } },
  { key: "m_sofa", set: "d1", src: `${LIGHT}/p-m3.light.mp4`, poster: `${GEN}/p-m3.jpg`, focus: "70% 40%", label: { pl: "Nowoczesna: satyna na sofie", en: "Modern: satin on the sofa", it: "Moderno: raso sul divano" } },
  { key: "n_moon", set: "d3", src: `${LIGHT}/p-n1.light.mp4`, poster: `${GEN}/p-n1.jpg`, focus: "45% 30%", label: { pl: "Nowoczesna klasyka: trencz pod księżycem", en: "Modern classic: trench under the moon", it: "Classico moderno: trench sotto la luna" } },
  { key: "n_sphere", set: "d3", src: `${LIGHT}/p-n2.light.mp4`, poster: `${GEN}/p-n2.jpg`, focus: "60% 30%", label: { pl: "Nowoczesna klasyka: szmaragd i sfera", en: "Modern classic: emerald and sphere", it: "Classico moderno: smeraldo e sfera" } },
  { key: "n_curtain", set: "d3", src: `${LIGHT}/p-n3.light.mp4`, poster: `${GEN}/p-n3.jpg`, focus: "60% 30%", label: { pl: "Nowoczesna klasyka: aksamit i świece", en: "Modern classic: velvet and candles", it: "Classico moderno: velluto e candele" } },
  { key: "random", src: "", poster: null, focus: "50% 25%", label: { pl: "Za każdym razem inne (losowo)", en: "A different one each visit (shuffle)", it: "Ogni visita uno diverso (a caso)" } },
  { key: "none", src: "", poster: null, focus: "62% 18%", label: { pl: "Tylko zdjęcie, bez wideo", en: "Photo only, no video", it: "Solo foto, senza video" } },
];

export const HERO_KEYS = HERO_VIDEOS.map((v) => v.key);
export const setOfVideo = (v: HeroVideo): VideoSet => v.set ?? "d2";
/** The loops of a style set. */
export const videosOfSet = (set: VideoSet) => HERO_VIDEOS.filter((v) => v.src && setOfVideo(v) === set);
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/**
 * The loop of a place («home» or a page key) under the chosen video set. `chosen` = the one picked for that place by hand.
 * A set keeps the hand-picked loop when it already belongs to that set, otherwise takes one of the set (stable per place).
 */
export function videoForPlace(pick: VideoPick | undefined, chosen: HeroVideoKey, place: string): HeroVideoKey {
  if (!pick || pick === "custom" || chosen === "none") return chosen;
  const set: VideoSet = pick === "mix" ? (["d1", "d2", "d3"] as const)[hash(place) % 3]! : pick;
  const cur = HERO_VIDEOS.find((v) => v.key === chosen);
  if (cur?.src && setOfVideo(cur) === set) return chosen;
  const pool = videosOfSet(set);
  if (!pool.length) return chosen;
  if (place === "home" && set === "d2") return "still";
  return pool[hash(place) % pool.length]!.key;
}
export const heroVideoOf = (k: string | undefined) => HERO_VIDEOS.find((v) => v.key === k) ?? HERO_VIDEOS[0]!;

/** "random" picks one of the loops (not the photo-only choice) for this visit. */
export function pickHeroVideo(k: string | undefined): HeroVideo {
  if (k === "random") {
    const pool = HERO_VIDEOS.filter((v) => v.src);
    return pool[Math.floor(Math.random() * pool.length)]!;
  }
  return heroVideoOf(k);
}
