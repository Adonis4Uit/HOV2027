"use client";
import { useLocale } from "next-intl";
import { adminLang } from "@/lib/admin-print-text";
import { useMemo, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { askAi } from "@/lib/ai-client";
import { saveLegalPage } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { uploadMedia } from "@/lib/files/upload";
import { BANNER_TEXT_DEFAULT, BANNER_TEXT_KEYS, CAT_DEFAULT, LEGAL_DEFAULT, NOTICE_AREAS, OPTIONAL_CATS, type BannerTextKey, type CookieCat, type L3, type LegalSettings, type NoticeArea } from "@/lib/legal";
import { LEGAL_SLUGS, type LegalSlug } from "@/lib/legal-docs";
import { downloadPdf, downloadText } from "@/lib/pdf/download";
import { ReturnCard, type ReturnOrder } from "./ReturnCard";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

type Lang = "pl" | "en" | "it";
const LANGS: Lang[] = ["pl", "en", "it"];
export type LegalDocRow = { slug: LegalSlug; title: L3; body: L3; tpl: { title: L3; body: L3 }; updated: string | null };
export type WithdrawalRow = { id: string; kind: string; order_ref: string; name: string; email: string; items: string | null; note: string | null; status: string; admin_note: string | null; created_at: string; locale: string; order_id?: string | null; sent_on?: string | null; tracking?: string | null; arrived_on?: string | null; checked_on?: string | null; state?: string | null; refund?: number | null; refund_currency?: string | null; refunded_on?: string | null; reply?: string | null };
export type ConsentStats = { total: number; all: number; none: number; custom: number; days30: number; byCat: Record<string, number> };

const TABS = ["cookies", "notices", "docs", "pdf", "gen", "withdrawals", "consent", "options"] as const;
type Tab = (typeof TABS)[number];
const TAB_ICON: Record<Tab, Parameters<typeof Icon>[0]["name"]> = { cookies: "eye", notices: "star", docs: "journal", pdf: "upload", gen: "edit", withdrawals: "arrow", consent: "chart", options: "settings" };

/** What each text of the cookie banner is, in plain words. */
const BANNER_NAMES = {
  pl: { kicker: "Mały napis u góry", title: "Tytuł", body: "Tekst", accept: "Przycisk: zgadzam się na wszystko", reject: "Przycisk: tylko niezbędne", settings: "Przycisk: wybieram sam(a)", save: "Przycisk: zapisz wybór", close: "Zamknij", policy: "Link do polityki cookies", privacy: "Link do prywatności", alwaysOn: "«Zawsze włączone»", floating: "Mały przycisk cookies", gpc: "Notatka o sygnale przeglądarki", list: "Tytuł listy cookies", colName: "Kolumna: nazwa", colProvider: "Kolumna: kto", colPurpose: "Kolumna: po co", colDuration: "Kolumna: jak długo", embedTitle: "Treść z zewnątrz: tytuł", embedBody: "Treść z zewnątrz: tekst", embedLoad: "Treść z zewnątrz: pokaż raz", embedAlways: "Treść z zewnątrz: pokazuj zawsze" },
  en: { kicker: "Small line above", title: "Title", body: "Text", accept: "Button: accept everything", reject: "Button: only the necessary", settings: "Button: I choose", save: "Button: save the choice", close: "Close", policy: "Link to the cookie policy", privacy: "Link to privacy", alwaysOn: "«Always on»", floating: "Small cookie button", gpc: "Note about the browser's signal", list: "Title of the cookie list", colName: "Column: name", colProvider: "Column: who", colPurpose: "Column: what for", colDuration: "Column: how long", embedTitle: "Outside content: title", embedBody: "Outside content: text", embedLoad: "Outside content: show once", embedAlways: "Outside content: always show" },
  it: { kicker: "Scritta piccola sopra", title: "Titolo", body: "Testo", accept: "Pulsante: accetto tutto", reject: "Pulsante: solo i necessari", settings: "Pulsante: scelgo io", save: "Pulsante: salva la scelta", close: "Chiudi", policy: "Link alla cookie policy", privacy: "Link alla privacy", alwaysOn: "«Sempre attivi»", floating: "Pulsantino dei cookie", gpc: "Nota sul segnale del browser", list: "Titolo dell'elenco dei cookie", colName: "Colonna: nome", colProvider: "Colonna: chi", colPurpose: "Colonna: a che serve", colDuration: "Colonna: per quanto", embedTitle: "Contenuto esterno: titolo", embedBody: "Contenuto esterno: testo", embedLoad: "Contenuto esterno: mostra una volta", embedAlways: "Contenuto esterno: mostra sempre" },
};
const T = {
  it: {
    tabs: { cookies: "Banner cookie", notices: "Avvisi di prova", docs: "Pagine legali", pdf: "PDF", gen: "Generatore PDF e testi", withdrawals: "Recessi", consent: "Registro consensi", options: "Altre regole" },
    save: "Salva", saved: "Salvato", reset: "Valori originali", lang: "Lingua", on: "Acceso", preview: "Anteprima",
    ck: { on: "Banner dei cookie acceso", onHint: "Spento: il sito usa solo i cookie necessari (statistiche, contenuti esterni e preferenze restano spenti per tutti).", layout: "Forma", layouts: { bar: "Barra", box: "Riquadro", modal: "Finestra al centro" }, side: "Lato del riquadro", sides: { left: "Sinistra", right: "Destra", center: "Centro" }, floating: "Bottone rotondo per riaprire le scelte", floatingHint: "Spento: il bottone sparisce. Le scelte restano sempre riapribili dal link «Impostazioni cookie» nel footer (obbligo UE).", floatSide: "Lato del bottone", months: "Durata della scelta (mesi, max 13)", gpc: "Rispetta il segnale «Global Privacy Control» del browser (= rifiuta)", log: "Registra ogni scelta come prova (anonima)", cats: "Categorie mostrate", version: "Versione", bump: "Chiedi di nuovo a tutti", bumpHint: "Da usare quando aggiungi nuovi cookie o servizi: la versione sale e il banner ricompare a tutti.", texts: "Testi del banner", catTexts: "Nomi e descrizioni delle categorie", rows: "Cookie in più (servizi aggiunti dopo)", addRow: "Aggiungi riga", name: "Nome", provider: "Fornitore", cat: "Categoria", purpose: "A cosa serve", duration: "Durata", open: "Apri il banner sul sito" },
    nt: { lead: "Riquadri ben visibili che dicono ai visitatori che una parte del sito è ancora in prova e non si può comprare davvero.", areas: { shop: "Negozio", readings: "Letture", reports: "Report", app: "HOV APP" }, style: "Stile", styles: { ribbon: "Striscia in alto", card: "Riquadro grande" }, title: "Titolo", text: "Testo" },
    dc: { lead: "Scrivi o correggi ogni documento nelle tre lingue. Una lingua lasciata vuota usa il testo originale aggiornato (dicembre 2026). Le parole tra doppie graffe, come {{company}}, si riempiono da sole con i dati di Impostazioni › Contatti.", missing: "Mancano i dati dell'azienda in Impostazioni › Contatti:", fields: { company: "ragione sociale", nip: "NIP", address: "indirizzo completo", email: "e-mail" }, fromTpl: "testo originale", custom: "personalizzato", useTpl: "Riparti dall'originale", copyTpl: "Copia l'originale nel campo", open: "Apri la pagina", title: "Titolo", body: "Testo (markdown)", ai: "IA", aiTr: "Traduci dal polacco", aiCheck: "Fai controllare all'IA", aiWait: "L'IA sta lavorando…", aiErr: "L'IA non ha risposto", aiNote: "Rileggi sempre il risultato: l'IA non è un avvocato.", help: "## titolo, ### sottotitolo, - elenco, 1. elenco numerato, **grassetto**, [link](/indirizzo). {{cookie_table}} mette la tabella dei cookie.", lawyer: "Testi preparati sulle regole UE e polacche in vigore a dicembre 2026 (GDPR, Prawo komunikacji elektronicznej, diritto del consumatore, DSA, AI Act, Omnibus). Non sono una consulenza legale: falli rivedere da un professionista prima di vendere." },
    pdf: { lead: "Ogni documento si scarica in PDF nelle tre lingue. Di serie il PDF si crea al momento dal testo attuale, quindi è sempre aggiornato. Puoi anche caricare il tuo PDF, oppure salvare una copia fissa di quelli generati.", gen: "Scarica il generato", view: "Apri", upload: "Carica il tuo PDF", uploaded: "Il tuo PDF", useGen: "Torna al generato", genAll: "Genera e salva tutti i PDF", genAllHint: "Crea i 21 PDF (7 documenti × 3 lingue) e li salva come file nel sito: da quel momento si scaricano quelli, finché non premi «Torna al generato» o li rigeneri.", working: "Sto creando", done: "PDF salvati", clear: "Usa sempre i generati", btns: "Mostra i bottoni PDF nelle pagine" },
    gn: { lead: "Uno strumento unico per creare documenti: scrivi o incolla il testo (anche con l'IA), guarda l'anteprima e scarica PDF, Markdown o testo. Lo stesso motore crea i PDF delle pagine legali e servirà per report, letture e download personalizzati.", title: "Titolo", kicker: "Sopratitolo", subtitle: "Sottotitolo", body: "Testo (markdown)", theme: "Carta", themes: { paper: "Avorio", ink: "Notte" }, pdf: "Scarica PDF", openPdf: "Apri il PDF", md: "Markdown", txt: "Testo", aiPrompt: "Chiedi all'IA di scrivere…", aiGo: "Scrivi con l'IA", aiPh: "es. una guida di 1 pagina su come lavare la seta vintage", fromDoc: "Parti da una pagina legale", sample: "Esempio" },
    wd: { lead: "Le dichiarazioni di recesso arrivate dal modulo del sito (bottone «Odstąp od umowy tutaj»). Il cliente riceve subito la conferma per e-mail; rimborsa entro 14 giorni.", none: "Nessun recesso per ora.", status: { new: "Nuovo", accepted: "Accettato", done: "Rimborsato", rejected: "Respinto" }, note: "Nota interna", items: "Cosa", ref: "Ordine / report", form: "Modulo di recesso sul sito acceso", footer: "Mostra «Recesso» nel piè di pagina" },
    cs: { lead: "La prova dei consensi (art. 7 GDPR): ogni scelta con codice anonimo, versione, categorie e data. Niente indirizzi IP né nomi.", total: "Scelte registrate", all: "Accetta tutto", none: "Rifiuta tutto", custom: "Scelte su misura", days: "ultimi 30 giorni", cat: "Hanno detto sì a" },
    op: { ai: "Etichetta «Scritto con l'intelligenza artificiale» sui report e sulle risposte dell'IA (AI Act, art. 50)", omnibus: "Prezzo più basso degli ultimi 30 giorni sotto i prezzi scontati (Omnibus)", age: "Ricorda l'età minima (16+) prima di letture e report", footer: "Riga delle pagine legali nel piè di pagina" },
  },
  en: {
    tabs: { cookies: "Cookie banner", notices: "Test notices", docs: "Legal pages", pdf: "PDF", gen: "PDF & text generator", withdrawals: "Withdrawals", consent: "Consent log", options: "Other rules" },
    save: "Save", saved: "Saved", reset: "Original values", lang: "Language", on: "On", preview: "Preview",
    ck: { on: "Cookie banner on", onHint: "Off: the site uses only the necessary cookies (statistics, outside content and preferences stay off for everyone).", layout: "Shape", layouts: { bar: "Bar", box: "Box", modal: "Centred window" }, side: "Side of the box", sides: { left: "Left", right: "Right", center: "Centre" }, floating: "Round button to reopen the choices", floatingHint: "Off: the button disappears. The choices can always be reopened from the «Cookie settings» link in the footer (EU rule).", floatSide: "Side of the button", months: "How long a choice lasts (months, max 13)", gpc: "Honour the browser's «Global Privacy Control» signal (= reject)", log: "Keep each choice as proof (anonymous)", cats: "Categories shown", version: "Version", bump: "Ask everyone again", bumpHint: "Use it when you add new cookies or services: the version goes up and the banner shows again to everyone.", texts: "Banner texts", catTexts: "Category names and descriptions", rows: "Extra cookies (services added later)", addRow: "Add row", name: "Name", provider: "Provider", cat: "Category", purpose: "What it does", duration: "Duration", open: "Open the banner on the site" },
    nt: { lead: "Clear notices telling visitors that a part of the site is still a test and nothing can really be bought there.", areas: { shop: "Shop", readings: "Readings", reports: "Reports", app: "HOV APP" }, style: "Style", styles: { ribbon: "Ribbon at the top", card: "Large card" }, title: "Title", text: "Text" },
    dc: { lead: "Write or correct each document in the three languages. A language left empty uses the updated original text (December 2026). Words in double braces, like {{company}}, fill in by themselves from Settings › Contact.", missing: "Company data missing in Settings › Contact:", fields: { company: "company name", nip: "NIP", address: "full address", email: "e-mail" }, fromTpl: "original text", custom: "custom", useTpl: "Start again from the original", copyTpl: "Copy the original into the field", open: "Open the page", title: "Title", body: "Text (markdown)", ai: "AI", aiTr: "Translate from Polish", aiCheck: "Have the AI check it", aiWait: "The AI is working…", aiErr: "The AI did not answer", aiNote: "Always reread the result: the AI is not a lawyer.", help: "## heading, ### subheading, - list, 1. numbered list, **bold**, [link](/address). {{cookie_table}} inserts the cookie table.", lawyer: "Texts prepared on the EU and Polish rules in force in December 2026 (GDPR, Electronic Communications Law, consumer law, DSA, AI Act, Omnibus). They are not legal advice: have a professional review them before selling." },
    pdf: { lead: "Every document downloads as PDF in the three languages. By default the PDF is made on the spot from the current text, so it is always up to date. You can also upload your own PDF, or keep a fixed copy of the generated ones.", gen: "Download generated", view: "Open", upload: "Upload your PDF", uploaded: "Your PDF", useGen: "Back to generated", genAll: "Generate and save all PDFs", genAllHint: "Creates the 21 PDFs (7 documents × 3 languages) and saves them as files on the site: from then on those download, until you press «Back to generated» or make them again.", working: "Making", done: "PDFs saved", clear: "Always use the generated ones", btns: "Show the PDF buttons on the pages" },
    gn: { lead: "One tool to create documents: write or paste the text (also with AI), look at the preview and download PDF, Markdown or text. The same engine makes the legal PDFs and will serve reports, readings and personalised downloads.", title: "Title", kicker: "Kicker", subtitle: "Subtitle", body: "Text (markdown)", theme: "Paper", themes: { paper: "Ivory", ink: "Night" }, pdf: "Download PDF", openPdf: "Open the PDF", md: "Markdown", txt: "Text", aiPrompt: "Ask the AI to write…", aiGo: "Write with AI", aiPh: "e.g. a one-page guide on washing vintage silk", fromDoc: "Start from a legal page", sample: "Example" },
    wd: { lead: "The withdrawal statements sent with the site's form (button «Odstąp od umowy tutaj»). The customer gets an e-mail confirmation at once; refund within 14 days.", none: "No withdrawals so far.", status: { new: "New", accepted: "Accepted", done: "Refunded", rejected: "Rejected" }, note: "Internal note", items: "What", ref: "Order / report", form: "Withdrawal form on the site on", footer: "Show «Withdrawal» in the footer" },
    cs: { lead: "The proof of consent (art. 7 GDPR): each choice with an anonymous code, version, categories and date. No IP addresses, no names.", total: "Choices recorded", all: "Accept all", none: "Reject all", custom: "Custom choices", days: "last 30 days", cat: "Said yes to" },
    op: { ai: "«Written with artificial intelligence» label on reports and AI answers (AI Act, art. 50)", omnibus: "Lowest price of the last 30 days under sale prices (Omnibus)", age: "Remind the minimum age (16+) before readings and reports", footer: "Row of legal pages in the footer" },
  },
  pl: {
    tabs: { cookies: "Baner cookies", notices: "Komunikaty testowe", docs: "Strony prawne", pdf: "PDF", gen: "Generator PDF i tekstów", withdrawals: "Odstąpienia", consent: "Rejestr zgód", options: "Inne zasady" },
    save: "Zapisz", saved: "Zapisano", reset: "Wartości oryginalne", lang: "Język", on: "Włączone", preview: "Podgląd",
    ck: { on: "Baner cookies włączony", onHint: "Wyłączony: strona używa tylko niezbędnych cookies (statystyki, treści zewnętrzne i preferencje są wyłączone dla wszystkich).", layout: "Kształt", layouts: { bar: "Pasek", box: "Okienko", modal: "Okno na środku" }, side: "Strona okienka", sides: { left: "Lewa", right: "Prawa", center: "Środek" }, floating: "Okrągły przycisk do ponownego otwarcia wyborów", floatingHint: "Wyłączony: przycisk znika. Wybory zawsze można otworzyć z linku «Ustawienia cookies» w stopce (wymóg UE).", floatSide: "Strona przycisku", months: "Jak długo ważny jest wybór (miesiące, maks. 13)", gpc: "Szanuj sygnał «Global Privacy Control» przeglądarki (= odrzuć)", log: "Zapisuj każdy wybór jako dowód (anonimowo)", cats: "Pokazywane kategorie", version: "Wersja", bump: "Zapytaj wszystkich ponownie", bumpHint: "Użyj, gdy dodajesz nowe cookies lub usługi: wersja rośnie i baner pojawia się ponownie u wszystkich.", texts: "Teksty banera", catTexts: "Nazwy i opisy kategorii", rows: "Dodatkowe cookies (usługi dodane później)", addRow: "Dodaj wiersz", name: "Nazwa", provider: "Dostawca", cat: "Kategoria", purpose: "Do czego służy", duration: "Czas", open: "Otwórz baner na stronie" },
    nt: { lead: "Wyraźne komunikaty, że część strony jest jeszcze w fazie testów i nic nie można tam naprawdę kupić.", areas: { shop: "Sklep", readings: "Odczyty", reports: "Raporty", app: "HOV APP" }, style: "Styl", styles: { ribbon: "Pasek u góry", card: "Duże okienko" }, title: "Tytuł", text: "Tekst" },
    dc: { lead: "Napisz lub popraw każdy dokument w trzech językach. Pusty język używa zaktualizowanego tekstu oryginalnego (grudzień 2026). Słowa w podwójnych klamrach, np. {{company}}, uzupełniają się same z Ustawienia › Kontakt.", missing: "Brakuje danych firmy w Ustawienia › Kontakt:", fields: { company: "nazwa firmy", nip: "NIP", address: "pełny adres", email: "e-mail" }, fromTpl: "tekst oryginalny", custom: "własny", useTpl: "Zacznij od oryginału", copyTpl: "Skopiuj oryginał do pola", open: "Otwórz stronę", title: "Tytuł", body: "Tekst (markdown)", ai: "AI", aiTr: "Przetłumacz z polskiego", aiCheck: "Niech AI sprawdzi", aiWait: "AI pracuje…", aiErr: "AI nie odpowiedziała", aiNote: "Zawsze przeczytaj wynik: AI nie jest prawnikiem.", help: "## nagłówek, ### podtytuł, - lista, 1. lista numerowana, **pogrubienie**, [link](/adres). {{cookie_table}} wstawia tabelę cookies.", lawyer: "Teksty przygotowane według przepisów UE i polskich obowiązujących w grudniu 2026 (RODO, Prawo komunikacji elektronicznej, prawa konsumenta, DSA, AI Act, Omnibus). To nie jest porada prawna: daj je do sprawdzenia specjaliście przed rozpoczęciem sprzedaży." },
    pdf: { lead: "Każdy dokument można pobrać w PDF w trzech językach. Domyślnie PDF powstaje na bieżąco z aktualnego tekstu, więc zawsze jest aktualny. Możesz też wgrać własny PDF albo zapisać stałą kopię wygenerowanych.", gen: "Pobierz wygenerowany", view: "Otwórz", upload: "Wgraj własny PDF", uploaded: "Twój PDF", useGen: "Wróć do generowanego", genAll: "Wygeneruj i zapisz wszystkie PDF", genAllHint: "Tworzy 21 plików PDF (7 dokumentów × 3 języki) i zapisuje je na stronie: od tej chwili pobiera się te pliki, dopóki nie naciśniesz «Wróć do generowanego» albo nie wygenerujesz ich ponownie.", working: "Tworzę", done: "PDF zapisane", clear: "Zawsze używaj generowanych", btns: "Pokazuj przyciski PDF na stronach" },
    gn: { lead: "Jedno narzędzie do tworzenia dokumentów: napisz lub wklej tekst (także z AI), zobacz podgląd i pobierz PDF, Markdown albo tekst. Ten sam silnik tworzy PDF stron prawnych i posłuży do raportów, odczytów i spersonalizowanych plików.", title: "Tytuł", kicker: "Nadtytuł", subtitle: "Podtytuł", body: "Tekst (markdown)", theme: "Papier", themes: { paper: "Kość słoniowa", ink: "Noc" }, pdf: "Pobierz PDF", openPdf: "Otwórz PDF", md: "Markdown", txt: "Tekst", aiPrompt: "Poproś AI o napisanie…", aiGo: "Napisz z AI", aiPh: "np. jednostronicowy poradnik prania vintage jedwabiu", fromDoc: "Zacznij od strony prawnej", sample: "Przykład" },
    wd: { lead: "Oświadczenia o odstąpieniu wysłane formularzem na stronie (przycisk «Odstąp od umowy tutaj»). Klient od razu dostaje potwierdzenie e-mailem; zwrot w ciągu 14 dni.", none: "Na razie brak odstąpień.", status: { new: "Nowe", accepted: "Przyjęte", done: "Zwrócone", rejected: "Odrzucone" }, note: "Notatka wewnętrzna", items: "Czego dotyczy", ref: "Zamówienie / raport", form: "Formularz odstąpienia na stronie włączony", footer: "Pokazuj «Odstąpienie» w stopce" },
    cs: { lead: "Dowód zgód (art. 7 RODO): każdy wybór z anonimowym kodem, wersją, kategoriami i datą. Bez adresów IP i nazwisk.", total: "Zapisane wybory", all: "Akceptuj wszystkie", none: "Odrzuć wszystkie", custom: "Wybory własne", days: "ostatnie 30 dni", cat: "Zgoda na" },
    op: { ai: "Oznaczenie «Napisane przez sztuczną inteligencję» przy raportach i odpowiedziach AI (AI Act, art. 50)", omnibus: "Najniższa cena z 30 dni pod cenami promocyjnymi (Omnibus)", age: "Przypominaj o minimalnym wieku (16+) przed odczytami i raportami", footer: "Wiersz stron prawnych w stopce" },
  },
};

const CAT_LABEL: Record<CookieCat, string> = { necessary: "necessary", preferences: "preferences", analytics: "analytics", external: "external", marketing: "marketing" };
const emptyL3 = (): L3 => ({ pl: "", en: "", it: "" });

function Sw({ on, set, label, hint }: { on: boolean; set: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2 text-sm">
      <span className="min-w-0">{label}{hint && <span className="mt-1 block text-[11px] text-black/50 dark:text-white/50">{hint}</span>}</span>
      <span className="relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center">
        <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="peer sr-only" />
        <span className="absolute inset-0 rounded-full bg-black/15 transition peer-checked:bg-[#C6A15B] dark:bg-white/20" />
        <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
function Seg<K extends string>({ value, set, opts }: { value: K; set: (k: K) => void; opts: Record<K, string> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(Object.keys(opts) as K[]).map((k) => (
        <button key={k} type="button" onClick={() => set(k)} className={cn("min-h-9 rounded-lg border px-3 text-xs", value === k ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 dark:border-white/15")}>{opts[k]}</button>
      ))}
    </div>
  );
}
function LangTabs({ lang, set }: { lang: Lang; set: (l: Lang) => void }) {
  return <div className="flex gap-1">{LANGS.map((l) => <button key={l} type="button" onClick={() => set(l)} className={cn("min-h-8 rounded-md px-2.5 text-xs", lang === l ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/50 dark:text-white/50")}>{l.toUpperCase()}</button>)}</div>;
}

export function LegalManager({ initial, docs, missing, withdrawals, consent, isAdmin, startTab, orders, address }: { orders: Record<number, ReturnOrder>; address: string; initial: LegalSettings; docs: LegalDocRow[]; missing: string[]; withdrawals: WithdrawalRow[]; consent: ConsentStats; isAdmin: boolean; startTab?: string }) {
  const loc = useLocale();
  const t = T[(loc in T ? loc : "en") as keyof typeof T];
  const [tab, setTab] = useState<Tab>((TABS as readonly string[]).includes(startTab ?? "") ? (startTab as Tab) : isAdmin ? "cookies" : "withdrawals");
  const [cfg, setCfg] = useState<LegalSettings>(initial);
  const [lang, setLang] = useState<Lang>((LANGS.includes(loc as Lang) ? loc : "pl") as Lang);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const save = (next = cfg) => start(async () => {
    const r = await setSetting("legal", next);
    if (r.ok) { toast(t.saved); router.refresh(); } else toast(r.error, "error");
  });
  const ck = cfg.cookies;
  const setCk = (p: Partial<LegalSettings["cookies"]>) => setCfg((c) => ({ ...c, cookies: { ...c.cookies, ...p } }));
  const tabs = TABS.filter((k) => isAdmin || k === "withdrawals" || k === "consent" || k === "notices");

  return (
    <div className="space-y-6">
      <nav className="hov-tabs -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2" aria-label="Legal">
        {tabs.map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cn("flex min-h-10 shrink-0 snap-start items-center gap-2 rounded-full border px-4 text-sm whitespace-nowrap", tab === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/10 text-black/65 dark:border-white/15 dark:text-white/65")}>
            <Icon name={TAB_ICON[k]} className="h-4 w-4" />{t.tabs[k]}
            {k === "withdrawals" && withdrawals.some((w) => w.status === "new") && <span className="rounded-full bg-[#6E2340] px-1.5 text-[10px] text-white">{withdrawals.filter((w) => w.status === "new").length}</span>}
          </button>
        ))}
      </nav>

      {tab === "cookies" && (
        <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
          <Card title={t.tabs.cookies}>
            <div className="divide-y divide-black/5 dark:divide-white/10">
              <Sw on={ck.on} set={(v) => setCk({ on: v })} label={t.ck.on} hint={t.ck.onHint} />
              <div className="space-y-2 py-3"><p className={labelClass}>{t.ck.layout}</p><Seg value={ck.layout} set={(v) => setCk({ layout: v })} opts={t.ck.layouts} /></div>
              {ck.layout === "box" && <div className="space-y-2 py-3"><p className={labelClass}>{t.ck.side}</p><Seg value={ck.side} set={(v) => setCk({ side: v })} opts={t.ck.sides} /></div>}
              <Sw on={ck.floating} set={(v) => setCk({ floating: v })} label={t.ck.floating} />
              <p className="-mt-1 pb-2 text-xs text-black/50 dark:text-white/50">{t.ck.floatingHint}</p>
              {ck.floating && <div className="space-y-2 py-3"><p className={labelClass}>{t.ck.floatSide}</p><Seg value={ck.floatSide} set={(v) => setCk({ floatSide: v })} opts={{ left: t.ck.sides.left, right: t.ck.sides.right }} /></div>}
              <label className="block py-3"><span className={labelClass}>{t.ck.months}: {ck.months}</span><input type="range" min={1} max={13} value={ck.months} onChange={(e) => setCk({ months: Number(e.target.value) })} className="w-full accent-[#C6A15B]" /></label>
              <Sw on={ck.gpc} set={(v) => setCk({ gpc: v })} label={t.ck.gpc} />
              <Sw on={ck.log} set={(v) => setCk({ log: v })} label={t.ck.log} />
              <div className="py-3"><p className={labelClass}>{t.ck.cats}</p>{OPTIONAL_CATS.map((c) => <Sw key={c} on={ck.cats[c]} set={(v) => setCk({ cats: { ...ck.cats, [c]: v } })} label={(ck.catTexts[c]?.name ?? CAT_DEFAULT[c].name)[lang]} />)}</div>
              <div className="py-3">
                <p className={labelClass}>{t.ck.version}: {ck.version}</p>
                <button type="button" onClick={() => setCk({ version: ck.version + 1 })} className={btnGhost}>{t.ck.bump}</button>
                <p className="mt-2 text-[11px] text-black/50 dark:text-white/50">{t.ck.bumpHint}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{t.save}</button>
              <a href={`/${loc}`} target="_blank" rel="noreferrer" onClick={() => { try { document.cookie = "hov_consent=; Max-Age=0; path=/"; } catch {} }} className={btnGhost}>{t.ck.open}</a>
              <button type="button" onClick={() => setCk({ ...LEGAL_DEFAULT.cookies, version: ck.version })} className={btnGhost}>{t.reset}</button>
            </div>
          </Card>
          <div className="space-y-6">
            <Card title={t.ck.texts} action={<LangTabs lang={lang} set={setLang} />}>
              <div className="grid gap-3 md:grid-cols-2">
                {BANNER_TEXT_KEYS.map((k) => {
                  const v = ck.texts[k]?.[lang] ?? "";
                  const long = k === "body" || k === "embedBody";
                  const set = (x: string) => setCk({ texts: { ...ck.texts, [k]: { ...(ck.texts[k] ?? emptyL3()), [lang]: x } } });
                  return (
                    <label key={k} className={cn("block", long && "md:col-span-2")}>
                      <span className={labelClass}>{(BANNER_NAMES[adminLang(loc)] as Record<string, string>)[k] ?? k}</span>
                      {long ? <textarea rows={3} value={v} placeholder={BANNER_TEXT_DEFAULT[k as BannerTextKey][lang]} onChange={(e) => set(e.target.value)} className={textareaClass} /> : <input value={v} placeholder={BANNER_TEXT_DEFAULT[k as BannerTextKey][lang]} onChange={(e) => set(e.target.value)} className={inputClass} />}
                    </label>
                  );
                })}
              </div>
            </Card>
            <Card title={t.ck.catTexts} action={<LangTabs lang={lang} set={setLang} />}>
              <div className="space-y-4">
                {(Object.keys(CAT_LABEL) as CookieCat[]).map((c) => {
                  const own = ck.catTexts[c] ?? {};
                  const set = (f: "name" | "desc", x: string) => setCk({ catTexts: { ...ck.catTexts, [c]: { ...own, [f]: { ...(own[f] ?? emptyL3()), [lang]: x } } } });
                  return (
                    <div key={c} className="grid gap-2 md:grid-cols-[220px_1fr]">
                      <input value={own.name?.[lang] ?? ""} placeholder={CAT_DEFAULT[c].name[lang]} onChange={(e) => set("name", e.target.value)} className={inputClass} />
                      <input value={own.desc?.[lang] ?? ""} placeholder={CAT_DEFAULT[c].desc[lang]} onChange={(e) => set("desc", e.target.value)} className={inputClass} />
                    </div>
                  );
                })}
              </div>
            </Card>
            <Card title={t.ck.rows}>
              <div className="space-y-3">
                {ck.extraRows.map((r, i) => {
                  const upd = (p: Partial<typeof r>) => setCk({ extraRows: ck.extraRows.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                  return (
                    <div key={i} className="grid gap-2 rounded-xl border border-black/10 p-3 md:grid-cols-[1fr_1fr_160px_auto] dark:border-white/15">
                      <input value={r.name} placeholder={t.ck.name} onChange={(e) => upd({ name: e.target.value })} className={inputClass} />
                      <input value={r.provider} placeholder={t.ck.provider} onChange={(e) => upd({ provider: e.target.value })} className={inputClass} />
                      <select value={r.cat} onChange={(e) => upd({ cat: e.target.value as CookieCat })} className={inputClass}>{(Object.keys(CAT_LABEL) as CookieCat[]).map((c) => <option key={c} value={c}>{CAT_DEFAULT[c].name[lang]}</option>)}</select>
                      <button type="button" aria-label="remove" onClick={() => setCk({ extraRows: ck.extraRows.filter((_, j) => j !== i) })} className={btnGhost}><Icon name="trash" className="h-4 w-4" /></button>
                      <input value={r.purpose[lang]} placeholder={`${t.ck.purpose} (${lang})`} onChange={(e) => upd({ purpose: { ...r.purpose, [lang]: e.target.value } })} className={cn(inputClass, "md:col-span-2")} />
                      <input value={r.duration[lang]} placeholder={`${t.ck.duration} (${lang})`} onChange={(e) => upd({ duration: { ...r.duration, [lang]: e.target.value } })} className={cn(inputClass, "md:col-span-2")} />
                    </div>
                  );
                })}
                <button type="button" onClick={() => setCk({ extraRows: [...ck.extraRows, { name: "", provider: "", cat: "external", kind: "cookie", purpose: emptyL3(), duration: emptyL3() }] })} className={btnGhost}>{t.ck.addRow}</button>
              </div>
              <button type="button" disabled={pending} onClick={() => save()} className={cn(btnPrimary, "mt-4")}>{t.save}</button>
            </Card>
          </div>
        </div>
      )}

      {tab === "notices" && (
        <Card title={t.tabs.notices} action={<LangTabs lang={lang} set={setLang} />}>
          <p className="mb-5 text-sm text-black/60 dark:text-white/60">{t.nt.lead}</p>
          <div className="grid gap-4 lg:grid-cols-2">
            {NOTICE_AREAS.map((a: NoticeArea) => {
              const n = cfg.notices[a];
              const upd = (p: Partial<typeof n>) => setCfg((c) => ({ ...c, notices: { ...c.notices, [a]: { ...c.notices[a], ...p } } }));
              return (
                <div key={a} className={cn("rounded-2xl border p-4", n.on ? "border-[#C6A15B]/60" : "border-black/10 opacity-70 dark:border-white/15")}>
                  <Sw on={n.on} set={(v) => upd({ on: v })} label={t.nt.areas[a]} />
                  <div className="mt-2 space-y-3">
                    <Seg value={n.style} set={(v) => upd({ style: v })} opts={t.nt.styles} />
                    <input value={n.title[lang]} onChange={(e) => upd({ title: { ...n.title, [lang]: e.target.value } })} placeholder={t.nt.title} className={inputClass} />
                    <textarea rows={3} value={n.text[lang]} onChange={(e) => upd({ text: { ...n.text, [lang]: e.target.value } })} placeholder={t.nt.text} className={textareaClass} />
                    <div className="rounded-xl bg-[#0C0B0D] p-3 text-[12px] text-[#EDE6DA]"><span className="mr-2 rounded-full border border-[#C9A46A]/60 px-2 py-0.5 text-[9px] tracking-[0.2em] text-[#C9A46A] uppercase">Test</span><strong className="text-[#F3E3BC]">{n.title[lang]}.</strong> <span className="opacity-75">{n.text[lang]}</span></div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex gap-2"><button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{t.save}</button><button type="button" onClick={() => setCfg((c) => ({ ...c, notices: LEGAL_DEFAULT.notices }))} className={btnGhost}>{t.reset}</button></div>
        </Card>
      )}

      {tab === "docs" && <DocsTab t={t} docs={docs} missing={missing} lang={lang} setLang={setLang} />}
      {tab === "pdf" && <PdfTab t={t} cfg={cfg} setCfg={setCfg} save={save} pending={pending} docs={docs} />}
      {tab === "gen" && <GenTab t={t} docs={docs} lang={lang} setLang={setLang} />}
      {tab === "withdrawals" && (
        <Card title={t.tabs.withdrawals}>
          <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.wd.lead}</p>
          {isAdmin && (
            <div className="mb-4 rounded-xl border border-black/10 px-4 dark:border-white/15">
              <Sw on={cfg.withdrawal.on} set={(v) => { const n = { ...cfg, withdrawal: { ...cfg.withdrawal, on: v } }; setCfg(n); save(n); }} label={t.wd.form} />
              <Sw on={cfg.withdrawal.footer} set={(v) => { const n = { ...cfg, withdrawal: { ...cfg.withdrawal, footer: v } }; setCfg(n); save(n); }} label={t.wd.footer} />
            </div>
          )}
          {withdrawals.length ? <ul className="space-y-3">{withdrawals.map((w) => <ReturnCard key={w.id} w={w} order={orders[Number(/\d+/.exec(w.order_ref ?? "")?.[0] ?? 0)] ?? null} address={address} />)}</ul> : <p className="py-8 text-center text-sm text-black/50 dark:text-white/50">{t.wd.none}</p>}
        </Card>
      )}
      {tab === "consent" && (
        <Card title={t.tabs.consent}>
          <p className="mb-5 text-sm text-black/60 dark:text-white/60">{t.cs.lead}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([[t.cs.total, consent.total], [t.cs.all, consent.all], [t.cs.none, consent.none], [t.cs.custom, consent.custom]] as const).map(([l, n]) => (
              <div key={l} className="rounded-2xl border border-black/10 p-4 dark:border-white/15"><p className="text-[11px] tracking-[0.12em] text-black/50 uppercase dark:text-white/50">{l}</p><p className="mt-1 font-display text-3xl">{n}</p></div>
            ))}
          </div>
          <p className="mt-5 text-xs text-black/50 dark:text-white/50">{consent.days30} · {t.cs.days}</p>
          <p className={cn(labelClass, "mt-5")}>{t.cs.cat}</p>
          <div className="space-y-2">
            {OPTIONAL_CATS.map((c) => {
              const n = consent.byCat[c] ?? 0;
              const pc = consent.total ? Math.round((n / consent.total) * 100) : 0;
              return <div key={c} className="grid grid-cols-[140px_1fr_48px] items-center gap-3 text-sm"><span>{CAT_DEFAULT[c].name[lang]}</span><span className="h-2 rounded-full bg-black/5 dark:bg-white/10"><span className="block h-2 rounded-full bg-[#C6A15B]" style={{ width: `${pc}%` }} /></span><span className="text-right text-xs">{pc}%</span></div>;
            })}
          </div>
        </Card>
      )}
      {tab === "options" && (
        <Card title={t.tabs.options}>
          <div className="divide-y divide-black/5 dark:divide-white/10">
            <Sw on={cfg.aiLabel} set={(v) => setCfg({ ...cfg, aiLabel: v })} label={t.op.ai} />
            <Sw on={cfg.omnibus} set={(v) => setCfg({ ...cfg, omnibus: v })} label={t.op.omnibus} />
            <Sw on={cfg.ageNote} set={(v) => setCfg({ ...cfg, ageNote: v })} label={t.op.age} />
            <Sw on={cfg.footerLinks} set={(v) => setCfg({ ...cfg, footerLinks: v })} label={t.op.footer} />
            <Sw on={cfg.pdfButtons} set={(v) => setCfg({ ...cfg, pdfButtons: v })} label={t.pdf.btns} />
          </div>
          {(() => {
            const X = { it: { tone: "Copertina in cima alle pagine legali", toneH: "Come viene sfumata la foto sotto il titolo, per leggere bene.", auto: "Automatica", light: "Chiara", dark: "Scura", pdf: "PDF e stampa", pdfH: "A colori, in bianco e nero (si legge su ogni stampante) o lasciar scegliere al visitatore.", color: "A colori", bw: "Bianco e nero", ask: "Fai scegliere" }, en: { tone: "Cover at the top of the legal pages", toneH: "How the photo under the title is faded, so the text reads well.", auto: "Automatic", light: "Light", dark: "Dark", pdf: "PDF and print", pdfH: "In colour, in black and white (reads on every printer) or let the visitor choose.", color: "Colour", bw: "Black and white", ask: "Let them choose" }, pl: { tone: "Okładka na górze stron prawnych", toneH: "Jak zdjęcie pod tytułem jest wygaszane, aby tekst był czytelny.", auto: "Automatyczna", light: "Jasna", dark: "Ciemna", pdf: "PDF i druk", pdfH: "W kolorze, czarno-biały (czytelny na każdej drukarce) lub do wyboru odwiedzającego.", color: "Kolor", bw: "Czarno-biały", ask: "Do wyboru" } }[(["it", "en", "pl"].includes(loc) ? loc : "en") as "it" | "en" | "pl"];
            const seg = (val: string, opts: [string, string][], set: (v: string) => void) => (
              <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl border border-black/10 p-1 text-xs dark:border-white/15">
                {opts.map(([k, n]) => <button key={k} type="button" onClick={() => set(k)} className={cn("min-h-9 min-w-0 rounded-full px-2 text-center leading-tight", val === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 dark:text-white/60")}>{n}</button>)}
              </div>
            );
            return (
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="min-w-0"><p className="text-sm">{X.tone}</p><p className="text-xs text-black/50 dark:text-white/50">{X.toneH}</p>{seg(cfg.bannerTone, [["auto", X.auto], ["light", X.light], ["dark", X.dark]], (v) => setCfg({ ...cfg, bannerTone: v as LegalSettings["bannerTone"] }))}</div>
                <div className="min-w-0"><p className="text-sm">{X.pdf}</p><p className="text-xs text-black/50 dark:text-white/50">{X.pdfH}</p>{seg(cfg.pdfColor, [["color", X.color], ["bw", X.bw], ["ask", X.ask]], (v) => setCfg({ ...cfg, pdfColor: v as LegalSettings["pdfColor"] }))}</div>
              </div>
            );
          })()}
          <div className="mt-4 flex gap-2"><button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{t.save}</button><button type="button" onClick={() => setCfg({ ...cfg, aiLabel: true, omnibus: true, ageNote: true, footerLinks: true, pdfButtons: true, bannerTone: "auto", pdfColor: "color" })} className={btnGhost}>{t.reset}</button></div>
        </Card>
      )}
    </div>
  );
}

type TT = (typeof T)["en"];

function DocsTab({ t, docs, missing, lang, setLang }: { t: TT; docs: LegalDocRow[]; missing: string[]; lang: Lang; setLang: (l: Lang) => void }) {
  const [slug, setSlug] = useState<LegalSlug>(docs[0]?.slug ?? "terms");
  type Ed = { title: L3; body: L3 };
  const [all, setAll] = useState<Record<string, Ed>>(() => Object.fromEntries(docs.map((d) => [d.slug, { title: { ...d.title }, body: { ...d.body } }])));
  const [pending, start] = useTransition();
  const [ai, setAi] = useState("");
  const toast = useToast();
  const router = useRouter();
  const doc = docs.find((d) => d.slug === slug)!;
  const cur: Ed = all[slug] ?? { title: emptyL3(), body: emptyL3() };
  const set = (f: "title" | "body", v: string) => setAll((a) => { const c: Ed = a[slug] ?? { title: emptyL3(), body: emptyL3() }; return { ...a, [slug]: { ...c, [f]: { ...c[f], [lang]: v } } }; });
  const save = () => start(async () => { const r = await saveLegalPage({ slug, title: cur.title, body: cur.body }); if (r.ok) { toast(t.saved); router.refresh(); } else toast(r.error, "error"); });
  const runAi = async (kind: "tr" | "check") => {
    const src = kind === "tr" ? (cur.body.pl || doc.tpl.body.pl) : (cur.body[lang] || doc.tpl.body[lang]);
    const names = { pl: "Polish", en: "English", it: "Italian" };
    const sys = kind === "tr"
      ? `You translate Polish legal documents of an online shop into ${names[lang]}. Keep the markdown structure, headings, lists, links and every {{placeholder}} exactly. Answer with the translated document only.`
      : `You are a careful EU/Polish e-commerce compliance reviewer (GDPR, Polish Electronic Communications Law 2024, consumer rights incl. the withdrawal button of Directive 2023/2673, DSA, AI Act art. 50, Omnibus). Improve the following ${names[lang]} document: fix errors, missing mandatory information and outdated references, keep its markdown and every {{placeholder}}. Answer with the full improved document only.`;
    setAi(t.dc.aiWait);
    const r = await askAi("write", [{ role: "user", content: src }], lang, undefined, { system: sys, plain: true, place: "text", mode: "pure", maxTokens: 8000 });
    setAi("");
    if (r.ok && r.reply.trim().length > 200) set("body", r.reply.trim().replace(/^```(?:markdown)?\n?|\n?```$/g, ""));
    else toast(t.dc.aiErr, "error");
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-black/60 dark:text-white/60">{t.dc.lead}</p>
      <p className="rounded-xl border border-[#C6A15B]/40 bg-[#C6A15B]/8 p-3 text-[12px] text-black/70 dark:text-white/70">{t.dc.lawyer}</p>
      {missing.length > 0 && <p className="rounded-xl border border-[#6E2340]/40 bg-[#6E2340]/8 p-3 text-sm text-[#6E2340] dark:text-[#E3A9B5]">{t.dc.missing} {missing.map((m) => t.dc.fields[m as keyof TT["dc"]["fields"]] ?? m).join(", ")}</p>}
      <div className="grid gap-6 xl:grid-cols-[260px_1fr]">
        <Card>
          <ul className="space-y-1">
            {docs.map((d) => {
              const custom = LANGS.some((l) => all[d.slug]?.body[l]);
              return (
                <li key={d.slug}><button type="button" onClick={() => setSlug(d.slug)} className={cn("flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm", slug === d.slug ? "bg-[#C6A15B]/12" : "hover:bg-black/[0.03] dark:hover:bg-white/5")}>
                  <span className="min-w-0 truncate">{all[d.slug]?.title[lang] || d.tpl.title[lang]}</span>
                  <span className="shrink-0 text-[10px] text-black/45 dark:text-white/45">{custom ? t.dc.custom : t.dc.fromTpl}</span>
                </button></li>
              );
            })}
          </ul>
        </Card>
        <Card title={cur.title[lang] || doc.tpl.title[lang]} action={<LangTabs lang={lang} set={setLang} />}>
          <label className="block"><span className={labelClass}>{t.dc.title}</span><input value={cur.title[lang]} placeholder={doc.tpl.title[lang]} onChange={(e) => set("title", e.target.value)} className={inputClass} /></label>
          <label className="mt-4 block"><span className={labelClass}>{t.dc.body}</span>
            <textarea rows={22} value={cur.body[lang]} placeholder={doc.tpl.body[lang].slice(0, 1200) + "…"} onChange={(e) => set("body", e.target.value)} className={cn(textareaClass, "font-mono text-[12.5px]")} />
          </label>
          <p className="mt-2 text-[11px] text-black/50 dark:text-white/50">{t.dc.help}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t.save}</button>
            <button type="button" onClick={() => set("body", doc.tpl.body[lang])} className={btnGhost}>{t.dc.copyTpl}</button>
            <button type="button" onClick={() => { set("body", ""); set("title", ""); }} className={btnGhost}>{t.dc.useTpl}</button>
            <a href={`/${lang}/${slug}`} target="_blank" rel="noreferrer" className={btnGhost}><Icon name="external" className="h-4 w-4" />{t.dc.open}</a>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/5 pt-4 dark:border-white/10">
            <span className="text-xs text-black/55 dark:text-white/55">{t.dc.ai}:</span>
            {lang !== "pl" && <button type="button" disabled={!!ai} onClick={() => runAi("tr")} className={btnGhost}>{t.dc.aiTr}</button>}
            <button type="button" disabled={!!ai} onClick={() => runAi("check")} className={btnGhost}>{t.dc.aiCheck}</button>
            {ai && <span className="text-xs text-[#8A6A33]">{ai}</span>}
            <span className="w-full text-[11px] text-black/45 dark:text-white/45">{t.dc.aiNote}</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function PdfTab({ t, cfg, setCfg, save, pending, docs }: { t: TT; cfg: LegalSettings; setCfg: (c: LegalSettings) => void; save: (c?: LegalSettings) => void; pending: boolean; docs: LegalDocRow[] }) {
  const [busy, setBusy] = useState("");
  const toast = useToast();
  const setPdf = (slug: string, l: Lang, url: string | null) => {
    const pdfs = { ...cfg.pdfs, [slug]: { ...(cfg.pdfs[slug] ?? {}) } };
    if (url) pdfs[slug]![l] = url; else delete pdfs[slug]![l];
    const n = { ...cfg, pdfs };
    setCfg(n); save(n);
  };
  const upload = async (slug: string, l: Lang, f: File | undefined) => {
    if (!f) return;
    if (f.type !== "application/pdf") return toast("PDF", "error");
    setBusy(`${slug}-${l}`);
    const r = await uploadMedia(`legal/${slug}-${l}-${Date.now().toString(36)}.pdf`, f);
    setBusy("");
    if (r.ok) setPdf(slug, l, r.url); else toast(r.error, "error");
  };
  const genAll = async () => {
    const pdfs: LegalSettings["pdfs"] = {};
    for (const d of docs) for (const l of LANGS) {
      setBusy(`${t.pdf.working} ${d.slug} · ${l}`);
      try {
        const b = await (await fetch(`/api/legal-pdf/${d.slug}?lang=${l}&gen=1`)).blob();
        const r = await uploadMedia(`legal/${d.slug}-${l}-${Date.now().toString(36)}.pdf`, new File([b], `${d.slug}-${l}.pdf`, { type: "application/pdf" }));
        if (r.ok) (pdfs[d.slug] ??= {})[l] = r.url; else throw new Error(r.error);
      } catch (e) { setBusy(""); return toast(String((e as Error).message ?? e), "error"); }
    }
    setBusy("");
    const n = { ...cfg, pdfs };
    setCfg(n); save(n); toast(t.pdf.done);
  };
  return (
    <Card title={t.tabs.pdf}>
      <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.pdf.lead}</p>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button type="button" disabled={!!busy || pending} onClick={genAll} className={btnPrimary}><Icon name="upload" className="h-4 w-4" />{t.pdf.genAll}</button>
        <button type="button" disabled={!!busy || pending} onClick={() => { const n = { ...cfg, pdfs: {} }; setCfg(n); save(n); }} className={btnGhost}>{t.pdf.clear}</button>
        {busy && <span className="text-xs text-[#8A6A33]">{busy}…</span>}
        <span className="w-full text-[11px] text-black/50 dark:text-white/50">{t.pdf.genAllHint}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <tbody className="divide-y divide-black/5 dark:divide-white/10">
            {docs.map((d) => (
              <tr key={d.slug}>
                <td className="py-3 pr-4 align-top font-medium">{d.tpl.title.pl}<span className="block text-[11px] font-normal text-black/45 dark:text-white/45">/{d.slug}</span></td>
                {LANGS.map((l) => {
                  const own = cfg.pdfs[d.slug]?.[l];
                  return (
                    <td key={l} className="py-3 pr-3 align-top">
                      <p className="mb-1.5 text-[10px] tracking-[0.16em] text-black/45 uppercase dark:text-white/45">{l}{own && <span className="ml-1 text-[#8A6A33]">· {t.pdf.uploaded}</span>}</p>
                      <div className="flex flex-wrap gap-1.5">
                        <a href={`/api/legal-pdf/${d.slug}?lang=${l}&gen=1&dl=1`} className="inline-flex min-h-8 items-center rounded-md border border-black/10 px-2.5 text-xs dark:border-white/15">{t.pdf.gen}</a>
                        <a href={`/api/legal-pdf/${d.slug}?lang=${l}`} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center rounded-md border border-black/10 px-2.5 text-xs dark:border-white/15">{t.pdf.view}</a>
                        <label className="inline-flex min-h-8 cursor-pointer items-center rounded-md border border-black/10 px-2.5 text-xs dark:border-white/15">{busy === `${d.slug}-${l}` ? "…" : t.pdf.upload}<input type="file" accept="application/pdf" className="sr-only" onChange={(e) => upload(d.slug, l, e.target.files?.[0])} /></label>
                        {own && <button type="button" onClick={() => setPdf(d.slug, l, null)} className="inline-flex min-h-8 items-center rounded-md px-2.5 text-xs text-[#6E2340] dark:text-[#E3A9B5]">{t.pdf.useGen}</button>}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function GenTab({ t, docs, lang, setLang }: { t: TT; docs: LegalDocRow[]; lang: Lang; setLang: (l: Lang) => void }) {
  const [title, setTitle] = useState("House of Venus");
  const [kicker, setKicker] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [body, setBody] = useState("");
  const [theme, setTheme] = useState<"paper" | "ink">("paper");
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const file = useMemo(() => (title || "document").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "document", [title]);
  const opts = { title, kicker, subtitle, body, lang, theme, footer: "houseofvenus.pl", author: "House of Venus" };
  const write = async () => {
    if (!ask.trim()) return;
    setBusy(true);
    const r = await askAi("write", [{ role: "user", content: ask }], lang, undefined, { system: `You write documents for House of Venus, a Polish shop of second-hand and vintage clothing with astrology. Write in ${lang === "pl" ? "Polish" : lang === "it" ? "Italian" : "English"}, in markdown (## headings, - lists, **bold**), no code fences. Start with the content, no preamble.`, plain: true, place: "text", mode: "pure", maxTokens: 6000 });
    setBusy(false);
    if (r.ok) { setBody(r.reply.trim().replace(/^```(?:markdown)?\n?|\n?```$/g, "")); if (!kicker) setKicker("House of Venus"); } else toast(t.dc.aiErr, "error");
  };
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <Card title={t.tabs.gen} action={<LangTabs lang={lang} set={setLang} />}>
        <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.gn.lead}</p>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="block"><span className={labelClass}>{t.gn.kicker}</span><input value={kicker} onChange={(e) => setKicker(e.target.value)} className={inputClass} /></label>
          <label className="block md:col-span-2"><span className={labelClass}>{t.gn.title}</span><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></label>
          <label className="block md:col-span-3"><span className={labelClass}>{t.gn.subtitle}</span><input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className={inputClass} /></label>
        </div>
        <label className="mt-4 block"><span className={labelClass}>{t.gn.body}</span><textarea rows={18} value={body} onChange={(e) => setBody(e.target.value)} className={cn(textareaClass, "font-mono text-[12.5px]")} /></label>
        <p className="mt-2 text-[11px] text-black/50 dark:text-white/50">{t.dc.help}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={!body.trim()} onClick={() => downloadPdf({ ...opts, file })} className={btnPrimary}><Icon name="upload" className="h-4 w-4 rotate-180" />{t.gn.pdf}</button>
          <button type="button" disabled={!body.trim()} onClick={() => downloadPdf({ ...opts, file, open: true })} className={btnGhost}>{t.gn.openPdf}</button>
          <button type="button" disabled={!body.trim()} onClick={() => downloadText(`# ${title}\n\n${body}`, file, "md")} className={btnGhost}>{t.gn.md}</button>
          <button type="button" disabled={!body.trim()} onClick={() => downloadText(`${title}\n\n${body.replace(/[#*>`]/g, "")}`, file, "txt")} className={btnGhost}>{t.gn.txt}</button>
        </div>
      </Card>
      <div className="space-y-6">
        <Card title={t.gn.aiPrompt}>
          <textarea rows={4} value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={t.gn.aiPh} className={textareaClass} />
          <button type="button" disabled={busy || !ask.trim()} onClick={write} className={cn(btnPrimary, "mt-3")}>{busy ? t.dc.aiWait : t.gn.aiGo}</button>
          <p className="mt-2 text-[11px] text-black/45 dark:text-white/45">{t.dc.aiNote}</p>
        </Card>
        <Card title={t.gn.theme}>
          <div className="flex gap-2">{(["paper", "ink"] as const).map((k) => <button key={k} type="button" onClick={() => setTheme(k)} className={cn("flex min-h-12 flex-1 items-center justify-center rounded-lg border text-xs", theme === k ? "border-[#C6A15B]" : "border-black/10 dark:border-white/15", k === "ink" ? "bg-[#111014] text-[#EDE6DA]" : "bg-[#FBF7F0] text-[#17151A]")}>{t.gn.themes[k]}</button>)}</div>
        </Card>
        <Card title={t.gn.fromDoc}>
          <div className="flex flex-wrap gap-2">
            {docs.map((d) => <button key={d.slug} type="button" onClick={() => { setTitle(d.title[lang] || d.tpl.title[lang]); setKicker("House of Venus"); setBody(d.body[lang] || d.tpl.body[lang]); }} className="min-h-9 rounded-full border border-black/10 px-3 text-xs dark:border-white/15">{d.tpl.title[lang]}</button>)}
          </div>
        </Card>
      </div>
    </div>
  );
}

export const LEGAL_TABS = TABS;
export { LEGAL_SLUGS };
