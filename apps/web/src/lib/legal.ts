/**
 * Legal and privacy settings of the site (site_settings key `legal`, Admin › Legal & cookies).
 * Cookie banner (consent per category, proof of consent, version), test notices for the shop and the
 * readings, the withdrawal button, the AI label and the Omnibus price line. Defaults here; the dashboard
 * stores only what was changed.
 */
export type L3 = { pl: string; en: string; it: string };
export type CookieCat = "necessary" | "preferences" | "analytics" | "external" | "marketing";
export const OPTIONAL_CATS = ["preferences", "analytics", "external", "marketing"] as const;
export type OptionalCat = (typeof OPTIONAL_CATS)[number];
export type CookieRow = { name: string; provider: string; cat: CookieCat; kind?: "cookie" | "storage"; purpose: L3; duration: L3 };

export const BANNER_TEXT_KEYS = [
  "kicker", "title", "body", "accept", "reject", "settings", "save", "close", "policy", "privacy", "alwaysOn", "floating",
  "gpc", "list", "colName", "colProvider", "colPurpose", "colDuration", "embedTitle", "embedBody", "embedLoad", "embedAlways",
] as const;
export type BannerTextKey = (typeof BANNER_TEXT_KEYS)[number];

export type TestNotice = { on: boolean; style: "ribbon" | "card"; title: L3; text: L3 };
export const NOTICE_AREAS = ["shop", "readings", "reports", "app"] as const;
export type NoticeArea = (typeof NOTICE_AREAS)[number];

export type LegalSettings = {
  cookies: {
    on: boolean;
    /** Raise it when the cookies change: everyone is asked again. */
    version: number;
    layout: "bar" | "box" | "modal";
    side: "left" | "right" | "center";
    /** The small round button that opens the settings again. */
    floating: boolean;
    floatSide: "left" | "right";
    /** How long a choice is kept (months, 1–13). */
    months: number;
    /** Honour the browser's Global Privacy Control signal as «reject». */
    gpc: boolean;
    /** Keep a proof of each choice (anonymous id, version, choices, date). */
    log: boolean;
    cats: Record<OptionalCat, boolean>;
    texts: Partial<Record<BannerTextKey, L3>>;
    catTexts: Partial<Record<CookieCat, { name?: L3; desc?: L3 }>>;
    /** Extra rows for the cookie table (services added later). */
    extraRows: CookieRow[];
  };
  notices: Record<NoticeArea, TestNotice>;
  withdrawal: { on: boolean; footer: boolean };
  /** «Written with AI» label on AI reports and AI answers (AI Act art. 50). */
  aiLabel: boolean;
  /** «Lowest price in the 30 days before the reduction» under sale prices. */
  omnibus: boolean;
  /** Ask the age (16+) before the readings and reports. */
  ageNote: boolean;
  /** Your own PDF files that replace the generated ones: slug → language → file address. */
  pdfs: Record<string, Partial<Record<"pl" | "en" | "it", string>>>;
  /** Show the «Download PDF» buttons on the legal pages. */
  pdfButtons: boolean;
  /** Show the legal pages in the footer (column «Legal»). */
  footerLinks: boolean;
  /** Text over the banner: auto (as the theme), light (cream on a darker fade) or dark (ink on a lighter fade). */
  bannerTone: "auto" | "light" | "dark";
  /** Print and generated PDF: colour (gold rules), bw (black and white) or ask (the visitor picks under the buttons). */
  pdfColor: "color" | "bw" | "ask";
};

const t = (pl: string, en: string, it: string): L3 => ({ pl, en, it });

