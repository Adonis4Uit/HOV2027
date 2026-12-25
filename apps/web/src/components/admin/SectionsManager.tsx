"use client";
import { NumInput } from "@/components/ui/NumInput";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { SIGNS } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS, type IconName } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { eurOf } from "@/lib/money";
import { HOME_BLOCK_KEYS, HOME_BLOCK_NEEDS, SECTION_KEYS, SECTION_PATHS, type HomeBlock, type HomeBlockKey, type SectionKey, type Sections, type ZodiacStyle } from "@/lib/sections";
import { NavIcon } from "@/components/icons/NavIcon";
import { IconUpload } from "./IconUpload";
import { IconPicker } from "./IconPicker";
import { DockStyleEditor } from "./DockStyleEditor";
import { useToast } from "./Toaster";
import { btnPrimary, Card, inputClass } from "./ui";
import type { AppPlans, DockItem, FloatDock, Maintenance } from "@/lib/settings";

type T3 = { pl: string; en: string; it: string };
export const S: Record<SectionKey, { icon: IconName; name: T3; help: T3; ns?: string; media?: boolean }> = {
  venus: { icon: "venus", name: { pl: "Przewodnik Wenus", en: "Venus guide", it: "Guida di Venere" }, help: { pl: "12 Wenus i ich garderoby.", en: "The twelve Venuses and their wardrobes.", it: "Le dodici Veneri e i loro guardaroba." }, ns: "Guide", media: true },
  matrix: { icon: "matrix", name: { pl: "Matryca przeznaczenia", en: "Destiny Matrix", it: "Matrice del destino" }, help: { pl: "Kalkulator Matrycy z kartami.", en: "The Matrix calculator with the cards.", it: "Il calcolo della Matrice con le carte." }, ns: "Matrix" },
  astrology: { icon: "star", name: { pl: "Astrologia (hub)", en: "Astrology hub", it: "Astrologia (hub)" }, help: { pl: "Strona łącząca Wenus, Matrycę, tarota, liczby i niebo.", en: "The page joining Venus, Matrix, tarot, numbers and the sky.", it: "La pagina che unisce Venere, Matrice, tarocchi, numeri e cielo." }, ns: "Astrology" },
  calculator: { icon: "calculator", name: { pl: "Kalkulator / paszport", en: "Calculator / passport", it: "Calcolatore / passaporto" }, help: { pl: "Wenus, Ascendent, Słońce i Księżyc.", en: "Venus, Ascendant, Sun and Moon.", it: "Venere, Ascendente, Sole e Luna." }, ns: "Calculator" },
  numerology: { icon: "numerology", name: { pl: "Numerologia", en: "Numerology", it: "Numerologia" }, help: { pl: "Liczby z daty urodzenia.", en: "Numbers from the birth date.", it: "I numeri dalla data di nascita." }, ns: "Numerology" },
  tarot: { icon: "tarot", name: { pl: "Stół tarota", en: "Tarot table", it: "Tavolo dei tarocchi" }, help: { pl: "Losowanie kart z taliami.", en: "Card draws with the decks.", it: "Estrazioni con i mazzi." }, ns: "Tarot" },
  readings: { icon: "reading", name: { pl: "Płatne odczyty", en: "Paid readings", it: "Letture a pagamento" }, help: { pl: "Zamawianie odczytów.", en: "Ordering readings.", it: "Ordinare le letture." }, ns: "Readings" },
  drops: { icon: "drops", name: { pl: "Dropy", en: "Drops", it: "Drop" }, help: { pl: "Kolekcje z odliczaniem (wymaga sklepu).", en: "Countdown collections (needs the shop).", it: "Collezioni con conto alla rovescia (serve lo shop)." }, ns: "Drops" },
  atelier: { icon: "atelier", name: { pl: "Atelier", en: "Atelier", it: "Atelier" }, help: { pl: "Usługi atelier: teksty w „Teksty › Atelier”, zdjęcia w „Obrazy › Atelier”.", en: "Atelier services: texts in “Texts › Atelier”, photos in “Images › Atelier”.", it: "Servizi atelier: testi in “Testi › Atelier”, foto in “Immagini › Atelier”." }, ns: "Atelier", media: true },
  journal: { icon: "journal", name: { pl: "Journal", en: "Journal", it: "Journal" }, help: { pl: "Artykuły magazynu.", en: "Magazine articles.", it: "Gli articoli del magazine." }, ns: "Journal" },
  wishlist: { icon: "heart", name: { pl: "Ulubione", en: "Wishlist", it: "Preferiti" }, help: { pl: "Serduszka na rzeczach i lista w koncie.", en: "Hearts on pieces and the list in the account.", it: "Cuori sui capi e lista nell'account." } },
  newsletter: { icon: "mail", name: { pl: "Newsletter", en: "Newsletter", it: "Newsletter" }, help: { pl: "Formularz zapisu w stopce.", en: "The sign-up form in the footer.", it: "Il modulo d'iscrizione nel footer." }, ns: "Footer" },
  fitting: { icon: "atelier", name: { pl: "Przymierzalnia 3D", en: "3D fitting room", it: "Camerino 3D" }, help: { pl: "Manekin 3D, który nosi rzeczy z Admin › Przymierzalnia.", en: "A 3D mannequin that wears the pieces from Admin › Fitting room.", it: "Un manichino 3D che indossa i capi di Admin › Camerino." } },
  zine: { icon: "journal", name: { pl: "Zin", en: "Zine", it: "Zine" }, help: { pl: "Magazyn w numerach, czytany strona po stronie. Numery w Admin › Zin.", en: "The magazine in issues, read page by page. Issues in Admin › Zine.", it: "La rivista a numeri, sfogliata pagina per pagina. I numeri in Admin › Zine." }, ns: "Zine" },
  help: { icon: "reading", name: { pl: "Pomoc", en: "Help centre", it: "Centro assistenza" }, help: { pl: "Pytania i odpowiedzi z wyszukiwarką. Treść w Admin › Pomoc.", en: "Questions and answers with search. Content in Admin › Help centre.", it: "Domande e risposte con ricerca. Contenuti in Admin › Centro assistenza." }, ns: "Help" },
  matrixPro: { icon: "matrix", name: { pl: "Matryca Pro", en: "Matrix Pro", it: "Matrice Pro" }, help: { pl: "Pełna matryca przeznaczenia: ok. 40 punktów, czakry, linia wieku, cele, matryca pary.", en: "The full Destiny Matrix: about 40 points, chakras, age line, purposes, couple matrix.", it: "La Matrice del destino completa: circa 40 punti, chakra, linea dell'età, scopi, matrice di coppia." }, ns: "MatrixPro" },
  angelHours: { icon: "numerology", name: { pl: "Liczby anielskie i lustrzane godziny", en: "Angel numbers and mirror hours", it: "Numeri angelici e ore specchio" }, help: { pl: "Na stronie Numerologii i w aplikacji: 15 liczb, 37 godzin, dowolna liczba czytana z cyfr i arkanu.", en: "On the Numerology page and in the app: 15 numbers, 37 hours, any number read from its digits and arcanum.", it: "Nella pagina Numerologia e nell'app: 15 numeri, 37 ore, qualsiasi numero letto da cifre e arcano." }, ns: "Angel" },
  energies: { icon: "matrix", name: { pl: "Energie 1–22 (strony SEO)", en: "Energies 1–22 (SEO pages)", it: "Energie 1–22 (pagine SEO)" }, help: { pl: "Strony /matrix/energy z każdą energią: światło, cień, miłość, pieniądze, ciało, kryształ, afirmacja. Teksty w Admin › Wyrocznia › Energie.", en: "Pages /matrix/energy with each energy: light, shadow, love, money, body, crystal, affirmation. Texts in Admin › Oracle › Energies.", it: "Pagine /matrix/energy con ogni energia: luce, ombra, amore, soldi, corpo, cristallo, affermazione. Testi in Admin › Oracolo › Energie." }, ns: "Energy" },
  numbers: { icon: "numerology", name: { pl: "Znaczenie dowolnej liczby", en: "Meaning of any number", it: "Significato di qualsiasi numero" }, help: { pl: "Strona /numbers: wpisz liczbę (datę, godzinę, numer domu) i zobacz jej energię, liczbę i znaczenie anielskie.", en: "Page /numbers: type a number (a date, a time, a house number) and see its energy, digit and angel meaning.", it: "Pagina /numbers: scrivi un numero (una data, un'ora, il numero di casa) e vedi la sua energia, la cifra e il significato angelico." }, ns: "NumberSearch" },
  calculators: { icon: "calculator", name: { pl: "Wszystkie kalkulatory", en: "All calculators", it: "Tutti i calcolatori" }, help: { pl: "Strona /calculators ze wszystkimi kalkulatorami House of Venus i raportami.", en: "Page /calculators with every calculator of House of Venus and the reports.", it: "Pagina /calculators con tutti i calcolatori di House of Venus e i report." }, ns: "Calculators" },
  reports: { icon: "journal", name: { pl: "Raporty HOV (płatne i darmowe)", en: "HOV reports (paid and free)", it: "Report di HOV (a pagamento e gratis)" }, help: { pl: "Strona /reports i karty raportów na innych stronach. Produkty, ceny i modele AI w Admin › AI › Generatory.", en: "The /reports page and the report cards on other pages. Products, prices and AI models in Admin › AI › Generators.", it: "La pagina /reports e le schede dei report nelle altre pagine. Prodotti, prezzi e modelli IA in Admin › IA › Generatori." }, ns: "Reports" },
  comfort: { icon: "eye", name: { pl: "Komfort czytania", en: "Reading comfort", it: "Comfort di lettura" }, help: { pl: "Przycisk w stopce: większy tekst, kontrast, spokojny ruch, czytelna czcionka.", en: "Footer button: larger text, contrast, calm motion, a plainer font.", it: "Pulsante nel footer: testo più grande, contrasto, movimento calmo, carattere leggibile." }, ns: "Comfort" },
  scanner: { icon: "search", name: { pl: "Skaner ubrań (beta)", en: "Clothes scanner (beta)", it: "Scanner dei vestiti (beta)" }, help: { pl: "Zdjęcie ubrania → znak Wenus, tkaniny, kolory.", en: "Photo of a garment → Venus sign, fabrics, colours.", it: "Foto di un capo → segno di Venere, tessuti, colori." } },
  about: { icon: "heart", name: { pl: "O nas", en: "About", it: "Chi siamo" }, help: { pl: "Historia House of Venus, zasady, liczby i dane firmy.", en: "House of Venus story, rules, numbers and company details.", it: "Storia di House of Venus, regole, numeri e dati aziendali." }, ns: "About" },
  social: { icon: "social", name: { pl: "Social (Instagram, TikTok)", en: "Social (Instagram, TikTok)", it: "Social (Instagram, TikTok)" }, help: { pl: "Strona /social i ostatnie posty; zarządzanie w „Social”.", en: "The /social page and the latest posts; managed in “Social”.", it: "La pagina /social e gli ultimi post; si gestisce in “Social”." }, ns: "Social" },
  community: { icon: "users", name: { pl: "Salon (forum, profile, wiadomości, opinie)", en: "Salon (forum, profiles, messages, reviews)", it: "Salotto (forum, profili, messaggi, recensioni)" }, help: { pl: "Społeczność: moderacja w „Salon”.", en: "The community: moderation in “Salon”.", it: "La community: moderazione in “Salotto”." }, ns: "Salon" },
  gifts: { icon: "gift", name: { pl: "Pomysły na prezent (beta)", en: "Gift finder (beta)", it: "Trova regalo (beta)" }, help: { pl: "Prezent według znaku Wenus osoby obdarowanej.", en: "A gift by the recipient's Venus sign.", it: "Un regalo in base alla Venere di chi lo riceve." } },
};

