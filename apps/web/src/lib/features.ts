/**
 * Extra features, each with its own switch (Admin › HOV APP › Features, also inside the app's admin).
 * Settings key "features". The default of each switch is written here; "Back to defaults" restores them all.
 */
type L3 = { pl: string; en: string; it: string };
export type FeatureGroup = "scanner" | "app" | "passports" | "site";
type Def = { key: string; group: FeatureGroup; on: boolean; label: L3; hint: L3 };

export const FEATURE_DEFS = [
  { key: "scanHistory", group: "scanner", on: true, label: { pl: "Historia skanów", en: "Scan history", it: "Storico delle scansioni" }, hint: { pl: "Każdy skan zapisany w telefonie, z wykresem lato/zima.", en: "Every scan kept on the phone, with a summer/winter chart.", it: "Ogni scansione salvata sul telefono, con il grafico estate/inverno." } },
  { key: "scanCompare", group: "scanner", on: true, label: { pl: "Przed i po", en: "Before and after", it: "Prima e dopo" }, hint: { pl: "Porównanie dwóch skanów (np. z makijażem i bez).", en: "Compare two scans (e.g. with and without make-up).", it: "Confronto tra due scansioni (es. con e senza trucco)." } },
  { key: "scanLive", group: "scanner", on: true, label: { pl: "Kolory na żywo", en: "Live colours", it: "Colori dal vivo" }, hint: { pl: "Twarz w kamerze z kolorem palety pod brodą.", en: "Your face on camera with a palette colour under the chin.", it: "Il viso in camera con un colore della palette sotto il mento." } },
  { key: "scanCouple", group: "scanner", on: true, label: { pl: "Skaner dla par", en: "Couple scanner", it: "Scanner di coppia" }, hint: { pl: "Dwa selfie i kolory, które pasują obojgu.", en: "Two selfies and the colours that suit both.", it: "Due selfie e i colori che stanno bene a entrambi." } },
  { key: "paletteShop", group: "scanner", on: true, label: { pl: "Rzeczy z Twojej palety", en: "Pieces in your palette", it: "I pezzi della tua palette" }, hint: { pl: "Ze sklepu: rzeczy w kolorach Twojej pory roku.", en: "From the shop: pieces in your season's colours.", it: "Dal negozio: i capi nei colori della tua stagione." } },
  { key: "wardrobeScan", group: "scanner", on: true, label: { pl: "Skan ubrania", en: "Garment check", it: "Scansione di un capo" }, hint: { pl: "Zdjęcie ubrania i ocena: pasuje czy nie.", en: "A photo of a piece and the verdict: suits you or not.", it: "La foto di un capo e il voto: ti dona o no." } },
  { key: "venusAlerts", group: "app", on: true, label: { pl: "Alert: Wenus zmienia znak", en: "Venus changes sign alert", it: "Avviso: Venere cambia segno" }, hint: { pl: "Na kilka dni przed zmianą, ze strojem dnia.", en: "A few days before the change, with the outfit of the day.", it: "Qualche giorno prima del cambio, con l'outfit del giorno." } },
  { key: "voiceReading", group: "app", on: true, label: { pl: "Czytanie dnia na głos", en: "Reading of the day aloud", it: "Lettura del giorno a voce" }, hint: { pl: "Przycisk „Posłuchaj” w Dziś.", en: "A “Listen” button on Today.", it: "Il tasto «Ascolta» in Oggi." } },
  { key: "homeWidget", group: "app", on: true, label: { pl: "Widżet na ekran główny", en: "Home-screen widget", it: "Widget per la schermata principale" }, hint: { pl: "Mała strona „Twoja Wenus dziś” do dodania na ekran.", en: "A small “Your Venus today” page to add to the home screen.", it: "Una piccola pagina «la tua Venere oggi» da aggiungere alla schermata." } },
  { key: "badges", group: "app", on: true, label: { pl: "Odznaki i osiągnięcia", en: "Badges and milestones", it: "Badge e traguardi" }, hint: { pl: "Za skany, odczyty i paszporty, w zakładce Ja.", en: "For scans, readings and passports, in Me.", it: "Per scansioni, letture e passaporti, in Io." } },
  { key: "perfume", group: "app", on: true, label: { pl: "Zapach Twojej Wenus", en: "Your Venus scent", it: "Il profumo della tua Venere" }, hint: { pl: "Nuty zapachowe dla każdego znaku.", en: "Fragrance notes for every sign.", it: "Le note olfattive per ogni segno." } },
  { key: "affinityRank", group: "passports", on: true, label: { pl: "Ranking zgodności", en: "Affinity ranking", it: "Classifica di affinità" }, hint: { pl: "Wszystkie zapisane paszporty, od najbardziej zgodnych.", en: "All saved passports, most in tune first.", it: "Tutti i passaporti salvati, dai più affini." } },
  { key: "passportPdf", group: "passports", on: true, label: { pl: "Paszport do druku (PDF)", en: "Printable passport (PDF)", it: "Passaporto da stampare (PDF)" }, hint: { pl: "Elegancka strona A4 na prezent.", en: "An elegant A4 page to give as a present.", it: "Una pagina A4 elegante da regalare." } },
  { key: "birthdayVideo", group: "passports", on: true, label: { pl: "Animowana kartka urodzinowa", en: "Animated birthday card", it: "Cartolina animata di compleanno" }, hint: { pl: "Krótki film z gwiazdami do wysłania.", en: "A short starry video to send.", it: "Un breve video stellato da inviare." } },
  { key: "lunarShop", group: "site", on: true, label: { pl: "Księżycowy kalendarz zakupów", en: "Lunar shopping calendar", it: "Calendario lunare dello shopping" }, hint: { pl: "Dni sprzyjające i mniej sprzyjające, w Dziś.", en: "Good and less good days, on Today.", it: "Giorni favorevoli e no, in Oggi." } },
  { key: "quiz", group: "site", on: true, label: { pl: "Quiz „Jaką jesteś Wenus?”", en: "“Which Venus are you?” quiz", it: "Quiz «Che Venere sei?»" }, hint: { pl: "7 pytań, wynik do udostępnienia.", en: "7 questions, a result to share.", it: "7 domande, un risultato da condividere." } },
  { key: "nightMode", group: "site", on: false, label: { pl: "Tryb nocny po zachodzie słońca", en: "Night mode after sunset", it: "Modalità notte dopo il tramonto" }, hint: { pl: "Ciemny motyw po zachodzie w mieście odwiedzającego (jeśli sam nie wybrał).", en: "Dark theme after sunset in the visitor's city (unless they chose one).", it: "Tema scuro dopo il tramonto nella città di chi visita (se non ha scelto lui)." } },
] as const satisfies readonly Def[];

export type FeatureKey = (typeof FEATURE_DEFS)[number]["key"];
export type Features = Record<FeatureKey, boolean>;
export const FEATURES_DEFAULT = Object.fromEntries(FEATURE_DEFS.map((d) => [d.key, d.on])) as Features;

export function normalizeFeatures(v: unknown): Features {
  const o = (v ?? {}) as Record<string, unknown>;
  return Object.fromEntries(FEATURE_DEFS.map((d) => [d.key, typeof o[d.key] === "boolean" ? (o[d.key] as boolean) : d.on])) as Features;
}