export const BANNER_TEXT_DEFAULT: Record<BannerTextKey, L3> = {
  kicker: t("Prywatność", "Privacy", "Privacy"),
  title: t("Ciasteczka, tylko za Twoją zgodą", "Cookies, only if you say yes", "Cookie, solo se dici di sì"),
  body: t(
    "Niezbędne pliki utrzymują logowanie, koszyk i język. Inne zapisujemy tylko za Twoją zgodą: by pamiętać walutę, liczyć odwiedziny bez śledzenia i pokazywać treści z Instagrama czy TikToka. Możesz zmienić zdanie w każdej chwili.",
    "Necessary files keep your login, bag and language. We save the others only if you agree: to remember your currency, count visits without tracking you, and show content from Instagram or TikTok. You can change your mind at any time.",
    "I file necessari mantengono l'accesso, la borsa e la lingua. Gli altri li salviamo solo se sei d'accordo: per ricordare la valuta, contare le visite senza tracciarti e mostrare contenuti da Instagram o TikTok. Puoi cambiare idea in ogni momento.",
  ),
  accept: t("Akceptuję wszystkie", "Accept all", "Accetto tutti"),
  reject: t("Odrzucam wszystkie", "Reject all", "Rifiuto tutti"),
  settings: t("Wybieram sama", "Let me choose", "Scelgo io"),
  save: t("Zapisz wybór", "Save my choice", "Salva la scelta"),
  close: t("Zamknij", "Close", "Chiudi"),
  policy: t("Polityka cookies", "Cookie policy", "Informativa cookie"),
  privacy: t("Polityka prywatności", "Privacy policy", "Informativa privacy"),
  alwaysOn: t("Zawsze włączone", "Always on", "Sempre attivi"),
  floating: t("Ustawienia cookies", "Cookie settings", "Impostazioni cookie"),
  gpc: t("Twoja przeglądarka wysyła sygnał Global Privacy Control: dodatkowe pliki są wyłączone.", "Your browser sends the Global Privacy Control signal: the extra files are off.", "Il tuo browser invia il segnale Global Privacy Control: i file extra sono spenti."),
  list: t("Lista plików", "List of files", "Elenco dei file"),
  colName: t("Nazwa", "Name", "Nome"),
  colProvider: t("Kto", "Who", "Chi"),
  colPurpose: t("Po co", "What for", "A cosa serve"),
  colDuration: t("Jak długo", "How long", "Quanto dura"),
  embedTitle: t("Treść z zewnątrz", "Content from outside", "Contenuto esterno"),
  embedBody: t("{provider} zapisze swoje pliki cookies, jeśli wczytasz tę treść.", "{provider} will save its own cookies if you load this content.", "{provider} salverà i suoi cookie se carichi questo contenuto."),
  embedLoad: t("Wczytaj tym razem", "Load this time", "Carica questa volta"),
  embedAlways: t("Zawsze zezwalaj", "Always allow", "Consenti sempre"),
};

export const CAT_DEFAULT: Record<CookieCat, { name: L3; desc: L3 }> = {
  necessary: {
    name: t("Niezbędne", "Necessary", "Necessari"),
    desc: t("Logowanie, koszyk, język, motyw i zapis Twojej decyzji o cookies. Bez nich strona nie działa, dlatego nie wymagają zgody.", "Login, bag, language, theme and the record of your cookie choice. The site does not work without them, so they need no consent.", "Accesso, borsa, lingua, tema e la registrazione della tua scelta sui cookie. Senza di loro il sito non funziona, quindi non chiedono consenso."),
  },
  preferences: {
    name: t("Preferencje", "Preferences", "Preferenze"),
    desc: t("Zapamiętujemy kraj, by od razu pokazać ceny w Twojej walucie.", "We remember your country to show prices in your currency straight away.", "Ricordiamo il paese per mostrarti subito i prezzi nella tua valuta."),
  },
  analytics: {
    name: t("Statystyki", "Statistics", "Statistiche"),
    desc: t("Własne, anonimowe statystyki House of Venus (bez Google): ile osób odwiedza strony i która wersja strony głównej działa lepiej. Nic nie wychodzi poza nasz serwer.", "House of Venus's own anonymous statistics (no Google): how many people visit the pages and which version of the home page works better. Nothing leaves our server.", "Statistiche anonime di House of Venus (niente Google): quante persone visitano le pagine e quale versione della home funziona meglio. Niente esce dal nostro server."),
  },
  external: {
    name: t("Treści zewnętrzne", "Outside content", "Contenuti esterni"),
    desc: t("Posty i filmy z Instagrama i TikToka osadzone na stronie. Te serwisy zapisują własne pliki i mogą Cię rozpoznać.", "Instagram and TikTok posts and videos shown on the site. Those services save their own files and may recognise you.", "Post e video di Instagram e TikTok mostrati sul sito. Questi servizi salvano i propri file e possono riconoscerti."),
  },
  marketing: {
    name: t("Marketing", "Marketing", "Marketing"),
    desc: t("Reklamy i pomiar kampanii. Obecnie nie używamy.", "Ads and campaign measurement. Not used at the moment.", "Pubblicità e misura delle campagne. Al momento non usati."),
  },
};

