/**
 * The places of the site and of the HOV APP where a tool can be met (owner, 24/12/2026: the same thing in several sections, each with
 * its own switch). A tool switched off in one place only is kept in the setting «place_off» as «set:key@place».
 * Server pages ask getSettings("venus"); the client side finds the place from the address (SiteUiProvider).
 */
type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export type PlaceGroup = "site" | "account" | "app";
type Def = { id: string; group: PlaceGroup; name: L3; /** The address, with […] for a changing part. */ route: string; /** An example to open, when the address has a changing part. */ link?: string };

export const PLACES = [
  { id: "home", group: "site", name: l("Strona główna", "Home", "Home"), route: "/" },
  { id: "venus", group: "site", name: l("Wenus", "Venus", "Venere"), route: "/venus" },
  { id: "venus-style", group: "site", name: l("Wenus › Karta stylu", "Venus › Style sheet", "Venere › Scheda di stile"), route: "/venus/style" },
  { id: "venus-sign", group: "site", name: l("Strona każdego znaku Wenus", "The page of every Venus sign", "La pagina di ogni segno di Venere"), route: "/venus/[sign]", link: "/venus/libra" },
  { id: "quiz", group: "site", name: l("Quiz Wenus", "Venus quiz", "Quiz di Venere"), route: "/venus-quiz" },
  { id: "datenight", group: "site", name: l("Wieczór we dwoje", "Date night", "Serata a due"), route: "/date-night" },
  { id: "calculator", group: "site", name: l("Kalkulator Wenus (wynik)", "Venus calculator (result)", "Calcolatore di Venere (risultato)"), route: "/calculator" },
  { id: "astrology", group: "site", name: l("Astrologia", "Astrology", "Astrologia"), route: "/astrology" },
  { id: "calendar", group: "site", name: l("Astrologia › Najlepsze dni", "Astrology › Best days", "Astrologia › Giorni migliori"), route: "/astrology/calendar" },
  { id: "planets", group: "site", name: l("Astrologia › Planety", "Astrology › Planets", "Astrologia › Pianeti"), route: "/astrology/planets" },
  { id: "planet", group: "site", name: l("Strona każdej planety", "The page of every planet", "La pagina di ogni pianeta"), route: "/astrology/planets/[planet]", link: "/astrology/planets/venus" },
  { id: "houses", group: "site", name: l("Astrologia › Domy", "Astrology › Houses", "Astrologia › Case"), route: "/astrology/houses" },
  { id: "house", group: "site", name: l("Strona każdego domu", "The page of every house", "La pagina di ogni casa"), route: "/astrology/houses/[n]", link: "/astrology/houses/2" },
  { id: "icons", group: "site", name: l("Astrologia › Ikony stylu", "Astrology › Style icons", "Astrologia › Icone di stile"), route: "/astrology/icons" },
  { id: "together", group: "site", name: l("Astrologia › Dwa horoskopy razem", "Astrology › Two charts together", "Astrologia › Affinità tra i temi"), route: "/astrology/together" },
  { id: "tarot", group: "site", name: l("Tarot", "Tarot", "Tarocchi"), route: "/tarot" },
  { id: "matrix", group: "site", name: l("Matryca", "Matrix", "Matrice"), route: "/matrix" },
  { id: "numerology", group: "site", name: l("Numerologia", "Numerology", "Numerologia"), route: "/numerology" },
  { id: "numbers-course", group: "site", name: l("Numerologia › Kurs", "Numerology › The course", "Numerologia › Il corso"), route: "/numerology/course" },
  { id: "reading-after", group: "site", name: l("Tarot › Sprawdziło się?", "Tarot › Did it come true?", "Tarocchi › Com'è andata?"), route: "/tarot/after" },
  { id: "season-spread", group: "site", name: l("Tarot › Rozkład na porę roku", "Tarot › The spread of the season", "Tarocchi › La stesa della stagione"), route: "/tarot/season" },
  { id: "number-diary", group: "site", name: l("Numerologia › Dziennik liczb", "Numerology › Diary of numbers", "Numerologia › Il diario dei numeri"), route: "/numerology/diary" },
  { id: "shop", group: "site", name: l("Sklep", "Shop", "Negozio"), route: "/shop" },
  { id: "checkout", group: "site", name: l("Kasa", "Checkout", "Cassa"), route: "/checkout" },
  { id: "piece", group: "site", name: l("Strona każdej rzeczy", "The page of every piece", "La pagina di ogni capo"), route: "/shop/[slug]", link: "/shop" },
  { id: "wardrobe", group: "site", name: l("Astralna garderoba", "Astral wardrobe", "Guardaroba astrale"), route: "/wardrobe" },
  { id: "fitting", group: "site", name: l("Przymierzalnia", "Fitting room", "Camerino"), route: "/fitting" },
  { id: "care-stains", group: "site", name: l("Pielęgnacja › Plamy", "Fabric care › Stains", "Cura dei tessuti › Macchie"), route: "/care/stains" },
  { id: "care", group: "site", name: l("Pielęgnacja tkanin", "Fabric care", "Cura dei tessuti"), route: "/care" },
  { id: "gifts", group: "site", name: l("Prezenty", "Gifts", "Regali"), route: "/gifts" },
  { id: "gift", group: "site", name: l("Karta podarunkowa otwarta z linku", "A gift card opened from its link", "La carta regalo aperta dal link"), route: "/gift/[code]", link: "/gifts" },
  { id: "auctions", group: "site", name: l("Aukcje", "Auctions", "Aste"), route: "/auctions" },
  { id: "auction", group: "site", name: l("Strona aukcji", "The page of an auction", "La pagina di un'asta"), route: "/auctions/[id]", link: "/auctions" },
  { id: "drops", group: "site", name: l("Dropy", "Drops", "Drop"), route: "/drops" },
  { id: "looks", group: "site", name: l("Pokój stylizacji", "The room of looks", "La stanza dei look"), route: "/looks" },
  { id: "birthday", group: "site", name: l("Urodziny", "Birthday", "Compleanno"), route: "/birthday" },
  { id: "journal", group: "site", name: l("Journal", "Journal", "Journal"), route: "/journal" },
  { id: "vintage-near", group: "site", name: l("Journal › Vintage blisko Ciebie", "Journal › Vintage near you", "Journal › Vintage vicino a te"), route: "/journal/vintage" },
  { id: "reading-paths", group: "site", name: l("Journal › Ścieżki czytania", "Journal › Reading paths", "Journal › Percorsi di lettura"), route: "/journal/paths" },
  { id: "salon", group: "site", name: l("Salon", "Salon", "Salotto"), route: "/salon" },
  { id: "week-question", group: "site", name: l("Salon › Pytanie tygodnia", "Salon › The question of the week", "Salotto › La domanda della settimana"), route: "/salon/question" },
  { id: "article", group: "site", name: l("Artykuł w Journalu", "A Journal article", "Un articolo del Journal"), route: "/journal/[slug]", link: "/journal" },
  { id: "zine", group: "site", name: l("Zin", "Zine", "Zine"), route: "/zine/[slug]", link: "/zine" },
  { id: "about", group: "site", name: l("O nas", "About us", "Chi siamo"), route: "/about" },
  { id: "venus-looks", group: "site", name: l("Wenus › Looki", "Venus › Looks", "Venere › I look"), route: "/venus/looks" },
  { id: "venus-machine", group: "site", name: l("Wenus › Maszyna looków", "Venus › Look machine", "Venere › Macchina dei look"), route: "/venus/machine" },
  { id: "venus-lookbook", group: "site", name: l("Wenus › Lookbook", "Venus › Lookbook", "Venere › Lookbook"), route: "/venus/lookbook" },
  { id: "venus-sign-looks", group: "site", name: l("Wenus › Looki jednego znaku", "Venus › Looks of one sign", "Venere › I look di un segno"), route: "/venus/[sign]/looks", link: "/venus/leo/looks" },
  { id: "venus-beauty", group: "site", name: l("Wenus › Uroda i prezencja", "Venus › Beauty and presence", "Venere › Bellezza e presenza"), route: "/venus/beauty" },
  { id: "venus-sign-beauty", group: "site", name: l("Wenus › Uroda jednego znaku", "Venus › Beauty of one sign", "Venere › Bellezza di un segno"), route: "/venus/[sign]/beauty", link: "/venus/leo/beauty" },
  { id: "venus-school", group: "site", name: l("Wenus › Szkoła Wenus", "Venus › The school of Venus", "Venere › La scuola di Venere"), route: "/venus/school" },
  { id: "venus-lesson", group: "site", name: l("Szkoła Wenus › jedna lekcja", "School of Venus › one lesson", "Scuola di Venere › una lezione"), route: "/venus/school/[topic]", link: "/venus/school/test" },
  { id: "venus-chapter", group: "site", name: l("Wenus › Osiem rozdziałów Wenus", "Venus › The eight chapters of Venus", "Venere › Gli otto capitoli di Venere"), route: "/venus/chapter" },
  { id: "venus-goddesses", group: "site", name: l("Wenus świata", "The Venuses of the world", "Le Veneri del mondo"), route: "/venus/goddesses" },
  { id: "venus-season", group: "site", name: l("Wenus › Zmiana szafy z Wenus", "Venus › The change of season with Venus", "Venere › Il cambio di stagione con Venere"), route: "/venus/season" },
  { id: "venus-uniform", group: "site", name: l("Wenus › Uniform Twojej Wenus", "Venus › The uniform of your Venus", "Venere › La divisa della tua Venere"), route: "/venus/uniform" },
  { id: "venus-work", group: "site", name: l("Wenus › Wenus w pracy", "Venus › Venus at work", "Venere › Venere al lavoro"), route: "/venus/work" },
  { id: "venus-mother", group: "site", name: l("Wenus › Wenus Twojej mamy", "Venus › Your mother's Venus", "Venere › La Venere di tua madre"), route: "/venus/mother" },
  { id: "venus-cabin", group: "site", name: l("Wenus › Wenus w małej walizce", "Venus › Venus in a small case", "Venere › Venere in valigia"), route: "/venus/cabin" },
  { id: "venus-guest", group: "site", name: l("Wenus › Twoja Wenus w gościach", "Venus › Your Venus as a guest", "Venere › La tua Venere a tavola dagli altri"), route: "/venus/guest" },
  { id: "venus-styles", group: "site", name: l("Wenus › Słownik stylów", "Venus › The dictionary of styles", "Venere › Il dizionario degli stili"), route: "/venus/styles" },
  { id: "portrait", group: "site", name: l("Portret astrologiczny", "Astrological portrait", "Ritratto astrologico"), route: "/portrait" },
  { id: "portrait-sign", group: "site", name: l("Portret › jeden znak", "Portrait › one sign", "Ritratto › un segno"), route: "/portrait/[point]/[sign]", link: "/portrait/rising/leo" },
  { id: "moon", group: "site", name: l("Twój Księżyc", "Your Moon", "La tua Luna"), route: "/astrology/moon" },
  { id: "moon-sign", group: "site", name: l("Księżyc › jeden znak", "Moon › one sign", "Luna › un segno"), route: "/astrology/moon/[sign]", link: "/astrology/moon/cancer" },
  { id: "returns", group: "site", name: l("Powroty Wenus i Saturna", "Returns of Venus and Saturn", "Ritorni di Venere e Saturno"), route: "/astrology/returns" },
  { id: "lilith", group: "site", name: l("Lilith i Chiron", "Lilith and Chiron", "Lilith e Chirone"), route: "/astrology/lilith" },
  { id: "chinese", group: "site", name: l("Chiński zodiak i Wenus", "Chinese zodiac and Venus", "Zodiaco cinese e Venere"), route: "/astrology/chinese" },
  { id: "pet", group: "site", name: l("Horoskop Twojego zwierzaka", "The chart of your pet", "Il tema del tuo animale"), route: "/astrology/pet" },
  { id: "star-map", group: "site", name: l("Mapa gwiazd jednej nocy", "Star map of one night", "Mappa delle stelle di una notte"), route: "/astrology/star-map" },
  { id: "tonight", group: "site", name: l("Co widać dziś na niebie", "What to see in the sky tonight", "Che cosa si vede stasera"), route: "/astrology/tonight" },
  { id: "jupiter", group: "site", name: l("Twój Jowisz w tym roku", "Your Jupiter this year", "Il tuo Giove quest'anno"), route: "/astrology/jupiter" },
  { id: "ruler", group: "site", name: l("Twoja planeta przewodnia", "Your ruling planet", "Il tuo pianeta guida"), route: "/astrology/ruler" },
  { id: "empty-houses", group: "site", name: l("Puste domy", "The empty houses", "Le case vuote"), route: "/astrology/empty-houses" },
  { id: "sidereal", group: "site", name: l("Wenus syderyczna (Indie)", "Sidereal Venus (India)", "Venere siderale (India)"), route: "/astrology/sidereal" },
  { id: "transit-diary", group: "site", name: l("Dziennik tranzytów", "The diary of transits", "Il diario dei transiti"), route: "/astrology/diary" },
  { id: "horoscope", group: "site", name: l("Horoskop", "Horoscope", "Oroscopo"), route: "/horoscope" },
  { id: "horoscope-sign", group: "site", name: l("Horoskop › jeden znak", "Horoscope › one sign", "Oroscopo › un segno"), route: "/horoscope/[sign]", link: "/horoscope/libra" },
  { id: "flower", group: "site", name: l("Kwiat Twojego miesiąca", "The flower of your month", "Il fiore del tuo mese"), route: "/astrology/flower" },
  { id: "account-area", group: "account", name: l("Konto, na górze każdej strony", "Account, at the top of every page", "Account, in cima a ogni pagina"), route: "/account/[...]", link: "/account" },
  { id: "account", group: "account", name: l("Konto", "Account", "Account"), route: "/account" },
  { id: "profile", group: "account", name: l("Konto › Profil", "Account › Profile", "Account › Profilo"), route: "/account/profile" },
  { id: "acc-venus", group: "account", name: l("Konto › Moja Wenus", "Account › My Venus", "Account › La mia Venere"), route: "/account/venus" },
  { id: "acc-passports", group: "account", name: l("Konto › Paszporty", "Account › Passports", "Account › Passaporti"), route: "/account/passports" },
  { id: "acc-readings", group: "account", name: l("Konto › Odczyty", "Account › Readings", "Account › Letture"), route: "/account/readings" },
  { id: "acc-reports", group: "account", name: l("Konto › Raporty", "Account › Reports", "Account › Report"), route: "/account/reports" },
  { id: "acc-report", group: "account", name: l("Konto › otwarty raport", "Account › an open report", "Account › un report aperto"), route: "/account/reports/[id]", link: "/account/reports" },
  { id: "acc-closet", group: "account", name: l("Konto › Moja szafa", "Account › My wardrobe", "Account › Il mio armadio"), route: "/account/closet" },
  { id: "acc-sky", group: "account", name: l("Konto › Moje niebo w czasie", "Account › My sky over time", "Account › Il mio cielo nel tempo"), route: "/account/sky" },
  { id: "acc-year", group: "account", name: l("Konto › Mój rok", "Account › My year", "Account › Il mio anno"), route: "/account/year" },
  { id: "acc-saved", group: "account", name: l("Konto › Zapisane", "Account › Saved", "Account › Salvati"), route: "/account/saved" },
  { id: "acc-orders", group: "account", name: l("Konto › Zamówienia", "Account › Orders", "Account › Ordini"), route: "/account/orders" },
  { id: "acc-club", group: "account", name: l("Konto › Klub", "Account › Club", "Account › Club"), route: "/account/club" },
  { id: "acc-addresses", group: "account", name: l("Konto › Moje adresy", "Account › My addresses", "Account › I miei indirizzi"), route: "/account/addresses" },
  { id: "acc-devices", group: "account", name: l("Konto › Moje urządzenia", "Account › My devices", "Account › I miei dispositivi"), route: "/account/devices" },
  { id: "acc-trash", group: "account", name: l("Konto › Kosz", "Account › The basket", "Account › Il cestino"), route: "/account/trash" },
  { id: "acc-settings", group: "account", name: l("Konto › Ustawienia", "Account › Settings", "Account › Impostazioni"), route: "/account/settings" },
  { id: "app", group: "app", name: l("HOV APP › Dziś", "HOV APP › Today", "HOV APP › Oggi"), route: "/hovapp" },
  { id: "app-venus", group: "app", name: l("HOV APP › Wenus", "HOV APP › Venus", "HOV APP › Venere"), route: "/hovapp/venus" },
  { id: "app-looks", group: "app", name: l("HOV APP › Looki Wenus", "HOV APP › Looks of Venus", "HOV APP › I look di Venere"), route: "/hovapp/venus/looks" },
  { id: "app-machine", group: "app", name: l("HOV APP › Maszyna looków", "HOV APP › Look machine", "HOV APP › Macchina dei look"), route: "/hovapp/venus/machine" },
  { id: "app-lookbook", group: "app", name: l("HOV APP › Lookbook", "HOV APP › Lookbook", "HOV APP › Lookbook"), route: "/hovapp/venus/lookbook" },
  { id: "app-sign-looks", group: "app", name: l("HOV APP › Looki jednego znaku", "HOV APP › Looks of one sign", "HOV APP › I look di un segno"), route: "/hovapp/venus/[sign]/looks", link: "/hovapp/venus/leo/looks" },
  { id: "app-beauty", group: "app", name: l("HOV APP › Uroda i prezencja", "HOV APP › Beauty and presence", "HOV APP › Bellezza e presenza"), route: "/hovapp/venus/beauty" },
  { id: "app-sign-beauty", group: "app", name: l("HOV APP › Uroda jednego znaku", "HOV APP › Beauty of one sign", "HOV APP › Bellezza di un segno"), route: "/hovapp/venus/[sign]/beauty", link: "/hovapp/venus/leo/beauty" },
  { id: "app-school", group: "app", name: l("HOV APP › Szkoła Wenus", "HOV APP › The school of Venus", "HOV APP › La scuola di Venere"), route: "/hovapp/venus/school" },
  { id: "app-lesson", group: "app", name: l("HOV APP › Szkoła Wenus, lekcja", "HOV APP › School of Venus, a lesson", "HOV APP › Scuola di Venere, una lezione"), route: "/hovapp/venus/school/[topic]", link: "/hovapp/venus/school/test" },
  { id: "app-after", group: "app", name: l("HOV APP › Sprawdziło się?", "HOV APP › Did it come true?", "HOV APP › Com'è andata?"), route: "/hovapp/after" },
  { id: "app-season", group: "app", name: l("HOV APP › Rozkład na porę roku", "HOV APP › The spread of the season", "HOV APP › La stesa della stagione"), route: "/hovapp/season" },
  { id: "app-numbers", group: "app", name: l("HOV APP › Dziennik liczb", "HOV APP › Diary of numbers", "HOV APP › Il diario dei numeri"), route: "/hovapp/numbers" },
  { id: "app-months", group: "app", name: l("HOV APP › Dwanaście miesięcy", "HOV APP › Twelve months", "HOV APP › I dodici mesi"), route: "/hovapp/months" },
  { id: "app-moon", group: "app", name: l("HOV APP › Twój Księżyc", "HOV APP › Your Moon", "HOV APP › La tua Luna"), route: "/hovapp/moon" },
  { id: "app-returns", group: "app", name: l("HOV APP › Powroty Wenus i Saturna", "HOV APP › Returns of Venus and Saturn", "HOV APP › Ritorni di Venere e Saturno"), route: "/hovapp/returns" },
  { id: "app-lilith", group: "app", name: l("HOV APP › Lilith i Chiron", "HOV APP › Lilith and Chiron", "HOV APP › Lilith e Chirone"), route: "/hovapp/lilith" },
  { id: "app-animal", group: "app", name: l("HOV APP › Chiński zodiak i Wenus", "HOV APP › Chinese zodiac and Venus", "HOV APP › Zodiaco cinese e Venere"), route: "/hovapp/animal" },
  { id: "app-pet", group: "app", name: l("HOV APP › Horoskop zwierzaka", "HOV APP › The chart of your pet", "HOV APP › Il tema del tuo animale"), route: "/hovapp/pet" },
  { id: "app-starmap", group: "app", name: l("HOV APP › Mapa gwiazd", "HOV APP › Star map", "HOV APP › Mappa delle stelle"), route: "/hovapp/starmap" },
  { id: "app-tonight", group: "app", name: l("HOV APP › Co widać dziś na niebie", "HOV APP › What to see in the sky tonight", "HOV APP › Che cosa si vede stasera"), route: "/hovapp/tonight" },
  { id: "app-jupiter", group: "app", name: l("HOV APP › Twój Jowisz w tym roku", "HOV APP › Your Jupiter this year", "HOV APP › Il tuo Giove quest'anno"), route: "/hovapp/jupiter" },
  { id: "app-ruler", group: "app", name: l("HOV APP › Twoja planeta przewodnia", "HOV APP › Your ruling planet", "HOV APP › Il tuo pianeta guida"), route: "/hovapp/ruler" },
  { id: "app-empty", group: "app", name: l("HOV APP › Puste domy", "HOV APP › The empty houses", "HOV APP › Le case vuote"), route: "/hovapp/empty" },
  { id: "app-sidereal", group: "app", name: l("HOV APP › Wenus syderyczna (Indie)", "HOV APP › Sidereal Venus (India)", "HOV APP › Venere siderale (India)"), route: "/hovapp/sidereal" },
  { id: "app-transits", group: "app", name: l("HOV APP › Dziennik tranzytów", "HOV APP › The diary of transits", "HOV APP › Il diario dei transiti"), route: "/hovapp/transits" },
  { id: "app-chapter", group: "app", name: l("HOV APP › Osiem rozdziałów Wenus", "HOV APP › The eight chapters of Venus", "HOV APP › Gli otto capitoli di Venere"), route: "/hovapp/chapter" },
  { id: "app-goddesses", group: "app", name: l("HOV APP › Wenus świata", "HOV APP › The Venuses of the world", "HOV APP › Le Veneri del mondo"), route: "/hovapp/goddesses" },
  { id: "app-change", group: "app", name: l("HOV APP › Zmiana szafy z Wenus", "HOV APP › The change of season with Venus", "HOV APP › Il cambio di stagione con Venere"), route: "/hovapp/change" },
  { id: "app-uniform", group: "app", name: l("HOV APP › Uniform Twojej Wenus", "HOV APP › The uniform of your Venus", "HOV APP › La divisa della tua Venere"), route: "/hovapp/uniform" },
  { id: "app-work", group: "app", name: l("HOV APP › Wenus w pracy", "HOV APP › Venus at work", "HOV APP › Venere al lavoro"), route: "/hovapp/work" },
  { id: "app-mother", group: "app", name: l("HOV APP › Wenus Twojej mamy", "HOV APP › Your mother's Venus", "HOV APP › La Venere di tua madre"), route: "/hovapp/mother" },
  { id: "app-cabin", group: "app", name: l("HOV APP › Wenus w małej walizce", "HOV APP › Venus in a small case", "HOV APP › Venere in valigia"), route: "/hovapp/cabin" },
  { id: "app-guest", group: "app", name: l("HOV APP › Twoja Wenus w gościach", "HOV APP › Your Venus as a guest", "HOV APP › La tua Venere a tavola dagli altri"), route: "/hovapp/guest" },
  { id: "app-styles", group: "app", name: l("HOV APP › Słownik stylów", "HOV APP › The dictionary of styles", "HOV APP › Il dizionario degli stili"), route: "/hovapp/styles" },
  { id: "app-horoscope", group: "app", name: l("HOV APP › Horoskop do słuchania", "HOV APP › Horoscope to listen to", "HOV APP › Oroscopo da ascoltare"), route: "/hovapp/audio" },
  { id: "app-flower", group: "app", name: l("HOV APP › Kwiat miesiąca", "HOV APP › Flower of your month", "HOV APP › Il fiore del tuo mese"), route: "/hovapp/flower" },
  { id: "app-portrait", group: "app", name: l("HOV APP › Portret astrologiczny", "HOV APP › Astrological portrait", "HOV APP › Ritratto astrologico"), route: "/hovapp/portrait" },
  { id: "app-my-venus", group: "app", name: l("HOV APP › Moja Wenus", "HOV APP › My Venus", "HOV APP › La mia Venere"), route: "/hovapp/venus/mine" },
  { id: "app-sign", group: "app", name: l("HOV APP › znak Wenus", "HOV APP › a Venus sign", "HOV APP › un segno di Venere"), route: "/hovapp/venus/[sign]", link: "/hovapp/venus/libra" },
  { id: "app-oracle", group: "app", name: l("HOV APP › Wyrocznia", "HOV APP › Oracle", "HOV APP › Oracolo"), route: "/hovapp/oracle" },
  { id: "app-numbers-course", group: "app", name: l("HOV APP › Kurs numerologii", "HOV APP › Numerology course", "HOV APP › Corso di numerologia"), route: "/hovapp/course/numbers" },
  { id: "app-sky", group: "app", name: l("HOV APP › Niebo", "HOV APP › The sky", "HOV APP › Il cielo"), route: "/hovapp/sky" },
  { id: "app-play", group: "app", name: l("HOV APP › Pokój gier", "HOV APP › The playroom", "HOV APP › La stanza dei giochi"), route: "/hovapp/play" },
  { id: "app-fitting", group: "app", name: l("HOV APP › Przymierzalnia", "HOV APP › Fitting room", "HOV APP › Camerino"), route: "/hovapp/fitting" },
  { id: "app-scan", group: "app", name: l("HOV APP › Skaner", "HOV APP › Scanner", "HOV APP › Scanner"), route: "/hovapp/self" },
  { id: "app-me", group: "app", name: l("HOV APP › Ja", "HOV APP › Me", "HOV APP › Io"), route: "/hovapp/me" },
  { id: "app-diary", group: "app", name: l("HOV APP › Dziennik kart", "HOV APP › Card diary", "HOV APP › Diario delle carte"), route: "/hovapp/diary" },
  { id: "app-wheel", group: "app", name: l("HOV APP › Horoskop urodzeniowy", "HOV APP › Birth chart", "HOV APP › Tema natale"), route: "/hovapp/wheel" },
  { id: "app-sos", group: "app", name: l("HOV APP › Karta SOS", "HOV APP › SOS card", "HOV APP › Carta SOS"), route: "/hovapp/sos" },
  { id: "app-suitcase", group: "app", name: l("HOV APP › Walizka", "HOV APP › Suitcase", "HOV APP › Valigia"), route: "/hovapp/suitcase" },
  { id: "app-sheet", group: "app", name: l("HOV APP › Karta stylu", "HOV APP › Style sheet", "HOV APP › Scheda di stile"), route: "/hovapp/sheet" },
  { id: "app-closet", group: "app", name: l("HOV APP › Moja szafa", "HOV APP › My wardrobe", "HOV APP › Il mio armadio"), route: "/hovapp/closet" },
  { id: "app-question", group: "app", name: l("HOV APP › Pytanie tygodnia", "HOV APP › The question of the week", "HOV APP › La domanda della settimana"), route: "/hovapp/question" },
  { id: "app-vintage", group: "app", name: l("HOV APP › Vintage blisko Ciebie", "HOV APP › Vintage near you", "HOV APP › Vintage vicino a te"), route: "/hovapp/vintage" },
  { id: "app-paths", group: "app", name: l("HOV APP › Ścieżki czytania", "HOV APP › Reading paths", "HOV APP › Percorsi di lettura"), route: "/hovapp/paths" },
  { id: "app-stains", group: "app", name: l("HOV APP › Pierwsza pomoc na plamy", "HOV APP › First aid for stains", "HOV APP › Pronto soccorso macchie"), route: "/hovapp/stains" },
  { id: "app-year", group: "app", name: l("HOV APP › Mój rok", "HOV APP › My year", "HOV APP › Il mio anno"), route: "/hovapp/year" },
  { id: "app-saved", group: "app", name: l("HOV APP › Zapisane", "HOV APP › Saved", "HOV APP › Salvati"), route: "/hovapp/saved" },
  { id: "app-report", group: "app", name: l("HOV APP › otwarty raport", "HOV APP › an open report", "HOV APP › un report aperto"), route: "/hovapp/reports/[id]", link: "/hovapp/reports" },
] as const satisfies readonly Def[];
export type PlaceId = (typeof PLACES)[number]["id"];
export const PLACE_BY_ID = new Map<string, Def>(PLACES.map((p) => [p.id, p]));

