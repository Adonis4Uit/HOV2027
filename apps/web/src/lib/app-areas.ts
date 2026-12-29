/**
 * HOV APP areas (Admin › HOV APP › Areas): every section of the app has a level — open to all, needs an account,
 * opens with Venus Point, Premium only, Premium or Venus Point, coming soon, or hidden — and the text of the
 * preview shown in place of a closed section. Saved in `site_settings.app_areas`; the database function `app_gate`
 * reads the same setting for the kinds `area.<key>`, so paying for an area is checked on the server.
 * Default: everything open (nothing changes until the owner decides).
 */
type L3 = { pl: string; en: string; it: string };
const EMPTY: L3 = { pl: "", en: "", it: "" };

export type AreaMode = "open" | "account" | "credits" | "premium" | "either" | "soon" | "hidden";
export const AREA_MODES: AreaMode[] = ["open", "account", "credits", "premium", "either", "soon", "hidden"];
export type AreaRule = { mode: AreaMode; cost: number; preview: boolean; title: L3; text: L3; image: string };

export const AREA_DEFS = [
  { key: "scanner", path: "/hovapp/scanner", label: { pl: "Skaner (ubrania i kolory)", en: "Scanner (garments and colours)", it: "Scanner (capi e colori)" } },
  { key: "self", path: "/hovapp/self", label: { pl: "Skan siebie", en: "Self scan", it: "Scan di te" } },
  { key: "venus", path: "/hovapp/venus", label: { pl: "Wenus i znaki", en: "Venus and the signs", it: "Venere e i segni" } },
  { key: "oracle", path: "/hovapp/oracle", label: { pl: "Wyrocznia i tarot", en: "Oracle and tarot", it: "Oracolo e tarocchi" } },
  { key: "wheel", path: "/hovapp/wheel", label: { pl: "Horoskop urodzeniowy", en: "Birth chart", it: "Tema natale" } },
  { key: "diary", path: "/hovapp/diary", label: { pl: "Dziennik kart", en: "Card diary", it: "Diario delle carte" } },
  { key: "rituals", path: "/hovapp/rituals", label: { pl: "Rytuały", en: "Rituals", it: "Rituali" } },
  { key: "studio", path: "/hovapp/studio", label: { pl: "Studio kart", en: "Card studio", it: "Studio delle card" } },
  { key: "fitting", path: "/hovapp/fitting", label: { pl: "Przymierzalnia", en: "Fitting room", it: "Camerino" } },
  { key: "course", path: "/hovapp/course", label: { pl: "Kurs", en: "Course", it: "Corso" } },
  { key: "sos", path: "/hovapp/sos", label: { pl: "Karta SOS", en: "SOS card", it: "Carta SOS" } },
  { key: "plan", path: "/hovapp/plan", label: { pl: "Trzydzieści dni", en: "Thirty days", it: "Trenta giorni" } },
  { key: "play", path: "/hovapp/play", label: { pl: "Pokój gier", en: "The playroom", it: "La stanza dei giochi" } },
  { key: "week", path: "/hovapp/week", label: { pl: "Twój tydzień", en: "Your week", it: "La tua settimana" } },
  { key: "suitcase", path: "/hovapp/suitcase", label: { pl: "Walizka", en: "The suitcase", it: "La valigia" } },
  { key: "boards", path: "/hovapp/boards", label: { pl: "Tablice", en: "Boards", it: "Bacheche" } },
  { key: "audio", path: "/hovapp/audio", label: { pl: "Audio tygodnia", en: "Weekly audio", it: "Audio della settimana" } },
  { key: "twin", path: "/hovapp/twin", label: { pl: "Bliźniaczki Wenus", en: "Venus twins", it: "Gemelle di Venere" } },
  { key: "solar", path: "/hovapp/solar", label: { pl: "Powrót Słońca", en: "Solar return", it: "Ritorno solare" } },
  { key: "moon", path: "/hovapp/moon", label: { pl: "Twój Księżyc", en: "Your Moon", it: "La tua Luna" } },
  { key: "returns", path: "/hovapp/returns", label: { pl: "Powroty Wenus i Saturna", en: "Venus and Saturn return", it: "I ritorni di Venere e Saturno" } },
  { key: "together", path: "/hovapp/together", label: { pl: "Dwa horoskopy razem", en: "Two charts together", it: "Due temi insieme" } },
  { key: "famous", path: "/hovapp/famous", label: { pl: "Wenus znanych osób", en: "The Venus of famous people", it: "La Venere delle persone famose" } },
  { key: "twoMinutes", path: "/hovapp/two-minutes", label: { pl: "Wenus w dwie minuty", en: "Venus in two minutes", it: "Venere in due minuti" } },
  { key: "lilith", path: "/hovapp/lilith", label: { pl: "Lilith i Chiron", en: "Lilith and Chiron", it: "Lilith e Chirone" } },
  { key: "animal", path: "/hovapp/animal", label: { pl: "Chiński zodiak", en: "Chinese zodiac", it: "Zodiaco cinese" } },
  { key: "pet", path: "/hovapp/pet", label: { pl: "Horoskop zwierzaka", en: "The chart of your pet", it: "Il tema del tuo animale" } },
  { key: "starmap", path: "/hovapp/starmap", label: { pl: "Mapa gwiazd", en: "Star map", it: "Mappa delle stelle" } },
  { key: "flower", path: "/hovapp/flower", label: { pl: "Kwiat Twojego miesiąca", en: "The flower of your month", it: "Il fiore del tuo mese" } },
  { key: "after", path: "/hovapp/after", label: { pl: "Sprawdziło się?", en: "Did it come true?", it: "Com'è andata?" } },
  { key: "season", path: "/hovapp/season", label: { pl: "Rozkład na porę roku", en: "The spread of the season", it: "La stesa della stagione" } },
  { key: "numberdiary", path: "/hovapp/numbers", label: { pl: "Liczby, które za Tobą chodzą", en: "The numbers that follow you", it: "I numeri che ti seguono" } },
  { key: "months", path: "/hovapp/months", label: { pl: "Dwanaście miesięcy", en: "Twelve months", it: "I prossimi dodici mesi" } },
  { key: "year", path: "/hovapp/year", label: { pl: "Mój rok", en: "My year", it: "Il mio anno" } },
  { key: "saved", path: "/hovapp/saved", label: { pl: "Zapisane", en: "Saved", it: "Salvati" } },
  { key: "found", path: "/hovapp/found", label: { pl: "Wszystkie moje odkrycia", en: "Everything I found out", it: "Tutto quello che ho scoperto" } },
  { key: "my-book", path: "/hovapp/my-book", label: { pl: "Moja książka", en: "My book", it: "Il mio libro" } },
  { key: "for-you", path: "/hovapp/for-you", label: { pl: "Podaruj stronę", en: "Give a page", it: "Regala una pagina" } },
  { key: "start", path: "/hovapp/start", label: { pl: "Od czego zacząć?", en: "Where do I begin?", it: "Da dove comincio?" } },
  { key: "my-tarot", path: "/hovapp/tarot", label: { pl: "Moje czytania tarota", en: "My tarot readings", it: "Le mie letture dei tarocchi" } },
  { key: "live", path: "/hovapp/live", label: { pl: "Stół na żywo", en: "The live table", it: "Il tavolo dal vivo" } },
  { key: "my-matrix", path: "/hovapp/my-matrix", label: { pl: "Moja Matryca i moje liczby", en: "My Matrix and my numbers", it: "La mia Matrice e i miei numeri" } },
  { key: "stains", path: "/hovapp/stains", label: { pl: "Pierwsza pomoc na plamy", en: "First aid for stains", it: "Pronto soccorso macchie" } },
  { key: "question", path: "/hovapp/question", label: { pl: "Pytanie tygodnia", en: "The question of the week", it: "La domanda della settimana" } },
  { key: "vintage", path: "/hovapp/vintage", label: { pl: "Vintage blisko Ciebie", en: "Vintage near you", it: "Vintage vicino a te" } },
  { key: "paths", path: "/hovapp/paths", label: { pl: "Ścieżki czytania", en: "Reading paths", it: "Percorsi di lettura" } },
  { key: "words", path: "/hovapp/words", label: { pl: "Dlaczego to słowo", en: "Why this word", it: "Il perché di una parola" } },
  { key: "houses", path: "/hovapp/houses", label: { pl: "Dziesięć domów, dziesięć historii", en: "Ten houses, ten stories", it: "Dieci case, dieci storie" } },
  { key: "letters", path: "/hovapp/letters", label: { pl: "Listy klientek", en: "Letters from clients", it: "Le lettere delle clienti" } },
  { key: "labels", path: "/hovapp/labels", label: { pl: "Słownik metek", en: "The dictionary of labels", it: "Il dizionario delle etichette" } },
  { key: "ask", path: "/hovapp/ask", label: { pl: "Zapytaj redakcję", en: "Ask the editors", it: "Chiedi alla redazione" } },
  { key: "books", path: "/hovapp/books", label: { pl: "Klub książki Wenus", en: "The Venus book club", it: "Il club del libro di Venere" } },
  { key: "loved", path: "/hovapp/loved", label: { pl: "Zapisane przez inne", en: "Saved by the others", it: "Salvati dalle altre" } },
  { key: "tonight", path: "/hovapp/tonight", label: { pl: "Co widać dziś na niebie", en: "What to see in the sky tonight", it: "Che cosa si vede stasera" } },
  { key: "jupiter", path: "/hovapp/jupiter", label: { pl: "Twój Jowisz w tym roku", en: "Your Jupiter this year", it: "Il tuo Giove quest'anno" } },
  { key: "birthchart", path: "/hovapp/chart", label: { pl: "Karta urodzenia", en: "Birth chart", it: "Carta natale" } },
  { key: "chartcouture", path: "/hovapp/chart-couture", label: { pl: "Karta Couture", en: "Chart Couture", it: "Carta Couture" } },
  { key: "ruler", path: "/hovapp/ruler", label: { pl: "Twoja planeta przewodnia", en: "Your ruling planet", it: "Il tuo pianeta guida" } },
  { key: "hourfinder", path: "/hovapp/hour-finder", label: { pl: "Nie znam godziny urodzenia", en: "I do not know my time of birth", it: "Non so a che ora sono nato" } },
  { key: "sundegree", path: "/hovapp/degree", label: { pl: "Stopień Twojego Słońca", en: "The degree of your Sun", it: "Il grado del tuo Sole" } },
  { key: "pmoons", path: "/hovapp/people-moons", label: { pl: "Kto Cię uspokaja, a kto rozpala", en: "Who calms you, who sets you alight", it: "Chi ti calma e chi ti accende" } },
  { key: "retrograde", path: "/hovapp/retrograde", label: { pl: "Planety retrogradne", en: "Planets in retrograde", it: "I pianeti retrogradi" } },
  { key: "skymonth", path: "/hovapp/sky-month", label: { pl: "Twój miesiąc na jednej stronie", en: "Your month on one page", it: "Il tuo mese in una pagina" } },
  { key: "evening", path: "/hovapp/evening", label: { pl: "Strona na wieczór", en: "The page of the evening", it: "La pagina della sera" } },
  { key: "generations", path: "/hovapp/generations", label: { pl: "Niebo pokoleń", en: "The skies of the generations", it: "I cieli delle generazioni" } },
  { key: "homeaway", path: "/hovapp/home-away", label: { pl: "Planety w domu i w podróży", en: "Planets at home and away", it: "Pianeti a casa e in viaggio" } },
  { key: "yhouse", path: "/hovapp/year-house", label: { pl: "Dom Twojego roku", en: "The house of your year", it: "La casa del tuo anno" } },
  { key: "mreturn", path: "/hovapp/moon-return", label: { pl: "Powrót Twojego Księżyca", en: "Your lunar return", it: "Il tuo ritorno lunare" } },
  { key: "world", path: "/hovapp/world", label: { pl: "Twoja mapa świata", en: "Your map of the world", it: "La tua mappa del mondo" } },
  { key: "hours", path: "/hovapp/hours", label: { pl: "Godziny planet", en: "The hours of the planets", it: "Le ore dei pianeti" } },
  { key: "empty", path: "/hovapp/empty", label: { pl: "Puste domy", en: "The empty houses", it: "Le case vuote" } },
  { key: "sidereal", path: "/hovapp/sidereal", label: { pl: "Wenus syderyczna (Indie)", en: "Sidereal Venus (India)", it: "Venere siderale (India)" } },
  { key: "transits", path: "/hovapp/transits", label: { pl: "Dziennik tranzytów", en: "The diary of transits", it: "Il diario dei transiti" } },
  { key: "chapter", path: "/hovapp/chapter", label: { pl: "Osiem rozdziałów Wenus", en: "The eight chapters of Venus", it: "Gli otto capitoli di Venere" } },
  { key: "goddesses", path: "/hovapp/goddesses", label: { pl: "Wenus świata", en: "The Venuses of the world", it: "Le Veneri del mondo" } },
  { key: "change", path: "/hovapp/change", label: { pl: "Zmiana szafy z Wenus", en: "The change of season with Venus", it: "Il cambio di stagione con Venere" } },
  { key: "sun-rising", path: "/hovapp/sun-rising", label: { pl: "Słońce i Ascendent", en: "Sun and Ascendant", it: "Sole e Ascendente" } },
  { key: "my-style", path: "/hovapp/my-style", label: { pl: "Mój styl na jednej stronie", en: "My style on one page", it: "Il mio stile in una pagina" } },
  { key: "colours", path: "/hovapp/colours", label: { pl: "Moje kolory", en: "My colours", it: "I miei colori" } },
  { key: "continue", path: "/hovapp/continue", label: { pl: "Kontynuuj na komputerze", en: "Continue on the computer", it: "Continua sul computer" } },
  { key: "five", path: "/hovapp/five", label: { pl: "Matryca w pięciu zdaniach", en: "The matrix in five sentences", it: "La matrice in cinque frasi" } },
  { key: "stylist", path: "/hovapp/stylist", label: { pl: "Stylistka i konsultacje", en: "Stylist and consultations", it: "Stilista e consulenze" } },
  { key: "mwhole", path: "/hovapp/matrix-complete", label: { pl: "Pełna Matryca", en: "The whole Matrix", it: "La Matrice completa" } },
  { key: "mprog", path: "/hovapp/programs", label: { pl: "Programy Matrycy", en: "The programs of the Matrix", it: "I programmi della Matrice" } },
  { key: "yearcode", path: "/hovapp/year-code", label: { pl: "Kod Twojego roku", en: "The code of your year", it: "Il codice del tuo anno" } },
  { key: "arcstyle", path: "/hovapp/arc-style", label: { pl: "Styl Twojego arkanum", en: "The style of your arcanum", it: "Lo stile del tuo arcano" } },
  { key: "tmatch", path: "/hovapp/deck-match", label: { pl: "Talia podobna do Ciebie", en: "The deck that resembles you", it: "Il mazzo che ti somiglia" } },
  { key: "tdesk", path: "/hovapp/desk-card", label: { pl: "Karta na biurko", en: "A card for your desk", it: "La carta da scrivania" } },
  { key: "tweek", path: "/hovapp/week-spread", label: { pl: "Rozkład tygodnia", en: "The spread of the week", it: "La stesa della settimana" } },
  { key: "tages", path: "/hovapp/ages", label: { pl: "Jedna karta, trzy epoki", en: "One card, three ages", it: "Una carta, tre epoche" } },
  { key: "tpairs", path: "/hovapp/pairs", label: { pl: "Pary kart", en: "Pairs of cards", it: "Le coppie di carte" } },
  { key: "mletter", path: "/hovapp/arc-letter", label: { pl: "List od Twojego arkanu", en: "A letter from your arcanum", it: "La lettera del tuo arcano" } },
  { key: "maloud", path: "/hovapp/matrix-aloud", label: { pl: "Matryca, która mówi", en: "The Matrix that speaks", it: "La Matrice che parla" } },
  { key: "nnine", path: "/hovapp/nine", label: { pl: "Wstęga dziewięciu lat", en: "The ribbon of nine years", it: "Il nastro dei nove anni" } },
  { key: "decks", path: "/hovapp/decks", label: { pl: "Talie", en: "The decks", it: "I mazzi" } },
  { key: "memories", path: "/hovapp/memories", label: { pl: "Karta i fotografia", en: "A card, a photograph", it: "Una carta, una fotografia" } },
  { key: "mplain", path: "/hovapp/plain-portrait", label: { pl: "Portret charakteru, bez magii", en: "A portrait of character, without magic", it: "Un ritratto del carattere, senza magia" } },
  { key: "mpeople", path: "/hovapp/arc-people", label: { pl: "Rozpoznaj arkan w ludziach", en: "Recognise an arcanum in people", it: "Riconoscere un arcano nelle persone" } },
  { key: "nhour", path: "/hovapp/birth-hour", label: { pl: "Godzina urodzenia w liczbach", en: "The hour of birth, in numbers", it: "L'ora di nascita, in numeri" } },
  { key: "nmissing", path: "/hovapp/missing-number", label: { pl: "Brakująca liczba do noszenia", en: "The missing number, to wear", it: "Il numero che manca, da indossare" } },
  { key: "nagenda", path: "/hovapp/year-agenda", label: { pl: "Agenda Twojego roku", en: "The agenda of your year", it: "L'agenda del tuo anno" } },
  { key: "ntwo", path: "/hovapp/number-two", label: { pl: "Dwoje, dwanaście miesięcy", en: "Two people, twelve months", it: "In due, dodici mesi" } },
  { key: "npast", path: "/hovapp/number-past", label: { pl: "Lata, które się rymują", en: "Years that rhyme", it: "Anni che fanno rima" } },
  { key: "nweek", path: "/hovapp/number-week", label: { pl: "Tydzień w liczbach", en: "The week in numbers", it: "La settimana in numeri" } },
  { key: "mwear", path: "/hovapp/matrix-wear", label: { pl: "Matryca na wieszaku", en: "The Matrix on a hanger", it: "La Matrice sulla gruccia" } },
  { key: "mproject", path: "/hovapp/matrix-project", label: { pl: "Matryca projektu", en: "The Matrix of a project", it: "La Matrice di un progetto" } },
  { key: "mthree", path: "/hovapp/matrix-three", label: { pl: "Trzy języki jednej osoby", en: "Three languages of one person", it: "Tre lingue della stessa persona" } },
  { key: "ndream", path: "/hovapp/number-dreams", label: { pl: "Liczba ze snu", en: "A number from a dream", it: "Un numero visto in sogno" } },
  { key: "nfam", path: "/hovapp/number-family", label: { pl: "Liczby rodziny", en: "The numbers of a family", it: "I numeri della famiglia" } },
  { key: "nbaby", path: "/hovapp/number-baby", label: { pl: "Imię dla dziecka", en: "A name for a baby", it: "Un nome per chi nasce" } },
  { key: "nchart", path: "/hovapp/number-chart", label: { pl: "Karta liczb", en: "The number chart", it: "La carta dei numeri" } },
  { key: "mdays", path: "/hovapp/matrix-days", label: { pl: "Dwadzieścia dwa dni z Matrycą", en: "Twenty-two days with the Matrix", it: "Ventidue giorni con la Matrice" } },
  { key: "mdeep", path: "/hovapp/matrix-deep", label: { pl: "Matryca do głębi", en: "The Matrix in depth", it: "La Matrice fino in fondo" } },
  { key: "day", path: "/hovapp/day", label: { pl: "Liczba dnia, w którym…", en: "The number of the day when…", it: "Il numero del giorno in cui…" } },
  { key: "travel", path: "/hovapp/travel", label: { pl: "Tryb podróży", en: "Travel mode", it: "Modalità viaggio" } },
  { key: "answers", path: "/hovapp/answers", label: { pl: "Moja talia odpowiedzi", en: "My deck of answers", it: "Il mio mazzo delle risposte" } },
  { key: "images", path: "/hovapp/images", label: { pl: "Wybierz oczami", en: "Choose with your eyes", it: "Scegli con gli occhi" } },
  { key: "family", path: "/hovapp/family", label: { pl: "Matryca rodziny", en: "The family matrix", it: "La matrice di famiglia" } },
  { key: "homeNumber", path: "/hovapp/home-number", label: { pl: "Liczba Twojego domu", en: "The number of your home", it: "Il numero della tua casa" } },
  { key: "numcouture", path: "/hovapp/numbers-couture", label: { pl: "Numerologia Couture", en: "Numerology Couture", it: "Numerologia Couture" } },
  { key: "matcouture", path: "/hovapp/matrix-couture", label: { pl: "Matryca Couture", en: "Matrix Couture", it: "Matrice Couture" } },
  { key: "couture", path: "/hovapp/couture", label: { pl: "Tarot Couture", en: "Tarot Couture", it: "Tarot Couture" } },
  { key: "library", path: "/hovapp/library", label: { pl: "Biblioteka tarota", en: "Tarot library", it: "Biblioteca dei tarocchi" } },
  { key: "court", path: "/hovapp/court", label: { pl: "Dwory to ludzie", en: "Courts are people", it: "Le corti sono persone" } },
  { key: "notebook", path: "/hovapp/notebook", label: { pl: "Mój zeszyt kart", en: "My card notebook", it: "Il mio quaderno delle carte" } },
  { key: "new", path: "/hovapp/new", label: { pl: "Trzy nowe rzeczy dla Ciebie", en: "Three new things for you", it: "Tre cose nuove per te" } },
  { key: "fool", path: "/hovapp/fool", label: { pl: "Dwadzieścia jeden pytań Głupca", en: "The Fool's twenty-one questions", it: "Le ventuno domande del Matto" } },
  { key: "you", path: "/hovapp/you", label: { pl: "Twoje karty", en: "Your cards", it: "Le tue carte" } },
  { key: "year-cards", path: "/hovapp/year-cards", label: { pl: "Dwanaście kart, dwanaście miesięcy", en: "Twelve cards, twelve months", it: "Dodici carte, dodici mesi" } },
  { key: "buy", path: "/hovapp/buy", label: { pl: "Kupić czy nie?", en: "Buy it or not?", it: "Lo compro o no?" } },
  { key: "line", path: "/hovapp/line", label: { pl: "Niebo w jednym zdaniu", en: "The sky in one line", it: "Il cielo in una riga" } },
  { key: "feast", path: "/hovapp/feast", label: { pl: "Święto znaku", en: "The feast of the sign", it: "La festa del segno" } },
  { key: "venus-mars", path: "/hovapp/venus-mars", label: { pl: "Wenus i Mars razem", en: "Venus and Mars together", it: "Venere e Marte insieme" } },
  { key: "life", path: "/hovapp/life", label: { pl: "Linia Twojego życia", en: "The line of your life", it: "La linea della tua vita" } },
  { key: "mercury", path: "/hovapp/mercury", label: { pl: "Twój Merkury", en: "Your Mercury", it: "Il tuo Mercurio" } },
  { key: "mars", path: "/hovapp/mars", label: { pl: "Twój Mars", en: "Your Mars", it: "Il tuo Marte" } },
  { key: "uniform", path: "/hovapp/uniform", label: { pl: "Uniform Twojej Wenus", en: "The uniform of your Venus", it: "La divisa della tua Venere" } },
  { key: "pocket", path: "/hovapp/pocket", label: { pl: "W kieszeni", en: "In your pocket", it: "In tasca" } },
  { key: "pieceMonth", path: "/hovapp/piece-month", label: { pl: "Rzecz miesiąca", en: "The piece of the month", it: "Il capo del mese" } },
  { key: "hardDays", path: "/hovapp/occasions", label: { pl: "Trudne okazje", en: "Difficult occasions", it: "Le occasioni difficili" } },
  { key: "venusBedroom", path: "/hovapp/bedroom", label: { pl: "Sypialnia Twojej Wenus", en: "The bedroom of your Venus", it: "La camera della tua Venere" } },
  { key: "dressFor", path: "/hovapp/dress-for", label: { pl: "Dla kogoś, kogo kochasz", en: "For someone you love", it: "Vestirsi per chi ami" } },
  { key: "faceLines", path: "/hovapp/necklines", label: { pl: "Twarz i dekolty", en: "Your face and necklines", it: "Il viso e gli scolli" } },
  { key: "fivePieces", path: "/hovapp/five-pieces", label: { pl: "Pięć rzeczy, siedem strojów", en: "Five pieces, seven looks", it: "Cinque capi, sette look" } },
  { key: "mending", path: "/hovapp/mending", label: { pl: "Piękna naprawa", en: "Beautiful mending", it: "Il rammendo bello" } },
  { key: "fabricTouch", path: "/hovapp/fabrics", label: { pl: "Tkaniny Wenus", en: "The fabrics of Venus", it: "I tessuti di Venere" } },
  { key: "pairings", path: "/hovapp/pairings", label: { pl: "Tabela połączeń", en: "A table of pairings", it: "La tavola degli abbinamenti" } },
  { key: "work", path: "/hovapp/work", label: { pl: "Wenus w pracy", en: "Venus at work", it: "Venere al lavoro" } },
  { key: "secrets", path: "/hovapp/secrets", label: { pl: "Sekrety Wenus", en: "The secrets of Venus", it: "I segreti di Venere" } },
  { key: "mother", path: "/hovapp/mother", label: { pl: "Wenus Twojej mamy", en: "Your mother's Venus", it: "La Venere di tua madre" } },
  { key: "cabin", path: "/hovapp/cabin", label: { pl: "Wenus w małej walizce", en: "Venus in a small case", it: "Venere in valigia" } },
  { key: "guest", path: "/hovapp/guest", label: { pl: "Twoja Wenus w gościach", en: "Your Venus as a guest", it: "La tua Venere a tavola dagli altri" } },
  { key: "styles", path: "/hovapp/styles", label: { pl: "Słownik stylów", en: "The dictionary of styles", it: "Il dizionario degli stili" } },
  { key: "sky", path: "/hovapp/sky", label: { pl: "Niebo na żywo", en: "The live sky", it: "Il cielo dal vivo" } },
] as const;
export type AreaKey = (typeof AREA_DEFS)[number]["key"];

