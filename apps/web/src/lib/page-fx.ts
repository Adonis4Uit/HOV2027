/**
 * Effects of the site and of the HOV APP (Admin › Theme › Effects, Admin › HOV APP › Design): every list, its names in the
 * three languages and what each one is like at the start. The drawing is in components/layout/PageFx.tsx and globals.css.
 */
export type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });

/** Between one page and the next: what closes over the old page while the new one arrives. */
export const NAV_FX = ["orb", "curtain", "stars", "silk", "iris", "moon", "card", "doors", "thread", "none"] as const;
/** How a page comes in, on every opening. */
export const ENTER_FX = ["rise", "zoom", "slide", "turn", "light", "iris", "focus", "unroll", "blinds", "stars", "none"] as const;
/** Sparkles on cards: under the mouse, and on phones where the finger taps. */
export const CURSOR_FX = ["off", "stars", "hearts", "venus", "moons", "petals", "dust", "comet"] as const;
/** The mouse pointer (computers only). «default» is the site's own dot with a ring. */
export const POINTER_FX = ["default", "arrow", "planet", "star", "venus", "moon", "sun", "heart", "needle", "comet"] as const;
/** What a finger (or a click) leaves where it touches. */
export const TAP_FX = ["off", "ring", "stars", "venus", "hearts", "drop"] as const;
/** How the pieces of a page appear while scrolling. */
export const SCROLL_FX = ["rise", "fade", "zoom", "side", "tilt", "none"] as const;
/** The animated sky. */
export const SKY_FX = ["off", "stars", "today", "shooting", "constellations", "aurora", "moon", "dust", "petals", "snow"] as const;

export type NavFx = (typeof NAV_FX)[number];
export type EnterFx = (typeof ENTER_FX)[number];
export type CursorFx = (typeof CURSOR_FX)[number];
export type PointerFx = (typeof POINTER_FX)[number];
export type TapFx = (typeof TAP_FX)[number];
export type ScrollFx = (typeof SCROLL_FX)[number];
export type SkyFx = (typeof SKY_FX)[number];

export type FxGroup = "nav" | "enter" | "scroll" | "tap" | "cursor" | "pointer" | "sky";
export const FX_LISTS = { nav: NAV_FX, enter: ENTER_FX, scroll: SCROLL_FX, tap: TAP_FX, cursor: CURSOR_FX, pointer: POINTER_FX, sky: SKY_FX } as const;

/** What the app keeps: the rest (pointer, sky, sparkles) belongs to the site. */
export type AppFx = { nav: NavFx; enter: EnterFx; scroll: ScrollFx; tap: TapFx };
export const APP_FX_DEFAULT: AppFx = { nav: "none", enter: "rise", scroll: "rise", tap: "off" };
export const pickFx = <G extends FxGroup>(g: G, v: unknown, d: (typeof FX_LISTS)[G][number]): (typeof FX_LISTS)[G][number] => ((FX_LISTS[g] as readonly unknown[]).includes(v) ? (v as (typeof FX_LISTS)[G][number]) : d);
export const normalizeAppFx = (v: unknown): AppFx => {
  const o = (v ?? {}) as Record<string, unknown>, d = APP_FX_DEFAULT;
  return { nav: pickFx("nav", o.nav, d.nav), enter: pickFx("enter", o.enter, d.enter), scroll: pickFx("scroll", o.scroll, d.scroll), tap: pickFx("tap", o.tap, d.tap) };
};

