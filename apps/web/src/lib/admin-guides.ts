import type { IconName } from "@/components/icons/Icon";

type T = { pl: string; en: string; it: string };
export type Guide = { slug: string; icon: IconName; href?: string; title: T; intro: T; steps: { pl: string[]; en: string[]; it: string[] }; tips?: T };

/** How-to guides for every part of the Studio, in the three languages. Edit here to change them. */
export const GUIDES: Guide[] = [
  {
    slug: "start",
    icon: "star",
    href: "/admin",
    title: { pl: "Pierwsze kroki", en: "Getting started", it: "Primi passi" },
    intro: { pl: "Studio to zaplecze strony: wszystko, co widzą klientki, zmienisz tutaj.", en: "The Studio is the back room of the site: everything customers see is changed here.", it: "Lo Studio è il retro del sito: tutto ciò che vedono le clienti si cambia da qui." },
    steps: {
      pl: ["Język panelu zmienisz na dole menu (pl / en / it); zapisuje się w twoim profilu.", "Podsumowanie pokazuje sprzedaż, zamówienia i odczyty do zrobienia.", "Każda zmiana zapisana w Studio pojawia się na stronie w kilka sekund.", "Zmiany w kodzie (nowe funkcje) publikuje się automatycznie w ok. 10 minut."],
      en: ["Change the dashboard language at the bottom of the menu (pl / en / it); it is saved in your profile.", "Overview shows sales, orders and readings waiting for you.", "Every change saved in the Studio reaches the site within seconds.", "Code changes (new features) go live automatically in about 10 minutes."],
      it: ["Cambi la lingua del pannello in fondo al menu (pl / en / it); resta salvata nel tuo profilo.", "La Panoramica mostra vendite, ordini e letture da fare.", "Ogni modifica salvata nello Studio arriva sul sito in pochi secondi.", "Le modifiche al codice (nuove funzioni) vanno online da sole in circa 10 minuti."],
    },
  },
  {
    slug: "control",
    icon: "shield",
    href: "/admin/control",
    title: { pl: "Kontrola: przed otwarciem i w razie kłopotów", en: "Control: before opening and when something goes wrong", it: "Controllo: prima di aprire e quando qualcosa non va" },
    intro: { pl: "Lista braków, klientka na niby, kopie, sprzątanie prób, wyłącznik awaryjny i limit AI.", en: "The list of what is missing, the pretend client, copies, the cleaning of the trials, the emergency switch and the AI ceiling.", it: "La lista di quello che manca, la cliente finta, le copie, la pulizia delle prove, l'interruttore d'emergenza e il tetto dell'IA." },
    steps: {
      pl: ["Gotowe do otwarcia: idź od góry i naciskaj „Popraw”. To, czego strona nie umie sprawdzić sama (kurier, Stripe), zaznaczasz ręcznie.", "Klientka na niby: puść ją po każdej większej zmianie. Czerwony krok mówi, co przestało działać.", "Punkty przywracania: zrób punkt przed dużą zmianą. Aby wrócić, otwórz „Co się zmieniło”, zaznacz części i potwierdź.", "Sprzątanie prób: najpierw zapisz archiwum, potem przez godzinę możesz usuwać.", "Wyłącznik awaryjny: zamknij tylko to, co się psuje. Na górze panelu zostaje czerwony pasek, żeby nie zapomnieć otworzyć.", "Limit AI: ustaw najpierw „Wszystko razem”, potem pojedyncze funkcje. Przy 80% pojawia się żółty pasek."],
      en: ["Ready to open: go from the top and press «Put it right». What the site cannot check by itself (courier, Stripe) you tick by hand.", "The pretend client: send her after every bigger change. A red step says what stopped working.", "Restore points: make a point before a big change. To go back, open «What changed», tick the parts and confirm.", "Clean up the trials: save the archive first, then you have an hour to remove.", "Emergency switch: close only what is going wrong. A red line stays on top of the dashboard, so nobody forgets to open again.", "AI ceiling: set «Everything together» first, then the single functions. At 80% a yellow line appears."],
      it: ["Pronti per aprire: parti dall'alto e premi «Sistema». Quello che il sito non può controllare da solo (corriere, Stripe) lo spunti tu.", "La cliente finta: falla partire dopo ogni modifica importante. Un passo rosso dice che cosa ha smesso di funzionare.", "Punti di ripristino: fai un punto prima di una modifica grande. Per tornare indietro apri «Che cosa è cambiato», spunta le parti e conferma.", "Pulisci le prove: prima salva l'archivio, poi hai un'ora per togliere.", "Interruttore d'emergenza: chiudi solo quello che non va. In cima al pannello resta una riga rossa, così non ci si dimentica di riaprire.", "Tetto dell'IA: imposta prima «Tutto insieme», poi le singole funzioni. All'80% compare una riga gialla."],
    },
  },
  {
    slug: "correct-here",
    icon: "edit",
    href: "/admin/content?tab=read",
    title: { pl: "Popraw na stronie i zmień wiele naraz", en: "Correct on the page, and many things at once", it: "Correggere dalla pagina, e molte cose insieme" },
    intro: { pl: "Najkrótsza droga, gdy widzisz coś do poprawienia.", en: "The shortest way when you see something to correct.", it: "La strada più corta quando vedi qualcosa da correggere." },
    steps: {
      pl: ["Otwórz stronę jako administratorka, naciśnij swoje konto na górze i wybierz „Popraw tę stronę”.", "Dotknij zdania: otwiera się w trzech językach. Zapisz, a strona odświeży się sama.", "Dotknij obrazu, aby go zmienić, albo naciśnij „Części strony”, aby coś wyłączyć wszędzie lub tylko tutaj.", "„Przeglądaj” pozwala znowu chodzić po stronie; „Zakończ” zamyka narzędzia.", "Ta sama zmiana w wielu miejscach: Admin › Wiele naraz. Zaznacz, zobacz przed i po, zapisz.", "Wszystko, co zapisałaś, jest w Admin › Dziś › Zmiany, z przyciskiem „cofnij”."],
      en: ["Open the site as an administrator, press your account at the top and choose «Correct this page».", "Touch a sentence: it opens in the three languages. Save, and the page makes itself fresh.", "Touch a picture to change it, or press «Parts of the page» to switch something off everywhere or only here.", "«Browse» lets you walk the site again; «Finish» closes the tools.", "The same change in many places: Admin › Many at once. Tick, see before and after, save.", "All you saved is in Admin › Today › Changes, with an «undo» button."],
      it: ["Apri il sito come amministratrice, premi il tuo account in alto e scegli «Correggi questa pagina».", "Tocca una frase: si apre nelle tre lingue. Salva, e la pagina si aggiorna da sola.", "Tocca un'immagine per cambiarla, oppure premi «Pezzi della pagina» per spegnere qualcosa ovunque o solo lì.", "«Naviga» ti lascia girare di nuovo per il sito; «Esci» chiude gli strumenti.", "La stessa modifica in tanti posti: Admin › Molti insieme. Spunta, guarda prima e dopo, salva.", "Tutto quello che hai salvato è in Admin › Oggi › Modifiche, con il pulsante «annulla»."],
    },
    tips: { pl: "Gdy pracujesz na szkicu, poprawki na stronie też trafiają do szkicu.", en: "While you work on a draft, corrections on the page go into the draft too.", it: "Mentre lavori su una bozza, anche le correzioni dalla pagina finiscono nella bozza." },
  },
  {
    slug: "pieces",
    icon: "shop",
    href: "/admin/products",
    title: { pl: "Rzeczy i zdjęcia", en: "Pieces and photos", it: "Capi e foto" },
    intro: { pl: "Każda rzecz to egzemplarz 1 z 1: zdjęcia, opis, cena, znaki Wenus.", en: "Every piece is a 1 of 1: photos, details, price, Venus signs.", it: "Ogni capo è un pezzo unico: foto, dettagli, prezzo, segni di Venere." },
    steps: {
      pl: ["Rzeczy › Nowa: dodaj zdjęcia (przeciągnij, wklej lub „Z biblioteki”). Pierwsze zdjęcie to okładka; kolejność zmienisz przeciągając.", "Lupa na zdjęciu otwiera je w pełnym rozmiarze z powiększeniem.", "Wybierz znaki Wenus: pierwszy jest główny i decyduje o „Dla Wenus w…”.", "Cena w PLN; EUR liczy się z kursu NBP albo wpisz ją ręcznie.", "Status: Szkic (niewidoczna), Dostępna, Zarezerwowana, Sprzedana.", "Wyprzedaż: w karcie „Wyprzedaż” wybierz −10…−50% lub wpisz cenę, opcjonalnie datę końca. Sklep pokaże plakietkę, przekreśloną cenę i odliczanie."],
      en: ["Pieces › New: add photos (drag, paste or “From library”). The first photo is the cover; drag to reorder.", "The magnifier on a photo opens it full size with zoom.", "Choose the Venus signs: the first one is the main one and drives “For Venus in…”.", "Price in PLN; EUR follows the NBP rate or type it by hand.", "Status: Draft (hidden), Available, Reserved, Sold.", "Sale: in the “Sale” card pick −10…−50% or type a price, optionally an end date. The shop shows a tag, the old price struck through and a countdown."],
      it: ["Capi › Nuovo: aggiungi le foto (trascina, incolla o “Dalla libreria”). La prima è la copertina; trascina per riordinare.", "La lente su una foto la apre a tutto schermo con lo zoom.", "Scegli i segni di Venere: il primo è il principale e decide “Per Venere in…”.", "Prezzo in PLN; l'euro segue il cambio NBP oppure lo scrivi a mano.", "Stato: Bozza (nascosto), Disponibile, Riservato, Venduto.", "Saldo: nella scheda “Saldo” scegli −10…−50% o scrivi il prezzo, con data di fine facoltativa. Lo shop mostra etichetta, prezzo barrato e conto alla rovescia."],
    },
  },
  {
    slug: "orders",
    icon: "orders",
    href: "/admin/orders",
    title: { pl: "Zamówienia i płatności", en: "Orders and payments", it: "Ordini e pagamenti" },
    intro: { pl: "Zamówienie rezerwuje rzecz; ty potwierdzasz płatność.", en: "An order reserves the piece; you confirm the payment.", it: "L'ordine riserva il capo; tu confermi il pagamento." },
    steps: {
      pl: ["Nowe zamówienie ma status „Oczekuje”, a rzecz jest „Zarezerwowana”.", "Gdy przelew/BLIK dotrze, ustaw „Opłacone”: rzecz staje się „Sprzedana”, a polecająca dostaje kod nagrody.", "Przy wysyłce ustaw „Wysłane” i wpisz numer przesyłki.", "„Anulowane” lub „Zwrot” przywraca rzecz do sprzedaży i zwalnia użyty kod rabatowy.", "Dane do przelewu i BLIK ustawisz w Ustawieniach."],
      en: ["A new order is “Pending” and the piece becomes “Reserved”.", "When the transfer/BLIK arrives set “Paid”: the piece becomes “Sold” and the referrer gets a reward code.", "When you ship, set “Shipped” and add the tracking number.", "“Cancelled” or “Refunded” puts the piece back on sale and frees the discount code used.", "Bank transfer and BLIK details are in Settings."],
      it: ["Un nuovo ordine è “In attesa” e il capo diventa “Riservato”.", "Quando arriva il bonifico/BLIK imposta “Pagato”: il capo diventa “Venduto” e chi ha invitato riceve un codice premio.", "Alla spedizione imposta “Spedito” e il numero di tracciamento.", "“Annullato” o “Rimborsato” rimette il capo in vendita e libera il codice sconto usato.", "I dati per bonifico e BLIK sono in Impostazioni."],
    },
  },
  {
    slug: "discounts",
    icon: "gift",
    href: "/admin/discounts",
    title: { pl: "Rabaty i polecenia", en: "Discounts and referrals", it: "Sconti e inviti" },
    intro: { pl: "Kody rabatowe, kody poleceń klientek i nagrody.", en: "Discount codes, customers' referral codes and rewards.", it: "Codici sconto, codici invito delle clienti e premi." },
    steps: {
      pl: ["Nowy kod: nazwa (np. VENUS-20), rodzaj (procent, kwota, darmowa wysyłka), wartość.", "Opcjonalnie: minimalny koszyk, daty, limit użyć, „tylko pierwsze zamówienie”.", "Klientka wpisuje kod w kasie; rabat liczy baza danych, nie da się go obejść.", "Program poleceń: każda zalogowana osoba ma swój kod i link w koncie. Ustaw procent dla znajomej i nagrodę.", "Link polecający (…/?ref=KOD) zapamiętuje kod i wpisuje go sam w kasie."],
      en: ["New code: name (e.g. VENUS-20), type (percent, amount, free shipping), value.", "Optional: minimum bag, dates, use limit, “first order only”.", "Customers type the code at checkout; the database computes the discount, it can't be bypassed.", "Referral programme: every signed-in person has a code and a link in their account. Set the friend's percent and the reward.", "The referral link (…/?ref=CODE) remembers the code and fills it in at checkout."],
      it: ["Nuovo codice: nome (es. VENUS-20), tipo (percentuale, importo, spedizione gratuita), valore.", "Facoltativi: carrello minimo, date, limite di utilizzi, “solo primo ordine”.", "La cliente scrive il codice alla cassa; lo sconto lo calcola il database, non si può aggirare.", "Programma inviti: ogni persona registrata ha codice e link nell'account. Imposta la percentuale per l'amica e il premio.", "Il link invito (…/?ref=CODICE) ricorda il codice e lo inserisce da solo alla cassa."],
    },
  },
  {
    slug: "sections",
    icon: "eye",
    href: "/admin/sections",
    title: { pl: "Sekcje, strona główna i konserwacja", en: "Sections, home page and maintenance", it: "Sezioni, home e manutenzione" },
    intro: { pl: "Włączasz i wyłączasz części strony bez programisty.", en: "Switch parts of the site on and off without a developer.", it: "Accendi e spegni le parti del sito senza programmatore." },
    steps: {
      pl: ["Wyłączona sekcja znika z menu i stopki, a jej adres pokazuje 404.", "Bloki strony głównej: zmień kolejność strzałkami, ukryj przełącznikiem, potem „Zapisz kolejność”.", "Znaki zodiaku: ikony liniowe albo złote emblematy w dużych miejscach.", "Nawigacja na telefonie: dolny pasek jak w aplikacji, samo menu lub wybór klientki.", "Tryb konserwacji: odwiedzający widzą „Wracamy wkrótce”, ty i zespół widzicie stronę ze złotym paskiem."],
      en: ["A section that is off disappears from menus and footer, and its address shows 404.", "Home blocks: reorder with the arrows, hide with the switch, then “Save order”.", "Zodiac signs: line icons or gilded emblems in large places.", "Phone navigation: app-like bottom bar, menu only or the customer's choice.", "Maintenance mode: visitors see “Back soon”, you and the team see the site under a gold strip."],
      it: ["Una sezione spenta sparisce da menu e footer e il suo indirizzo mostra 404.", "Blocchi della home: riordina con le frecce, nascondi con l'interruttore, poi “Salva l'ordine”.", "Segni zodiacali: icone lineari o emblemi dorati nei punti grandi.", "Navigazione da telefono: barra in basso come un'app, solo menu o scelta della cliente.", "Manutenzione: chi visita vede “Torniamo presto”, tu e il team vedete il sito con la striscia dorata."],
    },
  },
  {
    slug: "site",
    icon: "globe",
    href: "/admin/site",
    title: { pl: "Menu, teksty i obrazy", en: "Menus, texts and images", it: "Menu, testi e immagini" },
    intro: { pl: "Każdy napis i obraz strony można zmienić.", en: "Every line and image of the site can be changed.", it: "Ogni scritta e immagine del sito si può cambiare." },
    steps: {
      pl: ["Edytor strony: menu, stopka, metody płatności i wideo hero, z podglądem na żywo.", "Teksty: szukaj po słowie; zmiana zastępuje oryginał, puste pole przywraca go. Zostaw {nawiasy} bez zmian.", "Obrazy: „Zastąp” wgrywa nowy, ikonka siatki wybiera z biblioteki, „Oryginał” przywraca. Lupa powiększa.", "Kategorie: nazwy w trzech językach, kolejność, widoczność."],
      en: ["Site editor: menus, footer, payment marks and hero video, with a live preview.", "Texts: search by word; your edit replaces the original, an empty field brings it back. Keep {braces} unchanged.", "Images: “Replace” uploads, the grid icon picks from the library, “Original” restores. The magnifier zooms.", "Categories: names in three languages, order, visibility."],
      it: ["Editor del sito: menu, footer, metodi di pagamento e video hero, con anteprima dal vivo.", "Testi: cerca per parola; la modifica sostituisce l'originale, il campo vuoto lo ripristina. Lascia le {graffe} invariate.", "Immagini: “Sostituisci” carica, l'icona griglia sceglie dalla libreria, “Originale” ripristina. La lente ingrandisce.", "Categorie: nomi in tre lingue, ordine, visibilità."],
    },
  },
  {
    slug: "oracle",
    icon: "tarot",
    href: "/admin/oracle",
    title: { pl: "Wyrocznia i talie tarota", en: "Oracle and tarot decks", it: "Oracolo e mazzi di tarocchi" },
    intro: { pl: "Karty, liczby i talie używane w Matrycy, tarocie i odczytach.", en: "Cards, numbers and decks used in the Matrix, tarot and readings.", it: "Carte, numeri e mazzi usati in Matrice, tarocchi e letture." },
    steps: {
      pl: ["Talie: domyślna widoczna jest na stronie; aktywne można wybrać w każdym odczycie (ile, ustawiasz po prawej). Każda talia ma 78 kart.", "Kliknij kartę, aby zobaczyć ją w pełnym rozmiarze.", "Tarot: obraz i znaczenia każdej karty w trzech językach.", "Liczby: teksty numerologii."],
      en: ["Decks: the default shows on the site; the active ones can be chosen in every reading (choose how many on the right). Every deck has 78 cards.", "Click a card to see it full size.", "Tarot: image and meanings of each card in three languages.", "Numbers: the numerology texts."],
      it: ["Mazzi: il predefinito appare sul sito; quelli attivi si possono scegliere in ogni lettura (quanti, lo decidi a destra). Ogni mazzo ha 78 carte.", "Clicca una carta per vederla a tutto schermo.", "Tarocchi: immagine e significati di ogni carta in tre lingue.", "Numeri: i testi della numerologia."],
    },
  },
  {
    slug: "content",
    icon: "journal",
    href: "/admin/journal",
    title: { pl: "Journal i strony", en: "Journal and pages", it: "Journal e pagine" },
    intro: { pl: "Artykuły magazynu i strony tekstowe (wysyłka, regulamin, prywatność).", en: "Magazine articles and text pages (shipping, terms, privacy).", it: "Articoli del magazine e pagine di testo (spedizioni, termini, privacy)." },
    steps: {
      pl: ["Journal › Nowy: tytuł, okładka, treść w edytorze (śródtytuły, cytaty, galerie).", "Każdy artykuł ma wersje pl / en / it; „Podgląd” pokazuje wynik.", "Strony: tekst w trzech językach, adres /p/nazwa."],
      en: ["Journal › New: title, cover, body in the editor (headings, quotes, galleries).", "Every article has pl / en / it versions; “Preview” shows the result.", "Pages: text in three languages, address /p/name."],
      it: ["Journal › Nuovo: titolo, copertina, testo nell'editor (titoletti, citazioni, gallerie).", "Ogni articolo ha versioni pl / en / it; “Anteprima” mostra il risultato.", "Pagine: testo in tre lingue, indirizzo /p/nome."],
    },
  },
  {
    slug: "users",
    icon: "users",
    href: "/admin/users",
    title: { pl: "Użytkownicy i role", en: "Users and roles", it: "Utenti e ruoli" },
    intro: { pl: "Klientki i zespół: każdy widzi tylko swoje sekcje.", en: "Customers and the team: everyone sees only their sections.", it: "Clienti e team: ognuno vede solo le sue sezioni." },
    steps: {
      pl: ["Role: Venus User (klientka), Moderator, Redaktorka, Shop manager, Astrolożka, Admin.", "Tylko admin zmienia role.", "Eksport CSV pobiera listę do arkusza."],
      en: ["Roles: Venus User (customer), Moderator, Editor, Shop manager, Astrologer, Admin.", "Only an admin changes roles.", "CSV export downloads the list for a spreadsheet."],
      it: ["Ruoli: Venus User (cliente), Moderatore, Redattore, Shop manager, Astrologa, Admin.", "Solo un admin cambia i ruoli.", "Esporta CSV scarica la lista per un foglio di calcolo."],
    },
  },
  {
    slug: "emails",
    icon: "mail",
    href: "/admin/emails",
    title: { pl: "E-maile", en: "E-mails", it: "Email" },
    intro: { pl: "Szablony w stylu House of Venus do Supabase, newslettera i zamówień.", en: "House-style templates for Supabase, newsletter and orders.", it: "Modelli nello stile di House of Venus per Supabase, newsletter e ordini." },
    steps: {
      pl: ["E-maile: wybierz szablon, sprawdź podgląd w każdym języku i na telefonie.", "„Kopiuj HTML” i „Kopiuj temat”, potem wklej we wskazanym miejscu.", "Ustaw nadawcę SMTP (Brevo lub Resend) według instrukcji na stronie E-maile."],
      en: ["E-mails: pick a template, check the preview in each language and on the phone.", "“Copy HTML” and “Copy subject”, then paste where indicated.", "Set the SMTP sender (Brevo or Resend) following the steps on the E-mails page."],
      it: ["Email: scegli un modello, controlla l'anteprima in ogni lingua e sul telefono.", "“Copia HTML” e “Copia oggetto”, poi incolla dove indicato.", "Imposta il mittente SMTP (Brevo o Resend) seguendo i passi nella pagina Email."],
    },
  },
  {
    slug: "app",
    icon: "star",
    title: { pl: "Aplikacja na telefon", en: "Phone app", it: "App sul telefono" },
    intro: { pl: "Strona instaluje się jak aplikacja, bez sklepu z aplikacjami.", en: "The site installs like an app, without an app store.", it: "Il sito si installa come un'app, senza store." },
    steps: {
      pl: ["Android/Chrome: menu strony › „Zainstaluj aplikację”.", "iPhone: Safari › Udostępnij › „Do ekranu początkowego”.", "Przytrzymaj ikonę, aby otworzyć skróty: Sklep, Astrologia, Kalkulator."],
      en: ["Android/Chrome: the site menu › “Install the app”.", "iPhone: Safari › Share › “Add to Home Screen”.", "Long-press the icon for shortcuts: Shop, Astrology, Calculator."],
      it: ["Android/Chrome: menu del sito › “Installa l'app”.", "iPhone: Safari › Condividi › “Aggiungi alla schermata Home”.", "Tieni premuta l'icona per le scorciatoie: Shop, Astrologia, Calcolatore."],
    },
  },
  {
    slug: "draft",
    icon: "edit",
    href: "/admin/drafts",
    title: { pl: "Szkic i publikacja", en: "Draft and publish", it: "Bozza e pubblica" },
    intro: { pl: "Przygotuj kilka zmian na boku, obejrzyj je na prawdziwej stronie i pokaż wszystkim naraz.", en: "Prepare several changes apart, look at them on the real site and show them to everybody at once.", it: "Prepara più modifiche a parte, guardale sul sito vero e mostrale a tutti in una volta." },
    steps: {
      pl: ["Otwórz Admin › Szkic i publikacja i naciśnij «Otwórz szkic». Działa tylko w tej przeglądarce.", "Zmieniaj teksty, obrazy, kolory, menu i układ strony głównej tak jak zwykle. U góry panelu widać, że szkic jest otwarty.", "Naciśnij «Obejrzyj stronę»: tylko Ty widzisz zmiany. Mały przycisk na stronie prowadzi z powrotem do szkicu.", "Na liście porównaj, co jest teraz i co będzie. Pojedynczą zmianę możesz odrzucić.", "«Opublikuj wszystko» pokazuje całość wszystkim i zamyka szkic."],
      en: ["Open Admin › Draft and publish and press «Open the draft». It works only in this browser.", "Change texts, pictures, colours, menus and the layout of the home page as usual. The top of the dashboard says that the draft is open.", "Press «Look at the site»: only you see the changes. A small button on the site leads back to the draft.", "In the list compare what is there now and what will be. You can discard a single change.", "«Publish everything» shows it all to everybody and closes the draft."],
      it: ["Apri Admin › Bozza e pubblica e premi «Apri la bozza». Vale solo in questo browser.", "Cambia testi, immagini, colori, menu e composizione della home come sempre. In alto nel pannello c'è scritto che la bozza è aperta.", "Premi «Guarda il sito»: le modifiche le vedi solo tu. Un piccolo pulsante sul sito riporta alla bozza.", "Nell'elenco confronta com'è adesso e come sarà. Puoi scartare una sola modifica.", "«Pubblica tutto» mostra tutto a tutti e chiude la bozza."],
    },
    tips: { pl: "Ceny, przełączniki, płatności i rzeczy w sklepie nie trafiają do szkicu: zapisują się od razu.", en: "Prices, switches, payments and the pieces of the shop don't go into the draft: they are saved at once.", it: "Prezzi, interruttori, pagamenti e capi del negozio non vanno nella bozza: si salvano subito." },
  },
  {
    slug: "gift-voice",
    icon: "star",
    href: "/admin/readings",
    title: { pl: "Czytanie w prezencie i wiadomość głosowa", en: "A reading as a gift and a voice message", it: "Lettura in regalo e messaggio vocale" },
    intro: { pl: "Czytanie, które trafia prosto na konto, i dwie minuty Twojego głosu do każdego napisanego czytania.", en: "A reading that goes straight into the account, and two minutes of your voice for any written reading.", it: "Una lettura che arriva direttamente nell'account, e due minuti della tua voce per ogni lettura scritta." },
    steps: {
      pl: ["W Admin › Odczyty naciśnij «Podaruj czytanie». Wybierz jedną osobę albo grupę.", "Wybierz rodzaj i napisz tekst. Możesz przygotować go w trzech językach: każda osoba dostanie swój.", "Naciśnij «Podaruj». Osoba dostaje powiadomienie; w grupie e-mail trafia tylko do osób, które poprosiły o Listy.", "Aby dodać głos, otwórz «Napisz odczyt» i naciśnij «Nagraj»: masz dwie minuty. Możesz też wybrać plik z telefonu.", "Odsłuchaj, nagraj jeszcze raz, jeśli trzeba, i naciśnij «Dodaj do czytania»."],
      en: ["In Admin › Readings press «Give a reading». Choose one person or a group.", "Choose the kind and write the text. You can prepare it in three languages: each person gets her own.", "Press «Give». The person receives a notice; with a group the e-mail goes only to who asked for the Letters.", "To add your voice open «Write the reading» and press «Record»: you have two minutes. You can also choose a file from the phone.", "Listen, record again if needed, and press «Add to the reading»."],
      it: ["In Admin › Letture premi «Regala una lettura». Scegli una persona o un gruppo.", "Scegli il tipo e scrivi il testo. Puoi prepararlo in tre lingue: ognuno riceve la sua.", "Premi «Regala». La persona riceve un avviso; con un gruppo l'email va solo a chi ha chiesto le Lettere.", "Per aggiungere la voce apri «Scrivi la lettura» e premi «Registra»: hai due minuti. Puoi anche scegliere un file dal telefono.", "Ascolta, registra di nuovo se serve e premi «Aggiungi alla lettura»."],
    },
    tips: { pl: "Nagranie jest prywatne: słyszy je tylko osoba, dla której jest czytanie, i Wasz zespół.", en: "The recording is private: only the person of the reading and your team can hear it.", it: "La registrazione è privata: la sentono solo la persona della lettura e il tuo staff." },
  },
  {
    slug: "two-versions-ai",
    icon: "eye",
    href: "/admin/ai?tab=deep",
    title: { pl: "Dwie wersje instrukcji i dobre przykłady", en: "Two versions of the instruction and good examples", it: "Due versioni dell'istruzione ed esempi buoni" },
    intro: { pl: "Sprawdź na prawdziwych czytaniach, która instrukcja albo który model pisze lepiej, i pokaż modelom teksty, które Ci się podobają.", en: "Find out on real readings which instruction or model writes better, and show the models the texts you like.", it: "Scopri sulle letture vere quale istruzione o quale modello scrive meglio, e mostra ai modelli i testi che ti piacciono." },
    steps: {
      pl: ["W pogłębionych czytaniach otwórz «Dwie wersje» i włącz próbę.", "W wersji B zmień tylko jedną rzecz: instrukcję albo modele. Inaczej nie wiadomo, co pomogło.", "Czytelniczki dają gwiazdki pod czytaniem. Nie widzą, która to wersja.", "Poczekaj na co najmniej 10 ocen na wersję, potem zachowaj lepszą jednym przyciskiem.", "W «Dobrych przykładach» wklej udany tekst bez imienia i daty urodzenia i zostaw go w użyciu."],
      en: ["In the deep readings open «Two versions» and switch the trial on.", "In version B change only one thing: the instruction or the models. Otherwise you can't tell what helped.", "Readers give stars under the reading. They don't see which version it is.", "Wait for at least 10 votes for each version, then keep the better one with one button.", "In «Good examples» paste a text that came out well, without name or date of birth, and leave it in use."],
      it: ["Nelle letture approfondite apri «Due versioni» e accendi la prova.", "Nella versione B cambia una cosa sola: l'istruzione o i modelli. Altrimenti non sai che cosa ha aiutato.", "Chi legge dà le stelle sotto la lettura. Non vede quale versione è.", "Aspetta almeno 10 voti per versione, poi tieni la migliore con un pulsante.", "In «Esempi buoni» incolla un testo riuscito, senza nome né data di nascita, e lascialo in uso."],
    },
  },
];
