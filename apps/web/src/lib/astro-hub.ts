/**
 * Admin › «Astro, Num, Matrix & Tarot» (owner, 24/12/2026): one page with three doors, each with everything of its subject. Nothing lives only here: every
 * setting is the same one of the other sections, only gathered. A new page or tool of these subjects = one line here (switches and 3D things arrive by themselves
 * from lib/features.ts + lib/option-topics.ts and from lib/interactive.ts).
 */
import type { IconName } from "@/components/icons/Icon";
import type { LabKey } from "./lab";
import type { HomeBlockKey, SectionKey } from "./sections";
import type { PlusTool } from "./venus-plus";

type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export type AreaId = "astrology" | "numerology" | "tarot";
/** A page: address, name, what it holds, its texts (groups of Admin › Texts, the first is the main one) and its cover in Admin › Images. */
export type HubPage = { path: string; name: L3; texts: string[]; app?: boolean };
export type HubTool = { sec: string; href: string; icon: IconName; name: L3; info: L3 };
export type Area = {
  id: AreaId; icon: IconName; name: L3; lead: L3; words: string;
  topics: string[]; themes: string[]; sections: SectionKey[]; plus: PlusTool[]; lab: LabKey[]; home: HomeBlockKey[];
  /** What its «Settings» tab holds, for the search. */ settings: { tab: string; name: L3; info: L3; words: string }[];
  /** Tabs of the oracle editor shown here. */ oracle: ("rooms" | "classic" | "sheets" | "lore" | "decks" | "tarot" | "minor" | "numbers" | "energies")[];
  media: string[]; pages: HubPage[]; tools: HubTool[];
};
const p = (path: string, name: L3, texts: string, app = false): HubPage => ({ path, name, texts: texts.split(" "), app });
const LIBRARY: HubTool = { sec: "oracle", href: "/admin/astro/library", icon: "journal", name: l("Biblioteka czytań", "Library of the readings", "Biblioteca delle letture"), info: l("Wszystkie karty tekstów: szukaj, poprawiaj, dodawaj własne.", "Every sheet of texts: search, correct, add your own.", "Tutte le schede dei testi: cerca, correggi, aggiungi le tue.") };
const STUDIO: HubTool = { sec: "oracle", href: "/admin/astro/workshop", icon: "eye", name: l("Pracownia czytań", "Studio of the readings", "Studio delle letture"), info: l("Kabina prób, źródło zdań, kontrola, teksty w Excelu i Wordzie, propozycje AI.", "Test cabin, source of the sentences, checks, texts in Excel and Word, AI proposals.", "Cabina di prova, fonte delle frasi, controlli, testi in Excel e Word, proposte dell'IA.") };
const REPORTS: HubTool = { sec: "reports", href: "/admin/reports?tab=products", icon: "star", name: l("Raporty: produkty i ceny", "Reports: products and prices", "Report: prodotti e prezzi"), info: l("Raporty o niebie, liczbach i kartach: włącz, cena, teksty, długość.", "The reports about sky, numbers and cards: on or off, price, texts, length.", "I report su cielo, numeri e carte: acceso o spento, prezzo, testi, lunghezza.") };
const RULES: HubTool = { sec: "reports", href: "/admin/reports?tab=rules", icon: "edit", name: l("Raporty: zasady AI", "Reports: AI rules", "Report: regole dell'IA"), info: l("Jakie modele piszą raporty i jak.", "Which models write the reports, and how.", "Quali modelli scrivono i report e come.") };
const READINGS: HubTool = { sec: "readings", href: "/admin/readings", icon: "reading", name: l("Odczyty osobiste", "Personal readings", "Letture personali"), info: l("Zamówione odczyty i odpowiedzi.", "The readings ordered and their answers.", "Le letture ordinate e le risposte.") };
const PRICES: HubTool = { sec: "settings", href: "/admin/astro/prices", icon: "bag", name: l("Jeden cennik czytań", "One price list of the readings", "Listino unico delle letture"), info: l("Darmowe, poziomy, kredyty, Twoje odczyty i raporty na jednej stronie.", "Free ones, levels, credits, your own readings and reports on one page.", "Gratis, livelli, crediti, le tue letture e i report in una pagina.") };
const LIVE: HubTool = { sec: "readings", href: "/admin/astro/live", icon: "users", name: l("Stół na żywo", "The live table", "Il tavolo dal vivo"), info: l("Tło, czas, dni i godziny, o które można prosić.", "Background, time, days and hours that can be asked for.", "Sfondo, tempo, giorni e ore che si possono chiedere.") };
const STYLE: HubTool = { sec: "readings", href: "/admin/style", icon: "star", name: l("Stylistka i pakiet Matrycy", "The stylist and the Matrix pack", "Stilista e pacchetto Matrice"), info: l("Konsultacje, ceny i to, co za darmo.", "Consultations, prices and what is free.", "Consulenze, prezzi e che cosa è gratis.") };
const SEO: HubTool = { sec: "sitemap", href: "/admin/sitemap", icon: "search", name: l("Google: tytuły i opisy stron", "Google: titles and descriptions of the pages", "Google: titoli e descrizioni delle pagine"), info: l("Mapa strony i SEO.", "Site map and SEO.", "Mappa del sito e SEO.") };
const MENU: HubTool = { sec: "menus", href: "/admin/menus", icon: "menu", name: l("Menu strony", "Menus of the site", "Menu del sito"), info: l("Gdzie te strony pojawiają się w menu i stopce.", "Where these pages appear in menus and footer.", "Dove queste pagine compaiono nei menu e nel footer.") };
const VIDEO: HubTool = { sec: "media", href: "/admin/media?v=video", icon: "camera", name: l("Wideo na górze stron", "Videos at the top of the pages", "Video in cima alle pagine"), info: l("Wybierz wideo lub zdjęcie dla każdej strony.", "Choose a video or a picture for each page.", "Scegli un video o un'immagine per ogni pagina.") };
const APP: HubTool = { sec: "hovapp", href: "/admin/hovapp", icon: "star", name: l("HOV APP: ustawienia", "HOV APP: settings", "HOV APP: impostazioni"), info: l("Kto widzi co, plany, wygląd aplikacji.", "Who sees what, plans, look of the app.", "Chi vede cosa, piani, aspetto dell'app.") };

