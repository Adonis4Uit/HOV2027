/** Dashboard copy. Kept apart from the public messages: only the team reads it. */
const it = {
  brand: "Studio",
  backToSite: "Torna al sito",
  nav: { overview: "Panoramica", products: "Capi", orders: "Ordini", readings: "Letture", users: "Utenti", journal: "Journal", newsletter: "Newsletter", settings: "Impostazioni" },
  roles: { customer: "Venus User", moderator: "Moderatore", editor: "Redattore", shop_manager: "Shop manager", astrologer: "Astrologa", admin: "Admin" },
  roleHelp: {
    customer: "Cliente del sito: ordini, profilo, letture.",
    moderator: "Gestisce ordini, letture e vede gli utenti.",
    editor: "Scrive e pubblica il Journal.",
    shop_manager: "Gestisce capi, foto e ordini.",
    astrologer: "Gestisce le letture a pagamento.",
    admin: "Accesso completo, ruoli e impostazioni.",
  },
  status: {
    available: "Disponibile", reserved: "Riservato", sold: "Venduto", draft: "Bozza", published: "Pubblicato",
    pending: "In attesa", paid: "Pagato", shipped: "Spedito", delivered: "Consegnato", cancelled: "Annullato", refunded: "Rimborsato",
  },
  common: { save: "Salva", saving: "Salvataggio…", saved: "Salvato", cancel: "Annulla", delete: "Elimina", deleteConfirm: "Eliminare definitivamente?", edit: "Modifica", new: "Nuovo", search: "Cerca…", all: "Tutti", none: "Nessun risultato", view: "Vedi", back: "Indietro", error: "Errore: riprova", upload: "Carica foto", uploading: "Caricamento…", actions: "Azioni", date: "Data", total: "Totale", email: "Email", name: "Nome", status: "Stato", role: "Ruolo", export: "Esporta CSV", open: "Apri", yes: "Sì", no: "No", noAccess: "Non hai i permessi per questa sezione." },
  overview: {
    title: "Buongiorno", lead: "Ecco come sta andando la maison.",
    revenue30: "Incassi 30 giorni", revenueAll: "Incassi totali", readingsRevenue: "Incassi letture", ordersPending: "Ordini da pagare", readingsPending: "Letture da confermare",
    users: "Utenti", users30: "nuovi in 30 giorni", newsletter: "Iscritti newsletter", products: "Capi", available: "disponibili", reserved: "riservati", sold: "venduti", articles: "Articoli pubblicati",
    chart: "Ultimi 30 giorni", chartOrders: "Ordini", chartUsers: "Registrazioni", venus: "Le Venere della community", recent: "Ultimi ordini", quick: "Azioni rapide",
    qProduct: "Aggiungi un capo", qArticle: "Scrivi un articolo", qShop: "Shop attivo / disattivo", shopOn: "Lo shop è attivo", shopOff: "Lo shop è disattivato",
  },
  products: {
    title: "Capi", lead: "Il catalogo dei pezzi unici.", newTitle: "Nuovo capo", editTitle: "Modifica capo",
    fields: { title: "Titolo", slug: "Indirizzo (slug)", maker: "Maison / laboratorio", origin: "Città d'origine", year: "Anno", era: "Epoca", category: "Categoria", size: "Taglia", price: "Prezzo PLN", priceEur: "Prezzo EUR", fabric: "Tessuto", color: "Colore", condition: "Condizioni", measurements: "Misure", venus: "Segni di Venere (il primo è principale)", tone: "Tono di colore (segnaposto)", note: "Perché risuona", images: "Foto", status: "Stato", isNew: "Nuovo arrivo", sort: "Ordine" },
    imagesHelp: "Trascina per riordinare. La prima foto è la copertina. JPG, PNG o WEBP fino a 10 MB.",
    slugHelp: "Lascia vuoto: lo creo dal titolo.", preview: "Vedi sul sito",
    categories: { dresses: "Abiti", coats: "Cappotti", tailoring: "Sartoria", tops: "Top", knitwear: "Maglieria", accessories: "Accessori" },
  },
  orders: {
    title: "Ordini", lead: "Segui pagamenti e spedizioni.", number: "Ordine", customer: "Cliente", items: "Capi", address: "Indirizzo", method: "Spedizione", notes: "Note cliente", adminNotes: "Note interne", tracking: "Numero di tracking", setStatus: "Cambia stato", reference: "Causale",
    methods: { pl: "Polonia", eu: "UE", pickup: "Ritiro in atelier" },
    statusHelp: "Pagato, spedito o consegnato segnano i capi come venduti. Annullato o rimborsato li rimette in vendita.",
  },
  readings: {
    title: "Letture", lead: "Conferma i pagamenti: la lettura si sblocca subito per la cliente.", kind: "Lettura", subject: "Per", note: "Nota personale per la cliente", markPaid: "Segna come pagata", markCancelled: "Annulla",
    kinds: { matrix: "Matrice del destino", astral: "Profilo astrale", numerology: "Numerologia", complete: "Lettura completa" },
  },
  users: { title: "Utenti", lead: "La community e i ruoli del team.", venus: "Venere", joined: "Iscritta", orders: "Ordini", onlyAdmin: "Solo un admin può cambiare i ruoli.", you: "tu", roleSaved: "Ruolo aggiornato" },
  journal: {
    title: "Journal", lead: "Articoli in tre lingue.", newTitle: "Nuovo articolo", editTitle: "Modifica articolo",
    fields: { title: "Titolo", excerpt: "Sommario", body: "Testo", slug: "Indirizzo (slug)", category: "Rubrica", cover: "Copertina", status: "Stato", publishedAt: "Data di pubblicazione", author: "Autore" },
    bodyHelp: "Scrivi in testo semplice. ## per un titoletto, **grassetto**, *corsivo*, - per gli elenchi, [testo](link) per i link.",
    scheduleHelp: "Con una data futura l'articolo esce da solo in quel momento.", preview: "Anteprima", write: "Scrivi", missing: "manca",
  },
  newsletter: { title: "Newsletter", lead: "Le iscritte alle lettere di Venere.", since: "Dal", locale: "Lingua" },
  settings: {
    title: "Impostazioni", lead: "Interruttori e dati della maison.",
    shop: "Shop", shopToggle: "Shop attivo su tutto il sito", shopHelp: "Disattivato: spariscono menu Shop e Drops, borsa, prezzi d'acquisto e checkout. I capi restano nel database.",
    announcement: "Barra annunci", announcementEnabled: "Mostra la barra in cima al sito",
    shipping: "Spedizioni (PLN)", shippingPl: "Polonia", shippingEu: "Unione Europea", freeOver: "Spedizione gratuita sopra",
    prices: "Prezzi delle letture",
    payment: "Dati di pagamento", iban: "IBAN", holder: "Intestatario", blik: "Telefono BLIK", paymentNote: "Nota per le clienti",
    methods: "Metodi di pagamento mostrati nel footer", methodsHelp: "Uno per riga.",
    contact: "Contatti e social", phone: "Telefono", address: "Indirizzo",
  },
};

