/**
 * What is free and what is paid in the HOV APP (Admin › HOV APP › Access and prices).
 * Each feature ("kind") has a rule: free, Premium only, credits only, or Premium-or-credits ("either"),
 * a cost in credits, and whether the credits open it once for good or every time it is used.
 * The database function `app_gate` reads the same settings (`app_plans.gates`), so the rule is enforced on the server.
 * Administrators always see everything open (unless they are simulating a test profile).
 */
type L3 = { pl: string; en: string; it: string };
export type GateMode = "free" | "premium" | "credits" | "either";
export type GatePer = "once" | "use";
export type Gate = { mode: GateMode; cost: number; per: GatePer };
export type AccessGroup = "scanner" | "astro" | "extras" | "deep";

type Def = { kind: string; group: AccessGroup; label: L3; def: Gate };

export const ACCESS_DEFS = [
  { kind: "selfscan", group: "scanner", label: { pl: "Pełny odczyt skanu (wszystkie ekrany)", en: "Full scan reading (every screen)", it: "Lettura completa dello scan (tutte le schermate)" }, def: { mode: "either", cost: 10, per: "once" } },
  { kind: "scanCompare", group: "scanner", label: { pl: "Przed i po", en: "Before and after", it: "Prima e dopo" }, def: { mode: "either", cost: 5, per: "once" } },
  { kind: "scanLive", group: "scanner", label: { pl: "Kolory na żywo", en: "Live colours", it: "Colori dal vivo" }, def: { mode: "either", cost: 8, per: "once" } },
  { kind: "scanCouple", group: "scanner", label: { pl: "Skaner dla par", en: "Couple scanner", it: "Scanner di coppia" }, def: { mode: "either", cost: 5, per: "use" } },
  { kind: "wardrobeScan", group: "scanner", label: { pl: "Skan ubrania", en: "Garment check", it: "Scansione di un capo" }, def: { mode: "either", cost: 3, per: "use" } },
  { kind: "scanHistory", group: "scanner", label: { pl: "Historia skanów", en: "Scan history", it: "Storico delle scansioni" }, def: { mode: "free", cost: 0, per: "once" } },
  { kind: "paletteShop", group: "scanner", label: { pl: "Rzeczy z Twojej palety", en: "Pieces in your palette", it: "I pezzi della tua palette" }, def: { mode: "free", cost: 0, per: "once" } },
  { kind: "matrix", group: "astro", label: { pl: "Cała Matryca", en: "The whole Matrix", it: "Tutta la Matrice" }, def: { mode: "either", cost: 20, per: "once" } },
  { kind: "compat", group: "astro", label: { pl: "Zgodność dwóch osób", en: "Compatibility of two people", it: "Compatibilità di due persone" }, def: { mode: "either", cost: 10, per: "use" } },
  { kind: "tarot", group: "astro", label: { pl: "Rozkład pięciu kart", en: "Five-card spread", it: "Stesa di cinque carte" }, def: { mode: "either", cost: 5, per: "use" } },
  { kind: "natalWheel", group: "astro", label: { pl: "Interaktywny horoskop urodzeniowy", en: "Interactive birth chart", it: "Tema natale interattivo" }, def: { mode: "either", cost: 10, per: "once" } },
  { kind: "solarReturn", group: "astro", label: { pl: "Powrót Słońca (rok od urodzin)", en: "Solar return (your birthday year)", it: "Ritorno solare (l'anno dal compleanno)" }, def: { mode: "either", cost: 15, per: "use" } },
  { kind: "weeklyAudio", group: "astro", label: { pl: "Horoskop tygodnia w audio", en: "Weekly horoscope audio", it: "Oroscopo della settimana in audio" }, def: { mode: "premium", cost: 0, per: "once" } },
  { kind: "course", group: "astro", label: { pl: "Kurs „Astrologia stylu”", en: "“Astrology of style” course", it: "Corso «Astrologia dello stile»" }, def: { mode: "either", cost: 30, per: "once" } },
  { kind: "cardStats", group: "astro", label: { pl: "Dziennik kart ze statystykami", en: "Card diary with statistics", it: "Diario delle carte con statistiche" }, def: { mode: "premium", cost: 0, per: "once" } },
  { kind: "voiceReading", group: "extras", label: { pl: "Czytanie dnia na głos", en: "Reading of the day aloud", it: "Lettura del giorno a voce" }, def: { mode: "free", cost: 0, per: "once" } },
  { kind: "venusTwin", group: "extras", label: { pl: "Bliźniaczki Wenus", en: "Venus twins", it: "Gemelle di Venere" }, def: { mode: "premium", cost: 0, per: "once" } },
  { kind: "rituals", group: "extras", label: { pl: "Rytuały nowiu i pełni", en: "New and full moon rituals", it: "Rituali di luna nuova e piena" }, def: { mode: "free", cost: 0, per: "once" } },
  { kind: "wallpaper", group: "extras", label: { pl: "Tapeta dnia", en: "Wallpaper of the day", it: "Sfondo del giorno" }, def: { mode: "free", cost: 0, per: "once" } },
  { kind: "deep.matrix", group: "deep", label: { pl: "Głęboki odczyt Matrycy", en: "Deep reading of the Matrix", it: "Lettura profonda della Matrice" }, def: { mode: "credits", cost: 15, per: "use" } },
  { kind: "deep.compat", group: "deep", label: { pl: "Głęboki odczyt zgodności", en: "Deep compatibility reading", it: "Lettura profonda della compatibilità" }, def: { mode: "credits", cost: 12, per: "use" } },
  { kind: "deep.tarot", group: "deep", label: { pl: "Głęboki odczyt kart", en: "Deep tarot reading", it: "Lettura profonda dei tarocchi" }, def: { mode: "credits", cost: 8, per: "use" } },
  { kind: "deep.solar", group: "deep", label: { pl: "Głęboki odczyt Powrotu Słońca", en: "Deep solar return reading", it: "Lettura profonda del ritorno solare" }, def: { mode: "credits", cost: 12, per: "use" } },
  { kind: "deep.scan", group: "deep", label: { pl: "Głęboki odczyt skanu", en: "Deep scan reading", it: "Lettura profonda dello scan" }, def: { mode: "credits", cost: 10, per: "use" } },
  { kind: "deep.tarotplus", group: "deep", label: { pl: "Najgłębszy odczyt kart (dwa razy dłuższy)", en: "Deepest tarot reading (twice as long)", it: "Lettura dei tarocchi ancora più profonda (il doppio)" }, def: { mode: "credits", cost: 20, per: "use" } },
  { kind: "deep.matrixplus", group: "deep", label: { pl: "Najgłębszy odczyt Matrycy (dwa razy dłuższy)", en: "Deepest Matrix reading (twice as long)", it: "Lettura della Matrice ancora più profonda (il doppio)" }, def: { mode: "credits", cost: 30, per: "use" } },
  { kind: "deep.number", group: "deep", label: { pl: "Głęboki odczyt liczb", en: "Deep numerology reading", it: "Lettura profonda dei numeri" }, def: { mode: "credits", cost: 10, per: "use" } },
  { kind: "deep.numberplus", group: "deep", label: { pl: "Najgłębszy odczyt liczb (dwa razy dłuższy)", en: "Deepest numerology reading (twice as long)", it: "Lettura dei numeri ancora più profonda (il doppio)" }, def: { mode: "credits", cost: 22, per: "use" } },
  { kind: "deep.talk", group: "deep", label: { pl: "Rozmowa z kartami, liczbami i Matrycą (jedno pytanie)", en: "Talk with your cards, numbers and Matrix (one question)", it: "Parla con le tue carte, i numeri e la Matrice (una domanda)" }, def: { mode: "credits", cost: 2, per: "use" } },
  { kind: "ask.report", group: "deep", label: { pl: "Pytanie o część raportu", en: "Question about a part of a report", it: "Domanda su una parte del report" }, def: { mode: "credits", cost: 1, per: "use" } },
  { kind: "boards", group: "extras", label: { pl: "Moje tablice", en: "My boards", it: "Le mie bacheche" }, def: { mode: "free", cost: 0, per: "once" } },
] as const satisfies readonly Def[];

