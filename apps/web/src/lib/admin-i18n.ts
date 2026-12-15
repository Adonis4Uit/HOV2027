/** Dashboard copy. Kept apart from the public messages: only the team reads it. */
const it = {
  brand: "Studio",
  backToSite: "Torna al sito",
  nav: { overview: "Panoramica", categories: "Categorie", content: "Testi", media: "Immagini", oracle: "Oracolo", pages: "Pagine", products: "Capi", orders: "Ordini", readings: "Letture", users: "Utenti", journal: "Journal", newsletter: "Newsletter", settings: "Impostazioni" },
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
    eurAuto: "Automatico", eurManual: "A mano", eurHelp: "In automatico l'euro segue il cambio NBP. A mano vale il prezzo che scrivi, anche al checkout.", makerPh: "Es. sartoria sconosciuta", sDetails: "Dettagli", sPrice: "Prezzo e stato", sShop: "Visibilità", setCover: "Metti in copertina", dropHere: "Trascina qui le foto o tocca per caricarle", newCategory: "Gestisci categorie", other: "Altro…", unsaved: "Modifiche non salvate", searchPh: "Cerca per titolo…", all: "Tutti",
    title: "Capi", lead: "Il catalogo dei pezzi unici.", newTitle: "Nuovo capo", editTitle: "Modifica capo",
    fields: { title: "Titolo", slug: "Indirizzo (slug)", maker: "Maison / laboratorio", origin: "Città d'origine", year: "Anno", era: "Epoca", category: "Categoria", size: "Taglia", price: "Prezzo PLN", priceEur: "In euro (cambio NBP)", fabric: "Tessuto", color: "Colore", condition: "Condizioni", measurements: "Misure", venus: "Segni di Venere (il primo è principale)", tone: "Tono di colore (segnaposto)", note: "Perché risuona", images: "Foto", status: "Stato", isNew: "Nuovo arrivo", sort: "Ordine" },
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
  editor: { h2: "Titoletto", h3: "Sottotitolo", bold: "Grassetto", italic: "Corsivo", quote: "Citazione", list: "Elenco", numbered: "Elenco numerato", link: "Link", lead: "Paragrafo d'apertura", divider: "Separatore", image: "Immagine", wide: "Immagine larga", gallery: "Galleria (più foto)", uploading: "Caricamento…", write: "Scrivi", split: "Affiancato", preview: "Anteprima", words: "parole", minutes: "min di lettura", linkPrompt: "Indirizzo del link", captionPrompt: "Didascalia (facoltativa)" },
  journal: {
    title: "Journal", lead: "Articoli in tre lingue.", newTitle: "Nuovo articolo", editTitle: "Modifica articolo",
    fields: { title: "Titolo", excerpt: "Sommario", body: "Testo", slug: "Indirizzo (slug)", category: "Rubrica", cover: "Copertina", status: "Stato", publishedAt: "Data di pubblicazione", author: "Autore" },
    bodyHelp: "Seleziona il testo e usa la barra. Trascina o incolla le foto direttamente nel testo: due o più foto di fila diventano una galleria.",
    scheduleHelp: "Con una data futura l'articolo esce da solo in quel momento.", preview: "Anteprima", write: "Scrivi", missing: "manca",
  },
  newsletter: { title: "Newsletter", lead: "Le iscritte alle lettere di Venere.", since: "Dal", locale: "Lingua" },
  cats: { title: "Categorie", lead: "Tipologie dello shop: nomi in tre lingue, ordine e visibilità.", add: "Nuova categoria", slug: "Codice", slugHelp: "Lettere minuscole e trattini, es. cappelli-uomo. Non si cambia dopo.", visible: "Visibile nello shop", hidden: "Nascosta", pieces: "capi", inUse: "In uso da capi: nascondila invece di eliminarla.", order: "Ordine", up: "Su", down: "Giù" },
  pagesA: { title: "Pagine", lead: "Spedizioni, termini, privacy e altre pagine di testo.", view: "Apri", add: "Nuova pagina", slug: "Indirizzo" },
  content: { title: "Testi del sito", lead: "Ogni scritta del sito in tre lingue. Le modifiche sostituiscono il testo originale; svuota il campo per tornare all'originale.", search: "Cerca testo o chiave…", section: "Sezione", onlyEdited: "Solo modificati", edited: "modificato", original: "Originale", reset: "Ripristina", placeholders: "Lascia invariati i segnaposto tra parentesi graffe, es. {n}.", showing: "Mostrati", of: "di", more: "Mostra altri" },
  oracle: { title: "Oracolo", lead: "Tarocchi di Venere, numeri e testi della Matrice: immagini e significati in tre lingue.", tarot: "Tarocchi", numbers: "Numeri", matrix: "Testi della Matrice", matrixHelp: "I titoli e le descrizioni delle posizioni della Matrice, della numerologia e dei tarocchi sono nei Testi del sito.", openTexts: "Apri i testi", name: "Nome classico", cardTitle: "Nome della casa", style: "Significato per lo stile", shadow: "Ombra (da evitare)", keywords: "Parole chiave (separate da virgola)", image: "Immagine della carta", essence: "Essenza", numTitle: "Titolo", edited: "modificata", resetAll: "Torna all'originale" },
  media: { title: "Immagini del sito", lead: "Sostituisci le immagini editoriali. Senza immagine caricata resta quella originale.", replace: "Sostituisci", reset: "Originale", groups: { home: "Home e pagine", portraits: "Ritratti di Venere", looks: "Look per segno", stills: "Still life per segno", oracle: "Carte oracolo dei segni", atelier: "Atelier" }, custom: "personalizzata" },
  settings: {
    title: "Impostazioni", lead: "Interruttori e dati della maison.",
    shop: "Shop", shopToggle: "Shop attivo su tutto il sito", shopHelp: "Disattivato: spariscono menu Shop e Drops, borsa, prezzi d'acquisto e checkout. I capi restano nel database.",
    announcement: "Barra annunci", announcementEnabled: "Mostra la barra in cima al sito",
    shipping: "Spedizioni (PLN)", shippingPl: "Polonia", shippingEu: "Unione Europea", freeOver: "Spedizione gratuita sopra",
    prices: "Prezzi delle letture",
    payment: "Dati di pagamento", iban: "IBAN", holder: "Intestatario", blik: "Telefono BLIK", paymentNote: "Nota per le clienti",
    methods: "Metodi di pagamento mostrati nel footer", methodsHelp: "Uno per riga.",
    contact: "Contatti e social", phone: "Telefono", address: "Indirizzo",
    fx: "Cambio euro", fxRefresh: "Aggiorna ora", fxAuto: "Automatico (NBP)", fxManual: "Manuale", fxRate: "1 EUR in PLN", fxHelp: "I prezzi base sono in złoty. In automatico il tasso ufficiale della Banca Nazionale Polacca si aggiorna ogni 6 ore; ogni ordine salva il cambio usato.",
  },
};

