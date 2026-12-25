// Admin › What's new, the complete list (owner, 24/12): the lines written by hand (lib/whats-new.ts), the main parts of the site,
// and EVERY switch that has no line of its own, taken by itself from FEATURE_DEFS. A new switch can therefore never be missing: without
// a date in SINCE it takes the newest date of the list. The public page (/whats-new) keeps using only the lines written by hand.
import { FEATURE_DEFS, type FeatureGroup } from "./features";
import { NEWS, type L3, type NewsArea, type NewsItem } from "./whats-new";

const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const BASE: NewsItem[] = [
  { id: "base-shop", date: "2026-12-15", area: "shop", page: "/shop", admin: "/admin/products", title: l("Sklep, koszyk i zamówienie", "Shop, bag and checkout", "Shop, borsa e checkout"), what: l("Rzeczy z drugiej ręki, po jednej sztuce, ceny w PLN i EUR, konto lub gość.", "Second-hand pieces, one of each, prices in PLN and EUR, with an account or as a guest.", "Capi di seconda mano, un pezzo per tipo, prezzi in PLN ed EUR, con account o come ospite."), where: l("/shop · /admin/products", "/shop · /admin/products", "/shop · /admin/products") },
  { id: "base-venus", date: "2026-12-15", area: "astro", page: "/venus", title: l("Przewodnik po dwunastu Wenus", "Guide to the twelve Venuses", "Guida alle dodici Veneri"), what: l("Strona każdego znaku Wenus: styl, kolory, tkaniny i rzeczy.", "A page for every Venus sign: style, colours, fabrics and pieces.", "Una pagina per ogni segno di Venere: stile, colori, tessuti e capi."), where: l("/venus", "/venus", "/venus") },
  { id: "base-calculator", date: "2026-12-15", area: "astro", page: "/calculator", title: l("Kalkulator Wenus i paszport", "Venus calculator and passport", "Calcolatore di Venere e passaporto"), what: l("Wenus, Słońce, Księżyc i Ascendent z daty, godziny i miejsca.", "Venus, Sun, Moon and Ascendant from date, time and place.", "Venere, Sole, Luna e Ascendente da data, ora e luogo."), where: l("/calculator", "/calculator", "/calculator") },
  { id: "base-matrix", date: "2026-12-15", area: "oracle", page: "/matrix", admin: "/admin/oracle", title: l("Matryca przeznaczenia", "Destiny Matrix", "Matrice del destino"), what: l("Matryca z daty urodzenia z opisem energii.", "The matrix from the date of birth, with its energies explained.", "La matrice dalla data di nascita, con le energie spiegate."), where: l("/matrix · /admin/oracle", "/matrix · /admin/oracle", "/matrix · /admin/oracle") },
  { id: "base-tarot", date: "2026-12-15", area: "oracle", page: "/tarot", admin: "/admin/oracle", title: l("Tarot", "Tarot", "Tarocchi"), what: l("Karta dnia, rozkłady i strona każdej karty.", "Card of the day, spreads and a page for every card.", "Carta del giorno, stese e una pagina per ogni carta."), where: l("/tarot · /admin/oracle", "/tarot · /admin/oracle", "/tarot · /admin/oracle") },
  { id: "base-numerology", date: "2026-12-15", area: "oracle", page: "/numerology", title: l("Numerologia", "Numerology", "Numerologia"), what: l("Liczby z daty i imienia, z wyjaśnieniem.", "Numbers from date and name, explained.", "I numeri da data e nome, spiegati."), where: l("/numerology", "/numerology", "/numerology") },
  { id: "base-readings", date: "2026-12-15", area: "oracle", page: "/readings", admin: "/admin/readings", title: l("Odczyty pisane przez zespół", "Readings written by the team", "Letture scritte dal team"), what: l("Zamówienie odczytu, odpowiedź na koncie i mailem.", "Order a reading, answered in the account and by email.", "Si ordina una lettura, la risposta arriva nell'account e per email."), where: l("/readings · /admin/readings", "/readings · /admin/readings", "/readings · /admin/readings") },
  { id: "base-journal", date: "2026-12-15", area: "site", page: "/journal", admin: "/admin/journal", title: l("Journal", "Journal", "Journal"), what: l("Artykuły w trzech językach z edytorem.", "Articles in three languages, with an editor.", "Articoli in tre lingue, con l'editor."), where: l("/journal · /admin/journal", "/journal · /admin/journal", "/journal · /admin/journal") },
  { id: "base-salon", date: "2026-12-15", area: "account", page: "/salon", admin: "/admin/community", title: l("Salon: społeczność", "The Salon: community", "Il Salon: community"), what: l("Profile, forum, tablice i wiadomości.", "Profiles, forum, walls and messages.", "Profili, forum, bacheche e messaggi."), where: l("/salon · /admin/community", "/salon · /admin/community", "/salon · /admin/community") },
  { id: "base-app", date: "2026-12-15", area: "site", page: "/hovapp", admin: "/admin/hovapp", title: l("HOV APP", "HOV APP", "HOV APP"), what: l("Aplikacja z Venus Point, skanerami, wyrocznią i przymierzalnią.", "The app with Venus Points, scanners, oracle and fitting room.", "L'app con Venus Point, scanner, oracolo e camerino."), where: l("/hovapp · /admin/hovapp", "/hovapp · /admin/hovapp", "/hovapp · /admin/hovapp") },
  { id: "base-zine", date: "2026-12-16", area: "site", page: "/zine", admin: "/admin/zine", title: l("Zin do przeglądania", "The zine to leaf through", "La zine da sfogliare"), what: l("Numery z kartkowaniem i drukiem.", "Issues with turning pages and print.", "Numeri con pagine che si girano e stampa."), where: l("/zine · /admin/zine", "/zine · /admin/zine", "/zine · /admin/zine") },
  { id: "base-drops", date: "2026-12-15", area: "shop", page: "/drops", admin: "/admin/lab", title: l("Dropy i Velvet Rope", "Drops and the Velvet Rope", "Drop e Velvet Rope"), what: l("Premiery i rzeczy widoczne najpierw dla klubu.", "Releases, and pieces the club sees first.", "Uscite e capi che il club vede per primo."), where: l("/drops · /admin/lab", "/drops · /admin/lab", "/drops · /admin/lab") },
  { id: "base-hunt", date: "2026-12-16", area: "shop", page: "/hunt", admin: "/admin/lab", title: l("Poszukiwania, odkup i oferty", "Hunts, trade-in and offers", "Ricerche su richiesta, permuta e offerte"), what: l("Klientka prosi, zespół odpowiada z panelu.", "The client asks, the team answers from the dashboard.", "La cliente chiede, il team risponde dal pannello."), where: l("/hunt · /admin/lab", "/hunt · /admin/lab", "/hunt · /admin/lab") },
  { id: "base-social", date: "2026-12-15", area: "admin", page: "/social", admin: "/admin/social", title: l("Media społecznościowe", "Social media", "Social"), what: l("Posty z Instagrama i planowanie.", "Instagram posts and planning.", "Post di Instagram e pianificazione."), where: l("/social · /admin/social", "/social · /admin/social", "/social · /admin/social") },
  { id: "base-ai", date: "2026-12-17", area: "admin", admin: "/admin/ai", title: l("AI Venus Studio", "AI Venus Studio", "AI Venus Studio"), what: l("Modele, klucze, koszty i pomoc w pisaniu.", "Models, keys, costs and writing help.", "Modelli, chiavi, costi e aiuto alla scrittura."), where: l("/admin/ai", "/admin/ai", "/admin/ai") },
  { id: "base-files", date: "2026-12-17", area: "admin", admin: "/admin/files", title: l("Menedżer plików", "File manager", "Gestore dei file"), what: l("Zdjęcia i filmy: gdzie są używane, przenoszenie, czyszczenie.", "Pictures and videos: where they are used, moving, cleaning.", "Foto e video: dove sono usati, spostamento, pulizia."), where: l("/admin/files", "/admin/files", "/admin/files") },
  { id: "base-stats", date: "2026-12-16", area: "admin", admin: "/admin/stats", title: l("Statystyki House of Venus", "The House of Venus statistics", "Statistiche di House of Venus"), what: l("Własne, anonimowe, bez Google.", "Our own, anonymous, without Google.", "Nostre, anonime, senza Google."), where: l("/admin/stats", "/admin/stats", "/admin/stats") },
  { id: "base-theme", date: "2026-12-16", area: "admin", admin: "/admin/theme", title: l("Motyw strony", "Theme of the site", "Tema del sito"), what: l("Skórki, kolory i czcionki strony.", "Skins, colours and fonts of the site.", "Skin, colori e caratteri del sito."), where: l("/admin/theme", "/admin/theme", "/admin/theme") },
];
/** When the older switches came in (from the history of the code). */
const SINCE: Record<string, string> = {
  "2026-12-15": "quiz",
  "2026-12-16": "scanHistory scanCompare scanLive scanCouple paletteShop wardrobeScan venusAlerts voiceReading homeWidget badges perfume affinityRank passportPdf birthdayVideo lunarShop nightMode appAuth appSignup geoCurrency auction similarAlert cartHold pieceStory careGuide voiceStory orderTimeline giftDate wishlistShare moodBoards storyCards a11y wallpaper cards3d rituals cardDiary natalWheel styleCourse weeklyAudio solarReturn challenges lookOfWeek venusTwin venusMail birthdaySurprise featureStats abHome editorialCal ownerDigest",
  "2026-12-17": "together",
  "2026-12-19": "appReports scrollFades scrollSwipe coupleNumbers scrollArrows",
  "2026-12-20": "oracleNav scrollCue",
  "2026-12-21": "passportFull passportAsk planetZoom planetPainted maintBarSticky hubTiles scrollCueFloat",
  "2026-12-22": "iconsJournal skyLine loveYear",
  "2026-12-23": "wishCandle outfitCompass planetRecords venusBridges deckOldSystem",
};
const DAY = new Map(Object.entries(SINCE).flatMap(([d, k]) => k.split(" ").map((x) => [x, d] as const)));
const AREA: Record<FeatureGroup, NewsArea> = { account: "account", scanner: "app", app: "app", astro: "astro", passports: "astro", shop: "shop", community: "account", site: "site", admin: "admin" };
const told = new Set(NEWS.flatMap((n) => (n.toggle?.set === "feature" ? [n.toggle.key] : [])));
const last = NEWS[0]?.date ?? "2026-12-24";
const AUTO: NewsItem[] = FEATURE_DEFS.filter((f) => !told.has(f.key)).map((f) => ({
  id: `f-${f.key}`, date: DAY.get(f.key) ?? last, area: AREA[f.group], title: f.label, what: f.hint, toggle: { set: "feature", key: f.key },
  where: l("Przełącznik: Admin › Dodatki › Przełączniki.", "Switch: Admin › Extras › Switches.", "Interruttore: Admin › Extra › Interruttori."),
}));
export const NEWS_ALL: NewsItem[] = [...NEWS, ...AUTO, ...BASE].map((x, i) => ({ x, i })).sort((a, b) => b.x.date.localeCompare(a.x.date) || a.i - b.i).map(({ x }) => x);

export type Place = "site" | "app" | "admin";
/** Where a novelty is met: on the site, in the HOV APP, in the dashboard (one or more). */
export function placesOf(n: NewsItem): Place[] {
  const w = `${n.where.en} ${n.what.en}`, out: Place[] = [];
  if ((n.page && !n.page.startsWith("/hovapp")) || (!n.page && !["admin", "app"].includes(n.area) && !/^HOV APP/.test(n.where.en))) out.push("site");
  if (n.area === "app" || n.page?.startsWith("/hovapp") || /HOV APP|the app\b/i.test(w)) out.push("app");
  if (n.area === "admin" || (!!n.admin && !n.page && !out.length)) out.push("admin");
  return out;
}
