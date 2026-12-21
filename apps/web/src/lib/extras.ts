/**
 * Settings of the extra features (Admin › Extras › Settings). One key in site_settings: "extras".
 * Every value has a default here and a "back to default" button in the dashboard; the database
 * functions (cart hold, birthday gift, Venus mail, looks) read the same key.
 */
type L3 = { pl: string; en: string; it: string };

export type ExtrasSettings = {
  /** Look of the Extra page tiles: «classic» (plain background, default) or «images» (a picture fading in from the left). */
  theme: "classic" | "images";
  /** «With pictures»: where the picture starts, in % of the tile width from the left (the text keeps to the left of it). */
  picStart: number;
  /** «With pictures»: a soft veil in the tile colour behind the text, so it always reads over the picture. */
  picVeil: boolean;
  /** Minutes a unique piece stays in someone's basket before others can take it. */
  holdMinutes: number;
  /** Show "N people are looking at this piece" from this many viewers up (1 = always). */
  watchersFrom: number;
  /** Days the birthday code stays valid at least. */
  birthdayDays: number;
  /** Send the "Venus changes sign" e-mail this many days before (0 = on the day). */
  venusDaysBefore: number;
  /** Looks of the week go public at once (no approval). */
  lookAuto: boolean;
  /** The style challenge of each month ("01"…"12"); empty months use the built-in ones. */
  challenges: Record<string, L3>;
  /** Home A/B test: share of visitors who see version B (0-100) and what B changes. */
  ab: { share: number; variant: "shopFirst" | "venusFirst" | "quietHero" };
  /** Reading speed of the audio horoscope (0.7-1.3). */
  audioRate: number;
  /** Gift delivery: first possible day from today, and the furthest one. */
  giftMinDays: number;
  giftMaxDays: number;
};

export const CHALLENGES_DEFAULT: Record<string, L3> = {
  "01": { pl: "Jedna rzecz vintage na każdy dzień tygodnia.", en: "One vintage piece every day of the week.", it: "Un capo vintage per ogni giorno della settimana." },
  "02": { pl: "Czerwień Wenus: jeden szczegół w kolorze wina.", en: "Venus red: one detail the colour of wine.", it: "Rosso di Venere: un dettaglio color vino." },
  "03": { pl: "Wiosenne warstwy: płaszcz, sweter i jedwab razem.", en: "Spring layers: coat, knit and silk together.", it: "Strati di primavera: cappotto, maglia e seta insieme." },
  "04": { pl: "Monochrom od stóp do głów w odcieniu Twojej Wenus.", en: "Head-to-toe monochrome in your Venus colour.", it: "Monocromo dalla testa ai piedi nel colore della tua Venere." },
  "05": { pl: "Kwiatowy wzór z innej dekady.", en: "A floral print from another decade.", it: "Una stampa floreale di un altro decennio." },
  "06": { pl: "Len i biel: lato bez nowych zakupów.", en: "Linen and white: a summer without new buying.", it: "Lino e bianco: un'estate senza nuovi acquisti." },
  "07": { pl: "Jedna biżuteria, trzy stylizacje.", en: "One jewel, three looks.", it: "Un gioiello, tre look." },
  "08": { pl: "Stylizacja inspirowana zdjęciem z rodzinnego albumu.", en: "A look inspired by a photo from the family album.", it: "Un look ispirato a una foto dell'album di famiglia." },
  "09": { pl: "Powrót marynarki: jedna, nosiona na pięć sposobów.", en: "The blazer returns: one, worn five ways.", it: "Torna la giacca: una sola, indossata in cinque modi." },
  "10": { pl: "Faktury jesieni: wełna, zamsz, sztruks.", en: "Autumn textures: wool, suede, corduroy.", it: "Texture d'autunno: lana, scamosciato, velluto a coste." },
  "11": { pl: "Czerń, ale nigdy nudna: trzy faktury w czerni.", en: "Black, never dull: three textures in black.", it: "Nero, mai noioso: tre texture in nero." },
  "12": { pl: "Wieczór w złocie: jeden błysk na święta.", en: "An evening in gold: one shine for the holidays.", it: "Una sera in oro: un bagliore per le feste." },
};

export const EXTRAS_DEFAULT: ExtrasSettings = {
  theme: "classic",
  picStart: 50,
  picVeil: true,
  holdMinutes: 15,
  watchersFrom: 1,
  birthdayDays: 14,
  venusDaysBefore: 0,
  lookAuto: false,
  challenges: {},
  ab: { share: 50, variant: "shopFirst" },
  audioRate: 0.95,
  giftMinDays: 3,
  giftMaxDays: 90,
};

const num = (v: unknown, lo: number, hi: number, d: number) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.min(hi, Math.max(lo, Number(v))) : d);