type Dict = typeof it;

const en: Dict = {
  brand: "Studio",
  backToSite: "Back to site",
  nav: { overview: "Overview", categories: "Categories", content: "Texts", media: "Images", oracle: "Oracle", pages: "Pages", products: "Pieces", orders: "Orders", readings: "Readings", users: "Users", journal: "Journal", newsletter: "Newsletter", settings: "Settings" },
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
    eurAuto: "Automatic", eurManual: "Set by hand", eurHelp: "Automatic follows the NBP rate. Set by hand, your price applies, at checkout too.", makerPh: "E.g. unknown atelier", sDetails: "Details", sPrice: "Price and status", sShop: "Visibility", setCover: "Make cover", dropHere: "Drop photos here or tap to upload", newCategory: "Manage categories", other: "Other…", unsaved: "Unsaved changes", searchPh: "Search by title…", all: "All",
    title: "Pieces", lead: "The catalogue of 1-of-1 pieces.", newTitle: "New piece", editTitle: "Edit piece",
    fields: { title: "Title", slug: "Address (slug)", maker: "House / workshop", origin: "City of origin", year: "Year", era: "Era", category: "Category", size: "Size", price: "Price PLN", priceEur: "In euro (NBP rate)", fabric: "Fabric", color: "Colour", condition: "Condition", measurements: "Measurements", venus: "Venus signs (first is main)", tone: "Colour tone (placeholder)", note: "Why it resonates", images: "Photos", status: "Status", isNew: "New arrival", sort: "Order" },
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
  editor: { h2: "Heading", h3: "Subheading", bold: "Bold", italic: "Italic", quote: "Quote", list: "List", numbered: "Numbered list", link: "Link", lead: "Opening paragraph", divider: "Divider", image: "Image", wide: "Wide image", gallery: "Gallery (several photos)", uploading: "Uploading…", write: "Write", split: "Side by side", preview: "Preview", words: "words", minutes: "min read", linkPrompt: "Link address", captionPrompt: "Caption (optional)" },
  journal: {
    title: "Journal", lead: "Articles in three languages.", newTitle: "New article", editTitle: "Edit article",
    fields: { title: "Title", excerpt: "Summary", body: "Text", slug: "Address (slug)", category: "Section", cover: "Cover", status: "Status", publishedAt: "Publication date", author: "Author" },
    bodyHelp: "Select text and use the toolbar. Drag or paste photos straight into the text: two or more in a row become a gallery.",
    scheduleHelp: "With a future date the article goes live by itself at that time.", preview: "Preview", write: "Write", missing: "missing",
  },
  newsletter: { title: "Newsletter", lead: "Subscribers to the letters from Venus.", since: "Since", locale: "Language" },
  cats: { title: "Categories", lead: "Shop types: names in three languages, order and visibility.", add: "New category", slug: "Code", slugHelp: "Lowercase letters and dashes, e.g. mens-hats. It can't change later.", visible: "Visible in the shop", hidden: "Hidden", pieces: "pieces", inUse: "Used by pieces: hide it instead of deleting.", order: "Order", up: "Up", down: "Down" },
  pagesA: { title: "Pages", lead: "Shipping, terms, privacy and other text pages.", view: "Open", add: "New page", slug: "Address" },
  content: { title: "Site texts", lead: "Every line of the site in three languages. Your edits replace the original; clear a field to go back to it.", search: "Search text or key…", section: "Section", onlyEdited: "Edited only", edited: "edited", original: "Original", reset: "Reset", placeholders: "Keep the placeholders in curly braces unchanged, e.g. {n}.", showing: "Showing", of: "of", more: "Show more" },
  oracle: { title: "Oracle", lead: "Venus Tarot, numbers and Matrix texts: images and meanings in three languages.", tarot: "Tarot", numbers: "Numbers", matrix: "Matrix texts", matrixHelp: "Titles and descriptions of the Matrix positions, numerology and tarot pages live in Site texts.", openTexts: "Open the texts", name: "Classical name", cardTitle: "House name", style: "Meaning for style", shadow: "Shadow (to avoid)", keywords: "Keywords (comma separated)", image: "Card image", essence: "Essence", numTitle: "Title", edited: "edited", resetAll: "Back to original" },
  media: { title: "Site images", lead: "Replace the editorial images. Without an upload the original stays.", replace: "Replace", reset: "Original", groups: { home: "Home and pages", portraits: "Venus portraits", looks: "Looks by sign", stills: "Still lifes by sign", oracle: "Sign oracle cards", atelier: "Atelier" }, custom: "custom" },
  settings: {
    title: "Settings", lead: "Switches and details of the house.",
    shop: "Shop", shopToggle: "Shop live across the site", shopHelp: "Off: the Shop and Drops menus, bag, buy buttons and checkout disappear. Pieces stay in the database.",
    announcement: "Announcement bar", announcementEnabled: "Show the bar at the top of the site",
    shipping: "Shipping (PLN)", shippingPl: "Poland", shippingEu: "European Union", freeOver: "Free shipping over",
    prices: "Reading prices",
    payment: "Payment details", iban: "IBAN", holder: "Account holder", blik: "BLIK phone", paymentNote: "Note for clients",
    methods: "Payment methods shown in the footer", methodsHelp: "One per line.",
    contact: "Contact and socials", phone: "Phone", address: "Address",
    fx: "Euro exchange rate", fxRefresh: "Update now", fxAuto: "Automatic (NBP)", fxManual: "Manual", fxRate: "1 EUR in PLN", fxHelp: "Base prices are in złoty. In automatic mode the official National Bank of Poland rate updates every 6 hours; each order stores the rate it used.",
  },
};