const RULES = PLACES.map((p) => ({ id: p.id as PlaceId, fixed: !p.route.includes("["), re: new RegExp(`^${p.route.replace("/[...]", "(/.*)?").replace(/\[[^\]]+\]/g, "[^/]+")}$`) })).sort((a, b) => Number(b.fixed) - Number(a.fixed));
/** The places an address (without the language) belongs to: its own page (the exact address wins over the one with a changing part) and the area around it. */
export const placesAt = (path: string): PlaceId[] => { const p = (path.split(/[?#]/)[0] ?? "/").replace(/(.)\/+$/, "$1"), hit = RULES.filter((r) => r.re.test(p)).map((r) => r.id); return [...new Set([hit.find((x) => x !== "account-area"), hit.find((x) => x === "account-area")])].filter((x): x is PlaceId => !!x); };

export type PlaceSet = "feature" | "plus" | "lab";
export type PlaceOff = string[];
export const offId = (set: PlaceSet, key: string, place: string) => `${set}:${key}@${place}`;
export const normalizePlaceOff = (v: unknown): PlaceOff => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && /^(feature|plus|lab):[A-Za-z0-9]{1,40}@[a-z-]{1,30}$/.test(x)))].slice(0, 600) : []);
/** The switches of one kind as they are in this place: the general ones, minus those off only here. */
export function atPlace<T extends object>(values: T, set: PlaceSet, off: PlaceOff | undefined, places: readonly string[]): T {
  if (!places.length || !off?.length) return values;
  const mine = off.filter((x) => x.startsWith(`${set}:`) && places.includes(x.slice(x.lastIndexOf("@") + 1))).map((x) => x.slice(set.length + 1, x.lastIndexOf("@")));
  return mine.length ? ({ ...values, ...Object.fromEntries(mine.map((k) => [k, false])) } as T) : values;
}