type Dict = typeof it;

const en: Dict = {
  brand: "Studio",
  backToSite: "Back to site",
  nav: { overview: "Overview", products: "Pieces", orders: "Orders", readings: "Readings", users: "Users", journal: "Journal", newsletter: "Newsletter", settings: "Settings" },
  roles: { customer: "Venus User", moderator: "Moderator", editor: "Editor", shop_manager: "Shop manager", astrologer: "Astrologer", admin: "Admin" },
  roleHelp: {
    customer: "Site customer: orders, profile, readings.",
    moderator: "Handles orders and readings, sees users.",
    editor: "Writes and publishes the Journal.",
    shop_manager: "Manages pieces, photos and orders.",
    astrologer: "Handles paid readings.",
    admin: "Full access, roles and settings.",
  },
  status: {
    available: "Available", reserved: "Reserved", sold: "Sold", draft: "Draft", published: "Published",
    pending: "Pending", paid: "Paid", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", refunded: "Refunded",
  },
  common: { save: "Save", saving: "Saving…", saved: "Saved", cancel: "Cancel", delete: "Delete", deleteConfirm: "Delete permanently?", edit: "Edit", new: "New", search: "Search…", all: "All", none: "Nothing found", view: "View", back: "Back", error: "Error: try again", upload: "Upload photos", uploading: "Uploading…", actions: "Actions", date: "Date", total: "Total", email: "Email", name: "Name", status: "Status", role: "Role", export: "Export CSV", open: "Open", yes: "Yes", no: "No", noAccess: "You don't have access to this section." },
  overview: {
    title: "Good day", lead: "Here is how the house is doing.",
    revenue30: "Revenue, 30 days", revenueAll: "Revenue, all time", readingsRevenue: "Readings revenue", ordersPending: "Orders to be paid", readingsPending: "Readings to confirm",
    users: "Users", users30: "new in 30 days", newsletter: "Newsletter", products: "Pieces", available: "available", reserved: "reserved", sold: "sold", articles: "Published articles",
    chart: "Last 30 days", chartOrders: "Orders", chartUsers: "Sign-ups", venus: "The community's Venus signs", recent: "Latest orders", quick: "Quick actions",
    qProduct: "Add a piece", qArticle: "Write an article", qShop: "Shop on / off", shopOn: "The shop is live", shopOff: "The shop is switched off",
  },
  products: {
    title: "Pieces", lead: "The catalogue of 1-of-1 pieces.", newTitle: "New piece", editTitle: "Edit piece",
    fields: { title: "Title", slug: "Address (slug)", maker: "House / workshop", origin: "City of origin", year: "Year", era: "Era", category: "Category", size: "Size", price: "Price PLN", priceEur: "Price EUR", fabric: "Fabric", color: "Colour", condition: "Condition", measurements: "Measurements", venus: "Venus signs (first is main)", tone: "Colour tone (placeholder)", note: "Why it resonates", images: "Photos", status: "Status", isNew: "New arrival", sort: "Order" },
    imagesHelp: "Drag to reorder. The first photo is the cover. JPG, PNG or WEBP up to 10 MB.",
    slugHelp: "Leave empty to build it from the title.", preview: "View on site",
    categories: { dresses: "Dresses", coats: "Coats", tailoring: "Tailoring", tops: "Tops", knitwear: "Knitwear", accessories: "Accessories" },
  },
  orders: {
    title: "Orders", lead: "Follow payments and shipping.", number: "Order", customer: "Customer", items: "Pieces", address: "Address", method: "Shipping", notes: "Customer notes", adminNotes: "Internal notes", tracking: "Tracking number", setStatus: "Change status", reference: "Reference",
    methods: { pl: "Poland", eu: "EU", pickup: "Atelier pick-up" },
    statusHelp: "Paid, shipped or delivered mark the pieces sold. Cancelled or refunded put them back on sale.",
  },
  readings: {
    title: "Readings", lead: "Confirm payments: the reading unlocks for the client at once.", kind: "Reading", subject: "For", note: "Personal note for the client", markPaid: "Mark as paid", markCancelled: "Cancel",
    kinds: { matrix: "Destiny Matrix", astral: "Astral profile", numerology: "Numerology", complete: "Complete reading" },
  },
  users: { title: "Users", lead: "The community and the team's roles.", venus: "Venus", joined: "Joined", orders: "Orders", onlyAdmin: "Only an admin can change roles.", you: "you", roleSaved: "Role updated" },
  journal: {
    title: "Journal", lead: "Articles in three languages.", newTitle: "New article", editTitle: "Edit article",
    fields: { title: "Title", excerpt: "Summary", body: "Text", slug: "Address (slug)", category: "Section", cover: "Cover", status: "Status", publishedAt: "Publication date", author: "Author" },
    bodyHelp: "Plain text. ## for a subheading, **bold**, *italic*, - for lists, [text](link) for links.",
    scheduleHelp: "With a future date the article goes live by itself at that time.", preview: "Preview", write: "Write", missing: "missing",
  },
  newsletter: { title: "Newsletter", lead: "Subscribers to the letters from Venus.", since: "Since", locale: "Language" },
  settings: {
    title: "Settings", lead: "Switches and details of the house.",
    shop: "Shop", shopToggle: "Shop live across the site", shopHelp: "Off: the Shop and Drops menus, bag, buy buttons and checkout disappear. Pieces stay in the database.",
    announcement: "Announcement bar", announcementEnabled: "Show the bar at the top of the site",
    shipping: "Shipping (PLN)", shippingPl: "Poland", shippingEu: "European Union", freeOver: "Free shipping over",
    prices: "Reading prices",
    payment: "Payment details", iban: "IBAN", holder: "Account holder", blik: "BLIK phone", paymentNote: "Note for clients",
    methods: "Payment methods shown in the footer", methodsHelp: "One per line.",
    contact: "Contact and socials", phone: "Phone", address: "Address",
  },
};

