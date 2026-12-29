/**
 * Everything of the site that belongs to Venus, in one list (owner, 24/12/2026: «the site is about Venus, all her things must be there»). It feeds the
 * «Venus» entry of the phone menu and of the computer menu (their defaults) and the index on the Venus page. A new Venus page or tool = one line here; its
 * switch, if it is not already known, goes in LINK_SWITCH of lib/places.ts, so that the link disappears when the thing is off.
 */
import type { IconName } from "@/components/icons/Icon";

type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export type VenusLink = { href: string; icon: IconName; label: L3; shopOnly?: boolean };
export type VenusGroup = { id: string; href: string; icon: IconName; label: L3; /** One line, for the index on the page. */ lead: L3; items: VenusLink[] };

export const VENUS_MAIN: VenusLink[] = [
  { href: "/venus", icon: "venus", label: l("Twoja Wenus", "Your Venus", "La tua Venere") },
  { href: "/calculator", icon: "calculator", label: l("Oblicz swoją Wenus", "Find your Venus", "Calcola la tua Venere") },
  { href: "/portrait", icon: "ascendant", label: l("Twój portret", "Your portrait", "Il tuo ritratto") },
  { href: "/venus/looks", icon: "shop", label: l("Looki Wenus", "The looks of Venus", "I look di Venere") },
  { href: "/venus/machine", icon: "star", label: l("Maszyna looków", "The look machine", "La macchina dei look") },
  { href: "/venus/lookbook", icon: "camera", label: l("Lookbook", "Lookbook", "Lookbook") },
  { href: "/venus/beauty", icon: "eye", label: l("Uroda i prezencja", "Beauty and presence", "Bellezza e presenza") },
  { href: "/venus/school", icon: "journal", label: l("Szkoła Wenus", "The school of Venus", "La scuola di Venere") },
  { href: "/venus/style", icon: "atelier", label: l("Karta stylu Wenus", "Style sheet of your Venus", "La scheda di stile") },
  { href: "/venus#signs", icon: "star", label: l("Dwanaście Wenus", "The twelve Venuses", "Le dodici Veneri") },
];
export const VENUS_GROUPS: VenusGroup[] = [
  {
    id: "venus-lab", href: "/wardrobe", icon: "atelier", label: l("Venus Lab", "Venus Lab", "Venus Lab"), lead: l("Ubieraj się ze swoją Wenus: garderoba, zapach, kolory.", "Dress with your Venus: wardrobe, scent, colours.", "Vestiti con la tua Venere: guardaroba, profumo, colori."),
    items: [
      { href: "/wardrobe", icon: "shop", label: l("Astralna garderoba", "Astral wardrobe", "Il guardaroba astrale") },
      { href: "/wardrobe#wheel", icon: "globe", label: l("Koło garderoby", "Wardrobe wheel", "La ruota del guardaroba") },
      { href: "/wardrobe#tension", icon: "ascendant", label: l("Wenus i Ascendent", "Venus and Ascendant", "Venere e Ascendente") },
      { href: "/wardrobe#decans", icon: "star", label: l("Trzy dekany", "The three decans", "I tre decani") },
      { href: "/wardrobe#palette", icon: "eye", label: l("Twoje kolory", "Your colours", "I tuoi colori") },
      { href: "/wardrobe#scent", icon: "drops", label: l("Zapach Twojego znaku", "Scent of your sign", "Il profumo del tuo segno") },
      { href: "/wardrobe#sound", icon: "chart", label: l("Dźwięk żywiołu", "Sound of your element", "Il suono dell'elemento") },
      { href: "/wardrobe#light", icon: "sun", label: l("Światło dnia i wieczoru", "Day and evening light", "Luce di giorno e di sera") },
      { href: "/venus/season", icon: "check", label: l("Zmiana szafy z Wenus", "The change of season with Venus", "Il cambio di stagione con Venere") },
      { href: "/venus/feast", icon: "gift", label: l("Święto znaku", "The feast of the sign", "La festa del segno") },
      { href: "/venus/mars", icon: "heart", label: l("Wenus i Mars razem", "Venus and Mars together", "Venere e Marte insieme") },
      { href: "/venus/uniform", icon: "shop", label: l("Uniform Twojej Wenus", "The uniform of your Venus", "La divisa della tua Venere") },
      { href: "/venus/occasions", icon: "clock", label: l("Trudne okazje", "Difficult occasions", "Le occasioni difficili") },
      { href: "/venus/bedroom", icon: "moon", label: l("Sypialnia Twojej Wenus", "The bedroom of your Venus", "La camera della tua Venere") },
      { href: "/venus/dress-for", icon: "heart", label: l("Dla kogoś, kogo kochasz", "For someone you love", "Vestirsi per chi ami") },
      { href: "/venus/necklines", icon: "eye", label: l("Twarz i dekolty", "Your face and necklines", "Il viso e gli scolli") },
      { href: "/venus/five-pieces", icon: "shop", label: l("Pięć rzeczy, siedem strojów", "Five pieces, seven looks", "Cinque capi, sette look") },
      { href: "/venus/mending", icon: "heart", label: l("Piękna naprawa", "Beautiful mending", "Il rammendo bello") },
      { href: "/venus/fabrics", icon: "atelier", label: l("Tkaniny Wenus", "The fabrics of Venus", "I tessuti di Venere") },
      { href: "/venus/pairings", icon: "shop", label: l("Tabela połączeń", "A table of pairings", "La tavola degli abbinamenti") },
      { href: "/venus/work", icon: "orders", label: l("Wenus w pracy", "Venus at work", "Venere al lavoro") },
      { href: "/venus/secrets", icon: "eye", label: l("Sekrety Wenus", "The secrets of Venus", "I segreti di Venere") },
      { href: "/venus/mother", icon: "heart", label: l("Wenus Twojej mamy", "Your mother's Venus", "La Venere di tua madre") },
      { href: "/venus/cabin", icon: "bag", label: l("Wenus w małej walizce", "Venus in a small case", "Venere in valigia") },
      { href: "/venus/travel", icon: "globe", label: l("Tryb podróży", "Travel mode", "Modalità viaggio") },
      { href: "/venus/guest", icon: "gift", label: l("Twoja Wenus w gościach", "Your Venus as a guest", "La tua Venere a tavola dagli altri") },
      { href: "/venus/styles", icon: "journal", label: l("Słownik stylów", "The dictionary of styles", "Il dizionario degli stili") },
      { href: "/today", icon: "moon", label: l("Co dziś założyć", "What to wear today", "Cosa indossare oggi") },
      { href: "/date-night", icon: "heart", label: l("Wieczór we dwoje", "Date night", "Serata a due") },
      { href: "/wardrobe#suitcase", icon: "bag", label: l("Walizka według gwiazd", "Suitcase by the stars", "La valigia astrale") },
      { href: "/wardrobe#story", icon: "camera", label: l("Twoja historia do udostępnienia", "Your story to share", "La tua storia da condividere") },
    ],
  },
  {
    id: "venus-play", href: "/venus-quiz", icon: "heart", label: l("Odkrywaj i baw się", "Discover and play", "Scopri e gioca"), lead: l("Quiz, sławne Wenus, dwie Wenus razem.", "The quiz, famous Venuses, two Venuses together.", "Il quiz, le Veneri famose, due Veneri insieme."),
    items: [
      { href: "/venus-quiz", icon: "heart", label: l("Quiz Wenus", "The Venus quiz", "Il quiz di Venere") },
      { href: "/venus/two-minutes", icon: "moon", label: l("Wenus w dwie minuty", "Venus in two minutes", "Venere in due minuti") },
      { href: "/venus/goddesses", icon: "star", label: l("Wenus świata: dziesięć bogiń", "The Venuses of the world: ten goddesses", "Le Veneri del mondo: dieci dee") },
      { href: "/venus/famous", icon: "search", label: l("Sławni i ich Wenus", "Famous people and their Venus", "I famosi e la loro Venere") },
      { href: "/astrology/icons", icon: "eye", label: l("Ikony stylu i ich Wenus", "Style icons and their Venus", "Icone di stile e la loro Venere") },
      { href: "/venus#compat", icon: "users", label: l("Dwie Wenus razem", "Two Venuses together", "Due Veneri insieme") },
      { href: "/venus#ring", icon: "globe", label: l("Pierścień znaków", "The ring of the signs", "L'anello dei segni") },
      { href: "/venus#scent", icon: "drops", label: l("Perfumy Wenus", "The perfumes of Venus", "I profumi di Venere") },
      { href: "/venus#pigments", icon: "drops", label: l("Pigmenty Wenus", "The pigments of Venus", "I pigmenti di Venere") },
      { href: "/venus#book", icon: "reading", label: l("Książka Wenus", "The book of Venus", "Il libro di Venere") },
    ],
  },
  {
    id: "venus-sky", href: "/venus#now", icon: "moon", label: l("Wenus na niebie", "Venus in the sky", "Venere nel cielo"), lead: l("Gdzie jest dzisiaj i kiedy widać ją na niebie.", "Where she is today and when she can be seen.", "Dov'è oggi e quando si vede a occhio nudo."),
    items: [
      { href: "/venus#now", icon: "venus", label: l("Wenus teraz", "Venus now", "Venere adesso") },
      { href: "/venus#star", icon: "star", label: l("Gwiazda poranna i wieczorna", "Morning and evening star", "Stella del mattino e della sera") },
      { href: "/astrology/planets/venus", icon: "globe", label: l("Planeta Wenus w 3D", "The planet Venus in 3D", "Il pianeta Venere in 3D") },
      { href: "/astrology/calendar", icon: "check", label: l("Najlepsze dni na zakupy i randki", "Best days to shop and to go out", "Giorni migliori per comprare e uscire") },
      { href: "/venus/chapter", icon: "venus", label: l("W którym rozdziale Wenus się urodziłaś", "The chapter of Venus you were born in", "In che capitolo di Venere sei nata") },
      { href: "/astrology/tonight", icon: "moon", label: l("Co widać dziś wieczorem", "What to see tonight", "Che cosa si vede stasera") },
      { href: "/astrology/returns", icon: "venus", label: l("Twój rok Wenus: kiedy wraca na swoje miejsce", "Your Venus year: when she comes back to her place", "Il tuo anno di Venere: quando torna al suo posto") },
      { href: "/astrology/sidereal", icon: "globe", label: l("Twoja Wenus w Indiach", "Your Venus in India", "La tua Venere in India") },
      { href: "/astrology/chinese", icon: "star", label: l("Chiński zodiak i Wenus", "Chinese zodiac and Venus", "Zodiaco cinese e Venere") },
      { href: "/horoscope", icon: "sun", label: l("Horoskop miesiąca", "Horoscope of the month", "Oroscopo del mese") },
    ],
  },
  {
    id: "venus-mine", href: "/account/venus", icon: "account", label: l("Tylko dla Ciebie", "Just for you", "Solo per te"), lead: l("To, co zapisałaś w swoim koncie.", "What you keep in your account.", "Quello che tieni nel tuo account."),
    items: [
      { href: "/account/venus", icon: "venus", label: l("Moja Wenus", "My Venus", "La mia Venere") },
      { href: "/account/passports", icon: "calculator", label: l("Moje paszporty Wenus", "My Venus passports", "I miei passaporti di Venere") },
      { href: "/account/closet", icon: "shop", label: l("Moja szafa", "My wardrobe", "Il mio armadio") },
      { href: "/account/profile", icon: "star", label: l("Mój profil astralny", "My astral profile", "Il mio profilo astrale") },
    ],
  },
];