/** Pages that exist only while their switch is on: links to them leave the menus, the footer and the lists of the app too. */
const PAGE_SWITCH: Record<string, string> = {
  "/venus/style": "styleSheet", "/venus/famous": "famousVenus", "/venus/two-minutes": "twoMinutes", "/venus-quiz": "quiz", "/astrology/together": "together", "/press": "pressPage", "/care": "careGuide", "/live": "liveReading", "/auctions": "auction",
  "/account/venus": "myVenus", "/hovapp/venus/mine": "myVenus", "/portrait": "portrait", "/hovapp/portrait": "portrait", "/venus/looks": "venusLooks", "/hovapp/venus/looks": "venusLooks", "/venus/machine": "lookMachine", "/hovapp/venus/machine": "lookMachine", "/venus/lookbook": "venusLookbook", "/hovapp/venus/lookbook": "venusLookbook", "/venus/beauty": "venusBeauty", "/venus/school": "venusSchool", "/numerology/course": "numbersCourse", "/hovapp/course/numbers": "numbersCourse", "/hovapp/venus/school": "venusSchool", "/hovapp/venus/beauty": "venusBeauty", "/account/closet": "closet", "/hovapp/closet": "closet", "/hovapp/sheet": "styleSheet", "/hovapp/suitcase": "suitcase", "/hovapp/play": "playRoom", "/hovapp/sky": "appSky",
  "/care/stains": "stainAid", "/hovapp/stains": "stainAid",
  "/salon/question": "weekQuestion", "/hovapp/question": "weekQuestion", "/journal/vintage": "vintageNear", "/hovapp/vintage": "vintageNear", "/journal/paths": "readingPaths", "/hovapp/paths": "readingPaths",
  "/account/addresses": "addressBook", "/account/devices": "myDevices", "/account/trash": "memberTrash",
  "/account/saved": "savedAll", "/hovapp/saved": "savedAll", "/account/year": "myYear", "/hovapp/year": "myYear",
  "/tarot/after": "cameTrue", "/hovapp/after": "cameTrue", "/tarot/season": "seasonSpread", "/hovapp/season": "seasonSpread", "/numerology/diary": "numberDiary", "/hovapp/numbers": "numberDiary", "/hovapp/months": "twelveMonths",
  "/astrology/moon": "moonSign", "/hovapp/moon": "moonSign", "/astrology/returns": "planetReturns", "/hovapp/returns": "planetReturns", "/astrology/lilith": "lilithChiron", "/hovapp/lilith": "lilithChiron", "/astrology/chinese": "chineseVenus", "/hovapp/animal": "chineseVenus",
  "/astrology/pet": "petChart", "/hovapp/pet": "petChart", "/astrology/star-map": "starMap", "/hovapp/starmap": "starMap", "/astrology/flower": "birthFlower", "/hovapp/flower": "birthFlower",
  "/astrology/tonight": "tonightSky", "/hovapp/tonight": "tonightSky", "/astrology/jupiter": "jupiterYear", "/hovapp/jupiter": "jupiterYear", "/astrology/ruler": "chartRuler", "/hovapp/ruler": "chartRuler", "/astrology/empty-houses": "emptyHouses", "/hovapp/empty": "emptyHouses", "/astrology/sidereal": "siderealVenus", "/hovapp/sidereal": "siderealVenus", "/astrology/diary": "transitDiary", "/hovapp/transits": "transitDiary", "/venus/chapter": "venusChapter", "/hovapp/chapter": "venusChapter", "/venus/goddesses": "venusGoddesses", "/hovapp/goddesses": "venusGoddesses", "/venus/season": "seasonChange", "/hovapp/change": "seasonChange", "/venus/uniform": "venusUniform", "/hovapp/uniform": "venusUniform", "/venus/work": "venusWork", "/hovapp/work": "venusWork", "/venus/mother": "venusMother", "/hovapp/mother": "venusMother", "/venus/cabin": "venusCabin", "/hovapp/cabin": "venusCabin", "/venus/guest": "venusGuest", "/hovapp/guest": "venusGuest", "/venus/styles": "styleBook", "/hovapp/styles": "styleBook",
};
export const pageOn = (href: string, features: object, off?: PlaceOff): boolean => { const p = href.split(/[?#]/)[0]!, k = PAGE_SWITCH[p.startsWith("/portrait/") ? "/portrait" : p.startsWith("/astrology/moon/") ? "/astrology/moon" : /^(?:\/hovapp)?\/venus\/school\//.test(p) ? "/venus/school" : /^(?:\/hovapp)?\/venus\/[a-z]+\/(looks|beauty)$/.test(p) ? `/venus/${p.split("/").pop()}` : p]; return !k || (atPlace(features, "feature", off, placesAt(p)) as Record<string, boolean | undefined>)[k] !== false; };

/** Links whose page or part of a page follows other switches: «set:key», one or more of which must all be on («|» = at least one). */
const LINK_SWITCH: Record<string, string> = {
  "/wardrobe": "lab:wheel|lab:tension|lab:decans|lab:scent|lab:palette|lab:sound|lab:light|lab:story|lab:birthday", "/wardrobe#wheel": "lab:wheel", "/wardrobe#tension": "lab:tension", "/wardrobe#decans": "lab:decans", "/wardrobe#scent": "lab:scent", "/wardrobe#palette": "lab:palette",
  "/wardrobe#sound": "lab:sound", "/wardrobe#light": "lab:light", "/wardrobe#story": "lab:story", "/wardrobe#birthday": "lab:birthday", "/wardrobe#suitcase": "feature:suitcase",
  "/today": "lab:today", "/date-night": "lab:datenight", "/horoscope": "lab:horoscope", "/hunt": "lab:hunt", "/trade-in": "lab:tradein", "/account/club": "lab:club", "/account/certificates": "lab:certificate",
  "/venus#sheet": "feature:styleSheet", "/venus#compat": "feature:coupleCompat", "/venus#ring": "feature:zodiacRing", "/venus#pigments": "feature:venusMore feature:pigments", "/venus#scent": "feature:venusMore feature:perfume", "/venus#book": "feature:venusMore feature:popUpBook", "/venus#star": "feature:venusMore feature:venusStar",
  "/matrix#months": "feature:twelveMonths", "/tarot#question": "feature:rightQuestion",
  "/astrology/planets": "plus:planets", "/astrology/houses": "plus:houses", "/astrology/glossary": "plus:glossary", "/astrology/calendar": "plus:calendar", "/astrology/icons": "plus:icons", "/shop/colours": "plus:colours",
};
/** Is the thing behind a link on? Its page (pageOn), the part of the page it points to, the switches of Venus Lab and Venus Plus, also when off only there. */
export function linkOn(href: string, s: { features: object; lab: object; plus: { tools: object }; placeOff?: PlaceOff }): boolean {
  if (!pageOn(href, s.features, s.placeOff)) return false;
  const [page = "/", hash] = href.split("?")[0]!.split("#"), at = placesAt(page);
  const on = (id: string) => { const [set, key] = id.split(":") as [PlaceSet, string], all = set === "lab" ? s.lab : set === "plus" ? s.plus.tools : s.features; return (atPlace(all, set, s.placeOff, at) as Record<string, unknown>)[key] !== false; };
  return [LINK_SWITCH[page.startsWith("/astrology/planets/") ? "/astrology/planets" : page.startsWith("/astrology/houses/") ? "/astrology/houses" : page], hash ? LINK_SWITCH[`${page}#${hash}`] : undefined].every((r) => !r || r.split(" ").every((x) => x.split("|").some(on)));
}
