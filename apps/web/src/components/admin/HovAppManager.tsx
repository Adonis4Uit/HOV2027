"use client";
import { NumInput } from "@/components/ui/NumInput";
import { SIGNS } from "@hov/astro/zodiac";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { hereAdmin } from "@/lib/desks";
import { eurOf } from "@/lib/money";
import { APP_SKINS, SKIN_SWATCH } from "@/lib/app-skins";
import { APP_COST_KEYS, type AppPlans, type AuthProviders, type HovAppSettings } from "@/lib/settings";
import { HovAppData, type AdminAppMember, type AdminAppOrder } from "./HovAppData";
import { TestMode } from "./TestMode";
import { AccessEditor } from "./AccessEditor";
import { AreasEditor, PromoEditor } from "./AreasEditor";
import { FileManager } from "./FileManager";
import { FILES_DEFAULT, type FilesSettings } from "@/lib/files-settings";
import { APP_AREAS_DEFAULT, type AppAreas } from "@/lib/app-areas";
import { APP_PROMO_DEFAULT, type AppPromo } from "@/lib/app-promo";
import { TestLab } from "./TestLab";
import { CLOTHES, CUT_OPTIONS, GARMENT_CATEGORIES, GARMENT_FINISHES, GARMENT_PATTERNS, GARMENT_SHAPES, SAMPLE_GARMENTS, type Garment, type GarmentCategory, type Views } from "@/lib/tryon";
import { ADVICE_UI, CLOTH_UI, CUT_FIELDS, CUT_LABELS, CUT_UI, FABRIC_LABELS, FLARE_ON, PATTERN_LABELS } from "@/lib/tryon-labels";
import { ImageUploader } from "./ImageUploader";
import { AppDesignEditor } from "./AppDesignEditor";
import { FeaturesEditor } from "./FeaturesEditor";
import { OfflineEditor } from "./OfflineEditor";
import { APP_OFFLINE_DEFAULT, type AppOffline } from "@/lib/app-offline";
import { FEATURES_DEFAULT, type Features } from "@/lib/features";
import { APP_BRAND_DEFAULT, type AppBrand } from "@/lib/app-brand";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, labelClass, textareaClass } from "./ui";