const d = (pl: string, en: string, it: string) => t(pl, en, it);
/** The files the site really uses (checked in the code on 19/12/2026). Update when something is added. */
export const COOKIE_ROWS: CookieRow[] = [
  { name: "sb-…-auth-token", provider: "House of Venus (Supabase)", cat: "necessary", purpose: t("Utrzymuje zalogowanie", "Keeps you logged in", "Mantiene l'accesso"), duration: d("do wylogowania", "until you log out", "fino all'uscita") },
  { name: "NEXT_LOCALE", provider: "House of Venus", cat: "necessary", purpose: t("Wybrany język", "Chosen language", "Lingua scelta"), duration: d("1 rok", "1 year", "1 anno") },
  { name: "hov_consent", provider: "House of Venus", cat: "necessary", purpose: t("Twoja decyzja o cookies", "Your cookie choice", "La tua scelta sui cookie"), duration: d("12 miesięcy", "12 months", "12 mesi") },
  { name: "hov_skin", provider: "House of Venus", cat: "necessary", purpose: t("Wygląd aplikacji HOV APP wybrany przez Ciebie", "HOV APP look you chose", "Aspetto della HOV APP scelto da te"), duration: d("1 rok", "1 year", "1 anno") },
  { name: "hov.birth.v2, hov.chart.v1", provider: "House of Venus", cat: "necessary", kind: "storage", purpose: t("Data urodzenia, którą podajesz, i obliczone z niej znaki: strony od razu pokazują Twoje, bez pytania drugi raz (tylko w Twojej przeglądarce)", "The birth data you give and the signs worked out from it: the pages show yours at once, without asking twice (only in your browser)", "I dati di nascita che inserisci e i segni che ne risultano: le pagine mostrano subito i tuoi, senza chiederli due volte (solo nel tuo browser)"), duration: d("Do wylogowania albo usunięcia", "Until you sign out or delete it", "Finché esci o li cancelli") },
  { name: "hov_velvet", provider: "House of Venus", cat: "necessary", purpose: t("Kody klubu, które wpisałaś", "Club codes you entered", "Codici del club che hai inserito"), duration: d("30 dni", "30 days", "30 giorni") },
  { name: "theme, hov.*", provider: "House of Venus", cat: "necessary", kind: "storage", purpose: t("Motyw jasny/ciemny i ustawienia, które sama wybierasz (pamięć przeglądarki)", "Light/dark theme and settings you choose (browser storage)", "Tema chiaro/scuro e impostazioni che scegli (memoria del browser)"), duration: d("do usunięcia", "until deleted", "fino alla cancellazione") },
  { name: "push", provider: "House of Venus", cat: "necessary", kind: "storage", purpose: t("Powiadomienia na telefonie, tylko jeśli je włączysz", "Phone notifications, only if you switch them on", "Notifiche sul telefono, solo se le accendi"), duration: d("do wyłączenia", "until you switch them off", "finché non le spegni") },
  { name: "hov_cc", provider: "House of Venus", cat: "preferences", purpose: t("Kraj, by pokazać właściwą walutę", "Country, to show the right currency", "Paese, per mostrare la valuta giusta"), duration: d("30 dni", "30 days", "30 giorni") },
  { name: "hov.visit", provider: "House of Venus", cat: "preferences", kind: "storage", purpose: t("Data ostatniej wizyty, by pokazać, co się od niej zmieniło (tylko w Twojej przeglądarce)", "Date of your last visit, to show what has changed since (only in your browser)", "Data dell'ultima visita, per mostrarti che cosa è cambiato (solo nel tuo browser)"), duration: d("do usunięcia zgody", "until you withdraw consent", "fino alla revoca") },
  { name: "hov.trail", provider: "House of Venus", cat: "preferences", kind: "storage", purpose: t("Ostatnie strony, by dokończyć je na komputerze albo telefonie (tylko w Twojej przeglądarce)", "The last pages, to go on with them on the computer or the phone (only in your browser)", "Le ultime pagine, per continuarle sul computer o sul telefono (solo nel tuo browser)"), duration: d("do usunięcia zgody", "until you withdraw consent", "finché non ritiri il consenso") },
  { name: "hov_ab", provider: "House of Venus", cat: "analytics", purpose: t("Która z dwóch wersji strony albo tytułu rzeczy Ci się pokazuje (losowa liczba)", "Which of two versions of a page or of a piece you see (a random number)", "Quale di due versioni di una pagina o di un capo vedi (un numero a caso)"), duration: d("12 miesięcy", "12 months", "12 mesi") },
  { name: "hov.from", provider: "House of Venus", cat: "analytics", kind: "storage", purpose: t("Skąd trafiłaś na stronę: zapisuje się przy zamówieniu, by dom wiedział, co działa (bez identyfikatora)", "Where you came from: it is noted with an order, so House of Venus knows what works (no identifier)", "Da dove sei arrivata: si annota insieme all'ordine, così House of Venus sa che cosa funziona (senza identificativo)"), duration: d("90 dni", "90 days", "90 giorni") },
  { name: "hov.seen", provider: "House of Venus", cat: "analytics", kind: "storage", purpose: t("Liczenie nowych odwiedzin (bez identyfikatora)", "Counting new visits (no identifier)", "Conteggio delle nuove visite (senza identificativo)"), duration: d("1 dzień", "1 day", "1 giorno") },
  { name: "Instagram", provider: "Meta Platforms Ireland", cat: "external", purpose: t("Wyświetlanie postów Instagrama", "Showing Instagram posts", "Mostrare i post di Instagram"), duration: d("wg Meta", "set by Meta", "secondo Meta") },
  { name: "TikTok", provider: "TikTok Technology Ltd", cat: "external", purpose: t("Wyświetlanie filmów TikToka", "Showing TikTok videos", "Mostrare i video di TikTok"), duration: d("wg TikTok", "set by TikTok", "secondo TikTok") },
];