export const B: Record<HomeBlockKey, T3> = {
  transit: { pl: "Pasek tranzytu Wenus", en: "Venus transit bar", it: "Barra del transito di Venere" },
  skyToday: { pl: "Niebo dziś (Księżyc, liczba dnia, Wenus)", en: "Today’s sky (Moon, number of the day, Venus)", it: "Il cielo di oggi (Luna, numero del giorno, Venere)" },
  install: { pl: "Pasek „Zainstaluj web app House of Venus” (tylko gdy nie jest zainstalowana)", en: "«Install the House of Venus web app» strip (only when not installed)", it: "Striscia «Installa la web app di House of Venus» (solo se non è installata)" },
  hero: { pl: "Hero (wideo i data urodzenia)", en: "Hero (video and birth date)", it: "Hero (video e data di nascita)" },
  marquee: { pl: "Przewijany pasek słów", en: "Scrolling word ribbon", it: "Nastro di parole che scorre" },
  manifesto: { pl: "Manifest", en: "Manifesto", it: "Manifesto" },
  arrivals: { pl: "Nowości ze sklepu", en: "New arrivals", it: "Nuovi arrivi" },
  drop: { pl: "Drop z odliczaniem", en: "Drop with countdown", it: "Drop con conto alla rovescia" },
  signs: { pl: "12 znaków Wenus", en: "Twelve Venus signs", it: "I dodici segni di Venere" },
  oracleTrio: { pl: "Trzy wyrocznie", en: "The three oracles", it: "I tre oracoli" },
  dailyOracle: { pl: "Karta dnia", en: "Card of the day", it: "Carta del giorno" },
  readings: { pl: "Pas odczytów (wachlarz kart)", en: "Readings band (card fan)", it: "Fascia letture (ventaglio)" },
  atelier: { pl: "Atelier", en: "Atelier", it: "Atelier" },
  calculator: { pl: "Pas kalkulatora", en: "Calculator band", it: "Fascia calcolatore" },
  journal: { pl: "Journal", en: "Journal", it: "Journal" },
  zine: { pl: "Pasek zinu (najnowszy numer)", en: "Zine band (latest issue)", it: "Banda della zine (ultimo numero)" },
  reviews: { pl: "Opinie (przewijane)", en: "Reviews (scrolling)", it: "Recensioni (a scorrimento)" },
  weekAhead: { pl: "Najbliższe dwa tygodnie na niebie", en: "The next two weeks in the sky", it: "Le prossime due settimane in cielo" },
  styleSheet: { pl: "Jak ubiera się Twoja Wenus (karta stylu)", en: "How your Venus dresses (style sheet)", it: "Come si veste la tua Venere (scheda di stile)" },
  venusSystem: { pl: "System Wenus 3D (Słońce, Merkury, Wenus, Ziemia dziś; dotknij planety)", en: "Venus's system in 3D (Sun, Mercury, Venus, Earth today; tap a planet)", it: "Il sistema di Venere in 3D (Sole, Mercurio, Venere, Terra oggi; tocca un pianeta)" },
  venusNow: { pl: "Wenus teraz (znak, postęp, następny znak)", en: "Venus now (sign, progress, next sign)", it: "Venere ora (segno, avanzamento, prossimo segno)" },
  quiz: { pl: "Quiz żywiołów", en: "Element quiz", it: "Quiz degli elementi" },
  social: { pl: "Social: podgląd ostatnich postów", en: "Social: preview of the latest posts", it: "Social: anteprima degli ultimi post" },
};