const L = {
  it: {
    lead: "La seconda dashboard: tutto ciò che riguarda la HOV APP (/hovapp) e il camerino 3D. Ogni cosa qui si accende, si spegne e si modifica senza toccare il codice.",
    tabs: { files: "File dell'app", areas: "Aree e livelli", promo: "Promozioni", ai: "Intelligenza artificiale", overview: "Panoramica", design: "Skin e design dell'app", features: "Funzioni extra", offline: "Senza internet", links: "Collegamenti", look: "Aspetto e logo", fitting: "Camerino 3D", pieces: "Capi del camerino", prices: "Prezzi e pagamenti", access: "Accesso: gratis o a pagamento", tests: "Prove e profili di prova", data: "Utenti e ordini", signin: "Accesso Google / Facebook" },
    lookLead: "L'aspetto dell'app: le skin tra cui scegliere, il logo, la tenda del camerino e la fascia in home.",
    skinsTitle: "Skin attive", skinsHelp: "Accendi le skin che chi usa l'app può scegliere (in Io › Aspetto). Quella predefinita resta sempre disponibile.", skinDefault: "predefinita", makeDefault: "Rendi predefinita", scannerTitle: "Self scanner", scannerV2: "Nuovo: automatico, con riconoscimento del viso", scannerClassic: "Classico: punti scelti a mano", scannerHelp: "Puoi tornare al primo scanner in qualsiasi momento: resta disponibile.", skinPicker: "Lascia scegliere la skin a chi usa l'app", skinPickerHelp: "Spento: tutti vedono solo la skin predefinita.",
    skinNames: { venus: "Venere (viola e oro)", midnight: "Mezzanotte (zaffiro)", emerald: "Smeraldo", rosegold: "Oro rosa", obsidian: "Ossidiana (nero e oro)", aurora: "Aurora (menta e viola)", cobalt: "Nero cobalto (predefinita)", garnet: "Granato (vino e oro)", pearl: "Perla nera (argento)", graphite: "Grafite (pro, sobria)", navy: "Blu navy (pro, sobria)", stone: "Pietra (pro, sobria)", glassice: "Vetro ghiaccio", glassrose: "Vetro rosa", glasssmoke: "Vetro fumé", silk: "Seta 2026 (prugna, rosa e champagne)", marble: "Marmo nero (nero e oro)", nacre: "Madreperla (viola e perla)", champagne: "Seta champagne", damask: "Damasco rubino", linen: "Lino e salvia (sobria)" },
    curtain: "Tenda del camerino", curtainHelp: "All'apertura del camerino (sito e app) due tende si aprono come in un camerino vero.", curtainTone: "Colore della tenda", tones: { plum: "Prugna", noir: "Nero", ivory: "Avorio", emerald: "Smeraldo" }, curtainEvery: "Ogni volta", curtainEveryHelp: "Spento: una volta per visita.",
    logo: "Icona dell'app (facoltativa)", logoHelp: "Sostituisce il marchio S con la croce di Venere nel logo «HOV · APP». Quadrata, almeno 256 px. Le scritte si cambiano in Admin › Testi › HovApp (logoTop, logoSub).",
    homeBanner: "Fascia «Scanner e camerino» in home dell'app", homeBannerHelp: "Due riquadri con immagine sotto il cielo di oggi. Immagini: Admin › Immagini › HOV APP.",
    save: "Salva", upload: "Carica immagine", uploading: "Caricamento…", add: "Aggiungi capo", remove: "Elimina", up: "Su", down: "Giù", close: "Chiudi", edit: "Modifica", hidden: "nascosto", sample: "esempio",
    linksLead: "Dove compare il collegamento alla HOV APP sul sito.",
    menu: "Menu hamburger (solo telefono)", menuHelp: "Voce in evidenza nel menu a tendina su telefono. Non compare nel menu principale del desktop.",
    banner: "Banner in fondo alla home", bannerHelp: "Fascia finale della home, su telefono e desktop. Testi: Admin › Testi › HovApp (banner…).",
    dock: "Menu a ventaglio", dockHelp: "Il pulsante ♀ in basso a destra: aggiunge la voce HOV APP.",
    account: "Menu a tendina utente", accountHelp: "Nel menu che si apre dall'icona del profilo.",
    bannerImage: "Immagine del banner (facoltativa)", imgHelp: "JPG, PNG o WebP. Senza immagine resta lo sfondo viola.",
    fittingLead: "Come si apre il camerino per chi visita.",
    mannequin: "Manichino predefinito", couture: "Couture (scolpito)", classic: "Classico (snodato)", scan: "Realistico (da foto)", scanOn: "Manichino realistico da foto (beta)", scanHelp: "Terza scelta nel camerino: il corpo ricostruito in 3D dalle foto del manichino. Sta fermo (niente pose) e le maniche non vengono disegnate; i capi sono adattati dal modello Couture.",
    own: "«Prova un tuo capo»", ownHelp: "Chi visita fotografa un capo: il sito lo scontorna e lo fa indossare al manichino (resta solo nel suo telefono).",
    snaps: "Foto del look", snapsHelp: "Pulsante per salvare o condividere l'immagine del look.",
    section: "La pagina /fitting si accende e si spegne in Sezioni e moduli.",
    piecesLead: "I capi che il manichino può indossare. Finché non salvi, il sito mostra i capi d'esempio (generati per i test, non sono prodotti del negozio).",
    notSaved: "Stai vedendo i capi d'esempio: salva per renderli tuoi e modificarli.",
    loadSamples: "Ricarica gli esempi", confirmSamples: "Sostituire l'elenco con i 12 capi d'esempio?", confirmDel: "Eliminare questo capo?",
    slug: "Codice (lettere minuscole, numeri, trattini)", name: "Nome", note: "Descrizione breve", style: "Stile che riflette", category: "Categoria", shape: "Forma 3D", gender: "Per", female: "Donna", male: "Uomo", unisex: "Entrambi",
    color: "Colore", color2: "Secondo colore", finish: "Tessuto / finitura", venus: "Segni di Venere (il primo è il principale)", packshot: "Packshot", rendersF: "Foto indossato · donna (fronte, lato, retro)", rendersM: "Foto indossato · uomo (fronte, lato, retro)",
    product: "Codice del capo in negozio (facoltativo)", visible: "Visibile", isSample: "Segna come esempio",
    welcome: "Crediti di benvenuto", premiumCredits: "Crediti in regalo con Premium", premiumReports: "Report inclusi ogni mese nel Premium (0 = nessuno)", costsTitle: "Quanto costa aprire (in crediti; con Premium è gratis)", costsMoved: "Cosa costa e cosa è gratis, per ogni funzione, ora si imposta qui:", costs: { selfscan: "Self scanner completo", matrix: "Matrice completa", compat: "Compatibilità", tarot: "Stesa dei tarocchi" }, continueWith: "Mostra «Continua con»", signinLead: "Pulsanti di accesso con altri account, sul sito e nella HOV APP. Nome ed email arrivano dall'account scelto e il profilo si crea da solo. Accendi un pulsante solo dopo aver attivato lo stesso provider in Supabase, altrimenti il pulsante dà errore.", signinSteps: ["Google: console.cloud.google.com › API e servizi › Credenziali › crea «ID client OAuth» (applicazione web).", "Come URI di reindirizzamento autorizzato incolla quello che Supabase mostra in Authentication › Sign In / Providers › Google (finisce con /auth/v1/callback).", "In Supabase incolla ID client e segreto, salva, poi accendi qui il pulsante.", "Facebook: developers.facebook.com › crea un'app › Facebook Login; stesso URI di reindirizzamento; ID app e segreto in Supabase › Providers › Facebook.", "Le chiavi vanno solo in Supabase: non incollarle mai in chat."],
    pricesLead: "I prezzi si impostano in PLN. Per ognuno puoi mettere anche il prezzo in euro: se lo lasci vuoto si calcola dal cambio NBP del giorno, anche al pagamento. Chi usa l'app da fuori Polonia vede subito gli euro. Testi dei piani: Admin › Testi › HovApp.", monthly: "Premium mensile (PLN)", yearly: "Premium annuale (PLN)", monthlyEur: "Premium mensile (EUR)", yearlyEur: "Premium annuale (EUR)", eurEmpty: "vuoto = dal cambio", eurAll: "Tutti gli euro dal cambio", rateNow: "Cambio di oggi: 1 € = {r} zł", packs: "Pacchetti di crediti", credits: "crediti", addPack: "Aggiungi pacchetto", payments: "Pagamenti attivi nell'app", paymentsHelp: "Spento: l'app mostra i piani come «in arrivo».",
    dataLead: "Utenti dell'app, crediti, Premium e ordini compariranno qui quando il database dell'app sarà attivato (in attesa della tua conferma).",
    stats: { pieces: "Capi nel camerino", visible: "Visibili", own: "Con foto indossato", links: "Collegamenti attivi" },
    cats: { dress: "Abito", top: "Top", jacket: "Giacca", coat: "Cappotto", trousers: "Pantaloni", skirt: "Gonna", hat: "Cappello", shoes: "Scarpe", jewelry: "Gioiello" },
  },
  en: {
    lead: "The second dashboard: everything about the HOV APP (/hovapp) and the 3D fitting room. Each thing here can be switched on, off and edited without touching code.",
    tabs: { files: "App files", areas: "Areas & levels", promo: "Promotions", ai: "AI", overview: "Overview", design: "App skins & design", features: "Extra features", offline: "Without internet", links: "Links", look: "Look & logo", fitting: "3D fitting room", pieces: "Fitting-room pieces", prices: "Prices & payments", access: "Access: free or paid", tests: "Tests & test profiles", data: "Members & orders", signin: "Google / Facebook sign-in" },
    lookLead: "How the app looks: the skins to choose from, the logo, the fitting-room curtain and the band on the home screen.",
    skinsTitle: "Skins switched on", skinsHelp: "Switch on the skins members may choose (in Me › Look). The default one is always available.", skinDefault: "default", makeDefault: "Make default", scannerTitle: "Self scanner", scannerV2: "New: automatic, with face detection", scannerClassic: "Classic: points set by hand", scannerHelp: "You can go back to the first scanner at any time: it stays available.", skinPicker: "Let members choose their skin", skinPickerHelp: "Off: everyone sees the default skin only.",
    skinNames: { venus: "Venus (plum and gold)", midnight: "Midnight (sapphire)", emerald: "Emerald", rosegold: "Rose gold", obsidian: "Obsidian (black and gold)", aurora: "Aurora (mint and violet)", cobalt: "Cobalt black (default)", garnet: "Garnet (wine and gold)", pearl: "Black pearl (silver)", graphite: "Graphite (pro, sober)", navy: "Navy (pro, sober)", stone: "Stone (pro, sober)", glassice: "Ice glass", glassrose: "Rose glass", glasssmoke: "Smoked glass", silk: "Silk 2026 (plum, rose and champagne)", marble: "Black marble (black and gold)", nacre: "Mother-of-pearl (violet and pearl)", champagne: "Champagne silk", damask: "Ruby damask", linen: "Linen and sage (sober)" },
    curtain: "Fitting-room curtain", curtainHelp: "When the fitting room opens (site and app) two curtains part like in a real one.", curtainTone: "Curtain colour", tones: { plum: "Plum", noir: "Black", ivory: "Ivory", emerald: "Emerald" }, curtainEvery: "Every time", curtainEveryHelp: "Off: once per visit.",
    logo: "App icon (optional)", logoHelp: "Replaces the S with the Venus cross in the “HOV · APP” logo. Square, at least 256 px. The words are edited in Admin › Texts › HovApp (logoTop, logoSub).",
    homeBanner: "“Scanner and fitting room” band on the app home", homeBannerHelp: "Two picture tiles under today's sky. Pictures: Admin › Images › HOV APP.",
    save: "Save", upload: "Upload a picture", uploading: "Uploading…", add: "Add a piece", remove: "Delete", up: "Up", down: "Down", close: "Close", edit: "Edit", hidden: "hidden", sample: "sample",
    linksLead: "Where the link to the HOV APP appears on the site.",
    menu: "Hamburger menu (phones only)", menuHelp: "A highlighted entry in the phone menu. It does not appear in the desktop main menu.",
    banner: "Banner at the bottom of the home page", bannerHelp: "The last band of the home page, on phones and desktop. Words: Admin › Texts › HovApp (banner…).",
    dock: "Fan menu", dockHelp: "The ♀ button at the bottom right: adds the HOV APP entry.",
    account: "User dropdown", accountHelp: "In the menu that opens from the profile icon.",
    bannerImage: "Banner picture (optional)", imgHelp: "JPG, PNG or WebP. Without a picture the violet background stays.",
    fittingLead: "How the fitting room opens for visitors.",
    mannequin: "Default mannequin", couture: "Couture (sculpted)", classic: "Classic (jointed)", scan: "Realistic (from a photo)", scanOn: "Realistic mannequin from a photo (beta)", scanHelp: "A third choice in the fitting room: the body rebuilt in 3D from the mannequin photos. It stands still (no poses) and sleeves are not drawn; pieces are fitted from the Couture model.",
    own: "“Try your own piece”", ownHelp: "Visitors photograph a piece: the site cuts it out and the mannequin wears it (it stays on their phone only).",
    snaps: "Look pictures", snapsHelp: "The button that saves or shares a picture of the look.",
    section: "The /fitting page is switched on and off in Sections & modules.",
    piecesLead: "The pieces the mannequin can wear. Until you save, the site shows the sample pieces (made for testing, they are not shop products).",
    notSaved: "You are looking at the samples: save to make them yours and edit them.",
    loadSamples: "Reload the samples", confirmSamples: "Replace the list with the 12 sample pieces?", confirmDel: "Delete this piece?",
    slug: "Code (lowercase letters, numbers, dashes)", name: "Name", note: "Short description", style: "Style it stands for", category: "Category", shape: "3D shape", gender: "For", female: "Woman", male: "Man", unisex: "Both",
    color: "Colour", color2: "Second colour", finish: "Fabric / finish", venus: "Venus signs (the first is the main one)", packshot: "Packshot", rendersF: "Worn photos · woman (front, side, back)", rendersM: "Worn photos · man (front, side, back)",
    product: "Shop piece code (optional)", visible: "Visible", isSample: "Mark as a sample",
    welcome: "Welcome credits", premiumCredits: "Credits given with Premium", premiumReports: "Reports included every month in Premium (0 = none)", costsTitle: "What opening costs (credits; free with Premium)", costsMoved: "What costs what and what is free, for each feature, is now set here:", costs: { selfscan: "Full self scanner", matrix: "Full Matrix", compat: "Compatibility", tarot: "Tarot spread" }, continueWith: "Show “Continue with”", signinLead: "Sign-in buttons for other accounts, on the site and in the HOV APP. Name and e-mail come from the chosen account and the profile is created by itself. Switch a button on only after the same provider is enabled in Supabase, otherwise the button gives an error.", signinSteps: ["Google: console.cloud.google.com › APIs & Services › Credentials › create an “OAuth client ID” (web application).", "As authorised redirect URI paste the one Supabase shows in Authentication › Sign In / Providers › Google (it ends with /auth/v1/callback).", "In Supabase paste the client ID and secret, save, then switch the button on here.", "Facebook: developers.facebook.com › create an app › Facebook Login; the same redirect URI; app ID and secret in Supabase › Providers › Facebook.", "Keys go only into Supabase: never paste them in a chat."],
    pricesLead: "Prices are set in PLN. For each one you can also set the euro price: leave it empty and it is worked out from the day's NBP rate, at payment too. People using the app outside Poland see euro straight away. Plan texts: Admin › Texts › HovApp.", monthly: "Premium monthly (PLN)", yearly: "Premium yearly (PLN)", monthlyEur: "Premium monthly (EUR)", yearlyEur: "Premium yearly (EUR)", eurEmpty: "empty = from the rate", eurAll: "All euro prices from the rate", rateNow: "Today's rate: €1 = {r} zł", packs: "Credit packs", credits: "credits", addPack: "Add a pack", payments: "Payments on in the app", paymentsHelp: "Off: the app shows the plans as “coming soon”.",
    dataLead: "App members, credits, Premium and orders will appear here once the app database is switched on (waiting for your confirmation).",
    stats: { pieces: "Pieces in the fitting room", visible: "Visible", own: "With worn photos", links: "Links on" },
    cats: { dress: "Dress", top: "Top", jacket: "Jacket", coat: "Coat", trousers: "Trousers", skirt: "Skirt", hat: "Hat", shoes: "Shoes", jewelry: "Jewellery" },
  },
  pl: {
    lead: "Drugi panel: wszystko, co dotyczy HOV APP (/hovapp) i przymierzalni 3D. Każdą rzecz można tu włączyć, wyłączyć i edytować bez dotykania kodu.",
    tabs: { files: "Pliki aplikacji", areas: "Obszary i poziomy", promo: "Promocje", ai: "Sztuczna inteligencja", overview: "Podsumowanie", design: "Skórki i projekt aplikacji", features: "Funkcje dodatkowe", offline: "Bez internetu", links: "Odnośniki", look: "Wygląd i logo", fitting: "Przymierzalnia 3D", pieces: "Rzeczy w przymierzalni", prices: "Ceny i płatności", access: "Dostęp: darmowe czy płatne", tests: "Testy i profile testowe", data: "Użytkownicy i zamówienia", signin: "Logowanie Google / Facebook" },
    lookLead: "Wygląd aplikacji: skórki do wyboru, logo, kotara przymierzalni i pas na ekranie głównym.",
    skinsTitle: "Włączone skórki", skinsHelp: "Włącz skórki, które użytkownicy mogą wybrać (w Ja › Wygląd). Domyślna jest zawsze dostępna.", skinDefault: "domyślna", makeDefault: "Ustaw jako domyślną", scannerTitle: "Self scanner", scannerV2: "Nowy: automatyczny, z rozpoznawaniem twarzy", scannerClassic: "Klasyczny: punkty wybierane ręcznie", scannerHelp: "Do pierwszego skanera można wrócić w każdej chwili: zostaje dostępny.", skinPicker: "Pozwól użytkownikom wybierać skórkę", skinPickerHelp: "Wyłączone: wszyscy widzą tylko domyślną skórkę.",
    skinNames: { venus: "Wenus (śliwka i złoto)", midnight: "Północ (szafir)", emerald: "Szmaragd", rosegold: "Różowe złoto", obsidian: "Obsydian (czerń i złoto)", aurora: "Zorza (mięta i fiolet)", cobalt: "Czerń kobaltowa (domyślna)", garnet: "Granat (wino i złoto)", pearl: "Czarna perła (srebro)", graphite: "Grafit (pro, stonowana)", navy: "Navy (pro, stonowana)", stone: "Kamień (pro, stonowana)", glassice: "Szkło lodowe", glassrose: "Szkło różane", glasssmoke: "Szkło dymione", silk: "Jedwab 2026 (śliwka, róż i szampan)", marble: "Czarny marmur (czerń i złoto)", nacre: "Masa perłowa (fiolet i perła)", champagne: "Jedwab szampański", damask: "Rubinowy adamaszek", linen: "Len i szałwia (stonowana)" },
    curtain: "Kotara przymierzalni", curtainHelp: "Przy otwarciu przymierzalni (strona i aplikacja) dwie kotary rozsuwają się jak w prawdziwej.", curtainTone: "Kolor kotary", tones: { plum: "Śliwka", noir: "Czerń", ivory: "Kość słoniowa", emerald: "Szmaragd" }, curtainEvery: "Za każdym razem", curtainEveryHelp: "Wyłączone: raz na wizytę.",
    logo: "Ikona aplikacji (opcjonalna)", logoHelp: "Zastępuje S z krzyżem Wenus w logo „HOV · APP”. Kwadrat, co najmniej 256 px. Napisy zmienisz w Admin › Teksty › HovApp (logoTop, logoSub).",
    homeBanner: "Pas „Skaner i przymierzalnia” na ekranie głównym aplikacji", homeBannerHelp: "Dwa kafle ze zdjęciem pod dzisiejszym niebem. Obrazy: Admin › Obrazy › HOV APP.",
    save: "Zapisz", upload: "Dodaj obraz", uploading: "Wysyłanie…", add: "Dodaj rzecz", remove: "Usuń", up: "W górę", down: "W dół", close: "Zamknij", edit: "Edytuj", hidden: "ukryte", sample: "przykład",
    linksLead: "Gdzie na stronie pojawia się odnośnik do HOV APP.",
    menu: "Menu hamburger (tylko telefon)", menuHelp: "Wyróżniona pozycja w menu na telefonie. Nie pojawia się w głównym menu na komputerze.",
    banner: "Baner na dole strony głównej", bannerHelp: "Ostatni pas strony głównej, na telefonie i komputerze. Teksty: Admin › Teksty › HovApp (banner…).",
    dock: "Menu wachlarzowe", dockHelp: "Przycisk ♀ w prawym dolnym rogu: dodaje pozycję HOV APP.",
    account: "Menu użytkownika", accountHelp: "W menu otwieranym z ikony profilu.",
    bannerImage: "Obraz baneru (opcjonalny)", imgHelp: "JPG, PNG lub WebP. Bez obrazu zostaje fioletowe tło.",
    fittingLead: "Jak przymierzalnia otwiera się dla odwiedzających.",
    mannequin: "Domyślny manekin", couture: "Couture (rzeźbiony)", classic: "Klasyczny (przegubowy)", scan: "Realistyczny (ze zdjęcia)", scanOn: "Realistyczny manekin ze zdjęcia (beta)", scanHelp: "Trzeci wybór w przymierzalni: sylwetka odtworzona w 3D ze zdjęć manekina. Stoi nieruchomo (bez póz), a rękawy nie są rysowane; rzeczy są dopasowane z modelu Couture.",
    own: "„Przymierz własną rzecz”", ownHelp: "Odwiedzający fotografuje rzecz: strona ją wycina i manekin ją zakłada (zostaje tylko w jego telefonie).",
    snaps: "Zdjęcia stylizacji", snapsHelp: "Przycisk zapisujący lub udostępniający zdjęcie stylizacji.",
    section: "Stronę /fitting włącza się i wyłącza w Sekcjach i modułach.",
    piecesLead: "Rzeczy, które manekin może założyć. Dopóki nie zapiszesz, strona pokazuje przykłady (zrobione do testów, to nie są produkty ze sklepu).",
    notSaved: "Widzisz przykłady: zapisz, aby stały się twoje i dały się edytować.",
    loadSamples: "Wczytaj przykłady ponownie", confirmSamples: "Zastąpić listę 12 przykładowymi rzeczami?", confirmDel: "Usunąć tę rzecz?",
    slug: "Kod (małe litery, cyfry, myślniki)", name: "Nazwa", note: "Krótki opis", style: "Styl, który wyraża", category: "Kategoria", shape: "Kształt 3D", gender: "Dla", female: "Kobieta", male: "Mężczyzna", unisex: "Oboje",
    color: "Kolor", color2: "Drugi kolor", finish: "Tkanina / wykończenie", venus: "Znaki Wenus (pierwszy jest główny)", packshot: "Packshot", rendersF: "Zdjęcia na sylwetce · kobieta (przód, bok, tył)", rendersM: "Zdjęcia na sylwetce · mężczyzna (przód, bok, tył)",
    product: "Kod rzeczy w sklepie (opcjonalnie)", visible: "Widoczne", isSample: "Oznacz jako przykład",
    welcome: "Kredyty powitalne", premiumCredits: "Kredyty w prezencie z Premium", premiumReports: "Raporty w cenie Premium co miesiąc (0 = brak)", costsTitle: "Ile kosztuje otwarcie (kredyty; z Premium bezpłatnie)", costsMoved: "Co kosztuje, a co jest darmowe, dla każdej funkcji, ustawiasz teraz tutaj:", costs: { selfscan: "Pełny self scanner", matrix: "Pełna Matryca", compat: "Zgodność", tarot: "Rozkład tarota" }, continueWith: "Pokaż „Kontynuuj z”", signinLead: "Przyciski logowania innymi kontami, na stronie i w HOV APP. Imię i e-mail pochodzą z wybranego konta, a profil tworzy się sam. Włącz przycisk dopiero po włączeniu tego samego dostawcy w Supabase, inaczej przycisk zwróci błąd.", signinSteps: ["Google: console.cloud.google.com › Interfejsy API i usługi › Dane logowania › utwórz „Identyfikator klienta OAuth” (aplikacja internetowa).", "Jako autoryzowany URI przekierowania wklej ten, który Supabase pokazuje w Authentication › Sign In / Providers › Google (kończy się na /auth/v1/callback).", "W Supabase wklej identyfikator klienta i sekret, zapisz, potem włącz przycisk tutaj.", "Facebook: developers.facebook.com › utwórz aplikację › Facebook Login; ten sam URI przekierowania; identyfikator aplikacji i sekret w Supabase › Providers › Facebook.", "Klucze trafiają tylko do Supabase: nigdy nie wklejaj ich na czacie."],
    pricesLead: "Ceny ustawiasz w PLN. Do każdej możesz dodać cenę w euro: jeśli zostawisz pustą, liczy się ją po kursie NBP z dnia, także przy płatności. Kto korzysta z aplikacji spoza Polski, widzi od razu euro. Teksty planów: Admin › Teksty › HovApp.", monthly: "Premium miesięcznie (PLN)", yearly: "Premium rocznie (PLN)", monthlyEur: "Premium miesięcznie (EUR)", yearlyEur: "Premium rocznie (EUR)", eurEmpty: "puste = z kursu", eurAll: "Wszystkie euro z kursu", rateNow: "Kurs dziś: 1 € = {r} zł", packs: "Pakiety kredytów", credits: "kredytów", addPack: "Dodaj pakiet", payments: "Płatności włączone w aplikacji", paymentsHelp: "Wyłączone: aplikacja pokazuje plany jako „wkrótce”.",
    dataLead: "Użytkownicy aplikacji, kredyty, Premium i zamówienia pojawią się tutaj po włączeniu bazy danych aplikacji (czeka na twoje potwierdzenie).",
    stats: { pieces: "Rzeczy w przymierzalni", visible: "Widoczne", own: "Ze zdjęciami na sylwetce", links: "Aktywne odnośniki" },
    cats: { dress: "Sukienka", top: "Top", jacket: "Marynarka", coat: "Płaszcz", trousers: "Spodnie", skirt: "Spódnica", hat: "Kapelusz", shoes: "Buty", jewelry: "Biżuteria" },
  },
} as const;
type Lang = keyof typeof L;
export const hovAppLead = (locale: string) => (L[locale as Lang] ?? L.en).lead;

