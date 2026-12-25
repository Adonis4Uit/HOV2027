/**
 * The House of Venus Zine: a magazine in issues, read page by page on the site (idea 20 of the brief).
 * Everything lives in site_settings key "zine" and is edited in Admin › Zine: issues, pages, pictures and every
 * text in pl / en / it. Without a saved value the first issue below is shown.
 */
export type L3 = { pl: string; en: string; it: string };
export const ZINE_KINDS = ["cover", "letter", "feature", "quote", "look", "list", "signs", "picture", "back"] as const;
export type ZineKind = (typeof ZINE_KINDS)[number];
export type ZinePage = {
  id: string;
  kind: ZineKind;
  /** Hidden pages stay in the editor but are not shown. */
  on: boolean;
  image: string;
  title: L3;
  text: L3;
  /** A credit, an author, a caption or a small line above the title. */
  note: L3;
  /** List pages: one item per line ("Title — text"). Signs pages: one line per sign, in zodiac order. */
  items: L3;
  /** Where the page leads (a site address such as /shop or /venus/leo), optional. */
  link: string;
  linkLabel: L3;
  /** Paper of the page: ivory, noir, plum, gold or the issue's accent. */
  tone: "ivory" | "noir" | "plum" | "gold" | "accent";
};
export type ZineIssue = {
  id: string;
  slug: string;
  no: number;
  date: string;
  published: boolean;
  accent: string;
  cover: string;
  title: L3;
  subtitle: L3;
  pages: ZinePage[];
};
export type ZineSettings = { enabled: boolean; /** Show a band to the latest issue on the home and the journal. */ promo: boolean; issues: ZineIssue[] };

const E: L3 = { pl: "", en: "", it: "" };
export const l3 = (v: unknown): L3 => {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return { pl: typeof o.pl === "string" ? o.pl : "", en: typeof o.en === "string" ? o.en : "", it: typeof o.it === "string" ? o.it : "" };
};
/** The text in the visitor's language, falling back to English and then to any language that has it. */
export const say = (v: L3 | undefined, locale: string) => {
  if (!v) return "";
  const k = (["pl", "en", "it"] as const).find((x) => x === locale) ?? "en";
  return v[k] || v.en || v.pl || v.it || "";
};
export const newId = () => Math.random().toString(36).slice(2, 10);
export const blankPage = (kind: ZineKind = "feature"): ZinePage => ({ id: newId(), kind, on: true, image: "", title: { ...E }, text: { ...E }, note: { ...E }, items: { ...E }, link: "", linkLabel: { ...E }, tone: kind === "quote" ? "plum" : kind === "back" ? "noir" : "ivory" });

const p = (kind: ZineKind, o: Partial<Omit<ZinePage, "id" | "kind">>): ZinePage => ({ ...blankPage(kind), ...o, id: `${kind}-${Math.random().toString(36).slice(2, 7)}` });