const L = {
  pl: { dock: "Przyciski pływające", dockLead: "Po prawej na każdym urządzeniu: „do góry” z pierścieniem postępu i kula Wenus, która otwiera menu z kul. Do 12 pozycji.", dockTop: "Przycisk „do góry”", dockOrbit: "Menu z kul (Wenus ♀)", dockAdd: "Dodaj pozycję", dockSave: "Zapisz przyciski", dockLink: "Link (np. /shop)", dockIcon: "Ikona", remove: "Usuń", dockInstall: "Zaproszenie do instalacji aplikacji", dockRibbon: "Strzałki na wstęgach kart także na telefonie (z myszą zawsze widoczne)", maint: "Tryb konserwacji", maintLead: "Odwiedzający widzą stronę „Wracamy wkrótce”; ty i zespół (zalogowani) widzicie stronę ze złotym paskiem i możecie pracować.", maintOn: "Strona w konserwacji", maintMsg: "Wiadomość (puste = domyślna)", maintSave: "Zapisz wiadomość", lead: "Włączaj i wyłączaj części strony. Wyłączona sekcja znika z menu i stopki, a jej strony zwracają 404.", sections: "Sekcje strony", home: "Bloki strony głównej", homeLead: "Kolejność i widoczność. Blok zależny od wyłączonej sekcji jest ukryty automatycznie.", zodiac: "Znaki zodiaku", zodiacLead: "Jak rysować znaki w dużych miejscach (strona Wenus, profil, kalkulator). Małe ikonki zostają liniowe.", line: "Ikony liniowe (SVG)", emblem: "Złote emblematy", mobile: "Nawigacja na telefonie", mobileLead: "Dolny pasek z ikonami jak w aplikacji, menu hamburger albo wybór użytkownika w koncie.", bar: "Dolny pasek ikon", menu: "Tylko menu hamburger", choice: "Wybiera użytkownik (domyślnie pasek)", texts: "Teksty", images: "Obrazy", open: "Otwórz", needs: "wymaga", off: "wyłączona", save: "Zapisz kolejność", up: "W górę", down: "W dół", shop: "sklep" },
  en: { dock: "Floating buttons", dockLead: "On the right on every device: back to top with a progress ring, and the Venus orb that opens a menu of spheres. Up to 12 items.", dockTop: "Back-to-top button", dockOrbit: "Sphere menu (Venus ♀)", dockAdd: "Add item", dockSave: "Save buttons", dockLink: "Link (e.g. /shop)", dockIcon: "Icon", remove: "Remove", dockInstall: "App install invitation", dockRibbon: "Arrows on card ribbons on phones too (always shown with a mouse)", maint: "Maintenance mode", maintLead: "Visitors see a “Back soon” page; you and the team (signed in) see the site under a gold strip and keep working.", maintOn: "Site under maintenance", maintMsg: "Message (empty = default)", maintSave: "Save message", lead: "Switch parts of the site on and off. A section that is off disappears from menus and footer and its pages answer 404.", sections: "Site sections", home: "Home page blocks", homeLead: "Order and visibility. A block that depends on a section that is off hides itself.", zodiac: "Zodiac signs", zodiacLead: "How signs are drawn in large places (Venus pages, profile, calculator). Small icons stay as lines.", line: "Line icons (SVG)", emblem: "Gilded emblems", mobile: "Mobile navigation", mobileLead: "App-like bottom icon bar, hamburger menu only, or each user chooses in their account.", bar: "Bottom icon bar", menu: "Hamburger menu only", choice: "User chooses (bar by default)", texts: "Texts", images: "Images", open: "Open", needs: "needs", off: "off", save: "Save order", up: "Up", down: "Down", shop: "shop" },
  it: { dock: "Pulsanti flottanti", dockLead: "A destra su ogni dispositivo: torna su con l'anello di avanzamento e l'orbe di Venere che apre un menu a sfere. Fino a 12 voci.", dockTop: "Pulsante torna su", dockOrbit: "Menu a sfere (Venere ♀)", dockAdd: "Aggiungi voce", dockSave: "Salva i pulsanti", dockLink: "Link (es. /shop)", dockIcon: "Icona", remove: "Rimuovi", dockInstall: "Invito a installare l'app", dockRibbon: "Frecce sui nastri di carte anche su telefono (con il mouse sempre visibili)", maint: "Modalità manutenzione", maintLead: "Chi visita vede la pagina “Torniamo presto”; tu e il team (con accesso) vedete il sito con una striscia dorata e lavorate normalmente.", maintOn: "Sito in manutenzione", maintMsg: "Messaggio (vuoto = predefinito)", maintSave: "Salva il messaggio", lead: "Accendi e spegni le parti del sito. Una sezione spenta sparisce da menu e footer e le sue pagine rispondono 404.", sections: "Sezioni del sito", home: "Blocchi della home", homeLead: "Ordine e visibilità. Un blocco che dipende da una sezione spenta si nasconde da solo.", zodiac: "Segni zodiacali", zodiacLead: "Come disegnare i segni nei punti grandi (pagine Venere, profilo, calcolatore). Le icone piccole restano lineari.", line: "Icone lineari (SVG)", emblem: "Emblemi dorati", mobile: "Navigazione su mobile", mobileLead: "Barra di icone in basso come un'app, solo menu hamburger, o sceglie ogni utente nel suo account.", bar: "Barra di icone in basso", menu: "Solo menu hamburger", choice: "Sceglie l'utente (barra di default)", texts: "Testi", images: "Immagini", open: "Apri", needs: "richiede", off: "spenta", save: "Salva l'ordine", up: "Su", down: "Giù", shop: "shop" },
};
export const sectionsLead = (locale: string) => L[(locale in L ? locale : "en") as keyof typeof L].lead;