export const AREAS: Area[] = [
  {
    id: "astrology", icon: "moon", name: l("Astrologia", "Astrology", "Astrologia"), words: "astro sky cielo niebo venus venere wenus planets pianeti planety moon luna ksiezyc horoscope oroscopo horoskop natal tema passport passaporto paszport signs segni znaki houses case domy",
    lead: l("Niebo, planety, znaki, Wenus i jej styl, kalkulator i paszport.", "Sky, planets, signs, Venus and her style, the calculator and the passport.", "Cielo, pianeti, segni, Venere e il suo stile, calcolatore e passaporto."),
    topics: ["sky", "venus", "passport"], themes: ["sky", "venus"], sections: ["astrology", "venus", "calculator"],
    plus: ["planets", "houses", "glossary", "calendar", "hour", "seasons", "sky3d", "icons"], lab: ["horoscope", "today", "wheel", "tension", "decans", "scent", "palette", "sound", "light", "datenight", "birthday", "birthdayCapsule", "story"],
    home: ["transit", "skyToday", "venusNow", "weekAhead", "venusSystem", "signs", "styleSheet", "calculator", "quiz"], oracle: [],
    settings: [
      { tab: "palette", name: l("Palety i tkaniny znaków", "Palettes and fabrics of the signs", "Palette e tessuti dei segni"), info: l("Kolory i tkaniny 12 Wenus, w całej witrynie i w aplikacji.", "Colours and fabrics of the 12 Venuses, on the whole site and in the app.", "Colori e tessuti delle 12 Veneri, in tutto il sito e nell'app."), words: "colori colours kolory texture tkaniny fabrics" },
      { tab: "symbols", name: l("Symbole znaków", "Symbols of the signs", "Simboli dei segni"), info: l("Cienkie linie albo złote emblematy.", "Fine lines or gold emblems.", "Linee sottili oppure emblemi d'oro."), words: "zodiac zodiaco zodiak emblem emblemi" },
      { tab: "sheets", name: l("Karta urodzenia: czytania", "Birth chart: readings", "Carta natale: letture"), info: l("Co pokazuje karta klasyczna i Couture.", "What the classic and the Couture chart show.", "Che cosa mostrano la carta classica e quella Couture."), words: "natal chart carta natale karta urodzenia tema natale couture" },
      { tab: "lore", name: l("Karta urodzenia: teksty", "Birth chart: texts", "Carta natale: testi"), info: l("Domy, znaki, retrogradacje, żywioły i gwiazdy stałe w trzech językach.", "Houses, signs, retrogrades, elements and fixed stars in three languages.", "Case, segni, retrogradi, elementi e stelle fisse nelle tre lingue."), words: "brain cervello mozg texts testi teksty stelle fisse fixed stars retro" },
      { tab: "secrets", name: l("Sekrety Wenus: teksty", "Secrets of Venus: texts", "Segreti di Venere: testi"), info: l("Zapach, biżuteria, pogoda, zakazany kolor, po pięćdziesiątce, ślub, makijaż: znak po znaku, w trzech językach.", "Scent, jewels, weather, forbidden colour, after fifty, wedding, make-up: sign by sign, in three languages.", "Profumo, gioielli, meteo, colore proibito, dopo i cinquanta, matrimonio, trucco: segno per segno, nelle tre lingue."), words: "brain cervello mozg texts testi teksty profumo perfumy scent gioielli jewels bizuteria meteo pogoda weather matrimonio slub wedding trucco makijaz" },
    ],
    media: ["planets", "moon", "elements", "emblems", "portraits", "looks", "lookbook", "stills", "passport", "lab"],
    pages: [
      p("/astrology", l("Astrologia", "Astrology", "Astrologia"), "Astrology SkyToday MoonCal VoidMoon Retro Ingress WeekAhead Seasons SkyStage SkyCard PlanetHour Eclipses SignsIn Quiz StainedChart SignMemory TimeSpiral AstralClock VenusAtlas VenusYear VenusStar Constellation WeekRing RetroLoop SeasonOrbit SkyDome SkyDice SkyMusic MoonTide Astrolabe Pigments PaletteFan ColourGame Kaleidoscope Armillary"),
      p("/astrology/planets", l("Planety", "Planets", "Pianeti"), "Planets PlanetChandelier PlanetRecords"), p("/astrology/houses", l("Domy", "Houses", "Case"), "Houses HouseRooms"),
      p("/astrology/aspects", l("Aspekty", "Aspects", "Aspetti"), "Aspects"), p("/astrology/together", l("Dwa horoskopy razem", "Two charts together", "Affinità tra i temi"), "Together CoupleWeek"),
      p("/astrology/moon", l("Twój Księżyc", "Your Moon", "La tua Luna"), "MoonIn Born"), p("/astrology/sun-rising", l("Słońce i Ascendent", "Sun and Ascendant", "Sole e Ascendente"), "SunRising SunRisingBook"), p("/astrology/one-line", l("Niebo w jednym zdaniu", "The sky in one line", "Il cielo in una riga"), "SkyLineDay"), p("/astrology/life-line", l("Linia Twojego życia", "The line of your life", "La linea della tua vita"), "LifeLine"), p("/astrology/mercury", l("Twój Merkury", "Your Mercury", "Il tuo Mercurio"), "MercuryIn"), p("/astrology/mars", l("Twój Mars", "Your Mars", "Il tuo Marte"), "MarsIn"), p("/astrology/returns", l("Powroty Wenus i Saturna", "Venus and Saturn return", "I ritorni di Venere e Saturno"), "Returns"), p("/astrology/lilith", l("Lilith i Chiron", "Lilith and Chiron", "Lilith e Chirone"), "Lilith"), p("/astrology/chinese", l("Chiński zodiak i Wenus", "Chinese zodiac and Venus", "Zodiaco cinese e Venere"), "Chinese"), p("/astrology/pet", l("Horoskop zwierzaka", "The chart of your pet", "Il tema del tuo animale"), "PetChart"), p("/astrology/star-map", l("Mapa gwiazd", "Star map", "Mappa delle stelle"), "StarMap"), p("/astrology/tonight", l("Co widać dziś na niebie", "What to see in the sky tonight", "Che cosa si vede stasera"), "Tonight"), p("/astrology/jupiter", l("Twój Jowisz w tym roku", "Your Jupiter this year", "Il tuo Giove quest'anno"), "JupiterYear Skies"), p("/astrology/chart", l("Karta urodzenia", "Birth chart", "Carta natale"), "SheetRoom SheetSay"), p("/astrology/chart/couture", l("Karta Couture", "Chart Couture", "Carta Couture"), "SheetRoom SheetSay"), p("/astrology/world", l("Twoja mapa świata", "Your map of the world", "La tua mappa del mondo"), "WorldMap"), p("/astrology/moon-return", l("Powrót Twojego Księżyca", "Your lunar return", "Il tuo ritorno lunare"), "MoonReturn"), p("/astrology/year-house", l("Dom Twojego roku", "The house of your year", "La casa del tuo anno"), "YearHouse"), p("/astrology/home-away", l("Planety w domu i w podróży", "Planets at home and away", "Pianeti a casa e in viaggio"), "HomeAway"), p("/astrology/generations", l("Niebo pokoleń", "The skies of the generations", "I cieli delle generazioni"), "Generations"), p("/astrology/evening", l("Strona na wieczór", "The page of the evening", "La pagina della sera"), "Evening"), p("/astrology/month", l("Twój miesiąc na jednej stronie", "Your month on one page", "Il tuo mese in una pagina"), "SkyMonth"), p("/astrology/retrograde", l("Planety retrogradne", "Planets in retrograde", "I pianeti retrogradi"), "RetroPage"), p("/astrology/moons", l("Kto Cię uspokaja, a kto rozpala", "Who calms you, who sets you alight", "Chi ti calma e chi ti accende"), "PeopleMoons"), p("/astrology/degree", l("Stopień Twojego Słońca", "The degree of your Sun", "Il grado del tuo Sole"), "SunDegree"), p("/astrology/hour", l("Nie znam godziny urodzenia", "I do not know my time of birth", "Non so a che ora sono nato"), "HourFinder"), p("/astrology/ruler", l("Twoja planeta przewodnia", "Your ruling planet", "Il tuo pianeta guida"), "ChartRuler"), p("/astrology/hours", l("Godziny planet", "The hours of the planets", "Le ore dei pianeti"), "PlanetHour"), p("/astrology/empty-houses", l("Puste domy", "The empty houses", "Le case vuote"), "EmptyHouses"), p("/astrology/sidereal", l("Wenus syderyczna (Indie)", "Sidereal Venus (India)", "Venere siderale (India)"), "Sidereal"), p("/astrology/diary", l("Dziennik tranzytów", "The diary of transits", "Il diario dei transiti"), "TransitDiary"),
      p("/astrology/flower", l("Kwiat miesiąca", "Flower of the month", "Il fiore del mese"), "BirthFlower"),
      p("/astrology/calendar", l("Najlepsze dni", "Best days", "Giorni migliori"), "BestDays"), p("/astrology/glossary", l("Słownik nieba", "Glossary of the sky", "Glossario del cielo"), "Glossary"), p("/astrology/icons", l("Ikony stylu", "Style icons", "Icone di stile"), "Icons"),
      p("/horoscope", l("Horoskop miesiąca", "Monthly horoscope", "Oroscopo del mese"), "Horoscope HoroThree Voice"), p("/today", l("Co dziś założyć", "What to wear today", "Cosa indossare oggi"), "Lab YourDay"),
      p("/calculator", l("Kalkulator i paszport", "Calculator and passport", "Calcolatore e passaporto"), "Calculator Passports PassportTools PassportX"), p("/calculators", l("Wszystkie kalkulatory", "All the calculators", "Tutti i calcolatori"), "Calculators"),
      p("/venus", l("Wenus: przewodnik", "Venus: the guide", "Venere: la guida"), "Guide VenusPage VenusNow VenusSystem GuideSigns Signs VenusCompat Decans Perfume PopUpBook ZodiacRing"), p("/venus/libra", l("Strona każdego znaku Wenus", "The page of every Venus sign", "La pagina di ogni segno di Venere"), "SignPage SignDeep SignDNA SignRitual SignWardrobe SignTapestry Traits"),
      p("/venus/chapter", l("Osiem rozdziałów Wenus", "The eight chapters of Venus", "Gli otto capitoli di Venere"), "Chapter"), p("/venus/goddesses", l("Wenus świata", "The Venuses of the world", "Le Veneri del mondo"), "Goddesses"), p("/venus/season", l("Zmiana szafy z Wenus", "The change of season with Venus", "Il cambio di stagione con Venere"), "SeasonChange"), p("/venus/feast", l("Święto znaku", "The feast of the sign", "La festa del segno"), "SignFeast"), p("/venus/mars", l("Wenus i Mars razem", "Venus and Mars together", "Venere e Marte insieme"), "VenusMars"), p("/venus/pairings", l("Tabela połączeń", "A table of pairings", "La tavola degli abbinamenti"), "Pairings"), p("/venus/fabrics", l("Tkaniny Wenus", "The fabrics of Venus", "I tessuti di Venere"), "FabricTouch"), p("/venus/mending", l("Piękna naprawa", "Beautiful mending", "Il rammendo bello"), "MendVenus"), p("/venus/five-pieces", l("Pięć rzeczy, siedem strojów", "Five pieces, seven looks", "Cinque capi, sette look"), "FivePieces"), p("/venus/necklines", l("Twarz i dekolty", "Your face and necklines", "Il viso e gli scolli"), "FaceLines"), p("/venus/dress-for", l("Dla kogoś, kogo kochasz", "For someone you love", "Vestirsi per chi ami"), "DressFor"), p("/venus/bedroom", l("Sypialnia Twojej Wenus", "The bedroom of your Venus", "La camera della tua Venere"), "VenusRoom"), p("/venus/occasions", l("Trudne okazje", "Difficult occasions", "Le occasioni difficili"), "HardDays"), p("/venus/uniform", l("Uniform Twojej Wenus", "The uniform of your Venus", "La divisa della tua Venere"), "Uniform"), p("/venus/work", l("Wenus w pracy", "Venus at work", "Venere al lavoro"), "WorkVenus"), p("/venus/secrets", l("Sekrety Wenus", "The secrets of Venus", "I segreti di Venere"), "Secrets"), p("/venus/secrets/scent", l("Perfumy Twojej Wenus", "The perfume of your Venus", "Il profumo della tua Venere"), "Secrets"), p("/venus/secrets/jewels", l("Biżuteria i metale", "Jewels and metals", "Gioielli e metalli"), "Secrets"), p("/venus/secrets/weather", l("Ubierz się do pogody i nieba", "Dress for the weather and the sky", "Vestiti con il tempo e il cielo"), "Secrets"), p("/venus/secrets/forbidden", l("Zakazany kolor", "The forbidden colour", "Il colore proibito"), "Secrets"), p("/venus/secrets/fifty", l("Wenus po pięćdziesiątce", "Venus after fifty", "Venere dopo i cinquanta"), "Secrets"), p("/venus/secrets/wedding", l("Ślub z Twoją Wenus", "Marry with your Venus", "Sposarsi con la propria Venere"), "Secrets"), p("/venus/mother", l("Wenus Twojej mamy", "Your mother's Venus", "La Venere di tua madre"), "MotherVenus"), p("/venus/cabin", l("Wenus w małej walizce", "Venus in a small case", "Venere in valigia"), "CabinCase"), p("/venus/travel", l("Tryb podróży", "Travel mode", "Modalità viaggio"), "TripMode"), p("/venus/guest", l("Twoja Wenus w gościach", "Your Venus as a guest", "La tua Venere a tavola dagli altri"), "GuestVenus"), p("/venus/styles", l("Słownik stylów", "The dictionary of styles", "Il dizionario degli stili"), "StyleBook"),
      p("/account/venus", l("Konto › Moja Wenus", "Account › My Venus", "Account › La mia Venere"), "MyVenus AddTime"), p("/portrait", l("Portret astrologiczny", "Astrological portrait", "Ritratto astrologico"), "Portrait"), p("/portrait/rising/leo", l("Portret: 12 Ascendentów i 12 Medium Coeli", "Portrait: 12 Ascendants and 12 Midheavens", "Ritratto: 12 Ascendenti e 12 Medi Cieli"), "Rising MidSky"), p("/venus/looks", l("Looki Wenus", "Looks of Venus", "I look di Venere"), "VenusLooks LooksOf Aesthetics"), p("/venus/machine", l("Maszyna looków", "The look machine", "La macchina dei look"), "LookMachine Closet"), p("/venus/lookbook", l("Lookbook", "Lookbook", "Lookbook"), "VenusLooks"), p("/venus/beauty", l("Uroda i prezencja", "Beauty and presence", "Bellezza e presenza"), "VenusBeauty BeautyOf"), p("/venus/school", l("Szkoła Wenus", "The school of Venus", "La scuola di Venere"), "VenusSchool"), p("/venus/style", l("Karta stylu", "Style sheet", "Scheda di stile"), "Sheet"), p("/venus/famous", l("Słynne Wenus", "Famous Venuses", "Veneri famose"), "Famous"), p("/venus/two-minutes", l("Wenus w dwie minuty", "Venus in two minutes", "Venere in due minuti"), "TwoMinutes"), p("/venus-quiz", l("Quiz Wenus", "Venus quiz", "Quiz di Venere"), "VenusQuiz"),
      p("/wardrobe", l("Astralna garderoba", "Astral wardrobe", "Guardaroba astrale"), "Lab"), p("/date-night", l("Wieczór we dwoje", "Date night", "Serata a due"), "DateNight"), p("/birthday", l("Urodziny", "Birthday", "Compleanno"), "Birthday"),
      p("/hovapp/venus", l("HOV APP › Wenus", "HOV APP › Venus", "HOV APP › Venere"), "HovApp", true), p("/hovapp/sky", l("HOV APP › Niebo", "HOV APP › The sky", "HOV APP › Il cielo"), "AppSky", true), p("/hovapp/wheel", l("HOV APP › Horoskop urodzeniowy", "HOV APP › Birth chart", "HOV APP › Tema natale"), "HovApp", true),
    ],
    tools: [STUDIO, LIBRARY, { sec: "plus", href: "/admin/plus", icon: "star", name: l("Venus Plus", "Venus Plus", "Venus Plus"), info: l("Narzędzia nieba i historie domów mody.", "The tools of the sky and the stories of the houses.", "Gli strumenti del cielo e le storie delle case di moda.") }, { sec: "lab", href: "/admin/lab", icon: "matrix", name: l("Venus Lab", "Venus Lab", "Venus Lab"), info: l("Eksperymenty astro-stylu i zniżka urodzinowa.", "The astro-style experiments and the birthday discount.", "Gli esperimenti di astro-stile e lo sconto di compleanno.") }, REPORTS, RULES, READINGS, PRICES, VIDEO, SEO, MENU, APP],
  },
  {
    id: "numerology", icon: "matrix", name: l("Numerologia i Matryca", "Numerology and Matrix", "Numerologia e Matrice"), words: "numbers numeri liczby numerology numerologia matrix matrice matryca destiny destino energies energie angel angeli",
    lead: l("Liczby, imię, godziny lustrzane, Matryca przeznaczenia i 22 energie.", "Numbers, name, mirror hours, the Destiny Matrix and the 22 energies.", "Numeri, nome, ore doppie, la Matrice del destino e le 22 energie."),
    topics: ["numbers", "matrix"], themes: ["numbers", "matrix"], sections: ["numerology", "matrix", "matrixPro", "energies", "angelHours", "numbers", "calculators"], plus: [], lab: [], home: ["skyToday", "oracleTrio"], oracle: ["sheets", "lore", "numbers", "energies"],
    settings: [
      { tab: "sheets", name: l("Czytania: klasyczne i Couture", "Readings: classic and Couture", "Letture: classiche e Couture"), info: l("Co pokazuje każde z czterech czytań, części bezpłatne i poziomy płatne.", "What each of the four readings shows, the free parts and the paid levels.", "Che cosa mostra ognuna delle quattro letture, parti gratuite e livelli a pagamento."), words: "rooms sale pokoje couture levels livelli poziomy" },
      { tab: "lore", name: l("Teksty czytań", "Texts of the readings", "Testi delle letture"), info: l("Mózg House of Venus: 12 liczb i 22 arkana, pole po polu, w trzech językach.", "The brain of House of Venus: 12 numbers and 22 arcana, field by field, in three languages.", "Il cervello di House of Venus: 12 numeri e 22 arcani, campo per campo, in tre lingue."), words: "brain cervello mózg texts testi teksty" },
      { tab: "numbers", name: l("Znaczenie liczb", "Meanings of the numbers", "Significato dei numeri"), info: l("Nazwa i teksty liczb 1–9, 11, 22, 33 w trzech językach.", "Name and texts of the numbers 1–9, 11, 22, 33 in three languages.", "Nome e testi dei numeri 1–9, 11, 22, 33 in tre lingue."), words: "meaning significati znaczenia" },
      { tab: "energies", name: l("22 energie Matrycy", "The 22 energies of the Matrix", "Le 22 energie della Matrice"), info: l("Plus, minus, miłość, pieniądze, afirmacja każdej energii.", "Plus, minus, love, money, affirmation of each energy.", "Più, meno, amore, soldi, affermazione di ogni energia."), words: "energy energia arcana arcani" },
    ],
    media: ["arcana", "numbers", "purposes"],
    pages: [
      p("/numerology", l("Numerologia", "Numerology", "Numerologia"), "Numerology NumerologyMore NumberCompat Cycles ArcanaQuiz Angel Square NameNumber NameChange NineSteps LifePeaks AroundNumbers GoodDates CoupleNumbers MissingNumbers NameStars SigilMaker"),
      p("/numerology/couture", l("Numerologia Couture", "Numerology Couture", "Numerologia Couture"), "SheetRoom SheetSay"),
      p("/matrix/couture", l("Matryca Couture", "Matrix Couture", "Matrice Couture"), "SheetRoom SheetSay"),
      p("/numerology/diary", l("Liczby, które za Tobą chodzą", "The numbers that follow you", "I numeri che ti seguono"), "NumberDiary"),
      p("/numerology/course", l("Kurs w siedmiu lekcjach", "The course in seven lessons", "Il corso in sette lezioni"), "NumbersCourse"),
      p("/matrix", l("Matryca przeznaczenia", "Destiny Matrix", "Matrice del destino"), "Matrix MatrixPro MatrixFull MatrixCompat MatrixLesson MatrixPoster MatrixTree KindMatrix LoveYear YearArcanum ShadowCard"),
      p("/matrix/energy", l("22 energie", "The 22 energies", "Le 22 energie"), "Energy"), p("/numbers", l("Znaczenie dowolnej liczby", "Meaning of any number", "Significato di qualsiasi numero"), "NumberSearch"), p("/calculators", l("Wszystkie kalkulatory", "All the calculators", "Tutti i calcolatori"), "Calculators"),
      p("/hovapp/oracle", l("HOV APP › Wyrocznia", "HOV APP › Oracle", "HOV APP › Oracolo"), "HovApp Angel", true), p("/hovapp/play", l("HOV APP › Pokój gier", "HOV APP › The playroom", "HOV APP › La stanza dei giochi"), "PlayRoom", true),
    ],
    tools: [STYLE, STUDIO, LIBRARY, REPORTS, RULES, READINGS, PRICES, VIDEO, SEO, MENU, APP],
  },
  {
    id: "tarot", icon: "tarot", name: l("Tarot", "Tarot", "Tarocchi"), words: "tarot tarocchi carte karty cards decks mazzi talie oracle oracolo wyrocznia arcana arcani arkana",
    lead: l("Talie, rewersy, 78 kart i ich znaczenia, rozkłady, gry i pytania.", "Decks, backs, the 78 cards and their meanings, spreads, games and questions.", "Mazzi, retro, le 78 carte e i loro significati, stese, giochi e domande."),
    topics: ["tarot"], themes: ["tarot"], sections: ["tarot"], plus: [], lab: [], home: ["dailyOracle", "oracleTrio", "readings"], oracle: ["rooms", "decks", "tarot", "minor", "classic"],
    settings: [
      { tab: "rooms", name: l("Pokoje: Tarot i Tarot Couture", "Rooms: Tarot and Tarot Couture", "Sale: Tarocchi e Tarot Couture"), info: l("Opcje czytelni, rozkłady włączone i ich teksty, Twoje własne rozkłady, zdjęcie na drzwiach.", "Options of the reading room, spreads that are on and their texts, your own spreads, picture on the door.", "Opzioni della sala di lettura, stese accese e i loro testi, le tue stese, immagine sulla porta."), words: "spread stesa rozklad pokoj sala room couture rovesciata odwrocona mescolare tasowanie taglio suoni" },
      { tab: "decks", name: l("Talie i rewers kart", "Decks and back of the cards", "Mazzi e retro delle carte"), info: l("Talia domyślna, aktywne talie, okładki, rewers, nazwy kart.", "Default deck, active decks, covers, back, names of the cards.", "Mazzo predefinito, mazzi attivi, copertine, retro, nomi delle carte."), words: "back retro dorso rewers cover copertina angeli venere rider" },
      { tab: "tarot", name: l("22 Arkana Wielkie", "The 22 Major Arcana", "I 22 Arcani Maggiori"), info: l("Obraz, nazwa i znaczenie każdej karty.", "Picture, name and meaning of each card.", "Immagine, nome e significato di ogni carta."), words: "meaning significato znaczenie major maggiori wielkie" },
      { tab: "minor", name: l("56 Arkanów Mniejszych", "The 56 Minor Arcana", "I 56 Arcani Minori"), info: l("Teksty i obrazy: Buławy, Kielichy, Miecze, Denary.", "Texts and pictures: Wands, Cups, Swords, Pentacles.", "Testi e immagini: Bastoni, Coppe, Spade, Denari."), words: "minor minori mniejsze bastoni coppe spade denari" },
      { tab: "classic", name: l("Teksty klasyczne 78 kart", "Classic texts of the 78 cards", "Testi classici delle 78 carte"), info: l("Co mówi karta w klasycznym tarocie: znaczenie, miłość, praca, pieniądze, rada, prosta i odwrócona.", "What a card says in the classic tarot: meaning, love, work, money, advice, upright and reversed.", "Che cosa dice una carta nei tarocchi classici: significato, amore, lavoro, soldi, consiglio, dritta e rovesciata."), words: "classic classico klasyczny amore milosc lavoro praca soldi pieniadze consiglio rovesciata" },
    ],
    media: ["oracle"],
    pages: [
      p("/tarot", l("Tarot", "Tarot", "Tarocchi"), "TarotRoom Tarot TarotGuide RightQuestion AskCard YesNo ArcanaGrid CardOfWeek ThemeSpreads TwoCards CelticCross Cross78 CardDome LearnCard CardPuzzle DeckCompare NightSpread ScratchMoon Labyrinth MinorArcana"),
      p("/tarot/couture", l("Tarot Couture", "Tarot Couture", "Tarot Couture"), "TarotRoom Tarot ThemeSpreads TwoCards CelticCross Cross78 NightSpread"), p("/tarot/library", l("Biblioteka tarota", "Tarot library", "Biblioteca dei tarocchi"), "TarotRoom TarotGuide MinorArcana LearnCard CardDome CardPuzzle DeckCompare"),
      p("/tarot/live", l("Stół na żywo", "The live table", "Il tavolo dal vivo"), "LiveTable"), p("/tarot/memories", l("Karta i fotografia", "A card, a photograph", "Una carta, una fotografia"), "CardPhotos"), p("/tarot/decks", l("Talie", "The decks", "I mazzi"), "DeckPage"), p("/tarot/pairs", l("Pary kart", "Pairs of cards", "Le coppie di carte"), "PairPages"), p("/tarot/ages", l("Jedna karta, trzy epoki", "One card, three ages", "Una carta, tre epoche"), "ThreeAges"), p("/tarot/week", l("Rozkład tygodnia", "The spread of the week", "La stesa della settimana"), "WeekSpread"), p("/tarot/desk-card", l("Karta na biurko", "A card for your desk", "La carta da scrivania"), "DeskCard"), p("/tarot/match", l("Talia podobna do Ciebie", "The deck that resembles you", "Il mazzo che ti somiglia"), "DeckMatch"), p("/tarot/season", l("Rozkład na porę roku", "The spread of the season", "La stesa della stagione"), "SeasonSpread"), p("/tarot/after", l("Sprawdziło się?", "Did it come true?", "Com'è andata?"), "AfterReading Mine"), p("/matrix/deep", l("Matryca do głębi", "The Matrix in depth", "La Matrice fino in fondo"), "MatrixDeep"), p("/matrix/days", l("Dwadzieścia dwa dni z Matrycą", "Twenty-two days with the Matrix", "Ventidue giorni con la Matrice"), "MatrixDays"), p("/numerology/chart", l("Karta liczb", "The number chart", "La carta dei numeri"), "NumberChart"), p("/numerology/baby", l("Imię dla dziecka", "A name for a baby", "Un nome per chi nasce"), "NumberBaby"), p("/numerology/family", l("Liczby rodziny", "The numbers of a family", "I numeri della famiglia"), "NumberFamily"), p("/numerology/dreams", l("Liczba ze snu", "A number from a dream", "Un numero visto in sogno"), "NumberDreams"), p("/matrix/three", l("Trzy języki jednej osoby", "Three languages of one person", "Tre lingue della stessa persona"), "ThreeTongues"), p("/matrix/project", l("Matryca projektu", "The Matrix of a project", "La Matrice di un progetto"), "MatrixProject"), p("/matrix/wear", l("Matryca na wieszaku", "The Matrix on a hanger", "La Matrice sulla gruccia"), "MatrixWear"), p("/numerology/week", l("Tydzień w liczbach", "The week in numbers", "La settimana in numeri"), "NumberWeek"), p("/numerology/past", l("Lata, które się rymują", "Years that rhyme", "Anni che fanno rima"), "NumberPast"), p("/numerology/two", l("Dwoje, dwanaście miesięcy", "Two people, twelve months", "In due, dodici mesi"), "NumberTwo"), p("/numerology/agenda", l("Agenda Twojego roku", "The agenda of your year", "L'agenda del tuo anno"), "YearAgenda"), p("/numerology/missing", l("Brakująca liczba do noszenia", "The missing number, to wear", "Il numero che manca, da indossare"), "MissingWear"), p("/numerology/hour", l("Godzina urodzenia w liczbach", "The hour of birth, in numbers", "L'ora di nascita, in numeri"), "BirthHour"), p("/matrix/people", l("Rozpoznaj arkan w ludziach", "Recognise an arcanum in people", "Riconoscere un arcano nelle persone"), "ArcPeople"), p("/matrix/plain", l("Portret charakteru, bez magii", "A portrait of character, without magic", "Un ritratto del carattere, senza magia"), "PlainPortrait"), p("/numerology/nine", l("Wstęga dziewięciu lat", "The ribbon of nine years", "Il nastro dei nove anni"), "NineRibbon"), p("/matrix/aloud", l("Matryca, która mówi", "The Matrix that speaks", "La Matrice che parla"), "MatrixAloud"), p("/matrix/letter", l("List od Twojego arkanu", "A letter from your arcanum", "La lettera del tuo arcano"), "ArcLetter"), p("/matrix/style", l("Styl Twojego arkanum", "The style of your arcanum", "Lo stile del tuo arcano"), "ArcStyle"), p("/matrix/year-code", l("Kod Twojego roku", "The code of your year", "Il codice del tuo anno"), "YearCode"), p("/matrix/programs", l("Programy Matrycy", "The programs of the Matrix", "I programmi della Matrice"), "Programs"), p("/consultations", l("Stylistka i konsultacje", "Stylist and consultations", "Stilista e consulenze"), "Consult"), p("/matrix/five", l("Matryca w pięciu zdaniach", "The matrix in five sentences", "La matrice in cinque frasi"), "MatrixFive"), p("/numerology/day-when", l("Liczba dnia, w którym…", "The number of the day when…", "Il numero del giorno in cui…"), "DayWhen"), p("/tarot/answers", l("Moja talia odpowiedzi", "My deck of answers", "Il mio mazzo delle risposte"), "AnswerDeck"), p("/tarot/images", l("Wybierz oczami", "Choose with your eyes", "Scegli con gli occhi"), "ImageSpread"), p("/matrix/family", l("Matryca rodziny", "The family matrix", "La matrice di famiglia"), "FamilyMatrix"), p("/numerology/home", l("Liczba Twojego domu", "The number of your home", "Il numero della tua casa"), "HomeNumber"), p("/tarot/court", l("Dwory to ludzie", "Courts are people", "Le corti sono persone"), "CourtPeople"), p("/tarot/notebook", l("Mój zeszyt kart", "My card notebook", "Il mio quaderno delle carte"), "CardNotebook"), p("/tarot/fool", l("Dwadzieścia jeden pytań Głupca", "The Fool's twenty-one questions", "Le ventuno domande del Matto"), "FoolRoad"), p("/tarot/you", l("Twoje karty", "Your cards", "Le tue carte"), "YouCards"), p("/tarot/year", l("Dwanaście kart, dwanaście miesięcy", "Twelve cards, twelve months", "Dodici carte, dodici mesi"), "YearCards"), p("/tarot/buy", l("Kupić czy nie?", "Buy it or not?", "Lo compro o no?"), "BuyOrNot"),
      p("/tarot/3", l("Strona każdej karty", "The page of every card", "La pagina di ogni carta"), "ArcanumPage"), p("/account/settings", l("Konto › wybór talii", "Account › choice of the deck", "Account › scelta del mazzo"), "DeckChoice"),
      p("/hovapp/oracle", l("HOV APP › Wyrocznia", "HOV APP › Oracle", "HOV APP › Oracolo"), "HovApp", true), p("/hovapp/play", l("HOV APP › Pokój gier", "HOV APP › The playroom", "HOV APP › La stanza dei giochi"), "PlayRoom WishCandle", true), p("/hovapp/diary", l("HOV APP › Dziennik kart", "HOV APP › Card diary", "HOV APP › Diario delle carte"), "DiaryBook", true), p("/hovapp/sos", l("HOV APP › Karta SOS", "HOV APP › SOS card", "HOV APP › Carta SOS"), "Sos", true),
    ],
    tools: [STUDIO, LIBRARY, LIVE, REPORTS, RULES, READINGS, PRICES, VIDEO, SEO, MENU, APP],
  },
];
export const areaOf = (id: string) => AREAS.find((a) => a.id === id);
/** The deep readings of each door (tab «AI»): keys of lib/ai-prompts.ts. */
export const DEEP_OF = { tarot: ["tarot", "tarotplus", "talk"], numerology: ["number", "numberplus", "matrix", "matrixplus", "talk"], astrology: ["solar", "compat", "scan"] } as const;
export const HUB_TABS = ["set", "ai", "on", "3d", "pages", "media"] as const;
export type HubTab = (typeof HUB_TABS)[number];