const LANGS = ["pl", "en", "it"] as const;
const TABS = ["overview", "design", "features", "offline", "ai", "areas", "access", "promo", "prices", "tests", "files", "data", "links", "look", "fitting", "pieces", "signin"] as const;
const viewsToList = (v?: Views) => [v?.front, v?.side, v?.back].filter((x): x is string => !!x);
const listToViews = (l: string[]): Views | undefined => (l.length ? { front: l[0], side: l[1], back: l[2] } : undefined);

function Switch({ on, set, label, help }: { on: boolean; set: (v: boolean) => void; label: string; help?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 border-b border-black/5 py-3.5 last:border-0 dark:border-white/10">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {help && <span className="mt-0.5 block text-xs leading-relaxed text-black/50 dark:text-white/50">{help}</span>}
      </span>
      <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
      </button>
    </label>
  );
}

/** How the fitting room opens. */
const OPEN_UI = {
  en: { label: "Always open on the bare mannequin (woman, photo view)", help: "On: every visit starts from the bare female mannequin in photo view, nothing worn. Off: the last look comes back, in 3D." },
  it: { label: "Apri sempre sul manichino nudo (donna, vista foto)", help: "Acceso: ogni visita parte dal manichino donna senza abiti, in vista foto. Spento: torna l'ultimo look, in 3D." },
  pl: { label: "Zawsze otwieraj na pustym manekinie (kobieta, widok foto)", help: "Włączone: każda wizyta zaczyna się od pustego manekina kobiecego w widoku foto. Wyłączone: wraca ostatni look, w 3D." },
} as const;