function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={cn("relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

const APP_L = {
  pl: { title: "Aplikacja HOV (/hovapp)", lead: "Ceny Premium i pakietów kredytów w PLN. Cena w euro jest opcjonalna: pusta = kurs NBP z dnia, także przy płatności. Teksty planów: Admin › Teksty › HovApp.", eur: "EUR (opcjonalnie)", monthly: "Premium miesięcznie (PLN)", yearly: "Premium rocznie (PLN)", packs: "Pakiety kredytów", credits: "kredytów", addPack: "Dodaj pakiet", payments: "Płatności online włączone (dopiero po podłączeniu Stripe / Przelewy24)", save: "Zapisz ceny aplikacji" },
  en: { title: "HOV app (/hovapp)", lead: "Premium and credit pack prices in PLN. The euro price is optional: empty = the day's NBP rate, at payment too. Plan texts: Admin › Texts › HovApp.", eur: "EUR (optional)", monthly: "Premium monthly (PLN)", yearly: "Premium yearly (PLN)", packs: "Credit packs", credits: "credits", addPack: "Add pack", payments: "Online payments on (only once Stripe / Przelewy24 are connected)", save: "Save app prices" },
  it: { title: "App HOV (/hovapp)", lead: "Prezzi di Premium e pacchetti di crediti in PLN. Il prezzo in euro è facoltativo: vuoto = cambio NBP del giorno, anche al pagamento. Testi dei piani: Admin › Testi › HovApp.", eur: "EUR (facoltativo)", monthly: "Premium mensile (PLN)", yearly: "Premium annuale (PLN)", packs: "Pacchetti di crediti", credits: "crediti", addPack: "Aggiungi pacchetto", payments: "Pagamenti online attivi (solo dopo aver collegato Stripe / Przelewy24)", save: "Salva i prezzi dell'app" },
};

export function SectionsManager({ initial, shopEnabled, savedLabel, errorLabel, only, eurRate = 4.3 }: { only?: "dock"; eurRate?: number; initial: { sections: Sections; home: HomeBlock[]; zodiacStyle: ZodiacStyle; mobileNav: "bar" | "menu" | "choice"; maintenance: Maintenance; floatDock: FloatDock; appPlans: AppPlans }; shopEnabled: boolean; savedLabel: string; errorLabel: string }) {
  const locale = useLocale() as keyof typeof L;
  const t = L[locale] ?? L.en;
  const DX = ({
    it: { layout: "Disposizione delle sfere", rise: "Curva che sale", column: "Colonna dritta", arc: "Quarto di cerchio", labels: "Nomi accanto alle sfere", hide: "Nascosta", show: "Visibile", custom: "Icona caricata", quick: "Aggiungi una pagina del sito" },
    en: { layout: "How the spheres open", rise: "Rising curve", column: "Straight column", arc: "Quarter circle", labels: "Names beside the spheres", hide: "Hidden", show: "Visible", custom: "Uploaded icon", quick: "Add a page of the site" },
    pl: { layout: "Układ kul", rise: "Wznosząca krzywa", column: "Prosta kolumna", arc: "Ćwierć okręgu", labels: "Nazwy obok kul", hide: "Ukryta", show: "Widoczna", custom: "Wgrana ikona", quick: "Dodaj stronę serwisu" },
  } as const)[(locale as "it") in { it: 1, en: 1, pl: 1 } ? (locale as "it") : "en"];
  const A = APP_L[locale as keyof typeof APP_L] ?? APP_L.en;
  const lang = (locale in L ? locale : "en") as "pl" | "en" | "it";
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sections, setSections] = useState(initial.sections);
  const [home, setHome] = useState(initial.home);
  const [zodiac, setZodiac] = useState(initial.zodiacStyle);
  const [mobile, setMobile] = useState(initial.mobileNav);
  const [maint, setMaint] = useState<Maintenance>(initial.maintenance);
  const MR = {
    it: { who: "Chi può usare il sito chiuso", whoH: "Il super amministratore entra sempre. Gli altri ruoli scelti qui vedono il sito con la barra di manutenzione; tutti gli altri vedono la pagina di chiusura.", link: "Link di accesso per il team", linkH: "Manda questo indirizzo a chi deve entrare: ci accede con il suo account anche a sito chiuso.", copy: "Copia", copied: "Copiato" },
    en: { who: "Who can use the closed site", whoH: "The super admin always enters. The roles chosen here see the site with the maintenance bar; everybody else sees the closed page.", link: "Team sign-in link", linkH: "Send this address to whoever must enter: they sign in with their own account, also while the site is closed.", copy: "Copy", copied: "Copied" },
    pl: { who: "Kto może korzystać z zamkniętej strony", whoH: "Super administrator wchodzi zawsze. Wybrane tu role widzą stronę z paskiem serwisowym; wszyscy inni widzą stronę zamknięcia.", link: "Link logowania dla zespołu", linkH: "Wyślij ten adres osobom, które mają wejść: logują się swoim kontem, także gdy strona jest zamknięta.", copy: "Kopiuj", copied: "Skopiowano" },
  }[lang];
  const ROLE_N: Record<string, Record<"pl" | "en" | "it", string>> = { admin: { pl: "Administrator", en: "Admin", it: "Amministratore" }, shop_manager: { pl: "Kierownik sklepu", en: "Shop manager", it: "Responsabile negozio" }, editor: { pl: "Redaktor", en: "Editor", it: "Redattore" }, moderator: { pl: "Moderator", en: "Moderator", it: "Moderatore" }, astrologer: { pl: "Astrolog", en: "Astrologer", it: "Astrologo" }, customer: { pl: "Klienci", en: "Customers", it: "Clienti" } };
  const [copied, setCopied] = useState(false);
  const mroles = maint.roles?.length ? maint.roles : ["admin"];
  const [dock, setDock] = useState<FloatDock>(initial.floatDock);
  const [plans, setPlans] = useState<AppPlans>(initial.appPlans);
  const setItem = (i: number, patch: Partial<DockItem>) => setDock((d) => ({ ...d, items: d.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const moveItem = (i: number, j: number) =>
    setDock((d) => {
      if (j < 0 || j >= d.items.length) return d;
      const items = [...d.items];
      const [x] = items.splice(i, 1);
      items.splice(j, 0, x!);
      return { ...d, items };
    });
  const homeDirty = JSON.stringify(home) !== JSON.stringify(initial.home);

  const save = (key: string, value: unknown, what: string) =>
    start(async () => {
      const r = await setSetting(key, value);
      toast(r.ok ? `${what} · ${savedLabel}` : `${errorLabel} (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error");
      if (r.ok) { router.refresh(); window.dispatchEvent(new CustomEvent("hov-saved", { detail: key })); }
    });

  const move = (i: number, j: number) => {
    if (j < 0 || j >= home.length) return;
    const next = [...home];
    const [x] = next.splice(i, 1);
    next.splice(j, 0, x!);
    setHome(next);
  };
  const blockAvailable = (k: HomeBlockKey) => {
    const need = HOME_BLOCK_NEEDS[k];
    return !need || (need === "shop" ? shopEnabled : sections[need]);
  };

  const dockCard = (
        <Card title={t.dock}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.dockLead}</p>
          <div className="space-y-3">
            {(["top", "orbit", "install", "ribbonArrows"] as const).map((k) => (
              <div key={k} className="flex items-center justify-between gap-3 text-sm">
                <span>{k === "top" ? t.dockTop : k === "orbit" ? t.dockOrbit : k === "install" ? t.dockInstall : t.dockRibbon}</span>
                <Switch on={!!dock[k]} label={k} onChange={(v) => setDock((d) => ({ ...d, [k]: v }))} />
              </div>
            ))}
          </div>
          <div className="mt-5">
            <p className="mb-2 text-xs text-black/55 dark:text-white/55">{DX.layout}</p>
            <div className="grid grid-cols-3 gap-2">
              {(["rise", "column", "arc"] as const).map((l) => (
                <button key={l} type="button" onClick={() => setDock((d) => ({ ...d, layout: l }))} className={cn("rounded-lg border px-3 py-2 text-sm", (dock.layout ?? "rise") === l ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{DX[l]}</button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
              <span>{DX.labels}</span>
              <Switch on={dock.labels !== false} label="labels" onChange={(v) => setDock((d) => ({ ...d, labels: v }))} />
            </div>
          </div>
          <DockStyleEditor dock={dock} setDock={setDock} locale={locale} />
          <ol className="mt-5 space-y-3">
            {dock.items.map((it, i) => (
              <li key={i} className={cn("rounded-lg border border-black/10 p-3 dark:border-white/15", it.hidden && "opacity-55")}>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_32%_28%,#F3E3BC,#C9A46A_38%,#6E2340_100%)]"><NavIcon name={/^https?:/.test(it.icon) ? undefined : (it.icon as IconName) || "star"} url={/^https?:/.test(it.icon) ? it.icon : undefined} className="h-4 w-4 text-black" /></span>
                  <input value={it.href} onChange={(e) => setItem(i, { href: e.target.value })} placeholder={t.dockLink} className={inputClass} />
                  <select value={/^https?:/.test(it.icon) ? "" : it.icon} onChange={(e) => setItem(i, { icon: e.target.value })} aria-label={t.dockIcon} className={cn(inputClass, "w-32")}>
                    {/^https?:/.test(it.icon) && <option value="">{DX.custom}</option>}
                    {["users", "moon", "sun", "eye", "social", "plus", "shop", "venus", "star", "matrix", "tarot", "numerology", "journal", "account", "calculator", "reading", "gift", "search", "heart", "drops", "atelier", "bag", "mail"].map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(["pl", "en", "it"] as const).map((l) => (
                    <input key={l} value={it.label[l]} onChange={(e) => setItem(i, { label: { ...it.label, [l]: e.target.value } })} placeholder={l.toUpperCase()} className={inputClass} />
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <IconPicker value={/^https?:/.test(it.icon) ? undefined : it.icon} onChange={(v) => setItem(i, { icon: v })} label={t.dockIcon} />
                  <IconUpload value={/^https?:/.test(it.icon) ? it.icon : undefined} onChange={(u) => setItem(i, { icon: u ?? "star" })} />
                  <span className="ml-auto flex items-center gap-2 text-xs">{it.hidden ? DX.hide : DX.show}<Switch on={!it.hidden} label={`item-${i}`} onChange={(v) => setItem(i, { hidden: !v })} /></span>
                </div>
                <div className="mt-2 flex gap-3 text-xs">
                  <button type="button" onClick={() => moveItem(i, i - 1)} className="hover:underline">↑ {t.up}</button>
                  <button type="button" onClick={() => moveItem(i, i + 1)} className="hover:underline">↓ {t.down}</button>
                  <button type="button" onClick={() => setDock((d) => ({ ...d, items: d.items.filter((_, j) => j !== i) }))} className="ml-auto text-red-700 hover:underline dark:text-red-300">{t.remove}</button>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            {dock.items.length < 12 && (
              <button type="button" onClick={() => setDock((d) => ({ ...d, items: [...d.items, { href: "/", icon: "star", label: { pl: "", en: "", it: "" } }] }))} className="rounded-md border border-black/10 px-3 py-2 text-sm dark:border-white/15">+ {t.dockAdd}</button>
            )}
            {dock.items.length < 12 && (
              <select value="" onChange={(e) => { const p = DOCK_PRESETS.find((x) => x.href === e.target.value); if (p) setDock((d) => ({ ...d, items: [...d.items, { ...p, label: { ...p.label } }] })); }} className={cn(inputClass, "w-auto")} aria-label={DX.quick}>
                <option value="">+ {DX.quick}</option>
                {DOCK_PRESETS.filter((p) => !dock.items.some((x) => x.href === p.href)).map((p) => <option key={p.href} value={p.href}>{p.label.en} · {p.href}</option>)}
              </select>
            )}
            <button type="button" disabled={pending} onClick={() => save("float_dock", { ...dock, items: dock.items.filter((x) => x.href.startsWith("/")) }, t.dock)} className={btnPrimary}>{t.dockSave}</button>
          </div>
        </Card>
  );
  if (only === "dock") return dockCard;
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
      <Card title={t.maint} className={cn("xl:col-span-2", maint.enabled && "border-[#B08D57] bg-[#B08D57]/5")}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4 lg:w-80">
            <Switch
              on={maint.enabled}
              disabled={pending}
              label={t.maintOn}
              onChange={(v) => {
                const next = { ...maint, enabled: v };
                setMaint(next);
                save("maintenance", next, t.maintOn);
              }}
            />
            <div>
              <p className="text-sm font-medium">{t.maintOn}</p>
              <p className="mt-1 text-xs text-black/50 dark:text-white/50">{t.maintLead}</p>
            </div>
          </div>
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            {(["pl", "en", "it"] as const).map((l) => (
              <label key={l} className="block">
                <span className="mb-1 block text-[10px] font-medium tracking-[0.1em] text-black/50 uppercase dark:text-white/50">{t.maintMsg} · {l}</span>
                <input value={maint[l] ?? ""} onChange={(e) => setMaint({ ...maint, [l]: e.target.value.slice(0, 200) })} className={inputClass} />
              </label>
            ))}
            <div className="sm:col-span-3">
              <p className="text-sm font-medium">{MR.who}</p>
              <p className="mt-1 text-xs text-black/50 dark:text-white/50">{MR.whoH}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.keys(ROLE_N).map((r) => {
                  const on = mroles.includes(r);
                  return (
                    <button key={r} type="button" aria-pressed={on} onClick={() => setMaint({ ...maint, roles: on ? mroles.filter((x) => x !== r) : [...mroles, r] })} className={cn("rounded-full border px-3 py-1.5 text-xs transition", on ? "border-[#B08D57] bg-[#B08D57]/15 text-[#6E5326] dark:text-[#E3C98F]" : "border-black/15 text-black/60 dark:border-white/20 dark:text-white/60")}>
                      {on ? "✓ " : ""}{ROLE_N[r]![lang]}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="sm:col-span-3 rounded-xl border border-black/10 p-3 dark:border-white/15">
              <p className="text-sm font-medium">{MR.link}</p>
              <p className="mt-1 text-xs text-black/50 dark:text-white/50">{MR.linkH}</p>
              <div className="mt-2 flex min-w-0 items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-lg bg-black/5 px-3 py-2 text-xs dark:bg-white/10">https://houseofvenus.pl/ciaobella</code>
                <button type="button" className="shrink-0 rounded-lg border border-black/15 px-3 py-2 text-xs dark:border-white/20" onClick={() => { void navigator.clipboard?.writeText("https://houseofvenus.pl/ciaobella"); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? MR.copied : MR.copy}</button>
              </div>
            </div>
            <button type="button" disabled={pending} onClick={() => save("maintenance", maint, t.maint)} className={cn(btnPrimary, "sm:col-span-3 sm:justify-self-start")}>
              <Icon name="check" className="h-4 w-4" /> {t.maintSave}
            </button>
          </div>
        </div>
      </Card>
      <Card title={t.sections}>
        <ul className="-my-2 divide-y divide-black/5 dark:divide-white/10">
          {SECTION_KEYS.map((k) => {
            const s = S[k];
            const on = sections[k];
            return (
              <li key={k} className="flex items-center gap-3 py-3">
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition", on ? "bg-[#B08D57]/15 text-[#8A6A33] dark:text-[#C6A15B]" : "bg-black/5 text-black/30 dark:bg-white/5 dark:text-white/30")}>
                  <Icon name={s.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm font-medium", !on && "text-black/45 dark:text-white/45")}>
                    {s.name[lang]} {!on && <span className="ml-1 rounded bg-black/5 px-1.5 py-0.5 text-[10px] uppercase dark:bg-white/10">{t.off}</span>}
                  </p>
                  <p className="text-xs text-black/50 dark:text-white/50">{s.help[lang]}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
                    {SECTION_PATHS[k] && on && <Link href={SECTION_PATHS[k]!} target="_blank" className="text-[#8A6A33] hover:underline dark:text-[#C6A15B]">{t.open} ↗</Link>}
                    {s.ns && <Link href={`/admin/content?ns=${s.ns}`} className="text-[#8A6A33] hover:underline dark:text-[#C6A15B]">{t.texts}</Link>}
                    {s.media && <Link href="/admin/media" className="text-[#8A6A33] hover:underline dark:text-[#C6A15B]">{t.images}</Link>}
                  </p>
                </div>
                <Switch
                  on={on}
                  disabled={pending}
                  label={s.name[lang]}
                  onChange={(v) => {
                    const next = { ...sections, [k]: v };
                    setSections(next);
                    save("sections", next, s.name[lang]);
                  }}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="space-y-4">
        <Card title={t.home}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.homeLead}</p>
          <ul className="space-y-1.5">
            {home.map((b, i) => {
              const avail = blockAvailable(b.key);
              const need = HOME_BLOCK_NEEDS[b.key];
              return (
                <li key={b.key} className={cn("flex items-center gap-2 rounded-lg border border-black/[0.06] px-2 py-1.5 dark:border-white/10", (!b.visible || !avail) && "opacity-55")}>
                  <span className="w-5 text-center font-mono text-[10px] text-black/40 dark:text-white/40">{i + 1}</span>
                  <div className="flex flex-col">
                    <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={t.up} className="rounded p-0.5 text-black/40 hover:text-black disabled:opacity-20 dark:text-white/40"><Icon name="arrow" className="h-3 w-3 -rotate-90" /></button>
                    <button type="button" onClick={() => move(i, i + 1)} disabled={i === home.length - 1} aria-label={t.down} className="rounded p-0.5 text-black/40 hover:text-black disabled:opacity-20 dark:text-white/40"><Icon name="arrow" className="h-3 w-3 rotate-90" /></button>
                  </div>
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {B[b.key][lang]}
                    {!avail && need && <span className="ml-2 text-[10px] text-black/45 dark:text-white/45">({t.needs} {need === "shop" ? t.shop : S[need].name[lang]})</span>}
                  </span>
                  <Switch on={b.visible} label={B[b.key][lang]} onChange={(v) => setHome(home.map((x, k) => (k === i ? { ...x, visible: v } : x)))} />
                </li>
              );
            })}
          </ul>
          <button type="button" disabled={!homeDirty || pending} onClick={() => save("home_blocks", home.filter((b) => (HOME_BLOCK_KEYS as readonly string[]).includes(b.key)), t.home)} className={cn(btnPrimary, "mt-4 w-full")}>
            <Icon name="check" className="h-4 w-4" /> {t.save}
          </button>
        </Card>

        <Card title={t.zodiac}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.zodiacLead}</p>
          <div className="grid grid-cols-2 gap-3">
            {(["line", "emblem"] as const).map((z) => (
              <button
                key={z}
                type="button"
                disabled={pending}
                onClick={() => {
                  setZodiac(z);
                  save("zodiac_style", z, t.zodiac);
                }}
                className={cn("rounded-xl border p-3 text-left transition", zodiac === z ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 hover:border-black/30 dark:border-white/15")}
              >
                <span className="grid grid-cols-4 gap-1.5 text-[#B08D57]">
                  {SIGNS.slice(0, 4).map((s) =>
                    z === "line" ? (
                      <Icon key={s} name={ZODIAC_ICONS[s]} className="h-7 w-7" />
                    ) : (
                      <span key={s} className="relative h-8 w-8"><Image src={`/media/emblems/${s}.webp`} alt="" fill sizes="32px" className="object-contain" /></span>
                    ),
                  )}
                </span>
                <span className="mt-2 block text-xs font-medium">{z === "line" ? t.line : t.emblem}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card title={t.mobile}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{t.mobileLead}</p>
          <div className="space-y-2">
            {(["choice", "bar", "menu"] as const).map((m) => (
              <label key={m} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition", mobile === m ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                <input
                  type="radio"
                  name="mobile_nav"
                  checked={mobile === m}
                  onChange={() => {
                    setMobile(m);
                    save("mobile_nav", m, t.mobile);
                  }}
                  className="accent-[#B08D57]"
                />
                {t[m]}
              </label>
            ))}
          </div>
        </Card>

        <Card title={A.title}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{A.lead}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">{A.monthly}<NumInput type="number" min={1} step="0.01" value={plans.monthly} onChange={(e) => setPlans({ ...plans, monthly: Number(e.target.value) })} className={inputClass} /></label>
            <label className="text-sm">{A.yearly}<NumInput type="number" min={1} step="0.01" value={plans.yearly} onChange={(e) => setPlans({ ...plans, yearly: Number(e.target.value) })} className={inputClass} /></label>
            <label className="text-sm">{A.monthly.replace("PLN", "EUR")}<NumInput type="number" min={0} step="0.01" value={plans.monthlyEur ?? ""} placeholder={`≈ ${eurOf(plans.monthly, null, eurRate)}`} onChange={(e) => setPlans({ ...plans, monthlyEur: Number(e.target.value) > 0 ? Number(e.target.value) : null })} className={inputClass} /></label>
            <label className="text-sm">{A.yearly.replace("PLN", "EUR")}<NumInput type="number" min={0} step="0.01" value={plans.yearlyEur ?? ""} placeholder={`≈ ${eurOf(plans.yearly, null, eurRate)}`} onChange={(e) => setPlans({ ...plans, yearlyEur: Number(e.target.value) > 0 ? Number(e.target.value) : null })} className={inputClass} /></label>
          </div>
          <p className="mt-4 text-sm font-medium">{A.packs}</p>
          <ul className="mt-2 space-y-2">
            {plans.packs.map((p, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
                <NumInput type="number" min={1} value={p.credits} onChange={(e) => setPlans({ ...plans, packs: plans.packs.map((x, j) => (j === i ? { ...x, credits: Number(e.target.value) } : x)) })} className={cn(inputClass, "w-24")} aria-label={A.credits} />
                <span>{A.credits} =</span>
                <NumInput type="number" min={1} step="0.01" value={p.pln} onChange={(e) => setPlans({ ...plans, packs: plans.packs.map((x, j) => (j === i ? { ...x, pln: Number(e.target.value) } : x)) })} className={cn(inputClass, "w-24")} aria-label="PLN" />
                <span>PLN</span>
                <NumInput type="number" min={0} step="0.01" value={p.eur ?? ""} placeholder={`≈ ${eurOf(p.pln, null, eurRate)}`} onChange={(e) => setPlans({ ...plans, packs: plans.packs.map((x, j) => (j === i ? { ...x, eur: Number(e.target.value) > 0 ? Number(e.target.value) : null } : x)) })} className={cn(inputClass, "w-24")} aria-label={A.eur} />
                <span>EUR</span>
                <button type="button" onClick={() => setPlans({ ...plans, packs: plans.packs.filter((_, j) => j !== i) })} className="ml-auto text-red-700 hover:underline dark:text-red-300">{t.remove}</button>
              </li>
            ))}
          </ul>
          {plans.packs.length < 6 && <button type="button" onClick={() => setPlans({ ...plans, packs: [...plans.packs, { credits: 100, pln: 39 }] })} className="mt-2 rounded-md border border-black/10 px-3 py-2 text-sm dark:border-white/15">+ {A.addPack}</button>}
          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span>{A.payments}</span>
            <Switch on={plans.payments} label="payments" onChange={(v) => setPlans({ ...plans, payments: v })} />
          </div>
          <button type="button" disabled={pending} onClick={() => save("app_plans", plans, A.title)} className={cn(btnPrimary, "mt-4")}>{A.save}</button>
        </Card>
        {dockCard}
      </div>
    </div>
  );
}

const DOCK_PRESETS: { href: string; icon: string; label: { pl: string; en: string; it: string } }[] = [
  { href: "/shop", icon: "shop", label: { pl: "Sklep", en: "Shop", it: "Shop" } },
  { href: "/venus", icon: "venus", label: { pl: "Wenus", en: "Venus", it: "Venere" } },
  { href: "/astrology", icon: "star", label: { pl: "Astrologia", en: "Astrology", it: "Astrologia" } },
  { href: "/matrix", icon: "matrix", label: { pl: "Matryca", en: "Matrix", it: "Matrice" } },
  { href: "/tarot", icon: "tarot", label: { pl: "Tarot", en: "Tarot", it: "Tarocchi" } },
  { href: "/numerology", icon: "numerology", label: { pl: "Numerologia", en: "Numerology", it: "Numerologia" } },
  { href: "/calculator", icon: "calculator", label: { pl: "Kalkulator", en: "Calculator", it: "Calcolatore" } },
  { href: "/readings", icon: "reading", label: { pl: "Odczyty", en: "Readings", it: "Letture" } },
  { href: "/reports", icon: "journal", label: { pl: "Raporty HOV", en: "HOV reports", it: "Report di HOV" } },
  { href: "/calculators", icon: "calculator", label: { pl: "Kalkulatory", en: "Calculators", it: "Calcolatori" } },
  { href: "/matrix/energy", icon: "matrix", label: { pl: "Energie 1–22", en: "Energies 1–22", it: "Energie 1–22" } },
  { href: "/journal", icon: "journal", label: { pl: "Journal", en: "Journal", it: "Journal" } },
  { href: "/salon", icon: "users", label: { pl: "Salon", en: "Salon", it: "Salon" } },
  { href: "/social", icon: "social", label: { pl: "Social", en: "Social", it: "Social" } },
  { href: "/extra", icon: "plus", label: { pl: "Extra", en: "Extra", it: "Extra" } },
  { href: "/today", icon: "moon", label: { pl: "Dziś", en: "Today", it: "Oggi" } },
  { href: "/wardrobe", icon: "atelier", label: { pl: "Garderoba", en: "Wardrobe", it: "Guardaroba" } },
  { href: "/fitting", icon: "eye", label: { pl: "Przymierzalnia", en: "Fitting room", it: "Camerino" } },
  { href: "/velvet", icon: "heart", label: { pl: "Velvet Rope", en: "Velvet Rope", it: "Velvet Rope" } },
  { href: "/gifts", icon: "gift", label: { pl: "Prezenty", en: "Gifts", it: "Regali" } },
  { href: "/drops", icon: "drops", label: { pl: "Dropy", en: "Drops", it: "Drop" } },
  { href: "/account", icon: "account", label: { pl: "Konto", en: "Account", it: "Account" } },
  { href: "/account/profile", icon: "moon", label: { pl: "Mój profil astralny", en: "My astral profile", it: "Il mio profilo astrale" } },
  { href: "/hovapp", icon: "venus", label: { pl: "HOV APP", en: "HOV APP", it: "HOV APP" } },
];