const pl: Dict = {
  brand: "Studio",
  backToSite: "Wróć do strony",
  nav: { overview: "Podsumowanie", products: "Rzeczy", orders: "Zamówienia", readings: "Odczyty", users: "Użytkownicy", journal: "Journal", newsletter: "Newsletter", settings: "Ustawienia" },
  roles: { customer: "Venus User", moderator: "Moderator", editor: "Redaktorka", shop_manager: "Shop manager", astrologer: "Astrolożka", admin: "Admin" },
  roleHelp: {
    customer: "Klientka strony: zamówienia, profil, odczyty.",
    moderator: "Obsługuje zamówienia i odczyty, widzi użytkowników.",
    editor: "Pisze i publikuje Journal.",
    shop_manager: "Zarządza rzeczami, zdjęciami i zamówieniami.",
    astrologer: "Obsługuje płatne odczyty.",
    admin: "Pełny dostęp, role i ustawienia.",
  },
  status: {
    available: "Dostępne", reserved: "Zarezerwowane", sold: "Sprzedane", draft: "Szkic", published: "Opublikowane",
    pending: "Oczekuje", paid: "Opłacone", shipped: "Wysłane", delivered: "Dostarczone", cancelled: "Anulowane", refunded: "Zwrócone",
  },
  common: { save: "Zapisz", saving: "Zapisuję…", saved: "Zapisano", cancel: "Anuluj", delete: "Usuń", deleteConfirm: "Usunąć na zawsze?", edit: "Edytuj", new: "Nowe", search: "Szukaj…", all: "Wszystkie", none: "Brak wyników", view: "Zobacz", back: "Wstecz", error: "Błąd: spróbuj ponownie", upload: "Dodaj zdjęcia", uploading: "Wysyłanie…", actions: "Akcje", date: "Data", total: "Razem", email: "E-mail", name: "Imię", status: "Status", role: "Rola", export: "Eksport CSV", open: "Otwórz", yes: "Tak", no: "Nie", noAccess: "Nie masz dostępu do tej sekcji." },
  overview: {
    title: "Dzień dobry", lead: "Tak radzi sobie dom.",
    revenue30: "Przychód, 30 dni", revenueAll: "Przychód łącznie", readingsRevenue: "Przychód z odczytów", ordersPending: "Zamówienia do opłacenia", readingsPending: "Odczyty do potwierdzenia",
    users: "Użytkownicy", users30: "nowych w 30 dni", newsletter: "Newsletter", products: "Rzeczy", available: "dostępne", reserved: "zarezerwowane", sold: "sprzedane", articles: "Opublikowane artykuły",
    chart: "Ostatnie 30 dni", chartOrders: "Zamówienia", chartUsers: "Rejestracje", venus: "Wenus społeczności", recent: "Ostatnie zamówienia", quick: "Szybkie akcje",
    qProduct: "Dodaj rzecz", qArticle: "Napisz artykuł", qShop: "Sklep wł. / wył.", shopOn: "Sklep jest aktywny", shopOff: "Sklep jest wyłączony",
  },
  products: {
    title: "Rzeczy", lead: "Katalog rzeczy 1 of 1.", newTitle: "Nowa rzecz", editTitle: "Edytuj rzecz",
    fields: { title: "Tytuł", slug: "Adres (slug)", maker: "Dom mody / pracownia", origin: "Miasto pochodzenia", year: "Rok", era: "Epoka", category: "Kategoria", size: "Rozmiar", price: "Cena PLN", priceEur: "Cena EUR", fabric: "Tkanina", color: "Kolor", condition: "Stan", measurements: "Wymiary", venus: "Znaki Wenus (pierwszy główny)", tone: "Ton koloru (zastępczy)", note: "Dlaczego rezonuje", images: "Zdjęcia", status: "Status", isNew: "Nowość", sort: "Kolejność" },
    imagesHelp: "Przeciągnij, aby zmienić kolejność. Pierwsze zdjęcie to okładka. JPG, PNG lub WEBP do 10 MB.",
    slugHelp: "Zostaw puste: utworzę z tytułu.", preview: "Zobacz na stronie",
    categories: { dresses: "Sukienki", coats: "Płaszcze", tailoring: "Krawiectwo", tops: "Topy", knitwear: "Dzianina", accessories: "Dodatki" },
  },
  orders: {
    title: "Zamówienia", lead: "Śledź płatności i wysyłki.", number: "Zamówienie", customer: "Klientka", items: "Rzeczy", address: "Adres", method: "Dostawa", notes: "Uwagi klientki", adminNotes: "Notatki wewnętrzne", tracking: "Numer przesyłki", setStatus: "Zmień status", reference: "Tytuł przelewu",
    methods: { pl: "Polska", eu: "UE", pickup: "Odbiór w atelier" },
    statusHelp: "Opłacone, wysłane lub dostarczone oznaczają rzeczy jako sprzedane. Anulowane lub zwrócone wracają do sprzedaży.",
  },
  readings: {
    title: "Odczyty", lead: "Potwierdzaj płatności: odczyt odblokowuje się od razu.", kind: "Odczyt", subject: "Dla", note: "Osobista notatka dla klientki", markPaid: "Oznacz jako opłacony", markCancelled: "Anuluj",
    kinds: { matrix: "Matryca przeznaczenia", astral: "Profil astralny", numerology: "Numerologia", complete: "Pełny odczyt" },
  },
  users: { title: "Użytkownicy", lead: "Społeczność i role zespołu.", venus: "Wenus", joined: "Dołączyła", orders: "Zamówienia", onlyAdmin: "Tylko admin może zmieniać role.", you: "ty", roleSaved: "Rola zmieniona" },
  journal: {
    title: "Journal", lead: "Artykuły w trzech językach.", newTitle: "Nowy artykuł", editTitle: "Edytuj artykuł",
    fields: { title: "Tytuł", excerpt: "Zajawka", body: "Treść", slug: "Adres (slug)", category: "Dział", cover: "Okładka", status: "Status", publishedAt: "Data publikacji", author: "Autor" },
    bodyHelp: "Zwykły tekst. ## śródtytuł, **pogrubienie**, *kursywa*, - lista, [tekst](link) linki.",
    scheduleHelp: "Z przyszłą datą artykuł opublikuje się sam o tej porze.", preview: "Podgląd", write: "Pisz", missing: "brak",
  },
  newsletter: { title: "Newsletter", lead: "Subskrybentki listów od Wenus.", since: "Od", locale: "Język" },
  settings: {
    title: "Ustawienia", lead: "Przełączniki i dane domu.",
    shop: "Sklep", shopToggle: "Sklep aktywny na całej stronie", shopHelp: "Wyłączony: znikają menu Sklep i Dropy, koszyk, przyciski zakupu i kasa. Rzeczy zostają w bazie.",
    announcement: "Pasek ogłoszeń", announcementEnabled: "Pokaż pasek na górze strony",
    shipping: "Dostawa (PLN)", shippingPl: "Polska", shippingEu: "Unia Europejska", freeOver: "Darmowa dostawa od",
    prices: "Ceny odczytów",
    payment: "Dane do płatności", iban: "IBAN", holder: "Odbiorca", blik: "Telefon BLIK", paymentNote: "Notatka dla klientek",
    methods: "Metody płatności w stopce", methodsHelp: "Jedna w linii.",
    contact: "Kontakt i social media", phone: "Telefon", address: "Adres",
  },
};

export type AdminDict = Dict;
export const adminDict = (locale: string): Dict => (locale === "pl" ? pl : locale === "en" ? en : it);

export const ALL_ROLES = ["customer", "moderator", "editor", "shop_manager", "astrologer", "admin"] as const;
export type AppRole = (typeof ALL_ROLES)[number];

/** Which dashboard sections each role may open (admins see everything). */
export const ACCESS: Record<string, AppRole[]> = {
  overview: ["moderator", "editor", "shop_manager", "astrologer", "admin"],
  products: ["shop_manager", "admin"],
  orders: ["shop_manager", "moderator", "admin"],
  readings: ["astrologer", "moderator", "admin"],
  users: ["moderator", "admin"],
  journal: ["editor", "admin"],
  newsletter: ["moderator", "admin"],
  settings: ["admin"],
};
export const can = (role: string | null | undefined, section: keyof typeof ACCESS) => !!role && (ACCESS[section] as string[]).includes(role);