const notice = (on: boolean, title: L3, text: L3): TestNotice => ({ on, style: "ribbon", title, text });
export const LEGAL_DEFAULT: LegalSettings = {
  cookies: {
    on: true, version: 1, layout: "box", side: "left", floating: true, floatSide: "left", months: 12, gpc: true, log: true,
    cats: { preferences: true, analytics: true, external: true, marketing: false },
    texts: {}, catTexts: {}, extraRows: [],
  },
  notices: {
    shop: notice(true,
      t("Sklep w fazie testów", "The shop is in a test phase", "Il negozio è in fase di prova"),
      t("Rzeczy w sklepie służą na razie do testów: niczego jeszcze nie sprzedajemy i żadne zamówienie nie zostanie zrealizowane ani obciążone. Wkrótce otwarcie.", "The pieces in the shop are for testing for now: we are not selling anything yet and no order will be fulfilled or charged. Opening soon.", "I capi del negozio per ora servono per le prove: non vendiamo ancora nulla e nessun ordine verrà evaso o addebitato. Presto l'apertura.")),
    readings: notice(true,
      t("Odczyty w fazie testów", "Readings are in a test phase", "Le letture sono in fase di prova"),
      t("Płatne odczyty nie są jeszcze w sprzedaży: możesz zobaczyć, jak działają, ale zamówienia nie są realizowane ani obciążane.", "Paid readings are not on sale yet: you can see how they work, but orders are not fulfilled or charged.", "Le letture a pagamento non sono ancora in vendita: puoi vedere come funzionano, ma gli ordini non vengono evasi né addebitati.")),
    reports: notice(false,
      t("Raporty HOV w fazie testów", "HOV reports are in a test phase", "I report di HOV sono in fase di prova"),
      t("Raporty są w trakcie testów: zamówienia nie są jeszcze obciążane.", "Reports are being tested: orders are not charged yet.", "I report sono in prova: gli ordini non vengono ancora addebitati.")),
    app: notice(false,
      t("HOV APP w fazie testów", "HOV APP is in a test phase", "HOV APP è in fase di prova"),
      t("Plany i zakupy w aplikacji są w trakcie testów: nic nie jest obciążane.", "App plans and purchases are being tested: nothing is charged.", "Piani e acquisti nell'app sono in prova: nulla viene addebitato.")),
  },
  withdrawal: { on: true, footer: true },
  aiLabel: true,
  omnibus: true,
  ageNote: true,
  pdfs: {},
  pdfButtons: true,
  footerLinks: true,
  bannerTone: "auto",
  pdfColor: "color",
};

const isL3 = (x: unknown): x is L3 => !!x && typeof x === "object" && typeof (x as L3).pl === "string";
const bool = (x: unknown, def: boolean) => (typeof x === "boolean" ? x : def);