export const FX_GROUP: Record<FxGroup, { name: L3; note: L3 }> = {
  nav: { name: l("Zmiana strony", "Page change", "Passaggio tra le pagine"), note: l("Co widać między jedną stroną a następną.", "What is seen between one page and the next.", "Cosa si vede tra una pagina e l'altra.") },
  enter: { name: l("Otwarcie strony", "Page opening", "Apertura della pagina"), note: l("Jak wchodzi każda strona, także pierwsza.", "How every page comes in, the first one too.", "Come entra ogni pagina, anche la prima.") },
  scroll: { name: l("Elementy przy przewijaniu", "Pieces while scrolling", "Elementi mentre scorri"), note: l("Jak pojawiają się zdjęcia i teksty niżej na stronie.", "How pictures and texts further down appear.", "Come compaiono foto e testi più in basso.") },
  tap: { name: l("Dotyk palca", "Touch of the finger", "Tocco del dito"), note: l("Co zostaje na chwilę tam, gdzie dotkniesz lub klikniesz.", "What stays for a moment where you tap or click.", "Cosa resta per un attimo dove tocchi o clicchi.") },
  cursor: { name: l("Iskry na kartach", "Sparkles on cards", "Scintille sulle schede"), note: l("Na komputerze pod myszą, na telefonie przy dotknięciu karty.", "On a computer under the mouse, on a phone when you tap a card.", "Sul computer sotto il mouse, sul telefono quando tocchi una scheda.") },
  pointer: { name: l("Wskaźnik myszy (tylko komputer)", "Mouse pointer (computers only)", "Puntatore del mouse (solo computer)"), note: l("Na telefonie nie ma wskaźnika: wybierz raczej «Dotyk palca».", "There is no pointer on a phone: choose «Touch of the finger» instead.", "Sul telefono il puntatore non esiste: lì scegli «Tocco del dito».") },
  sky: { name: l("Animowane niebo", "Animated sky", "Cielo animato"), note: l("Delikatna warstwa na wszystkich stronach. Nie przeszkadza w czytaniu ani w dotykaniu.", "A light layer on every page. It does not get in the way of reading or tapping.", "Un velo leggero su tutte le pagine. Non disturba la lettura e non blocca i tocchi.") },
};