/** Names of the text groups that are not the group of a switch (those take the name of their switch). */
const N = (s: string): Record<string, L3> => Object.fromEntries(s.trim().split("\n").map((r) => { const [k, pl, en, it] = r.split("|").map((x) => x.trim()); return [k!, { pl: pl!, en: en!, it: it! }]; }));
export const NS_NAMES = N(`
MyVenus|Moja Wenus|My Venus|La mia Venere
AddTime|Godzina urodzenia|Time of birth|Ora di nascita
VenusLooks|Looki Wenus: strona|Looks of Venus: the page|I look di Venere: la pagina
LooksOf|Looki każdego znaku|Looks of every sign|I look di ogni segno
Aesthetics|Estetyki|Aesthetics|Estetiche
VenusBeauty|Uroda i prezencja: strona|Beauty and presence: the page|Bellezza e presenza: la pagina
BeautyOf|Uroda każdego znaku|Beauty of every sign|Bellezza di ogni segno
VenusSchool|Szkoła Wenus|The school of Venus|La scuola di Venere
Portrait|Portret astrologiczny|Astrological portrait|Ritratto astrologico
Rising|12 Ascendentów|12 Ascendants|12 Ascendenti
MidSky|12 Medium Coeli|12 Midheavens|12 Medi Cieli
Astrology|Strona Astrologia|The Astrology page|Pagina Astrologia
SkyToday|Niebo dziś|The sky today|Il cielo di oggi
MoonIn|Twój Księżyc: 12 stron|Your Moon: the 12 pages|La tua Luna: le 12 pagine
Born|Formularz daty, godziny i miasta|The form with date, time and city|Il modulo con data, ora e città
Returns|Powroty Wenus i Saturna|Returns of Venus and Saturn|I ritorni di Venere e Saturno
Lilith|Lilith i Chiron|Lilith and Chiron|Lilith e Chirone
Chinese|Chiński zodiak i Wenus|Chinese zodiac and Venus|Zodiaco cinese e Venere
PetChart|Horoskop zwierzaka|The chart of your pet|Il tema del tuo animale
StarMap|Mapa gwiazd|Star map|Mappa delle stelle
VoidMoon|Pusty Księżyc|The void Moon|La Luna vuota
HoroThree|Wybierz swój horoskop|Choose your horoscope|Scegli il tuo oroscopo
CoupleWeek|Tydzień dla dwojga|The week for two|La settimana a due
BirthFlower|Kwiat miesiąca urodzenia|The flower of the birth month|Il fiore del mese di nascita
RightQuestion|Dobre pytanie do kart|The right question for the cards|La domanda giusta per le carte
AfterReading|Sprawdziło się? (czytania po miesiącu)|Did it come true? (readings after a month)|Com'è andata? (letture dopo un mese)
Mine|Gdzie zostają zapisane rzeczy|Where the saved things stay|Dove restano le cose salvate
SeasonSpread|Rozkład na porę roku|The spread of the season|La stesa della stagione
NumberDiary|Dziennik liczb|The diary of numbers|Il diario dei numeri
TwelveMonths|Dwanaście miesięcy matrycy|Twelve months of the matrix|I dodici mesi della matrice
Skies|Nazwy planet i domów na stronach nieba|Names of planets and houses on the sky pages|Nomi di pianeti e case nelle pagine del cielo
Tonight|Co widać dziś na niebie|What to see in the sky tonight|Che cosa si vede stasera
JupiterYear|Twój Jowisz w tym roku|Your Jupiter this year|Il tuo Giove quest'anno
ChartRuler|Twoja planeta przewodnia|Your ruling planet|Il tuo pianeta guida
EmptyHouses|Puste domy|The empty houses|Le case vuote
Sidereal|Wenus syderyczna (Indie)|Sidereal Venus (India)|Venere siderale (India)
TransitDiary|Dziennik tranzytów|The diary of transits|Il diario dei transiti
Chapter|Osiem rozdziałów Wenus|The eight chapters of Venus|Gli otto capitoli di Venere
Goddesses|Wenus świata|The Venuses of the world|Le Veneri del mondo
StyleBook|Słownik stylów|The dictionary of styles|Il dizionario degli stili
GuestVenus|Twoja Wenus w gościach|Your Venus as a guest|La tua Venere a tavola dagli altri
CabinCase|Wenus w małej walizce|Venus in a small case|Venere in valigia
MotherVenus|Wenus Twojej mamy|Your mother's Venus|La Venere di tua madre
Secrets|Sekrety Wenus|The secrets of Venus|I segreti di Venere
WorkVenus|Wenus w pracy|Venus at work|Venere al lavoro
Uniform|Uniform Twojej Wenus|The uniform of your Venus|La divisa della tua Venere
MarsIn|Twój Mars|Your Mars|Il tuo Marte
MercuryIn|Twój Merkury|Your Mercury|Il tuo Mercurio
LifeLine|Linia Twojego życia|The line of your life|La linea della tua vita
VenusMars|Wenus i Mars razem|Venus and Mars together|Venere e Marte insieme
SignFeast|Święto znaku|The feast of the sign|La festa del segno
SkyLineDay|Niebo w jednym zdaniu|The sky in one line|Il cielo in una riga
BuyOrNot|Kupić czy nie?|Buy it or not?|Lo compro o no?
YearCards|Dwanaście kart, dwanaście miesięcy|Twelve cards, twelve months|Dodici carte, dodici mesi
CourtPeople|Dwory to ludzie|Courts are people|Le corti sono persone
DayWhen|Liczba dnia, w którym…|The number of the day when…|Il numero del giorno in cui…
TripMode|Tryb podróży|Travel mode|Modalità viaggio
AnswerDeck|Moja talia odpowiedzi|My deck of answers|Il mio mazzo delle risposte
ImageSpread|Wybierz oczami|Choose with your eyes|Scegli con gli occhi
FamilyMatrix|Matryca rodziny|The family matrix|La matrice di famiglia
HomeNumber|Liczba Twojego domu|The number of your home|Il numero della tua casa
MatrixFive|Matryca w pięciu zdaniach|The matrix in five sentences|La matrice in cinque frasi
SunRising|Słońce i Ascendent|Sun and Ascendant|Sole e Ascendente
SunRisingBook|Słońce i Ascendent: 144 portrety|Sun and Ascendant: the 144 portraits|Sole e Ascendente: i 144 ritratti
SeasonChange|Zmiana szafy z Wenus|The change of season with Venus|Il cambio di stagione con Venere
MoonCal|Kalendarz Księżyca|Moon calendar|Calendario della Luna
Retro|Retrogradacje|Retrogrades|Retrogradi
Ingress|Planety zmieniają znak|Planets changing sign|Pianeti che cambiano segno
WeekAhead|Najbliższe dni na niebie|The next days in the sky|I prossimi giorni in cielo
Seasons|Koło pór roku|Wheel of the seasons|Ruota delle stagioni
SkyStage|Niebo w 3D|Sky in 3D|Cielo in 3D
SkyCard|Karta „Niebo dziś” do udostępnienia|The sky card to share|Carta del cielo da condividere
PlanetHour|Godzina planetarna|Planetary hour|Ora planetaria
Eclipses|Zaćmienia|Eclipses|Eclissi
SignsIn|Nazwy znaków w zdaniach („w Lwie”)|Names of the signs inside sentences|Nomi dei segni dentro le frasi
Planets|Strony planet|Planet pages|Pagine dei pianeti
Houses|Strony domów|House pages|Pagine delle case
Aspects|Aspekty|Aspects|Aspetti
BestDays|Najlepsze dni|Best days|Giorni migliori
Glossary|Słownik nieba|Glossary of the sky|Glossario del cielo
Icons|Ikony stylu|Style icons|Icone di stile
Voice|Głos horoskopu i karty dnia (czuły, wprost, z ironią)|The voice of horoscope and daily card (gentle, direct, ironic)|La voce di oroscopo e carta del giorno (dolce, diretta, ironica)
Horoscope|Horoskop miesiąca|Monthly horoscope|Oroscopo del mese
Lab|Venus Lab: garderoba, zapach, światło|Venus Lab: wardrobe, scent, light|Venus Lab: guardaroba, profumo, luce
YourDay|Twój dzień|Your day|La tua giornata
Calculator|Kalkulator|Calculator|Calcolatore
Passports|Paszporty Wenus|Venus passports|Passaporti di Venere
PassportTools|Porównanie dwóch paszportów|Comparing two passports|Confronto tra due passaporti
PassportX|Ranking dopasowania|Ranking of affinities|Classifica delle affinità
Calculators|Wszystkie kalkulatory|All the calculators|Tutti i calcolatori
Guide|Przewodnik po 12 Wenus|Guide to the 12 Venuses|Guida alle 12 Veneri
VenusPage|Menu strony Wenus|Menu of the Venus page|Menu della pagina Venere
VenusNow|Wenus teraz|Venus now|Venere adesso
VenusSystem|Układ Wenus|The Venus system|Il sistema di Venere
GuideSigns|Długie opisy 12 znaków|Long texts of the 12 signs|Testi lunghi dei 12 segni
Signs|Nazwy znaków|Names of the signs|Nomi dei segni
VenusCompat|Dwie Wenus razem|Two Venuses together|Due Veneri insieme
Decans|Dekany|Decans|Decani
SignPage|Strona znaku Wenus|Page of a Venus sign|Pagina di un segno di Venere
SignDeep|Znak w skrócie|The sign in short|Il segno in breve
SignDNA|Styl znaku w dwóch słowach|Style of the sign in two words|Lo stile del segno in due parole
SignRitual|Miłość, uroda, rytuał znaku|Love, beauty, ritual of the sign|Amore, bellezza, rito del segno
Traits|Paleta i tkaniny na stronie|Palette and fabrics on the page|Palette e tessuti nella pagina
Sheet|Karta stylu|Style sheet|Scheda di stile
Famous|Słynne Wenus|Famous Venuses|Veneri famose
VenusQuiz|Quiz Wenus|Venus quiz|Quiz di Venere
DateNight|Wieczór we dwoje|Date night|Serata a due
Birthday|Urodziny|Birthday|Compleanno
HovApp|Wszystkie teksty HOV APP|All the texts of the HOV APP|Tutti i testi della HOV APP
Numerology|Strona Numerologia|The Numerology page|Pagina Numerologia
NumerologyMore|Pozostałe liczby (dusza, dojrzałość…)|The other numbers (soul, maturity…)|Gli altri numeri (anima, maturità…)
NumberCompat|Dwie drogi życia|Two life paths|Due sentieri di vita
Cycles|Rok, miesiąc i dzień osobisty|Personal year, month and day|Anno, mese e giorno personali
ArcanaQuiz|Quiz „Którym arkanem jesteś?”|Quiz «Which arcanum are you?»|Quiz «Che arcano sei?»
Angel|Liczby anielskie i lustrzane godziny|Angel numbers and mirror hours|Numeri angelici e ore specchio
Square|Kwadrat Pitagorasa|Pythagoras square|Quadrato di Pitagora
Matrix|Strona Matryca|The Matrix page|Pagina Matrice
MatrixPro|Pełna Matryca|The full Matrix|La Matrice completa
MatrixFull|Matryca: tabele i odczyt|Matrix: tables and reading|Matrice: tabelle e lettura
MatrixCompat|Matryca pary|Couple matrix|Matrice di coppia
YearArcanum|Karta roku|Card of the year|La carta dell'anno
Energy|Strony 22 energii|Pages of the 22 energies|Pagine delle 22 energie
NumberSearch|Znaczenie dowolnej liczby|Meaning of any number|Significato di qualsiasi numero
Tarot|Strona Tarot i rozkłady|The Tarot page and the spreads|Pagina Tarocchi e stese
TarotGuide|Trzy rozkłady|Three spreads|Tre stese
ArcanaGrid|Wszystkie karty|All the cards|Tutte le carte
CardOfWeek|Karta tygodnia|Card of the week|Carta della settimana
CelticCross|Krzyż celtycki|Celtic cross|Croce celtica
MinorArcana|Arkana Mniejsze|Minor Arcana|Arcani Minori
ArcanumPage|Strona karty|Page of a card|Pagina di una carta
DeckChoice|Wybór talii w koncie|Choice of the deck in the account|Scelta del mazzo nell'account
Sos|Karta SOS|SOS card|Carta SOS
`);
