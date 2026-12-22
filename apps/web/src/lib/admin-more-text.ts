/** Texts of the dashboard tools of 22/12 evening: reminders of the team, check of the contents, safety copy. */
const it = {
  rem: { title: "Promemoria del team", lead: "Le cose da non dimenticare, con la data.", body: "Che cosa ricordare", ph: "es. Richiamare Anna per la prova dell'abito", due: "Quando", add: "Aggiungi", none: "Nessun promemoria aperto.", done: "Fatto", late: "in ritardo", today: "oggi", open: "Apri la scheda", fail: "Non è stato possibile salvare. Riprova.", last: "Appena chiuso", undo: "Riapri" },
  tab: "Contenuti",
  lead: "Testi, foto e lingue che mancano. Sistemarli aiuta chi visita e aiuta Google.",
  all: "Tutto completo: non manca niente.", some: "{n} cose da completare.", edit: "Correggi",
  group: { product: "Capi in vendita", article: "Articoli pubblicati", page: "Pagine del sito" },
  miss: { pic: "senza foto", onePic: "una foto sola", desc: "descrizione troppo corta", size: "senza misure", fabric: "senza tessuto", venus: "senza segni di Venere", cover: "senza copertina", lang: "manca la traduzione in {l}", excerpt: "riassunto mancante in {l}", long: "titolo troppo lungo per Google in {l}", slug: "indirizzo troppo lungo" },
  lang: { pl: "polacco", en: "inglese", it: "italiano" },
  copy: { title: "Copia di sicurezza", text: "Scarica in un file solo testi, impostazioni, pagine, articoli, capi, mazzi e categorie. Non contiene password, chiavi o dati dei clienti: puoi tenerlo dove vuoi. Una volta al mese basta.", go: "Scarica la copia di oggi", how: "Se un giorno serve rimettere qualcosa com'era, il primo posto è il «Registro delle modifiche». Questo file è la riserva per i casi gravi." },
};
export type MoreText = typeof it;
const en: MoreText = {
  rem: { title: "Reminders of the team", lead: "What not to forget, with its date.", body: "What to remember", ph: "e.g. Call Anna back for the dress fitting", due: "When", add: "Add", none: "No open reminders.", done: "Done", late: "late", today: "today", open: "Open the card", fail: "It could not be saved. Try again.", last: "Just closed", undo: "Open again" },
  tab: "Contents",
  lead: "Texts, photos and languages that are missing. Completing them helps visitors and helps Google.",
  all: "All complete: nothing is missing.", some: "{n} things to complete.", edit: "Fix",
  group: { product: "Pieces on sale", article: "Published articles", page: "Pages of the site" },
  miss: { pic: "no photo", onePic: "only one photo", desc: "description too short", size: "no measurements", fabric: "no fabric", venus: "no Venus signs", cover: "no cover", lang: "no {l} translation", excerpt: "no summary in {l}", long: "title too long for Google in {l}", slug: "address too long" },
  lang: { pl: "Polish", en: "English", it: "Italian" },
  copy: { title: "Safety copy", text: "Download texts, settings, pages, articles, pieces, decks and categories in one file. It holds no passwords, keys or customers' data: keep it wherever you like. Once a month is enough.", go: "Download today's copy", how: "If one day something has to be put back, start from the «Change log». This file is the reserve for serious cases." },
};
const pl: MoreText = {
  rem: { title: "Przypomnienia zespołu", lead: "O czym nie zapomnieć, z datą.", body: "O czym pamiętać", ph: "np. Oddzwonić do Anny w sprawie przymiarki", due: "Kiedy", add: "Dodaj", none: "Brak otwartych przypomnień.", done: "Gotowe", late: "po terminie", today: "dziś", open: "Otwórz kartę", fail: "Nie udało się zapisać. Spróbuj ponownie.", last: "Właśnie zamknięte", undo: "Otwórz ponownie" },
  tab: "Treści",
  lead: "Brakujące teksty, zdjęcia i języki. Uzupełnienie pomaga odwiedzającym i pomaga w Google.",
  all: "Wszystko kompletne: niczego nie brakuje.", some: "Do uzupełnienia: {n}.", edit: "Popraw",
  group: { product: "Rzeczy w sprzedaży", article: "Opublikowane artykuły", page: "Strony serwisu" },
  miss: { pic: "bez zdjęcia", onePic: "tylko jedno zdjęcie", desc: "za krótki opis", size: "bez wymiarów", fabric: "bez tkaniny", venus: "bez znaków Wenus", cover: "bez okładki", lang: "brak tłumaczenia: {l}", excerpt: "brak streszczenia: {l}", long: "tytuł za długi dla Google: {l}", slug: "za długi adres" },
  lang: { pl: "polski", en: "angielski", it: "włoski" },
  copy: { title: "Kopia zapasowa", text: "Pobierz w jednym pliku teksty, ustawienia, strony, artykuły, rzeczy, talie i kategorie. Nie zawiera haseł, kluczy ani danych klientów: możesz go trzymać, gdzie chcesz. Raz w miesiącu wystarczy.", go: "Pobierz dzisiejszą kopię", how: "Gdyby trzeba było coś przywrócić, zacznij od «Rejestru zmian». Ten plik to rezerwa na poważne przypadki." },
};
export const MORE_TEXT: Record<string, MoreText> = { it, en, pl };