export const FX_NAMES: { [G in FxGroup]: Record<(typeof FX_LISTS)[G][number], [L3, L3]> } = {
  nav: {
    orb: [l("Kula Wenus", "Venus orb", "Sfera di Venere"), l("Światła gasną, na środku obraca się złota kula", "The lights go down and a golden orb turns in the middle", "Le luci si abbassano e al centro gira una sfera dorata")],
    curtain: [l("Aksamitna kurtyna", "Velvet curtain", "Sipario di velluto"), l("Dwie kotary zasuwają się i rozsuwają", "Two curtains close and open again", "Due tende si chiudono e si riaprono")],
    stars: [l("Deszcz gwiazd", "Star shower", "Pioggia di stelle"), l("Nocne niebo, gwiazdy wychodzą ze znaku Wenus", "A night sky, stars bursting from the Venus sign", "Un cielo di notte, le stelle escono dal simbolo di Venere")],
    silk: [l("Jedwab", "Silk", "Velo di seta"), l("Jedwab przesuwa się po ekranie od dołu do góry", "A silk cloth crosses the screen from the bottom up", "Un telo di seta attraversa lo schermo dal basso verso l'alto")],
    iris: [l("Przesłona", "Iris", "Iride"), l("Koło zamyka się na Wenus i otwiera na nowej stronie", "A circle closes on Venus and opens on the new page", "Un cerchio si chiude su Venere e si riapre sulla pagina nuova")],
    moon: [l("Fazy Księżyca", "Phases of the Moon", "Fasi della Luna"), l("Księżyc przechodzi od nowiu do pełni", "The Moon goes from new to full", "La Luna passa da nuova a piena")],
    card: [l("Karta tarota", "Tarot card", "Carta dei tarocchi"), l("Karta House of Venus obraca się na środku", "A card of House of Venus turns in the middle", "Una carta di House of Venus gira al centro")],
    doors: [l("Drzwi butiku", "Boutique doors", "Porte della boutique"), l("Dwoje drzwi ze złotymi ramami", "Two doors with golden frames", "Due ante con le cornici d'oro")],
    thread: [l("Złota nić", "Gold thread", "Filo d'oro"), l("Igła wyszywa znak Wenus", "A needle embroiders the Venus sign", "Un ago ricama il simbolo di Venere")],
    none: [l("Brak", "None", "Nessuno"), l("Tylko złota linia u góry", "Only the golden line at the top", "Solo la linea dorata in alto")],
  },
  enter: {
    rise: [l("Lekkie uniesienie", "Gentle rise", "Salita leggera"), l("Strona unosi się o kilka milimetrów", "The page rises by a few millimetres", "La pagina sale di pochi millimetri")],
    zoom: [l("Zbliżenie", "Zoom", "Avvicinamento"), l("Strona zbliża się do Ciebie", "The page comes closer", "La pagina ti viene incontro")],
    slide: [l("Z boku", "From the side", "Di lato"), l("Wjeżdża z prawej, przy powrocie z lewej", "Slides in from the right, from the left when you go back", "Entra da destra, da sinistra quando torni indietro")],
    turn: [l("Strona książki", "Page of a book", "Pagina di un libro"), l("Obraca się jak kartka", "Turns like a sheet of paper", "Si gira come un foglio")],
    light: [l("Smuga światła", "Ray of light", "Lama di luce"), l("Złote światło przechodzi po stronie", "A golden light sweeps across the page", "Una luce dorata attraversa la pagina")],
    iris: [l("Krąg", "Circle", "Cerchio"), l("Strona otwiera się od środka", "The page opens from the centre", "La pagina si apre dal centro")],
    focus: [l("Ostrość", "Focus", "Messa a fuoco"), l("Od rozmytej do ostrej, jak w obiektywie", "From blurred to sharp, like a lens", "Da sfocata a nitida, come un obiettivo")],
    unroll: [l("Zwój jedwabiu", "Roll of silk", "Rotolo di seta"), l("Jedwab zwija się do góry i odsłania stronę", "The silk rolls up and uncovers the page", "La seta si arrotola verso l'alto e scopre la pagina")],
    blinds: [l("Żaluzje", "Blinds", "Persiane"), l("Sześć pasów otwiera się po kolei", "Six strips open one after another", "Sei fasce si aprono una dopo l'altra")],
    stars: [l("Rozsypane gwiazdy", "Scattered stars", "Stelle sparse"), l("Złote gwiazdy rozbiegają się po ekranie", "Golden stars run across the screen", "Stelle d'oro corrono via dallo schermo")],
    none: [l("Brak", "None", "Nessuna"), l("Strona jest od razu na miejscu", "The page is there at once", "La pagina è subito al suo posto")],
  },
  scroll: {
    rise: [l("Uniesienie", "Rise", "Salita"), l("Wchodzą z dołu", "They come up from below", "Salgono dal basso")],
    fade: [l("Rozjaśnienie", "Fade", "Dissolvenza"), l("Pojawiają się bez ruchu", "They appear without moving", "Compaiono senza muoversi")],
    zoom: [l("Zbliżenie", "Zoom", "Avvicinamento"), l("Rosną do swojego rozmiaru", "They grow to their size", "Crescono fino alla loro misura")],
    side: [l("Z boku", "From the side", "Di lato"), l("Wjeżdżają z lewej", "They slide in from the left", "Entrano da sinistra")],
    tilt: [l("Pochylenie", "Tilt", "Inclinazione"), l("Prostują się jak karta na stole", "They straighten like a card on a table", "Si raddrizzano come una carta sul tavolo")],
    none: [l("Brak", "None", "Nessuno"), l("Wszystko od razu na miejscu", "Everything is there at once", "Tutto è subito al suo posto")],
  },
  tap: {
    off: [l("Wyłączony", "Off", "Spento"), l("Nic nie zostaje", "Nothing stays", "Non resta niente")],
    ring: [l("Złoty krąg", "Golden ring", "Anello d'oro"), l("Krąg, który się rozchodzi", "A ring that spreads", "Un anello che si allarga")],
    stars: [l("Gwiazdki", "Little stars", "Stelline"), l("Sześć gwiazdek rozbiega się", "Six little stars run off", "Sei stelline che corrono via")],
    venus: [l("Znak Wenus", "Venus sign", "Simbolo di Venere"), l("♀ unosi się i znika", "♀ rises and fades", "♀ sale e svanisce")],
    hearts: [l("Serca", "Hearts", "Cuori"), l("Małe serca unoszą się", "Small hearts float up", "Piccoli cuori che salgono")],
    drop: [l("Kropla", "Drop", "Goccia"), l("Kręgi jak na wodzie", "Circles as on water", "Cerchi come sull'acqua")],
  },
  cursor: {
    off: [l("Wyłączone", "Off", "Spente"), l("Bez iskier", "No sparkles", "Nessuna scintilla")],
    stars: [l("Gwiazdy", "Stars", "Stelle"), l("Małe złote gwiazdki", "Small golden stars", "Piccole stelle dorate")],
    hearts: [l("Serca", "Hearts", "Cuori"), l("Serca i gwiazdy", "Hearts and stars", "Cuori e stelle")],
    venus: [l("Wenus", "Venus", "Venere"), l("Znaki ♀", "♀ signs", "Simboli ♀")],
    moons: [l("Księżyce", "Moons", "Lune"), l("Sierpy i gwiazdki", "Crescents and stars", "Falci di luna e stelline")],
    petals: [l("Płatki", "Petals", "Petali"), l("Różowe płatki, które opadają", "Pink petals falling", "Petali rosa che cadono")],
    dust: [l("Złoty pył", "Gold dust", "Polvere d'oro"), l("Drobne błyszczące punkty", "Tiny shining dots", "Puntini che brillano")],
    comet: [l("Kometa", "Comet", "Cometa"), l("Świetlisty ogon", "A tail of light", "Una scia di luce")],
  },
  pointer: {
    default: [l("Punkt z kręgiem", "Dot with a ring", "Punto con l'anello"), l("Jak dotąd na stronie", "As the site has it now", "Com'è adesso sul sito")],
    arrow: [l("Strzałka", "Arrow", "Freccia"), l("Zwykła strzałka komputera", "The computer's own arrow", "La freccia normale del computer")],
    planet: [l("Planeta", "Planet", "Pianeta"), l("Planeta z pierścieniem", "A ringed planet", "Un pianeta con l'anello")],
    star: [l("Gwiazda", "Star", "Stella"), l("Złota gwiazda", "A golden star", "Una stella dorata")],
    venus: [l("Wenus", "Venus", "Venere"), l("Znak ♀", "The ♀ sign", "Il simbolo ♀")],
    moon: [l("Księżyc", "Moon", "Luna"), l("Sierp Księżyca", "A crescent moon", "Una falce di luna")],
    sun: [l("Słońce", "Sun", "Sole"), l("Małe słońce z promieniami", "A small sun with its rays", "Un piccolo sole con i raggi")],
    heart: [l("Serce", "Heart", "Cuore"), l("Różowe serce", "A pink heart", "Un cuore rosa")],
    needle: [l("Igła krawcowej", "Tailor's needle", "Ago da sarta"), l("Igła ze złotą nitką", "A needle with a golden thread", "Un ago con il filo d'oro")],
    comet: [l("Kometa", "Comet", "Cometa"), l("Gwiazda z ogonem", "A star with a tail", "Una stella con la coda")],
  },
  sky: {
    off: [l("Wyłączone", "Off", "Spento"), l("Bez nieba", "No sky", "Nessun cielo")],
    stars: [l("Gwiazdy", "Stars", "Stelle"), l("Gwiazdy, które mrugają", "Stars that twinkle", "Stelle che brillano piano")],
    today: [l("Niebo dziś", "Today's sky", "Il cielo di oggi"), l("Planety tam, gdzie są naprawdę", "The planets where they really are", "I pianeti dove sono davvero")],
    shooting: [l("Spadające gwiazdy", "Shooting stars", "Stelle cadenti"), l("Od czasu do czasu przelatuje jedna", "One passes every now and then", "Ogni tanto ne passa una")],
    constellations: [l("Konstelacje", "Constellations", "Costellazioni"), l("Linie zodiaku, które się rysują", "The lines of the zodiac drawing themselves", "Le linee dello zodiaco che si disegnano")],
    aurora: [l("Zorza", "Aurora", "Aurora"), l("Zasłony koloru, bardzo powolne", "Veils of colour, very slow", "Veli di colore, lentissimi")],
    moon: [l("Księżyc tej nocy", "Tonight's Moon", "La Luna di stanotte"), l("Duży Księżyc w dzisiejszej fazie", "A large Moon in today's phase", "Una grande Luna nella fase di oggi")],
    dust: [l("Złoty pył", "Gold dust", "Polvere d'oro"), l("Złote drobinki w powietrzu", "Golden specks in the air", "Granelli d'oro nell'aria")],
    petals: [l("Płatki róży", "Rose petals", "Petali di rosa"), l("Opadają powoli", "Falling slowly", "Cadono lentamente")],
    snow: [l("Śnieg", "Snow", "Neve"), l("Lekki śnieg na zimę", "Light snow for the winter", "Neve leggera per l'inverno")],
  },
};