/** Issue No. 1, written for the opening of the house. */
const ISSUE_1: ZineIssue = {
  id: "issue-1",
  slug: "no-1-venus-returns",
  no: 1,
  date: "2026-12-21",
  published: true,
  accent: "#7A1E4E",
  cover: "/media/hero/hero-trench-eclipse.jpg",
  title: { pl: "Wenus wraca do domu", en: "Venus comes home", it: "Venere torna a casa" },
  subtitle: { pl: "Zima, złoto i rzeczy, które zostają", en: "Winter, gold and the things that stay", it: "Inverno, oro e le cose che restano" },
  pages: [
    p("cover", { image: "/media/hero/hero-trench-eclipse.jpg", tone: "noir", note: { pl: "Numer 1 · Zima 2026", en: "Issue 1 · Winter 2026", it: "Numero 1 · Inverno 2026" }, title: { pl: "Wenus wraca do domu", en: "Venus comes home", it: "Venere torna a casa" }, items: { pl: "Szafa według gwiazd\nJedwab, który przeżyje nas wszystkich\nDwanaście znaków, dwanaście płaszczy", en: "A wardrobe by the stars\nSilk that will outlive us all\nTwelve signs, twelve coats", it: "Un guardaroba secondo le stelle\nLa seta che ci sopravviverà\nDodici segni, dodici cappotti" } }),
    p("letter", { tone: "ivory", note: { pl: "List od House of Venus", en: "A letter from House of Venus", it: "Lettera di House of Venus" }, title: { pl: "Dlaczego zin", en: "Why a zine", it: "Perché una zine" }, text: { pl: "Ubrania z przeszłością mają swoje historie, a niebo ma swój kalendarz. Ten zin łączy jedno z drugim: co nosić, kiedy i dlaczego. Czytaj go powoli, jak list, który przychodzi raz na sezon.\n\nW tym numerze: zima pod znakiem Wenus, jedwab, który trzeba umieć prać, i dwanaście płaszczy na dwanaście temperamentów.", en: "Clothes with a past carry their stories, and the sky keeps its own calendar. This zine puts the two together: what to wear, when, and why. Read it slowly, like a letter that comes once a season.\n\nIn this issue: a winter under Venus, silk that asks to be washed with care, and twelve coats for twelve temperaments.", it: "I capi con un passato portano le loro storie, e il cielo ha il suo calendario. Questa zine le mette insieme: cosa indossare, quando e perché. Leggila piano, come una lettera che arriva una volta a stagione.\n\nIn questo numero: un inverno sotto Venere, la seta che chiede cura e dodici cappotti per dodici temperamenti." }, items: { pl: "House of Venus", en: "House of Venus", it: "House of Venus" } }),
    p("feature", { image: "/media/journal/venus-in-scorpio-wardrobe.jpg", note: { pl: "Szafa", en: "Wardrobe", it: "Guardaroba" }, title: { pl: "Szafa według gwiazd", en: "A wardrobe by the stars", it: "Un guardaroba secondo le stelle" }, text: { pl: "Twoja Wenus mówi, co kochasz. Ascendent mówi, jak cię widzą. Między nimi jest napięcie, a w tym napięciu rodzi się styl. Zacznij od jednej rzeczy, która mówi głosem twojej Wenus, i zbuduj wokół niej resztę.", en: "Your Venus says what you love. Your Ascendant says how you are seen. Between the two there is a tension, and style is born in that tension. Start from one piece that speaks with your Venus's voice and build the rest around it.", it: "La tua Venere dice cosa ami. L'Ascendente dice come ti vedono. Tra i due c'è una tensione, e lo stile nasce proprio lì. Parti da un capo che parla con la voce della tua Venere e costruisci il resto intorno." }, link: "/wardrobe", linkLabel: { pl: "Otwórz koło szafy", en: "Open the wardrobe wheel", it: "Apri la ruota del guardaroba" } }),
    p("quote", { tone: "plum", title: { pl: "Elegancja to nie bycie zauważonym, lecz zapamiętanym.", en: "Elegance is not about being noticed, it's about being remembered.", it: "L'eleganza non è farsi notare, ma farsi ricordare." }, note: { pl: "przypisywane Giorgio Armaniemu", en: "attributed to Giorgio Armani", it: "attribuita a Giorgio Armani" } }),
    p("feature", { image: "/media/journal/silk-care-ritual.jpg", note: { pl: "Pielęgnacja", en: "Care", it: "Cura" }, title: { pl: "Jedwab, który przeżyje nas wszystkich", en: "Silk that will outlive us all", it: "La seta che ci sopravviverà" }, text: { pl: "Zimna woda, delikatne mydło, ręcznik zamiast wirówki. Prasuj na lewej stronie, przez bawełnianą chustkę. Przechowuj na wieszaku, z dala od słońca. Jedwab nie lubi pośpiechu, ale odwdzięcza się dziesięcioleciami.", en: "Cold water, a gentle soap, a towel instead of the spin cycle. Iron it inside out, through a cotton cloth. Keep it hanging, away from the sun. Silk does not like hurry, but it repays you with decades.", it: "Acqua fredda, un sapone delicato, un asciugamano al posto della centrifuga. Stirala al rovescio, con un panno di cotone. Tienila appesa, lontano dal sole. La seta non ama la fretta, ma ti ripaga con decenni." }, link: "/journal", linkLabel: { pl: "Więcej w dzienniku", en: "More in the journal", it: "Altro nel journal" } }),
    p("signs", { tone: "ivory", note: { pl: "Dwanaście temperamentów", en: "Twelve temperaments", it: "Dodici temperamenti" }, title: { pl: "Dwanaście znaków, dwanaście płaszczy", en: "Twelve signs, twelve coats", it: "Dodici segni, dodici cappotti" }, items: {
      pl: "Baran — czerwony trencz, który nie czeka\nByk — kaszmir koloru wielbłąda\nBliźnięta — krótki płaszcz w jodełkę\nRak — miękki szlafrokowy płaszcz z wełny\nLew — złote guziki, szerokie ramiona\nPanna — idealnie skrojony granat\nWaga — pudrowy róż, pasek w talii\nSkorpion — czarna skóra, długość do łydki\nStrzelec — płaszcz podróżny z kapturem\nKoziorożec — antracyt, dwurzędowy\nWodnik — kształt, którego nikt nie ma\nRyby — mgła szarości i błękitu",
      en: "Aries — a red trench that does not wait\nTaurus — camel cashmere\nGemini — a short herringbone coat\nCancer — a soft wool wrap coat\nLeo — gold buttons, broad shoulders\nVirgo — a perfectly cut navy\nLibra — powder pink, belted at the waist\nScorpio — black leather, calf length\nSagittarius — a hooded travel coat\nCapricorn — charcoal, double-breasted\nAquarius — a shape nobody else has\nPisces — a mist of grey and blue",
      it: "Ariete — un trench rosso che non aspetta\nToro — cashmere color cammello\nGemelli — un cappotto corto a spina di pesce\nCancro — un morbido cappotto a vestaglia in lana\nLeone — bottoni d'oro, spalle ampie\nVergine — un blu notte tagliato alla perfezione\nBilancia — rosa cipria, cinto in vita\nScorpione — pelle nera, al polpaccio\nSagittario — un cappotto da viaggio con cappuccio\nCapricorno — antracite, doppiopetto\nAcquario — una forma che nessun altro ha\nPesci — una nebbia di grigio e azzurro" } }),
    p("look", { image: "/media/journal/earth-venus-wool.jpg", note: { pl: "Look numeru", en: "The look of the issue", it: "Il look del numero" }, title: { pl: "Wełna dla Wenus Ziemi", en: "Wool for an earth Venus", it: "Lana per una Venere di terra" }, text: { pl: "Ciężkie tkaniny, ciepłe kolory, jedna rzecz z historią. Byk, Panna i Koziorożec ubierają się, by trwać.", en: "Heavy cloth, warm colours, one piece with a history. Taurus, Virgo and Capricorn dress to last.", it: "Tessuti pesanti, colori caldi, un capo con una storia. Toro, Vergine e Capricorno si vestono per durare." }, link: "/venus", linkLabel: { pl: "Twoja Wenus", en: "Your Venus", it: "La tua Venere" } }),
    p("list", { tone: "ivory", note: { pl: "Na zimę", en: "For winter", it: "Per l'inverno" }, title: { pl: "Pięć rzeczy na przesilenie", en: "Five things for the solstice", it: "Cinque cose per il solstizio" }, items: {
      pl: "Płaszcz — kupiony raz, noszony dwadzieścia zim\nJedwabna chustka — w kieszeni, na szyi, we włosach\nZłoto — małe, ale prawdziwe\nButy, które da się naprawić\nZapach twojego żywiołu",
      en: "A coat — bought once, worn for twenty winters\nA silk scarf — in a pocket, on the neck, in the hair\nGold — small, but real\nShoes that can be mended\nThe scent of your element",
      it: "Un cappotto — comprato una volta, portato per venti inverni\nUn foulard di seta — in tasca, al collo, tra i capelli\nL'oro — piccolo, ma vero\nScarpe che si possono riparare\nIl profumo del tuo elemento" } }),
    p("picture", { image: "/media/journal/paris-flea-market.jpg", tone: "noir", note: { pl: "Paryż, pchli targ, sobota rano", en: "Paris, flea market, Saturday morning", it: "Parigi, mercato delle pulci, sabato mattina" } }),
    p("back", { tone: "noir", title: { pl: "Do następnego numeru", en: "Until the next issue", it: "Al prossimo numero" }, text: { pl: "Kolejny numer przyjdzie z wiosną. Do tego czasu: niebo na każdy dzień w aplikacji HOV i nowe rzeczy w butiku.", en: "The next issue comes with spring. Until then: the sky for every day in the HOV app and new pieces in the boutique.", it: "Il prossimo numero arriva con la primavera. Fino ad allora: il cielo di ogni giorno nell'app HOV e nuovi capi in boutique." }, link: "/today", linkLabel: { pl: "Co dziś założyć", en: "What to wear today", it: "Cosa indossare oggi" } }),
  ],
};