export const AREA_RULE_DEFAULT: AreaRule = { mode: "open", cost: 10, preview: true, title: { ...EMPTY }, text: { ...EMPTY }, image: "" };
export type AppAreas = { rules: Record<string, AreaRule>; siteLinks: "all" | "shop" | "none" };
export const APP_AREAS_DEFAULT: AppAreas = { rules: Object.fromEntries(AREA_DEFS.map((d) => [d.key, { ...AREA_RULE_DEFAULT, title: { ...EMPTY }, text: { ...EMPTY } }])), siteLinks: "all" };

const l3 = (v: unknown, max = 400): L3 => {
  const o = (v ?? {}) as Record<string, unknown>;
  const s = (x: unknown) => (typeof x === "string" ? x.slice(0, max) : "");
  return { pl: s(o.pl), en: s(o.en), it: s(o.it) };
};
const url = (v: unknown) => (typeof v === "string" && /^(https:\/\/|\/)[^\s"'<>]+$/.test(v) ? v.slice(0, 600) : "");

export function normalizeAreaRule(v: unknown): AreaRule {
  const o = (v ?? {}) as Partial<AreaRule>;
  const mode = AREA_MODES.find((m) => m === o.mode) ?? "open";
  const cost = Math.max(0, Math.min(100000, Math.round(Number(o.cost ?? AREA_RULE_DEFAULT.cost)) || 0));
  return { mode, cost, preview: o.preview !== false, title: l3(o.title, 80), text: l3(o.text), image: url(o.image) };
}
export function normalizeAppAreas(v: unknown): AppAreas {
  const o = (v ?? {}) as { rules?: Record<string, unknown>; siteLinks?: unknown };
  const rules = Object.fromEntries(AREA_DEFS.map((d) => [d.key, normalizeAreaRule(o.rules?.[d.key])]));
  const siteLinks = o.siteLinks === "shop" || o.siteLinks === "none" ? o.siteLinks : "all";
  return { rules, siteLinks };
}

/** The area a path belongs to (longest prefix), or null for pages that are always open (home, me, more, login…). */
export function areaOf(path: string): (typeof AREA_DEFS)[number] | null {
  const p = path.replace(/^\/(pl|en|it)(?=\/|$)/, "");
  let best: (typeof AREA_DEFS)[number] | null = null;
  for (const d of AREA_DEFS) if ((p === d.path || p.startsWith(`${d.path}/`)) && (!best || d.path.length > best.path.length)) best = d;
  return best;
}
/** A path that leaves the app for the site: hidden or kept according to `siteLinks`. */
export function siteLinkAllowed(href: string, siteLinks: AppAreas["siteLinks"]) {
  if (siteLinks === "all") return true;
  if (siteLinks === "none") return false;
  return /^\/(pl\/|en\/|it\/)?(shop|drops|velvet|checkout)(\/|\?|$)/.test(href);
}