export function normalizeLegal(raw: unknown): LegalSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<LegalSettings> & { cookies?: Partial<LegalSettings["cookies"]> };
  const c = (r.cookies ?? {}) as Partial<LegalSettings["cookies"]>;
  const D = LEGAL_DEFAULT;
  const texts: LegalSettings["cookies"]["texts"] = {};
  for (const k of BANNER_TEXT_KEYS) if (isL3(c.texts?.[k])) texts[k] = c.texts![k];
  const notices = {} as LegalSettings["notices"];
  for (const a of NOTICE_AREAS) {
    const n = (r.notices?.[a] ?? {}) as Partial<TestNotice>;
    notices[a] = { on: bool(n.on, D.notices[a].on), style: n.style === "card" ? "card" : "ribbon", title: isL3(n.title) ? n.title : D.notices[a].title, text: isL3(n.text) ? n.text : D.notices[a].text };
  }
  return {
    cookies: {
      on: bool(c.on, true),
      version: Math.max(1, Math.round(Number(c.version) || 1)),
      layout: (["bar", "box", "modal"] as const).find((x) => x === c.layout) ?? D.cookies.layout,
      side: (["left", "right", "center"] as const).find((x) => x === c.side) ?? D.cookies.side,
      floating: bool(c.floating, true),
      floatSide: c.floatSide === "right" ? "right" : "left",
      months: Math.min(13, Math.max(1, Math.round(Number(c.months) || 12))),
      gpc: bool(c.gpc, true),
      log: bool(c.log, true),
      cats: Object.fromEntries(OPTIONAL_CATS.map((k) => [k, bool(c.cats?.[k], D.cookies.cats[k])])) as Record<OptionalCat, boolean>,
      texts,
      catTexts: (c.catTexts && typeof c.catTexts === "object" ? c.catTexts : {}) as LegalSettings["cookies"]["catTexts"],
      extraRows: Array.isArray(c.extraRows) ? (c.extraRows as CookieRow[]).filter((x) => x && typeof x.name === "string" && isL3(x.purpose)).slice(0, 60) : [],
    },
    notices,
    withdrawal: { on: bool(r.withdrawal?.on, true), footer: bool(r.withdrawal?.footer, true) },
    aiLabel: bool(r.aiLabel, true),
    omnibus: bool(r.omnibus, true),
    ageNote: bool(r.ageNote, true),
    pdfs: Object.fromEntries(Object.entries(r.pdfs && typeof r.pdfs === "object" ? r.pdfs : {}).map(([k, v]) => [k, Object.fromEntries(Object.entries(v ?? {}).filter(([l, u]) => ["pl", "en", "it"].includes(l) && typeof u === "string" && /^(https:\/\/|\/)/.test(u)))])),
    pdfButtons: bool(r.pdfButtons, true),
    footerLinks: bool(r.footerLinks, true),
    bannerTone: r.bannerTone === "light" || r.bannerTone === "dark" ? r.bannerTone : "auto",
    pdfColor: r.pdfColor === "bw" || r.pdfColor === "ask" ? r.pdfColor : "color",
  };
}

export const pickL3 = (x: L3 | undefined, lang: string) => (x ? (x[lang as keyof L3] || x.en || x.pl) : "");
export const bannerText = (s: LegalSettings, k: BannerTextKey, lang: string) => pickL3(s.cookies.texts[k] ?? BANNER_TEXT_DEFAULT[k], lang);
export const catName = (s: LegalSettings, k: CookieCat, lang: string) => pickL3(s.cookies.catTexts[k]?.name ?? CAT_DEFAULT[k].name, lang);
export const catDesc = (s: LegalSettings, k: CookieCat, lang: string) => pickL3(s.cookies.catTexts[k]?.desc ?? CAT_DEFAULT[k].desc, lang);
export const cookieRows = (s: LegalSettings) => [...COOKIE_ROWS, ...s.cookies.extraRows];

/** Consent cookie: `<version>.<p><a><e><m>.<id>.<time36>` (1 = yes). Necessary files need no consent. */
export const CONSENT_COOKIE = "hov_consent";
export type ConsentState = { v: number; p: boolean; a: boolean; e: boolean; m: boolean; id: string; ts: number };
export function parseConsent(raw: string | undefined | null): ConsentState | null {
  const m = /^(\d+)\.([01]{4})\.([a-z0-9]{6,32})\.([a-z0-9]+)$/.exec(raw ?? "");
  if (!m) return null;
  const b = m[2]!;
  return { v: Number(m[1]), p: b[0] === "1", a: b[1] === "1", e: b[2] === "1", m: b[3] === "1", id: m[3]!, ts: parseInt(m[4]!, 36) };
}
export const consentValue = (c: ConsentState) => `${c.v}.${+c.p}${+c.a}${+c.e}${+c.m}.${c.id}.${c.ts.toString(36)}`;