export function normalizeExtras(v: unknown): ExtrasSettings {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const ch = (o.challenges && typeof o.challenges === "object" ? o.challenges : {}) as Record<string, Partial<L3>>;
  const challenges: Record<string, L3> = {};
  for (const [k, x] of Object.entries(ch)) {
    if (!/^(0[1-9]|1[0-2])$/.test(k) || !x) continue;
    const t = { pl: String(x.pl ?? "").slice(0, 300), en: String(x.en ?? "").slice(0, 300), it: String(x.it ?? "").slice(0, 300) };
    if (t.pl || t.en || t.it) challenges[k] = t;
  }
  const ab = (o.ab && typeof o.ab === "object" ? o.ab : {}) as Record<string, unknown>;
  const giftMin = Math.round(num(o.giftMinDays, 2, 30, EXTRAS_DEFAULT.giftMinDays));
  return {
    theme: o.theme === "images" ? "images" : "classic",
    picStart: Math.round(num(o.picStart, 30, 75, EXTRAS_DEFAULT.picStart)),
    picVeil: o.picVeil !== false,
    holdMinutes: Math.round(num(o.holdMinutes, 1, 120, EXTRAS_DEFAULT.holdMinutes)),
    watchersFrom: Math.round(num(o.watchersFrom, 1, 20, EXTRAS_DEFAULT.watchersFrom)),
    birthdayDays: Math.round(num(o.birthdayDays, 1, 60, EXTRAS_DEFAULT.birthdayDays)),
    venusDaysBefore: Math.round(num(o.venusDaysBefore, 0, 7, EXTRAS_DEFAULT.venusDaysBefore)),
    lookAuto: o.lookAuto === true,
    challenges,
    ab: { share: Math.round(num(ab.share, 0, 100, 50)), variant: (["shopFirst", "venusFirst", "quietHero"] as const).find((x) => x === ab.variant) ?? "shopFirst" },
    audioRate: num(o.audioRate, 0.7, 1.3, EXTRAS_DEFAULT.audioRate),
    giftMinDays: giftMin,
    giftMaxDays: Math.max(giftMin + 1, Math.round(num(o.giftMaxDays, 7, 120, EXTRAS_DEFAULT.giftMaxDays))),
  };
}

/** The challenge of a month ("YYYY-MM"), in the visitor's language. */
export function challengeOf(month: string, locale: string, s: ExtrasSettings): string {
  const m = month.slice(5, 7);
  const c = s.challenges[m] ?? CHALLENGES_DEFAULT[m] ?? CHALLENGES_DEFAULT["01"]!;
  const l = (["pl", "en", "it"] as const).find((x) => x === locale) ?? "en";
  return c[l] || CHALLENGES_DEFAULT[m]?.[l] || c.en;
}

/** ISO week like the database ("2026-W51"), for looks of the week. */
export function isoWeek(d = new Date()): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86_400_000 + 1) / 7);
  return `${y}-W${String(w).padStart(2, "0")}`;
}
export function prevWeek(w: string): string {
  const [y, n] = w.split("-W").map(Number) as [number, number];
  // Thursday of that ISO week, minus 7 days.
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const mon = new Date(jan4.getTime() - ((jan4.getUTCDay() || 7) - 1) * 86_400_000 + (n - 1) * 7 * 86_400_000);
  return isoWeek(new Date(mon.getTime() - 7 * 86_400_000 + 3 * 86_400_000));
}

/** A stable id for this browser (cart hold, "someone is looking"), never linked to a person. */
export function viewerId(): string {
  try {
    let v = localStorage.getItem("hov.viewer");
    if (!v || v.length < 8) {
      v = crypto.randomUUID();
      localStorage.setItem("hov.viewer", v);
    }
    return v;
  } catch {
    return "anon-" + Math.random().toString(36).slice(2, 12);
  }
}

/** Version B of the home page: the same blocks, in another order (or a quieter top). Version A is the dashboard's order. */
export function abHomeOrder<T extends { key: string; visible: boolean }>(blocks: T[], variant: ExtrasSettings["ab"]["variant"]): T[] {
  const list = [...blocks];
  const lift = (keys: string[]) => {
    const moved = list.filter((b) => keys.includes(b.key));
    const rest = list.filter((b) => !keys.includes(b.key));
    const at = Math.max(0, rest.findIndex((b) => b.key === "hero") + 1);
    return [...rest.slice(0, at), ...moved, ...rest.slice(at)];
  };
  if (variant === "shopFirst") return lift(["arrivals", "drop"]);
  if (variant === "venusFirst") return lift(["venusNow", "calculator"]);
  // quietHero: no big hero and no ribbon: the page opens with the sky of today and the manifesto.
  return list.filter((b) => b.key !== "hero" && b.key !== "marquee" && b.key !== "transit");
}