export function HovAppManager({ initial, savedLabel, errorLabel, fontClass, inApp = false, startTab, eurRate = 4.3, aiPanel }: { aiPanel?: React.ReactNode; fontClass?: string; inApp?: boolean; startTab?: string; eurRate?: number; initial: { brand?: AppBrand; features?: Features; app: HovAppSettings; plans: AppPlans; areas?: AppAreas; promo?: AppPromo; offline?: AppOffline; files?: FilesSettings; garments: Garment[]; saved: boolean; providers: AuthProviders; orders: AdminAppOrder[]; members: AdminAppMember[]; testMode: { site: boolean; app: boolean }; myEmail: string; admin: boolean }; savedLabel: string; errorLabel: string }) {
  const locale = useLocale();
  const t = L[locale as Lang] ?? L.en;
  const cl = (locale === "it" || locale === "pl" ? locale : "en") as "it" | "en" | "pl";
  const toast = useToast();
  const router = useRouter();
  const up = { upload: t.upload, uploading: t.uploading, help: "" };
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<(typeof TABS)[number]>(((TABS as readonly string[]).includes(startTab ?? "") ? startTab : "overview") as (typeof TABS)[number]);
  const [app, setApp] = useState(initial.app);
  const [savedSkin, setSavedSkin] = useState(initial.app.skin);
  /** A new default palette reaches everyone: picks made before it are ignored (skinRev). */
  const appValue = () => ({ ...app, skinsV: 4, skinRev: app.skin !== savedSkin ? Date.now() : app.skinRev });
  const [plans, setPlans] = useState(initial.plans);
  // Access rules are saved from their own tab: keep them current here, so saving prices never brings old ones back.
  useEffect(() => setPlans((p) => ({ ...p, gates: initial.plans.gates, scanFree: initial.plans.scanFree, costs: initial.plans.costs })), [initial.plans]);
  const [prov, setProv] = useState(initial.providers);
  const [list, setList] = useState<Garment[]>(() => [...initial.garments].sort((a, b) => a.sort - b.sort));
  const [saved, setSaved] = useState(initial.saved);
  const [open, setOpen] = useState<string | null>(null);

  const save = (key: "hov_app" | "app_plans" | "tryon_garments" | "auth_providers", value: unknown, after?: () => void) =>
    start(async () => {
      const r = await setSetting(key, value);
      toast(r.ok ? savedLabel : `${errorLabel} (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error");
      if (r.ok) {
        after?.();
        router.refresh();
      }
    });
  const savePieces = () => {
    const slugs = list.map((g) => g.slug);
    const bad = list.find((g) => !/^[a-z0-9-]{1,60}$/.test(g.slug)) ?? list.find((g, i) => slugs.indexOf(g.slug) !== i);
    if (bad) return toast(`${errorLabel}: ${t.slug} → “${bad.slug}”`, "error");
    save("tryon_garments", list.map((g, i) => ({ ...g, sort: i * 10 })), () => setSaved(true));
  };
  const patch = (id: string, p: Partial<Garment>) => setList((l) => l.map((g) => (g.id === id ? { ...g, ...p } : g)));
  const move = (i: number, j: number) =>
    setList((l) => {
      if (j < 0 || j >= l.length) return l;
      const n = [...l];
      [n[i], n[j]] = [n[j]!, n[i]!];
      return n;
    });
  const add = () => {
    const id = `g-${Date.now().toString(36)}`;
    setList((l) => [{ id, slug: `piece-${l.length + 1}`, name: { pl: "", en: "", it: "" }, note: { pl: "", en: "", it: "" }, category: "dress", shape: null, gender: "female", packshot: null, color: "#6E1F2B", color2: null, finish: "satin", renders: {}, venus: [], style: { pl: "", en: "", it: "" }, product_slug: null, is_sample: false, visible: true, sort: -1 }, ...l]);
    setOpen(id);
  };
  const linksOn = [app.menu, app.banner, app.dock, app.account].filter(Boolean).length;
  const saveBar = (onClick: () => void) => (
    <div className="mt-5 flex justify-end">
      <button type="button" disabled={pending} onClick={onClick} className={btnPrimary}>{t.save}</button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="hov-tabs -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {TABS.map((k) => (
          <button key={k} type="button" onClick={() => (k === "ai" && !aiPanel ? router.push(hereAdmin("/admin/hovapp?tab=ai")) : setTab(k))} className={cn("h-10 shrink-0 rounded-full border px-4 text-[13px] transition", tab === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#111014]" : "border-black/10 hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/5")}>
            {t.tabs[k]}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {([[t.stats.pieces, list.length], [t.stats.visible, list.filter((g) => g.visible).length], [t.stats.own, list.filter((g) => viewsToList(g.renders.female).length + viewsToList(g.renders.male).length > 0).length], [t.stats.links, `${linksOn}/4`]] as const).map(([k, v]) => (
              <Card key={k}>
                <p className={labelClass}>{k}</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums">{v}</p>
              </Card>
            ))}
          </div>
          <Card>
            <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(["/hovapp", "/fitting", "/hovapp/fitting"] as const).map((h) => (
                <a key={h} href={`/${locale}${h}`} target="_blank" rel="noreferrer" className={btnGhost}>{h} ↗</a>
              ))}
            </div>
          </Card>
        </>
      )}

      {tab === "ai" && aiPanel}
      {tab === "features" && <FeaturesEditor initial={initial.features ?? FEATURES_DEFAULT} />}
      {tab === "offline" && <OfflineEditor initial={initial.offline ?? APP_OFFLINE_DEFAULT} on={(initial.features ?? FEATURES_DEFAULT).offline !== false} />}
      {tab === "access" && <AccessEditor initial={initial.plans} />}
      {tab === "areas" && <AreasEditor initial={initial.areas ?? APP_AREAS_DEFAULT} />}
      {tab === "promo" && <PromoEditor initial={initial.promo ?? APP_PROMO_DEFAULT} />}
      {tab === "files" && <FileManager initial={initial.files ?? FILES_DEFAULT} admin={initial.admin} root="app" />}
      {tab === "tests" && (
        <>
          <TestLab plans={{ monthly: initial.plans.monthly, yearly: initial.plans.yearly, packs: initial.plans.packs }} testMode={initial.testMode} />
          <TestMode scope="app" initial={initial.testMode} locale={locale} myEmail={initial.myEmail} admin={initial.admin} savedLabel={savedLabel} errorLabel={errorLabel} />
        </>
      )}
      {tab === "design" && <AppDesignEditor initial={initial.brand ?? APP_BRAND_DEFAULT} defaultSkin={app.skin} fontClass={fontClass} inApp={inApp} skinNames={t.skinNames} onPalette={(k) => { const next = { ...app, skin: k, skins: app.skins.includes(k) ? app.skins : [...app.skins, k], skinsV: 4, skinRev: Date.now() }; setApp(next); save("hov_app", next, () => setSavedSkin(k)); }} />}

      {tab === "links" && (
        <Card title={t.tabs.links}>
          <p className="mb-2 text-sm text-black/55 dark:text-white/55">{t.linksLead}</p>
          <Switch on={app.menu} set={(v) => setApp({ ...app, menu: v })} label={t.menu} help={t.menuHelp} />
          <Switch on={app.banner} set={(v) => setApp({ ...app, banner: v })} label={t.banner} help={t.bannerHelp} />
          <Switch on={app.dock} set={(v) => setApp({ ...app, dock: v })} label={t.dock} help={t.dockHelp} />
          <Switch on={app.account} set={(v) => setApp({ ...app, account: v })} label={t.account} help={t.accountHelp} />
          <Field label={t.bannerImage} className="mt-5">
            <ImageUploader value={app.bannerImage ? [app.bannerImage] : []} onChange={(v) => setApp({ ...app, bannerImage: v[v.length - 1] ?? "" })} folder="hovapp" max={1} labels={{ ...up, help: t.imgHelp }} />
          </Field>
          {saveBar(() => save("hov_app", appValue(), () => setSavedSkin(app.skin)))}
        </Card>
      )}

      {tab === "look" && (
        <Card title={t.tabs.look}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t.lookLead}</p>
          <p className={labelClass}>{t.skinsTitle}</p>
          <p className="mt-1 text-xs text-black/50 dark:text-white/50">{t.skinsHelp}</p>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {APP_SKINS.map((k) => {
              const w = SKIN_SWATCH[k], on = app.skins.includes(k) || app.skin === k, def = app.skin === k;
              return (
                <li key={k} className={cn("flex items-center gap-3 rounded-lg border p-2.5", def ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                  <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md" style={{ background: `radial-gradient(120% 80% at 50% 0%, ${w.halo}, ${w.bg} 70%)` }}>
                    <span className="absolute top-1/2 left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: w.accent }} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{t.skinNames[k]}</span>
                    {def ? <span className="text-xs text-[#8a6a35] dark:text-[#C6A15B]">{t.skinDefault}</span> : <button type="button" onClick={() => setApp({ ...app, skin: k, skins: app.skins.includes(k) ? app.skins : [...app.skins, k] })} className="text-xs underline underline-offset-2 opacity-70 hover:opacity-100">{t.makeDefault}</button>}
                  </span>
                  <button type="button" role="switch" aria-checked={on} aria-label={t.skinNames[k]} disabled={def} onClick={() => setApp({ ...app, skins: on ? app.skins.filter((x) => x !== k) : [...app.skins, k] })} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
                    <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-5 border-t border-black/5 pt-4 dark:border-white/10">
            <p className={labelClass}>{t.scannerTitle}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["v2", "classic"] as const).map((k) => (
                <button key={k} type="button" onClick={() => setApp({ ...app, scanner: k })} className={cn(btnGhost, "h-auto min-h-10 py-2 text-left", app.scanner === k && "border-[#B08D57] bg-[#B08D57]/10")}>{k === "v2" ? t.scannerV2 : t.scannerClassic}</button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-black/50 dark:text-white/50">{t.scannerHelp}</p>
          </div>
          <div className="mt-4">
            <Switch on={app.skinPicker} set={(v) => setApp({ ...app, skinPicker: v })} label={t.skinPicker} help={t.skinPickerHelp} />
            <Switch on={app.homeBanner} set={(v) => setApp({ ...app, homeBanner: v })} label={t.homeBanner} help={t.homeBannerHelp} />
            <Switch on={app.curtain} set={(v) => setApp({ ...app, curtain: v })} label={t.curtain} help={t.curtainHelp} />
            {app.curtain && (
              <div className="grid gap-4 py-3 sm:grid-cols-2">
                <Field label={t.curtainTone}>
                  <div className="flex flex-wrap gap-2">
                    {(["plum", "noir", "ivory", "emerald"] as const).map((k) => (
                      <button key={k} type="button" onClick={() => setApp({ ...app, curtainTone: k })} className={cn(btnGhost, app.curtainTone === k && "border-[#B08D57] bg-[#B08D57]/10")}>{t.tones[k]}</button>
                    ))}
                  </div>
                </Field>
                <Switch on={app.curtainEvery} set={(v) => setApp({ ...app, curtainEvery: v })} label={t.curtainEvery} help={t.curtainEveryHelp} />
              </div>
            )}
          </div>
          <Field label={t.logo} className="mt-5">
            <ImageUploader value={app.logo ? [app.logo] : []} onChange={(v) => setApp({ ...app, logo: v[v.length - 1] ?? "" })} folder="hovapp" max={1} labels={{ ...up, help: t.logoHelp }} />
          </Field>
          {saveBar(() => save("hov_app", appValue(), () => setSavedSkin(app.skin)))}
        </Card>
      )}

      {tab === "fitting" && (
        <Card title={t.tabs.fitting}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t.fittingLead} {t.section}</p>
          <Field label={t.mannequin}>
            <div className="flex flex-wrap gap-2">
              {(["couture", "classic", ...(app.scan ? (["scan"] as const) : [])] as const).map((m) => (
                <button key={m} type="button" onClick={() => setApp({ ...app, mannequin: m })} className={cn(btnGhost, app.mannequin === m && "border-[#B08D57] bg-[#B08D57]/10")}>{t[m]}</button>
              ))}
            </div>
          </Field>
          <div className="mt-3">
            <Switch on={app.scan} set={(v) => setApp({ ...app, scan: v, mannequin: !v && app.mannequin === "scan" ? "couture" : app.mannequin })} label={t.scanOn} help={t.scanHelp} />
            {app.scan && (
              <div className="grid gap-3 py-3 sm:grid-cols-2">
                <Field label={`GLB · ${t.female}`}><input className={inputClass} value={app.scanFemale} onChange={(e) => setApp({ ...app, scanFemale: e.target.value.trim() })} /></Field>
                <Field label={`GLB · ${t.male}`}><input className={inputClass} value={app.scanMale} onChange={(e) => setApp({ ...app, scanMale: e.target.value.trim() })} /></Field>
              </div>
            )}
            <Switch on={app.ownPieces} set={(v) => setApp({ ...app, ownPieces: v })} label={t.own} help={t.ownHelp} />
            <Switch on={app.snapshots} set={(v) => setApp({ ...app, snapshots: v })} label={t.snaps} help={t.snapsHelp} />
            <Switch on={app.fitOpen !== "last"} set={(v) => setApp({ ...app, fitOpen: v ? "photo" : "last" })} label={OPEN_UI[cl].label} help={OPEN_UI[cl].help} />
            <Switch on={app.photoCloth} set={(v) => setApp({ ...app, photoCloth: v })} label={CLOTH_UI[cl].label} help={CLOTH_UI[cl].help} />
            <Switch on={app.advice} set={(v) => setApp({ ...app, advice: v })} label={ADVICE_UI[cl].label} help={ADVICE_UI[cl].help} />
          </div>
          {app.advice && (
            <div className="mt-5 rounded-lg border border-black/10 p-4 dark:border-white/15">
              <p className="text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{ADVICE_UI[cl].looks}</p>
              <p className="mt-1 text-xs leading-relaxed text-black/50 dark:text-white/50">{ADVICE_UI[cl].looksHelp}</p>
              <div className="mt-3 space-y-2">
                {SIGNS.map((sg) => {
                  const cur = app.signLooks[sg] ?? [];
                  return (
                    <details key={sg} className="rounded-lg border border-black/10 px-3 py-2 dark:border-white/15">
                      <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                        <span className="capitalize">{sg}</span>
                        <span className="text-xs text-black/50 dark:text-white/50">{cur.length ? `${cur.length} · ${cur.map((x) => list.find((g) => g.slug === x)?.name[locale] || x).join(", ")}` : ADVICE_UI[cl].auto}</span>
                      </summary>
                      <div className="mt-3 flex flex-wrap gap-1.5 pb-1">
                        {list.map((g) => {
                          const on = cur.includes(g.slug);
                          return (
                            <button key={g.id} type="button" aria-pressed={on} onClick={() => setApp({ ...app, signLooks: { ...app.signLooks, [sg]: on ? cur.filter((x) => x !== g.slug) : [...cur, g.slug].slice(0, 8) } })}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${on ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/15 dark:border-white/20"}`}>
                              <span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: g.color }} /> {g.name[locale] || g.name.en || g.slug}
                            </button>
                          );
                        })}
                      </div>
                    </details>
                  );
                })}
              </div>
            </div>
          )}
          {saveBar(() => save("hov_app", appValue(), () => setSavedSkin(app.skin)))}
        </Card>
      )}

      {tab === "pieces" && (
        <Card title={t.tabs.pieces} action={<button type="button" onClick={add} className={btnGhost}>+ {t.add}</button>}>
          <p className="text-sm text-black/55 dark:text-white/55">{t.piecesLead}</p>
          {!saved && <p className="mt-3 rounded-md bg-[#B08D57]/12 px-3 py-2 text-sm">{t.notSaved}</p>}
          <ul className="mt-4 divide-y divide-black/5 dark:divide-white/10">
            {list.map((g, i) => {
              const isOpen = open === g.id;
              const shapes = (GARMENT_SHAPES as Record<string, readonly string[]>)[g.category];
              return (
                <li key={g.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <span className="h-12 w-10 shrink-0 overflow-hidden rounded border border-black/10 bg-cover bg-center dark:border-white/15" style={{ backgroundColor: g.color, backgroundImage: g.packshot ? `url(${g.packshot})` : undefined }} />
                    <button type="button" onClick={() => setOpen(isOpen ? null : g.id)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-medium">{g.name[locale] || g.name.en || g.slug}</span>
                      <span className="block truncate text-xs text-black/50 dark:text-white/50">
                        {t.cats[g.category]} · {t[g.gender]}{g.is_sample ? ` · ${t.sample}` : ""}{g.visible ? "" : ` · ${t.hidden}`}
                      </span>
                    </button>
                    <button type="button" aria-label={t.up} onClick={() => move(i, i - 1)} disabled={i === 0} className="h-9 w-9 rounded-md border border-black/10 disabled:opacity-30 dark:border-white/15">↑</button>
                    <button type="button" aria-label={t.down} onClick={() => move(i, i + 1)} disabled={i === list.length - 1} className="h-9 w-9 rounded-md border border-black/10 disabled:opacity-30 dark:border-white/15">↓</button>
                    <button type="button" onClick={() => setOpen(isOpen ? null : g.id)} className="hidden h-9 rounded-md border border-black/10 px-3 text-xs sm:block dark:border-white/15">{isOpen ? t.close : t.edit}</button>
                  </div>
                  {isOpen && (
                    <div className="mt-4 space-y-4 rounded-lg bg-black/[0.025] p-4 dark:bg-white/[0.04]">
                      <div className="grid gap-4 sm:grid-cols-3">
                        {LANGS.map((l) => (
                          <div key={l} className="space-y-3">
                            <Field label={`${t.name} · ${l.toUpperCase()}`}><input className={inputClass} value={g.name[l] ?? ""} onChange={(e) => patch(g.id, { name: { ...g.name, [l]: e.target.value } })} /></Field>
                            <Field label={`${t.note} · ${l.toUpperCase()}`}><textarea rows={2} className={textareaClass} value={g.note[l] ?? ""} onChange={(e) => patch(g.id, { note: { ...g.note, [l]: e.target.value } })} /></Field>
                            <Field label={`${t.style} · ${l.toUpperCase()}`}><input className={inputClass} value={g.style?.[l] ?? ""} onChange={(e) => patch(g.id, { style: { ...(g.style ?? {}), [l]: e.target.value } })} /></Field>
                          </div>
                        ))}
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Field label={t.slug}><input className={inputClass} value={g.slug} onChange={(e) => patch(g.id, { slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /></Field>
                        <Field label={t.category}>
                          <select className={inputClass} value={g.category} onChange={(e) => { const c = e.target.value as GarmentCategory; patch(g.id, { category: c, shape: (GARMENT_SHAPES as Record<string, readonly string[]>)[c]?.[0] ?? null }); }}>
                            {GARMENT_CATEGORIES.map((c) => <option key={c} value={c}>{t.cats[c]}</option>)}
                          </select>
                        </Field>
                        {shapes && (
                          <Field label={t.shape}>
                            <select className={inputClass} value={g.shape ?? shapes[0]} onChange={(e) => patch(g.id, { shape: e.target.value })}>
                              {shapes.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </Field>
                        )}
                        <Field label={t.gender}>
                          <select className={inputClass} value={g.gender} onChange={(e) => patch(g.id, { gender: e.target.value as Garment["gender"] })}>
                            {(["female", "male", "unisex"] as const).map((x) => <option key={x} value={x}>{t[x]}</option>)}
                          </select>
                        </Field>
                        <Field label={t.finish}>
                          <select className={inputClass} value={g.finish} onChange={(e) => patch(g.id, { finish: e.target.value as Garment["finish"] })}>
                            {GARMENT_FINISHES.map((x) => <option key={x} value={x}>{FABRIC_LABELS[x]?.[cl] ?? x}</option>)}
                          </select>
                        </Field>
                        {(CLOTHES as readonly string[]).includes(g.category) && (
                          <Field label={CUT_UI[cl].pattern}>
                            <select className={inputClass} value={g.pattern ?? "none"} onChange={(e) => patch(g.id, { pattern: e.target.value === "none" ? null : (e.target.value as Garment["pattern"]) })}>
                              {GARMENT_PATTERNS.map((x) => <option key={x} value={x}>{PATTERN_LABELS[x]?.[cl] ?? x}</option>)}
                            </select>
                          </Field>
                        )}
                        <Field label={t.color}><input type="color" className="h-10 w-full cursor-pointer rounded-md border border-black/10 dark:border-white/15" value={g.color} onChange={(e) => patch(g.id, { color: e.target.value })} /></Field>
                        <Field label={t.color2}><input type="color" className="h-10 w-full cursor-pointer rounded-md border border-black/10 dark:border-white/15" value={g.color2 ?? g.color} onChange={(e) => patch(g.id, { color2: e.target.value })} /></Field>
                        <Field label={t.product}><input className={inputClass} value={g.product_slug ?? ""} onChange={(e) => patch(g.id, { product_slug: e.target.value.trim() || null })} /></Field>
                      </div>
                      {CUT_FIELDS[g.category] && (
                        <div className="rounded-lg border border-black/10 p-4 dark:border-white/15">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{CUT_UI[cl].title}</p>
                            {g.cut && <button type="button" className="text-xs underline decoration-dotted" onClick={() => patch(g.id, { cut: null })}>{CUT_UI[cl].reset}</button>}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-black/50 dark:text-white/50">{CUT_UI[cl].help}</p>
                          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {CUT_FIELDS[g.category]!.map((k) => (
                              <Field key={k} label={CUT_LABELS[k]!.label[cl]}>
                                <select className={inputClass} value={(g.cut as Record<string, string> | null | undefined)?.[k] ?? ""} onChange={(e) => { const next = { ...(g.cut ?? {}) } as Record<string, unknown>; if (e.target.value) next[k] = e.target.value; else delete next[k]; patch(g.id, { cut: Object.keys(next).length ? (next as Garment["cut"]) : null }); }}>
                                  <option value="">{CUT_UI[cl].auto}</option>
                                  {(CUT_OPTIONS as Record<string, readonly string[]>)[k]!.map((x) => <option key={x} value={x}>{CUT_LABELS[k]!.options[x]?.[cl] ?? x}</option>)}
                                </select>
                              </Field>
                            ))}
                            {FLARE_ON.includes(g.category) && (
                              <Field label={`${CUT_UI[cl].flare} · ${g.cut?.flare === undefined ? CUT_UI[cl].auto : Math.round((g.cut.flare ?? 0) * 100) + "%"}`}>
                                <NumInput type="range" min={0} max={1} step={0.05} value={g.cut?.flare ?? 0.25} onChange={(e) => patch(g.id, { cut: { ...(g.cut ?? {}), flare: Number(e.target.value) } })} className="h-10 w-full accent-[#B08D57]" />
                              </Field>
                            )}
                          </div>
                        </div>
                      )}
                      <Field label={t.venus}>
                        <div className="flex flex-wrap gap-1.5">
                          {SIGNS.map((s) => {
                            const at = (g.venus ?? []).indexOf(s);
                            return (
                              <button key={s} type="button" onClick={() => patch(g.id, { venus: at >= 0 ? (g.venus ?? []).filter((x) => x !== s) : [...(g.venus ?? []), s].slice(0, 4) })} className={cn("h-9 rounded-full border px-3 text-xs capitalize transition", at >= 0 ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15")}>
                                {at >= 0 ? `${at + 1}. ` : ""}{s}
                              </button>
                            );
                          })}
                        </div>
                      </Field>
                      <div className="grid gap-4 lg:grid-cols-3">
                        <Field label={t.packshot}><ImageUploader value={g.packshot ? [g.packshot] : []} onChange={(v) => patch(g.id, { packshot: v[v.length - 1] ?? null })} folder="tryon" max={1} labels={up} /></Field>
                        {(CLOTHES as readonly string[]).includes(g.category) && (
                          <>
                            <Field label={t.rendersF}><ImageUploader value={viewsToList(g.renders.female)} onChange={(v) => patch(g.id, { renders: { ...g.renders, female: listToViews(v) } })} folder="tryon" max={3} labels={up} /></Field>
                            <Field label={t.rendersM}><ImageUploader value={viewsToList(g.renders.male)} onChange={(v) => patch(g.id, { renders: { ...g.renders, male: listToViews(v) } })} folder="tryon" max={3} labels={up} /></Field>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-5">
                          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={g.visible} onChange={(e) => patch(g.id, { visible: e.target.checked })} /> {t.visible}</label>
                          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={g.is_sample} onChange={(e) => patch(g.id, { is_sample: e.target.checked })} /> {t.isSample}</label>
                        </div>
                        <button type="button" className={btnDanger} onClick={() => { if (window.confirm(t.confirmDel)) setList((l) => l.filter((x) => x.id !== g.id)); }}>{t.remove}</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex flex-wrap justify-between gap-3">
            <button type="button" className={btnGhost} onClick={() => { if (window.confirm(t.confirmSamples)) setList(SAMPLE_GARMENTS); }}>{t.loadSamples}</button>
            <button type="button" disabled={pending} onClick={savePieces} className={btnPrimary}>{t.save}</button>
          </div>
        </Card>
      )}

      {tab === "prices" && (
        <Card title={t.tabs.prices}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t.pricesLead}</p>
          <p className="mb-4 font-mono text-[11px] text-black/50 dark:text-white/50">{t.rateNow.replace("{r}", eurRate.toFixed(4))}</p>
          <div className="grid grid-cols-2 items-end gap-3">
            <Field label={t.monthly}><NumInput type="number" min={0} className={inputClass} value={plans.monthly} onChange={(e) => setPlans({ ...plans, monthly: Number(e.target.value) })} /></Field>
            <Field label={t.monthlyEur}><NumInput type="number" min={0} step="0.01" className={inputClass} value={plans.monthlyEur ?? ""} placeholder={`≈ ${eurOf(plans.monthly, null, eurRate)}`} onChange={(e) => setPlans({ ...plans, monthlyEur: Number(e.target.value) > 0 ? Number(e.target.value) : null })} /></Field>
            <Field label={t.yearly}><NumInput type="number" min={0} className={inputClass} value={plans.yearly} onChange={(e) => setPlans({ ...plans, yearly: Number(e.target.value) })} /></Field>
            <Field label={t.yearlyEur}><NumInput type="number" min={0} step="0.01" className={inputClass} value={plans.yearlyEur ?? ""} placeholder={`≈ ${eurOf(plans.yearly, null, eurRate)}`} onChange={(e) => setPlans({ ...plans, yearlyEur: Number(e.target.value) > 0 ? Number(e.target.value) : null })} /></Field>
          </div>
          <p className={cn(labelClass, "mt-5")}>{t.packs}</p>
          <div className="space-y-2">
            <div className="grid grid-cols-[1fr_1fr_1fr_2.25rem] gap-2 px-0.5 text-[10px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">
              <span className="truncate">{t.credits}</span><span>PLN</span><span className="truncate">EUR · {t.eurEmpty}</span><span />
            </div>
            {plans.packs.map((p, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_1fr_2.25rem] items-center gap-2">
                <NumInput type="number" min={1} aria-label={t.credits} className={cn(inputClass, "min-w-0")} value={p.credits} onChange={(e) => setPlans({ ...plans, packs: plans.packs.map((x, j) => (j === i ? { ...x, credits: Number(e.target.value) } : x)) })} />
                <NumInput type="number" min={0} aria-label="PLN" className={cn(inputClass, "min-w-0")} value={p.pln} onChange={(e) => setPlans({ ...plans, packs: plans.packs.map((x, j) => (j === i ? { ...x, pln: Number(e.target.value) } : x)) })} />
                <NumInput type="number" min={0} step="0.01" aria-label="EUR" className={cn(inputClass, "min-w-0")} value={p.eur ?? ""} placeholder={`≈ ${eurOf(p.pln, null, eurRate)}`} onChange={(e) => setPlans({ ...plans, packs: plans.packs.map((x, j) => (j === i ? { ...x, eur: Number(e.target.value) > 0 ? Number(e.target.value) : null } : x)) })} />
                <button type="button" aria-label={t.remove} onClick={() => setPlans({ ...plans, packs: plans.packs.filter((_, j) => j !== i) })} className="grid h-9 w-9 place-items-center rounded-md border border-black/10 dark:border-white/15">×</button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" className={btnGhost} onClick={() => setPlans({ ...plans, packs: [...plans.packs, { credits: 100, pln: 39, eur: null }] })}>+ {t.addPack}</button>
              <button type="button" className={btnGhost} onClick={() => setPlans({ ...plans, monthlyEur: null, yearlyEur: null, packs: plans.packs.map((x) => ({ ...x, eur: null })) })}>↺ {t.eurAll}</button>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label={t.welcome}><NumInput type="number" min={0} className={inputClass} value={plans.welcome} onChange={(e) => setPlans({ ...plans, welcome: Number(e.target.value) })} /></Field>
            <Field label={t.premiumCredits}><NumInput type="number" min={0} className={inputClass} value={plans.premiumCredits} onChange={(e) => setPlans({ ...plans, premiumCredits: Number(e.target.value) })} /></Field>
            <Field label={t.premiumReports}><NumInput type="number" min={0} max={31} className={inputClass} value={plans.reportsPerMonth} onChange={(e) => setPlans({ ...plans, reportsPerMonth: Number(e.target.value) })} /></Field>
          </div>
          <p className="mt-5 rounded-lg bg-black/[0.03] px-4 py-3 text-sm text-black/60 dark:bg-white/[0.04] dark:text-white/60">{t.costsMoved} <button type="button" className="underline" onClick={() => setTab("access")}>{t.tabs.access}</button></p>
          <div className="mt-4">
            <Switch on={plans.payments} set={(v) => setPlans({ ...plans, payments: v })} label={t.payments} help={t.paymentsHelp} />
          </div>
          {saveBar(() => save("app_plans", plans))}
        </Card>
      )}

      {tab === "data" && (
        <>
          <HovAppData orders={initial.orders} members={initial.members} locale={locale} savedLabel={savedLabel} errorLabel={errorLabel} />
          <TestMode scope="app" initial={initial.testMode} locale={locale} myEmail={initial.myEmail} admin={initial.admin} savedLabel={savedLabel} errorLabel={errorLabel} />
        </>
      )}

      {tab === "signin" && (
        <Card title={t.tabs.signin}>
          <p className="mb-2 text-sm leading-relaxed text-black/55 dark:text-white/55">{t.signinLead}</p>
          {(["google", "facebook", "apple"] as const).map((k) => (
            <Switch key={k} on={prov[k]} set={(v) => setProv({ ...prov, [k]: v })} label={`${t.continueWith} ${k[0]!.toUpperCase()}${k.slice(1)}`} />
          ))}
          <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-black/55 dark:text-white/55">
            {t.signinSteps.map((x) => <li key={x}>{x}</li>)}
          </ol>
          {saveBar(() => save("auth_providers", prov))}
        </Card>
      )}
    </div>
  );
}