const pl: Dict = {
  brand: "Studio",
  backToSite: "Wróć do strony",
  nav: { overview: "Podsumowanie", categories: "Kategorie", content: "Teksty", media: "Obrazy", oracle: "Wyrocznia", pages: "Strony", products: "Rzeczy", orders: "Zamówienia", readings: "Odczyty", users: "Użytkownicy", journal: "Journal", newsletter: "Newsletter", settings: "Ustawienia" },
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
    eurAuto: "Automatycznie", eurManual: "Ręcznie", eurHelp: "Automatycznie euro liczy się po kursie NBP. Ręcznie obowiązuje wpisana cena, także przy kasie.", makerPh: "Np. nieznana pracownia", sDetails: "Szczegóły", sPrice: "Cena i status", sShop: "Widoczność", setCover: "Ustaw jako okładkę", dropHere: "Upuść zdjęcia tutaj lub dotknij, aby wysłać", newCategory: "Zarządzaj kategoriami", other: "Inne…", unsaved: "Niezapisane zmiany", searchPh: "Szukaj po tytule…", all: "Wszystkie",
    title: "Rzeczy", lead: "Katalog rzeczy 1 of 1.", newTitle: "Nowa rzecz", editTitle: "Edytuj rzecz",
    fields: { title: "Tytuł", slug: "Adres (slug)", maker: "Dom mody / pracownia", origin: "Miasto pochodzenia", year: "Rok", era: "Epoka", category: "Kategoria", size: "Rozmiar", price: "Cena PLN", priceEur: "W euro (kurs NBP)", fabric: "Tkanina", color: "Kolor", condition: "Stan", measurements: "Wymiary", venus: "Znaki Wenus (pierwszy główny)", tone: "Ton koloru (zastępczy)", note: "Dlaczego rezonuje", images: "Zdjęcia", status: "Status", isNew: "Nowość", sort: "Kolejność" },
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
  editor: { h2: "Śródtytuł", h3: "Podtytuł", bold: "Pogrubienie", italic: "Kursywa", quote: "Cytat", list: "Lista", numbered: "Lista numerowana", link: "Link", lead: "Akapit otwierający", divider: "Separator", image: "Zdjęcie", wide: "Szerokie zdjęcie", gallery: "Galeria (kilka zdjęć)", uploading: "Wysyłanie…", write: "Pisz", split: "Obok siebie", preview: "Podgląd", words: "słów", minutes: "min czytania", linkPrompt: "Adres linku", captionPrompt: "Podpis (opcjonalnie)" },
  journal: {
    title: "Journal", lead: "Artykuły w trzech językach.", newTitle: "Nowy artykuł", editTitle: "Edytuj artykuł",
    fields: { title: "Tytuł", excerpt: "Zajawka", body: "Treść", slug: "Adres (slug)", category: "Dział", cover: "Okładka", status: "Status", publishedAt: "Data publikacji", author: "Autor" },
    bodyHelp: "Zaznacz tekst i użyj paska. Przeciągnij lub wklej zdjęcia prosto do tekstu: dwa lub więcej z rzędu tworzą galerię.",
    scheduleHelp: "Z przyszłą datą artykuł opublikuje się sam o tej porze.", preview: "Podgląd", write: "Pisz", missing: "brak",
  },
  newsletter: { title: "Newsletter", lead: "Subskrybentki listów od Wenus.", since: "Od", locale: "Język" },
  cats: { title: "Kategorie", lead: "Rodzaje w sklepie: nazwy w trzech językach, kolejność i widoczność.", add: "Nowa kategoria", slug: "Kod", slugHelp: "Małe litery i myślniki, np. kapelusze-meskie. Nie można go później zmienić.", visible: "Widoczna w sklepie", hidden: "Ukryta", pieces: "rzeczy", inUse: "Używana przez rzeczy: ukryj zamiast usuwać.", order: "Kolejność", up: "W górę", down: "W dół" },
  pagesA: { title: "Strony", lead: "Wysyłka, regulamin, prywatność i inne strony tekstowe.", view: "Otwórz", add: "Nowa strona", slug: "Adres" },
  content: { title: "Teksty strony", lead: "Każdy napis strony w trzech językach. Zmiany zastępują oryginał; wyczyść pole, aby do niego wrócić.", search: "Szukaj tekstu lub klucza…", section: "Sekcja", onlyEdited: "Tylko zmienione", edited: "zmieniony", original: "Oryginał", reset: "Przywróć", placeholders: "Nie zmieniaj znaczników w nawiasach klamrowych, np. {n}.", showing: "Pokazano", of: "z", more: "Pokaż więcej" },
  oracle: { title: "Wyrocznia", lead: "Tarot Wenus, liczby i teksty Matrycy: obrazy i znaczenia w trzech językach.", tarot: "Tarot", numbers: "Liczby", matrix: "Teksty Matrycy", matrixHelp: "Tytuły i opisy pozycji Matrycy, numerologii i tarota są w Tekstach strony.", openTexts: "Otwórz teksty", name: "Nazwa klasyczna", cardTitle: "Nazwa domu", style: "Znaczenie dla stylu", shadow: "Cień (czego unikać)", keywords: "Słowa kluczowe (po przecinku)", image: "Obraz karty", essence: "Esencja", numTitle: "Tytuł", edited: "zmieniona", resetAll: "Przywróć oryginał" },
  media: { title: "Obrazy strony", lead: "Zastąp obrazy redakcyjne. Bez wgranego obrazu zostaje oryginał.", replace: "Zastąp", reset: "Oryginał", groups: { home: "Strona główna i strony", portraits: "Portrety Wenus", looks: "Looki według znaku", stills: "Martwe natury według znaku", oracle: "Karty wyroczni znaków", atelier: "Atelier" }, custom: "własny" },
  settings: {
    title: "Ustawienia", lead: "Przełączniki i dane domu.",
    shop: "Sklep", shopToggle: "Sklep aktywny na całej stronie", shopHelp: "Wyłączony: znikają menu Sklep i Dropy, koszyk, przyciski zakupu i kasa. Rzeczy zostają w bazie.",
    announcement: "Pasek ogłoszeń", announcementEnabled: "Pokaż pasek na górze strony",
    shipping: "Dostawa (PLN)", shippingPl: "Polska", shippingEu: "Unia Europejska", freeOver: "Darmowa dostawa od",
    prices: "Ceny odczytów",
    payment: "Dane do płatności", iban: "IBAN", holder: "Odbiorca", blik: "Telefon BLIK", paymentNote: "Notatka dla klientek",
    methods: "Metody płatności w stopce", methodsHelp: "Jedna w linii.",
    contact: "Kontakt i social media", phone: "Telefon", address: "Adres",
    fx: "Kurs euro", fxRefresh: "Aktualizuj teraz", fxAuto: "Automatyczny (NBP)", fxManual: "Ręczny", fxRate: "1 EUR w PLN", fxHelp: "Ceny bazowe są w złotych. W trybie automatycznym oficjalny kurs NBP aktualizuje się co 6 godzin; każde zamówienie zapisuje użyty kurs.",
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
  categories: ["shop_manager", "admin"],
  orders: ["shop_manager", "moderator", "admin"],
  readings: ["astrologer", "moderator", "admin"],
  users: ["moderator", "admin"],
  journal: ["editor", "admin"],
  pages: ["editor", "admin"],
  content: ["editor", "admin"],
  oracle: ["astrologer", "editor", "admin"],
  media: ["editor", "shop_manager", "admin"],
  newsletter: ["moderator", "admin"],
  settings: ["admin"],
};
export const can = (role: string | null | undefined, section: keyof typeof ACCESS) => !!role && (ACCESS[section] as string[]).includes(role);
