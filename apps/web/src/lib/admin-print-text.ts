/** Texts of the tools of a piece in the dashboard: copy, label, sheet (23/12). */
const it = {
  title: "Strumenti del capo", copy: "Duplica", copyHint: "Crea una bozza uguale a questa, da cambiare e pubblicare.", copied: "Bozza creata: ora la stai modificando.", suffix: "copia",
  label: "Stampa l'etichetta", labels: "Etichette con QR", labelHint: "Etichetta da magazzino con codice QR (fogli A4 da 24, 70 × 37 mm).", sheet: "Stampa la scheda", sheetHint: "Un foglio A4 con foto, misure e prezzo.",
  blocked: "Il browser ha bloccato la finestra di stampa: consentila per questo sito e riprova.", unsaved: "Salva prima le modifiche: vale quello che è già salvato.",
  maker: "Casa di moda", origin: "Provenienza", year: "Epoca", size: "Taglia", measures: "Misure", fabric: "Tessuto", colour: "Colore", condition: "Stato", venus: "Venere",
};
export type PrintText = typeof it;
const en: PrintText = {
  title: "Tools of the piece", copy: "Duplicate", copyHint: "Makes a draft just like this one, to change and publish.", copied: "Draft created: you are now editing it.", suffix: "copy",
  label: "Print the label", labels: "Labels with QR", labelHint: "Stockroom label with a QR code (A4 sheets of 24, 70 × 37 mm).", sheet: "Print the sheet", sheetHint: "One A4 page with photos, measurements and price.",
  blocked: "The browser blocked the print window: allow it for this site and try again.", unsaved: "Save the changes first: only what is already saved counts.",
  maker: "Fashion house", origin: "Origin", year: "Period", size: "Size", measures: "Measurements", fabric: "Fabric", colour: "Colour", condition: "Condition", venus: "Venus",
};
const pl: PrintText = {
  title: "Narzędzia rzeczy", copy: "Powiel", copyHint: "Tworzy taki sam szkic, do zmiany i publikacji.", copied: "Szkic gotowy: właśnie go edytujesz.", suffix: "kopia",
  label: "Drukuj etykietę", labels: "Etykiety z QR", labelHint: "Etykieta magazynowa z kodem QR (arkusze A4 po 24, 70 × 37 mm).", sheet: "Drukuj kartę", sheetHint: "Jedna strona A4 ze zdjęciami, wymiarami i ceną.",
  blocked: "Przeglądarka zablokowała okno druku: zezwól na nie dla tej strony i spróbuj ponownie.", unsaved: "Najpierw zapisz zmiany: liczy się to, co już zapisane.",
  maker: "Dom mody", origin: "Pochodzenie", year: "Okres", size: "Rozmiar", measures: "Wymiary", fabric: "Tkanina", colour: "Kolor", condition: "Stan", venus: "Wenus",
};
export type AdminLang = "pl" | "en" | "it";
export const PRINT_TEXT: Record<AdminLang, PrintText> = { it, en, pl };
export const adminLang = (l: string): AdminLang => (l === "pl" || l === "it" ? l : "en");