export type AccessKind = (typeof ACCESS_DEFS)[number]["kind"];
export const ACCESS_DEFAULT: Record<string, Gate> = Object.fromEntries(ACCESS_DEFS.map((d) => [d.kind, { ...d.def }]));

/** The scan screens shown without paying (the rest needs the "selfscan" rule). */
export const SCAN_SCREENS = ["season", "gauges", "palette", "shape", "venus", "card"] as const;
export type ScanScreen = (typeof SCAN_SCREENS)[number];
export const SCAN_FREE_DEFAULT: ScanScreen[] = ["season", "card"];

export function normalizeGate(v: unknown, fallback: Gate): Gate {
  const o = (v ?? {}) as Partial<Gate>;
  const mode = (["free", "premium", "credits", "either"] as const).find((m) => m === o.mode) ?? fallback.mode;
  const cost = Math.max(0, Math.min(100000, Math.round(Number(o.cost ?? fallback.cost)) || 0));
  const per = o.per === "use" ? "use" : o.per === "once" ? "once" : fallback.per;
  return { mode, cost, per };
}
export function normalizeGates(v: unknown, costs?: Record<string, number>): Record<string, Gate> {
  const o = (v ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    ACCESS_DEFS.map((d) => {
      const base: Gate = { ...d.def, cost: typeof costs?.[d.kind] === "number" && !o[d.kind] ? costs[d.kind]! : d.def.cost };
      return [d.kind, normalizeGate(o[d.kind], base)];
    }),
  );
}
export function normalizeScanFree(v: unknown): ScanScreen[] {
  if (!Array.isArray(v)) return [...SCAN_FREE_DEFAULT];
  return SCAN_SCREENS.filter((s) => (v as unknown[]).includes(s));
}