export const ZINE_DEFAULT: ZineSettings = { enabled: true, promo: true, issues: [ISSUE_1] };

const TONES = ["ivory", "noir", "plum", "gold", "accent"] as const;
export function normalizePage(v: unknown): ZinePage | null {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  if (!o) return null;
  const kind = (ZINE_KINDS as readonly string[]).includes(String(o.kind)) ? (o.kind as ZineKind) : "feature";
  return {
    id: typeof o.id === "string" && o.id ? o.id.slice(0, 40) : newId(),
    kind,
    on: o.on !== false,
    image: typeof o.image === "string" ? o.image : "",
    title: l3(o.title), text: l3(o.text), note: l3(o.note), items: l3(o.items), linkLabel: l3(o.linkLabel),
    link: typeof o.link === "string" && (o.link.startsWith("/") || o.link.startsWith("https://")) ? o.link : "",
    tone: (TONES as readonly string[]).includes(String(o.tone)) ? (o.tone as ZinePage["tone"]) : "ivory",
  };
}
export const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
export function normalizeIssue(v: unknown, i = 0): ZineIssue | null {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  if (!o) return null;
  const title = l3(o.title);
  const no = Number(o.no);
  return {
    id: typeof o.id === "string" && o.id ? o.id.slice(0, 40) : newId(),
    slug: typeof o.slug === "string" && /^[a-z0-9-]{1,60}$/.test(o.slug) ? o.slug : slugify(`no-${i + 1}-${title.en || title.pl || "issue"}`) || `no-${i + 1}`,
    no: Number.isFinite(no) && no > 0 ? Math.round(no) : i + 1,
    date: typeof o.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : new Date().toISOString().slice(0, 10),
    published: o.published === true,
    accent: typeof o.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(o.accent) ? o.accent : "#7A1E4E",
    cover: typeof o.cover === "string" ? o.cover : "",
    title, subtitle: l3(o.subtitle),
    pages: Array.isArray(o.pages) ? (o.pages.map(normalizePage).filter(Boolean) as ZinePage[]).slice(0, 60) : [],
  };
}
export function normalizeZine(v: unknown): ZineSettings {
  if (!v || typeof v !== "object") return ZINE_DEFAULT;
  const o = v as Record<string, unknown>;
  return {
    enabled: o.enabled !== false,
    promo: o.promo !== false,
    issues: Array.isArray(o.issues) ? (o.issues.map((x, i) => normalizeIssue(x, i)).filter(Boolean) as ZineIssue[]).slice(0, 80) : ZINE_DEFAULT.issues,
  };
}
/** Newest first. */
export const publishedIssues = (z: ZineSettings) => z.issues.filter((i) => i.published && i.pages.some((p) => p.on)).sort((a, b) => b.no - a.no || b.date.localeCompare(a.date));
