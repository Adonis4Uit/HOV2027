"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { reloadSimulation, setSimulation } from "@/components/hovapp/useAppAccount";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { SimCheckout, type SimMethod, type SimOutcome, type SimResult } from "@/components/sim/SimCheckout";
import { cn } from "@/lib/cn";
import { enterAs } from "@/lib/impersonate";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

type Loc = "pl" | "en" | "it";
type P3 = { pl: string; en: string; it: string };
const T = {
  appTitle: { pl: "Symulacja w aplikacji (bez logowania)", en: "Simulation in the app (no sign-in)", it: "Simulazione nell'app (senza accesso)" },
  appLead: {
    pl: "Profile „na niby” tylko do testów, zapisane w bazie (Supabase). Ustawiasz im kredyty i Premium, a potem „Użyj w aplikacji”: na tym telefonie aplikacja zachowuje się jak dla tej osoby (blokady, portfel, płatności symulowane). Twoje konto administratora i tak widzi wszystko otwarte, dopóki nie wybierzesz profilu.",
    en: "Pretend profiles for testing only, stored in the database (Supabase). Set their credits and Premium, then “Use in the app”: on this phone the app behaves as for that person (locks, wallet, simulated payments). Your administrator account sees everything open until you pick a profile.",
    it: "Profili «finti» solo per le prove, salvati nel database (Supabase). Imposti crediti e Premium, poi «Usa nell'app»: su questo telefono l'app si comporta come per quella persona (blocchi, portafoglio, pagamenti simulati). Il tuo account amministratore vede tutto aperto finché non scegli un profilo.",
  },
  siteTitle: { pl: "Prawdziwi użytkownicy testowi (strona i aplikacja)", en: "Real test users (site and app)", it: "Utenti di prova reali (sito e app)" },
  siteLead: {
    pl: "Prawdziwe konta House of Venus (logowanie, koszyk, zamówienia, odczyty, e-maile), ale „pacynki” do testów: płacą pieniędzmi na niby, krok po kroku jak naprawdę (karta, BLIK, Przelewy24, wynik do wyboru). Ustawiasz ile mają w PLN i EUR. Działają, gdy tryb testowy strony jest włączony. E-maile trafiają na Twoją skrzynkę (adres z dopiskiem +hovtest).",
    en: "Real House of Venus accounts (sign-in, cart, orders, readings, e-mails), but puppets for testing: they pay with play money, step by step as for real (card, BLIK, Przelewy24, outcome to choose). You set how much they have in PLN and EUR. They work while the site's test mode is on. E-mails reach your own inbox (address with a +hovtest tag).",
    it: "Account House of Venus veri (accesso, carrello, ordini, letture, email), ma «marionette» per le prove: pagano con soldi finti, passo per passo come per davvero (carta, BLIK, Przelewy24, esito a scelta). Imposti quanto hanno in PLN e in EUR. Funzionano quando la modalità di prova del sito è accesa. Le email arrivano alla tua casella (indirizzo con +hovtest).",
  },
  name: { pl: "Nazwa", en: "Name", it: "Nome" },
  credits: { pl: "Kredyty", en: "Credits", it: "Crediti" },
  premiumDays: { pl: "Dni Premium", en: "Premium days", it: "Giorni di Premium" },
  note: { pl: "Notatka", en: "Note", it: "Nota" },
  create: { pl: "Utwórz", en: "Create", it: "Crea" },
  presets: { pl: "Szybko", en: "Quick", it: "Rapido" },
  pOnly: { pl: "Tylko Premium", en: "Premium only", it: "Solo Premium" },
  cOnly: { pl: "Tylko kredyty", en: "Credits only", it: "Solo crediti" },
  both: { pl: "Premium + kredyty", en: "Premium + credits", it: "Premium + crediti" },
  none: { pl: "Nic (darmowe konto)", en: "Nothing (free account)", it: "Niente (account gratuito)" },
  use: { pl: "Użyj w aplikacji", en: "Use in the app", it: "Usa nell'app" },
  stop: { pl: "Wróć do mojego konta", en: "Back to my account", it: "Torna al mio account" },
  active: { pl: "w użyciu na tym urządzeniu", en: "in use on this device", it: "in uso su questo dispositivo" },
  premium: { pl: "Premium do", en: "Premium until", it: "Premium fino al" },
  noPremium: { pl: "bez Premium", en: "no Premium", it: "senza Premium" },
  add: { pl: "Dodaj", en: "Add", it: "Aggiungi" },
  setTo: { pl: "Ustaw", en: "Set", it: "Imposta" },
  plus30: { pl: "+30 dni Premium", en: "+30 days Premium", it: "+30 giorni Premium" },
  endPremium: { pl: "Zakończ Premium", en: "End Premium", it: "Termina Premium" },
  buy: { pl: "Symuluj zakup", en: "Simulate a purchase", it: "Simula un acquisto" },
  history: { pl: "Historia", en: "History", it: "Storico" },
  refund: { pl: "Zwrot", en: "Refund", it: "Rimborso" },
  refunded: { pl: "zwrócone", en: "refunded", it: "rimborsato" },
  del: { pl: "Usuń", en: "Delete", it: "Elimina" },
  sure: { pl: "Kliknij jeszcze raz, aby potwierdzić", en: "Click again to confirm", it: "Clicca di nuovo per confermare" },
  empty: { pl: "Brak profili.", en: "No profiles yet.", it: "Ancora nessun profilo." },
  what: { pl: "Co kupuje", en: "What it buys", it: "Cosa compra" },
  monthly: { pl: "Premium miesięczne", en: "Premium monthly", it: "Premium mensile" },
  yearly: { pl: "Premium roczne", en: "Premium yearly", it: "Premium annuale" },
  pack: { pl: "Pakiet kredytów", en: "Credit pack", it: "Pacchetto crediti" },
  email: { pl: "E-mail (puste = Twój +hovtest)", en: "E-mail (empty = your +hovtest)", it: "Email (vuota = la tua +hovtest)" },
  label: { pl: "Etykieta", en: "Label", it: "Etichetta" },
  pln: { pl: "Saldo PLN", en: "PLN balance", it: "Saldo PLN" },
  eur: { pl: "Saldo EUR", en: "EUR balance", it: "Saldo EUR" },
  site: { pl: "Sklep i odczyty", en: "Shop and readings", it: "Negozio e letture" },
  app: { pl: "Aplikacja", en: "App", it: "App" },
  simulate: { pl: "Płatność krok po kroku (zamówienie czeka na płatność testową)", en: "Step-by-step payment (the order waits for the test payment)", it: "Pagamento passo per passo (l'ordine aspetta il pagamento di prova)" },
  createAcc: { pl: "Utwórz konto testowe", en: "Create a test account", it: "Crea un account di prova" },
  made: { pl: "Konto gotowe. Zapisz hasło: pokazuję je tylko teraz.", en: "Account ready. Keep the password: it is shown only now.", it: "Account pronto. Conserva la password: la mostro solo ora." },
  password: { pl: "Hasło", en: "Password", it: "Password" },
  copy: { pl: "Kopiuj", en: "Copy", it: "Copia" },
  link: { pl: "Link do logowania", en: "Sign-in link", it: "Link di accesso" },
  linkNote: { pl: "Otwórz go w oknie prywatnym (incognito): w tej przeglądarce wylogowałby Twoje konto.", en: "Open it in a private (incognito) window: in this browser it would sign your account out.", it: "Aprilo in una finestra privata (in incognito): in questo browser disconnetterebbe il tuo account." },
  newPass: { pl: "Nowe hasło", en: "New password", it: "Nuova password" },
  wallet: { pl: "Saldo testowe", en: "Test balance", it: "Saldo di prova" },
  puppet: { pl: "pacynka", en: "puppet", it: "marionetta" },
  tester: { pl: "tester", en: "tester", it: "tester" },
  simOn: { pl: "krok po kroku", en: "step by step", it: "passo per passo" },
  simOff: { pl: "opłacane od razu", en: "paid at once", it: "pagato subito" },
  reload: { pl: "Odśwież", en: "Reload", it: "Aggiorna" },
  enterSite: { pl: "Wejdź jako (strona)", en: "Enter as (site)", it: "Entra come (sito)" },
  enterApp: { pl: "Wejdź jako (aplikacja)", en: "Enter as (app)", it: "Entra come (app)" },
  enterNote: {
    pl: "„Wejdź jako” loguje Cię na to konto testowe w tej samej przeglądarce, bez hasła. U góry zobaczysz złoty pasek „Jesteś w koncie testowym” z przyciskiem „Wróć do administratora”: jedno kliknięcie i wracasz na swoje konto. Hasło i link są potrzebne tylko na innym urządzeniu.",
    en: "“Enter as” signs you in to this test account in this same browser, with no password. At the top you will see a gold bar “You are in a test account” with “Back to administrator”: one click and you are back in your own account. The password and the link are only needed on another device.",
    it: "«Entra come» ti fa entrare in questo account di prova nello stesso browser, senza password. In alto vedrai una barra dorata «Sei in un account di prova» con «Torna all'amministratore»: un clic e torni nel tuo account. Password e link servono solo su un altro dispositivo.",
  },
  namePh: { pl: "np. Anna Testowa (puste = wymyślę imię)", en: "e.g. Anna Test (empty = I'll pick a name)", it: "es. Anna Prova (vuoto = scelgo io un nome)" },
  emailPh: { pl: "puste = Twój e-mail z dopiskiem +hovtest", en: "empty = your e-mail with a +hovtest tag", it: "vuoto = la tua email con +hovtest" },
  quickNote: { pl: "Puste pole kwoty = 1000 zł i 1000 € na płatności testowe.", en: "An empty amount = 1000 zł and 1000 € for test payments.", it: "Importo vuoto = 1000 zł e 1000 € per i pagamenti di prova." },
  testModeOff: { pl: "Tryb testowy jest wyłączony: włącz go niżej (Strona / Aplikacja), aby konta testowe płaciły na niby.", en: "Test mode is off: switch it on below (Site / App) so test accounts pay with play money.", it: "La modalità di prova è spenta: accendila qui sotto (Sito / App) perché gli account di prova paghino con soldi finti." },
  tabSim: { pl: "Symulacja (bez logowania)", en: "Simulation (no sign-in)", it: "Simulazione (senza accesso)" },
  tabReal: { pl: "Prawdziwi użytkownicy testowi", en: "Real test users", it: "Utenti di prova reali" },
  kinds: {
    pl: "Symulacja: pozostajesz administratorem, aplikacja tylko udaje inną osobę. Prawdziwi użytkownicy testowi: prawdziwe konta z e-mailem i hasłem, działają na stronie i w aplikacji, możesz do nich wejść jednym kliknięciem.",
    en: "Simulation: you stay the administrator, the app only pretends to be someone else. Real test users: real accounts with e-mail and password, working on the site and in the app, and you can enter them with one click.",
    it: "Simulazione: resti amministratore, l'app finge soltanto di essere un'altra persona. Utenti di prova reali: account veri con email e password, funzionano sul sito e nell'app, e ci entri con un clic.",
  },
  handle: { pl: "Nazwa użytkownika", en: "Username", it: "Nome utente" },
  handlePh: { pl: "np. anna.testowa (puste = bez profilu w społeczności)", en: "e.g. anna.test (empty = no community profile)", it: "es. anna.prova (vuoto = senza profilo community)" },
  emailMode: { pl: "Adres e-mail", en: "E-mail address", it: "Indirizzo email" },
  mMine: { pl: "Twoja skrzynka (+hovtest)", en: "Your inbox (+hovtest)", it: "La tua casella (+hovtest)" },
  hNone: { pl: "Nic", en: "Nothing", it: "Niente" },
  mFake: { pl: "Wymyślony (bez e-maili)", en: "Invented (no e-mails)", it: "Inventato (nessuna email)" },
  mCustom: { pl: "Wpiszę sama/sam", en: "I'll type it", it: "Lo scrivo io" },
  modeNote: {
    pl: "Twoja skrzynka: wszystkie e-maile testowe (zamówienia, reset hasła) przychodzą do Ciebie. Wymyślony: adres @test.houseofvenus.pl, żaden e-mail nie zostanie wysłany (logowanie e-mailem i hasłem działa).",
    en: "Your inbox: every test e-mail (orders, password reset) reaches you. Invented: an @test.houseofvenus.pl address, no e-mail is ever sent (signing in with e-mail and password works).",
    it: "La tua casella: tutte le email di prova (ordini, reset password) arrivano a te. Inventato: indirizzo @test.houseofvenus.pl, nessuna email viene mai inviata (l'accesso con email e password funziona).",
  },
  passwordOpt: { pl: "Hasło (opcjonalnie)", en: "Password (optional)", it: "Password (facoltativa)" },
  passwordPh: { pl: "puste = wygeneruję, min. 8 znaków", en: "empty = generated, at least 8 characters", it: "vuota = la genero io, almeno 8 caratteri" },
  birth: { pl: "Dane urodzenia (opcjonalnie, do horoskopu)", en: "Birth data (optional, for the chart)", it: "Dati di nascita (facoltativi, per il tema)" },
  birthDate: { pl: "Data", en: "Date", it: "Data" },
  birthTime: { pl: "Godzina", en: "Time", it: "Ora" },
  birthCity: { pl: "Miasto", en: "City", it: "Città" },
  cityPh: { pl: "Zacznij pisać…", en: "Start typing…", it: "Inizia a scrivere…" },
  cityEmpty: { pl: "Brak wyników", en: "No results", it: "Nessun risultato" },
  cityHint: { pl: "Potrzebne tylko z godziną", en: "Needed only with a time", it: "Serve solo con l'ora" },
  random: { pl: "Losowa data", en: "Random date", it: "Data a caso" },
  community: { pl: "Widoczny w społeczności", en: "Visible in the community", it: "Visibile nella community" },
  eExists: { pl: "Ten e-mail ma już konto. Wybierz «Twoja skrzynka (+hovtest)» (powstanie np. imie+hovtest-…@gmail.com) albo inny e-mail.", en: "This e-mail already has an account. Choose «Your inbox (+hovtest)» (it makes e.g. name+hovtest-…@gmail.com) or another e-mail.", it: "Questa email ha già un account. Scegli «La tua casella (+hovtest)» (diventa per es. nome+hovtest-…@gmail.com) oppure un'altra email." },
  eMine: { pl: "To Twój e-mail administratora: konto testowe musi mieć inny adres. Wybierz «Twoja skrzynka (+hovtest)» — e-maile i tak przyjdą do Ciebie.", en: "That is your administrator e-mail: a test account needs another address. Choose «Your inbox (+hovtest)» — the e-mails still reach you.", it: "È la tua email di amministratore: l'account di prova deve avere un altro indirizzo. Scegli «La tua casella (+hovtest)»: le email arrivano comunque a te." },
  eEmail: { pl: "Adres e-mail jest niepoprawny.", en: "The e-mail address is not valid.", it: "L'indirizzo email non è valido." },
  eForbidden: { pl: "Tylko administrator może tworzyć konta testowe.", en: "Only an administrator can create test accounts.", it: "Solo un amministratore può creare account di prova." },
  eAuth: { pl: "Sesja wygasła: zaloguj się ponownie.", en: "The session has expired: sign in again.", it: "La sessione è scaduta: accedi di nuovo." },
  eOther: { pl: "Nie udało się utworzyć konta", en: "The account could not be created", it: "Non sono riuscito a creare l'account" },
  edit: { pl: "Edytuj", en: "Edit", it: "Modifica" },
  editTitle: { pl: "Edycja konta testowego", en: "Edit the test account", it: "Modifica l'account di prova" },
  editNote: { pl: "Zmieni się tylko to, co wpiszesz; puste pole zostaje jak jest. Dni Premium: 0 = bez Premium.", en: "Only what you type changes; an empty field stays as it is. Premium days: 0 = no Premium.", it: "Cambia solo quello che scrivi; un campo vuoto resta com'è. Giorni Premium: 0 = senza Premium." },
  newEmail: { pl: "Nowy e-mail", en: "New e-mail", it: "Nuova email" },
  newPassword: { pl: "Nowe hasło", en: "New password", it: "Nuova password" },
  newHandle: { pl: "Nazwa użytkownika («-» usuwa)", en: "Username («-» removes it)", it: "Nome utente («-» lo toglie)" },
  saveEdit: { pl: "Zapisz zmiany", en: "Save changes", it: "Salva le modifiche" },
  cancel: { pl: "Anuluj", en: "Cancel", it: "Annulla" },
  eHandle: { pl: "Ta nazwa użytkownika jest zajęta.", en: "That username is taken.", it: "Questo nome utente è già preso." },
  realPresets: { pl: "Gotowe profile", en: "Ready profiles", it: "Profili pronti" },
  has: { pl: "Co ma", en: "What it has", it: "Cosa ha" },
  hMoney: { pl: "Pieniądze", en: "Money", it: "Soldi" },
  comboNote: { pl: "Możesz wybrać kilka naraz (np. Pieniądze + Kredyty albo Pieniądze + Premium). Dotknij ponownie, aby odznaczyć; pola poniżej możesz jeszcze zmienić.", en: "You can pick several at once (e.g. Money + Credits or Money + Premium). Tap again to remove one; you can still change the fields below.", it: "Puoi sceglierne più di uno insieme (es. Soldi + Crediti o Soldi + Premium). Tocca di nuovo per togliere; i campi sotto li puoi ancora cambiare." },
  inbox: { pl: "Skrzynka na e-maile testowe", en: "Inbox for test e-mails", it: "Casella per le email di prova" },
  inboxNow: { pl: "E-maile przyjdą na", en: "E-mails will reach", it: "Le email arriveranno a" },
  inboxEx: { pl: "przykładowy adres konta", en: "example account address", it: "indirizzo d'esempio dell'account" },
  inboxEdit: { pl: "Zmień", en: "Change", it: "Cambia" },
  inboxSave: { pl: "Zapisz", en: "Save", it: "Salva" },
  inboxReset: { pl: "Mój e-mail konta", en: "My account e-mail", it: "La mia email dell'account" },
  inboxHelp: { pl: "Każde konto testowe dostaje adres z dopiskiem +hovtest-… do tej skrzynki: Gmail, Outlook i większość poczty dostarcza je do Ciebie. Ustawienie widzisz tylko Ty.", en: "Each test account gets an address with a +hovtest-… tag on this inbox: Gmail, Outlook and most providers deliver them to you. Only you see this setting.", it: "Ogni account di prova riceve un indirizzo con l'aggiunta +hovtest-… su questa casella: Gmail, Outlook e quasi tutte le caselle te le consegnano. Questa impostazione la vedi solo tu." },
  rNew: { pl: "Nowa klientka (nic)", en: "New customer (nothing)", it: "Cliente nuova (niente)" },
  rShop: { pl: "Z pieniędzmi", en: "With money", it: "Con soldi" },
  rPrem: { pl: "Premium", en: "Premium", it: "Premium" },
  rCred: { pl: "Kredyty", en: "Credits", it: "Crediti" },
  rAll: { pl: "Wszystko (VIP)", en: "Everything (VIP)", it: "Tutto (VIP)" },
  presetNote: { pl: "Profil gotowy wypełnia pola: możesz je jeszcze zmienić przed utworzeniem.", en: "A ready profile fills the fields: you can still change them before creating.", it: "Un profilo pronto riempie i campi: puoi ancora cambiarli prima di creare." },
  madeFake: { pl: "Adres wymyślony: ta osoba nie dostanie e-maili. Loguje się e-mailem i hasłem albo przez „Wejdź jako”.", en: "Invented address: this person gets no e-mails. Sign in with e-mail and password or with “Enter as”.", it: "Indirizzo inventato: questa persona non riceve email. Si entra con email e password o con «Entra come»." },
  fakeChip: { pl: "e-mail wymyślony", en: "invented e-mail", it: "email inventata" },
  grant: { pl: "Kredyty i Premium", en: "Credits and Premium", it: "Crediti e Premium" },
  chartErr: { pl: "Nie udało się policzyć horoskopu: sprawdź datę, godzinę i miasto.", en: "The chart could not be computed: check date, time and city.", it: "Non riesco a calcolare il tema: controlla data, ora e città." },
} satisfies Record<string, P3>;

type Persona = { id: string; name: string; credits: number; premium_until: string | null; note: string | null; created_at: string; pln: number; eur: number };
/** Empty money field = 1000 (zł or €), the play money every test user starts with. */
const money0 = (v: string | number) => (String(v).trim() === "" || !Number.isFinite(Number(v)) ? 1000 : Math.max(0, Math.min(10_000_000, Number(v))));
type Has = { pln: string; eur: string; credits: number; days: number };
/** Ready profiles that add up: Money, Premium and Credits can be combined; Everything and Nothing set them all. */
function Combo({ v, set, L }: { v: Has; set: (p: Partial<Has>) => void; L: "pl" | "en" | "it" }) {
  const money = money0(v.pln) > 0 || money0(v.eur) > 0;
  const on = { money, prem: v.days > 0, cred: v.credits > 0 };
  const chip = "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs leading-tight transition-colors";
  const btn = (k: keyof typeof on, label: string, add: Partial<Has>, off: Partial<Has>) => (
    <button type="button" aria-pressed={on[k]} onClick={() => set(on[k] ? off : add)} className={cn(chip, on[k] ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15")}>
      <span aria-hidden className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border text-[10px] leading-none", on[k] ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/25 dark:border-white/30")}>{on[k] ? "✓" : ""}</span>
      {label}
    </button>
  );
  return (
    <div className="mb-4">
      <p className="mb-2 text-xs font-medium">{T.has[L]}</p>
      <div className="flex flex-wrap items-center gap-2">
        {btn("money", T.hMoney[L], { pln: "1000", eur: "1000" }, { pln: "0", eur: "0" })}
        {btn("prem", T.rPrem[L], { days: 30 }, { days: 0 })}
        {btn("cred", T.rCred[L], { credits: 200 }, { credits: 0 })}
        <span aria-hidden className="mx-1 h-5 w-px bg-black/10 dark:bg-white/15" />
        <button type="button" onClick={() => set({ pln: "1000", eur: "1000", credits: 500, days: 365 })} className={cn(chip, "border-black/10 dark:border-white/15")}>✦ {T.rAll[L]}</button>
        <button type="button" onClick={() => set({ pln: "0", eur: "0", credits: 0, days: 0 })} className={cn(chip, "border-black/10 dark:border-white/15")}>{T.hNone[L]}</button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-black/45 dark:text-white/45">{T.comboNote[L]}</p>
    </div>
  );
}
type PEntry = { id: number; delta: number; balance: number; reason: string; ref: string | null; amount_pln: number | null; method: string | null; outcome: string | null; refunded: boolean; created_at: string };
type Tester = { id: string; email: string; name: string | null; site: boolean; app: boolean; simulate: boolean; puppet: boolean; label: string | null; pln: number; eur: number; credits: number; premium_until: string | null };
type Plans = { monthly: number; yearly: number; packs: { credits: number; pln: number }[] };

export function TestLab({ plans, testMode, only }: { plans: Plans; testMode: { site: boolean; app: boolean }; only?: "site" }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const toast = useToast();
  const sb = supabaseBrowser();
  const date = (d: string | null) => (d ? new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", year: "numeric" }).format(new Date(d)) : "");
  const isPrem = (d: string | null) => !!d && new Date(d).getTime() > Date.now();

  // ——— App personas ———
  const [people, setPeople] = useState<Persona[]>([]);
  const [simId, setSimId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", credits: 0, days: 0, note: "", pln: "", eur: "" });
  const [pw, setPw] = useState<Record<string, { pln: number; eur: number }>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [ledger, setLedger] = useState<PEntry[]>([]);
  const [confirm, setConfirm] = useState("");
  const [buy, setBuy] = useState<{ p: Persona; kind: string; credits: number; amount: number; label: string } | null>(null);
  const [setVal, setSetVal] = useState<Record<string, number>>({});

  const loadPeople = useCallback(async () => {
    const { data } = await sb.from("app_personas").select("id, name, credits, premium_until, note, created_at, pln, eur").order("created_at", { ascending: false });
    setPeople((data ?? []) as Persona[]);
    try { setSimId(localStorage.getItem("hov.app.persona")); } catch { /* storage blocked */ }
  }, [sb]);
  const loadLedger = useCallback(async (id: string) => {
    const { data } = await sb.from("app_persona_ledger").select("id, delta, balance, reason, ref, amount_pln, method, outcome, refunded, created_at").eq("persona_id", id).order("created_at", { ascending: false }).limit(30);
    setLedger((data ?? []) as PEntry[]);
  }, [sb]);
  useEffect(() => { void loadPeople(); }, [loadPeople]);
  useEffect(() => { if (open) void loadLedger(open); }, [open, loadLedger]);

  const create = async (preset?: { name: string; credits: number; days: number }) => {
    const base = form.name.trim() || autoName();
    const f = preset ? { ...preset, name: `${base} · ${preset.name}` } : { ...form, name: base };
    if (!f.name.trim()) return;
    // Quick profiles get 1000 zł and 1000 €; the form uses what is typed (empty = 1000).
    const { error } = await sb.from("app_personas").insert({ name: f.name.trim().slice(0, 60), credits: Math.max(0, f.credits | 0), premium_until: f.days > 0 ? new Date(Date.now() + f.days * 864e5).toISOString() : null, note: ("note" in f ? (f as typeof form).note : "") || null, pln: preset ? 1000 : money0(form.pln), eur: preset ? 1000 : money0(form.eur) });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    if (!error) { setForm({ name: "", credits: 0, days: 0, note: "", pln: "", eur: "" }); void loadPeople(); }
  };
  const setPersonaWallet = async (p: Persona, add: boolean) => {
    const w = pw[p.id] ?? { pln: Number(p.pln), eur: Number(p.eur) };
    const { error } = await sb.rpc("app_persona_wallet", { p_persona: p.id, p_pln: w.pln, p_eur: w.eur, p_add: add });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    if (!error) { setPw((x) => { const n = { ...x }; delete n[p.id]; return n; }); void loadPeople(); }
  };
  const adjust = async (p: Persona, a: { credits?: number; days?: number; set?: number; clear?: boolean }) => {
    const { error } = await sb.rpc("app_persona_adjust", { p_persona: p.id, p_credits: a.credits ?? 0, p_days: a.days ?? 0, p_set_credits: a.set ?? null, p_clear_premium: a.clear ?? false, p_note: null });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    void loadPeople();
    if (open === p.id) void loadLedger(p.id);
  };
  const del = async (p: Persona) => {
    if (confirm !== p.id) { setConfirm(p.id); return toast(T.sure[L], "ok"); }
    await sb.from("app_personas").delete().eq("id", p.id);
    if (simId === p.id) { setSimulation(null); setSimId(null); }
    setConfirm("");
    void loadPeople();
  };
  const autoName = () => {
    const pool = ["Anna", "Bianca", "Celina", "Dora", "Ewa", "Flora", "Giulia", "Hanna", "Iga", "Julia", "Kinga", "Lena", "Marta", "Nina", "Olga", "Paola", "Róża", "Sara", "Tosia", "Wiktoria"];
    return `${pool[Math.floor(Math.random() * pool.length)]} Test ${Math.floor(Math.random() * 90 + 10)}`;
  };
  const pickSim = (id: string | null) => { setSimulation(id); setSimId(id); toast("✓", "ok"); };
  const refund = async (e: PEntry) => {
    const { data, error } = await sb.rpc("app_persona_refund", { p_entry: e.id });
    toast(error ? error.message : (data as { ok?: boolean })?.ok ? "✓" : "—", error ? "error" : "ok");
    if (open) void loadLedger(open);
    void loadPeople();
  };

  // ——— Site test accounts ———
  const [testers, setTesters] = useState<Tester[]>([]);
  const ACC0 = { name: "", handle: "", label: "", emailMode: "mine" as "mine" | "fake" | "custom", email: "", password: "", pln: "", eur: "", credits: 100, days: 0, site: true, app: true, simulate: true, community: false, bDate: "", bTime: "" };
  const [acc, setAcc] = useState(ACC0);
  const [city, setCity] = useState<CityOption | null>(null);
  const [preset, setPreset] = useState("");
  const [made, setMade] = useState<{ email: string; password: string; handle?: string; fake?: boolean } | null>(null);
  const [tab, setTab] = useState<"sim" | "real">(only === "site" ? "real" : "sim");
  const [busy, setBusy] = useState("");
  const [wallet, setWallet] = useState<Record<string, { pln: number; eur: number }>>({});
  const [link, setLink] = useState<{ id: string; url: string } | null>(null);
  const lastErrRef = useRef("");
  const [createErr, setCreateErr] = useState("");
  // Editing a test account (real) or a simulated profile: only the fields typed change.
  type Ed = { kind: "t" | "p"; id: string; f: Record<string, string>; b: Record<string, boolean>; err?: string };
  const [ed, setEd] = useState<Ed | null>(null);
  const edNum = (v: string | undefined) => (v === undefined || v.trim() === "" ? undefined : Math.max(0, Number(v) || 0));
  const saveEd = async () => {
    if (!ed) return;
    const f = ed.f;
    if (ed.kind === "p") {
      const { error } = await sb.rpc("app_persona_edit", { p_persona: ed.id, p_name: f.name || null, p_note: f.note ?? null, p_credits: edNum(f.credits) ?? null, p_days: edNum(f.days) ?? null, p_pln: edNum(f.pln) ?? null, p_eur: edNum(f.eur) ?? null });
      if (error) return setEd({ ...ed, err: error.message });
      setEd(null); toast("✓", "ok"); void loadPeople(); reloadSimulation();
      return;
    }
    if (f.email?.trim() && (user?.email ?? "").toLowerCase() === f.email.trim().toLowerCase()) return setEd({ ...ed, err: T.eMine[L] });
    lastErrRef.current = "";
    setBusy("edit");
    const r = await call({ action: "update", user: ed.id, name: f.name?.trim() || undefined, label: f.label ?? undefined, email: f.email?.trim() || undefined, password: f.password || undefined, handle: f.handle?.trim() || undefined, credits: edNum(f.credits), premiumDays: edNum(f.days), pln: edNum(f.pln), eur: edNum(f.eur), site: ed.b.site, app: ed.b.app, simulate: ed.b.simulate, community: "community" in ed.b ? ed.b.community : undefined });
    setBusy("");
    if (!r?.ok) return setEd({ ...ed, err: lastErrRef.current === "handle" ? T.eHandle[L] : errText(lastErrRef.current || "update") });
    setEd(null); toast("✓", "ok"); void loadTesters();
  };
  const edForm = () => ed && (
    <div className="mt-3 rounded-lg border border-[#B08D57]/40 bg-[#B08D57]/[0.06] p-4 text-sm">
      <p className="font-medium">{T.editTitle[L]}</p>
      <p className="mt-1 text-xs text-black/50 dark:text-white/50">{T.editNote[L]}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {([
          ["name", T.name[L], "text"],
          ...(ed.kind === "t" ? [["label", T.label[L], "text"], ["email", T.newEmail[L], "email"], ["password", T.newPassword[L], "text"], ["handle", T.newHandle[L], "text"]] : [["note", T.note[L], "text"]]),
          ["credits", T.credits[L], "number"], ["days", T.premiumDays[L], "number"], ["pln", T.pln[L], "number"], ["eur", T.eur[L], "number"],
        ] as [string, string, string][]).map(([k, label, type]) => (
          <Field key={k} label={label}>
            {type === "number"
              ? <NumInput type="number" min={0} inputMode="decimal" className={inputClass} value={ed.f[k] ?? ""} onChange={(e) => setEd({ ...ed, err: "", f: { ...ed.f, [k]: e.target.value } })} />
              : <input type={type} className={inputClass} value={ed.f[k] ?? ""} autoComplete="off" onChange={(e) => setEd({ ...ed, err: "", f: { ...ed.f, [k]: e.target.value } })} />}
          </Field>
        ))}
      </div>
      {ed.kind === "t" && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {(["site", "app", "simulate", "community"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[#B08D57]" checked={!!ed.b[k]} onChange={(e) => setEd({ ...ed, b: { ...ed.b, [k]: e.target.checked } })} />{k === "site" ? T.site[L] : k === "app" ? T.app[L] : k === "simulate" ? T.simOn[L] : T.community[L]}</label>
          ))}
        </div>
      )}
      {ed.err && <p role="alert" className="mt-3 rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-800 dark:text-red-200">{ed.err}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} disabled={busy === "edit"} onClick={() => void saveEd()}>{busy === "edit" ? "…" : T.saveEdit[L]}</button>
        <button type="button" className={btnGhost} onClick={() => setEd(null)}>{T.cancel[L]}</button>
      </div>
    </div>
  );
  const errText = (m: string) => (m === "exists" ? T.eExists[L] : m === "email" ? T.eEmail[L] : m === "forbidden" ? T.eForbidden[L] : m === "auth" ? T.eAuth[L] : `${T.eOther[L]}: ${m}`);
  // The inbox that receives the e-mails of test accounts made with "Your inbox": set here, seen only by this admin.
  const { user } = useAuth();
  const [inbox, setInbox] = useState("");
  const [inboxDraft, setInboxDraft] = useState<string | null>(null);
  useEffect(() => {
    void sb.from("admin_prefs").select("test_inbox").maybeSingle().then(({ data }) => setInbox((data as { test_inbox?: string | null } | null)?.test_inbox ?? ""));
  }, [sb]);
  const baseInbox = inbox || user?.email || "";
  const inboxFor = (name: string) => {
    const [local, domain] = baseInbox.split("@");
    if (!local || !domain) return "";
    const tag = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "").slice(0, 12) || "test";
    return `${local.split("+")[0]}+hovtest-${tag}${Math.floor(Math.random() * 900 + 100)}@${domain}`;
  };
  const saveInbox = async (v: string | null) => {
    const val = v?.trim().toLowerCase() || null;
    if (val && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) return toast("✗ e-mail", "error");
    const { error } = await sb.from("admin_prefs").upsert({ user_id: user?.id, test_inbox: val, updated_at: new Date().toISOString() });
    if (error) return toast(error.message, "error");
    setInbox(val ?? "");
    setInboxDraft(null);
    toast("✓", "ok");
  };

  const loadTesters = useCallback(async () => {
    const { data } = await sb.rpc("list_testers");
    setTesters((data ?? []) as Tester[]);
  }, [sb]);
  useEffect(() => { void loadTesters(); }, [loadTesters]);
  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await sb.functions.invoke("hov-admin", { body });
    if (error) {
      let msg = error.message;
      try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error; } catch { /* plain */ }
      toast(msg, "error");
      lastErrRef.current = msg;
      return null;
    }
    return data as Record<string, string>;
  };
  const randomBirth = () => {
    const d = new Date(Date.UTC(1965 + Math.floor(Math.random() * 40), Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 28)));
    setAcc((a) => ({ ...a, bDate: d.toISOString().slice(0, 10) }));
  };
  const createAcc = async () => {
    setCreateErr("");
    setMade(null);
    const typed = acc.email.trim().toLowerCase();
    if (acc.emailMode === "custom") {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(typed)) return setCreateErr(T.eEmail[L]);
      if (user?.email && typed === user.email.toLowerCase()) return setCreateErr(T.eMine[L]);
      if (testers.some((x) => x.email.toLowerCase() === typed)) return setCreateErr(T.eExists[L]);
    }
    lastErrRef.current = "";
    setBusy("create");
    let birth: Record<string, unknown> | undefined;
    if (acc.bDate) {
      const res = await fetch("/api/chart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: acc.bDate, time: acc.bTime && city ? acc.bTime : undefined, cityId: city?.id }) }).then((x) => x.json()).catch(() => null);
      if (!res?.chart) { setBusy(""); setCreateErr(T.chartErr[L]); return toast(T.chartErr[L], "error"); }
      const c = res.city as (CityOption & { latitude?: number; longitude?: number }) | null;
      birth = { date: acc.bDate, time: acc.bTime && c ? acc.bTime : null, cityId: c?.id ?? null, cityName: c ? `${c.name}, ${c.country}` : null, tz: c?.timeZone ?? null, lat: c?.latitude ?? null, lng: c?.longitude ?? null, chart: res.chart };
    }
    const name = acc.name.trim() || autoName();
    const r = await call({
      action: "create", name, handle: acc.handle.trim() || undefined, community: acc.community, label: acc.label,
      emailMode: acc.emailMode === "mine" && inboxFor(name) ? "custom" : acc.emailMode, email: acc.emailMode === "custom" ? acc.email : acc.emailMode === "mine" ? inboxFor(name) || undefined : undefined, password: acc.password || undefined,
      pln: money0(acc.pln), eur: money0(acc.eur), credits: acc.credits, premiumDays: acc.days, site: acc.site, app: acc.app, simulate: acc.simulate, locale: loc, birth,
    });
    setBusy("");
    if (r?.ok) { setMade({ email: r.email!, password: r.password!, handle: r.handle || undefined, fake: !!(r as unknown as { fake?: boolean }).fake }); setAcc({ ...ACC0, emailMode: acc.emailMode }); setCity(null); setPreset(""); void loadTesters(); }
    else setCreateErr(errText(lastErrRef.current || "create"));
  };
  const grant = async (t: Tester, credits: number, days: number) => {
    const { error } = await sb.rpc("app_grant", { p_user: t.id, p_credits: credits, p_days: days, p_note: "test" });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    void loadTesters();
  };
  const saveWallet = async (t: Tester, add: boolean) => {
    const w = wallet[t.id] ?? { pln: t.pln, eur: t.eur };
    const { error } = await sb.rpc("test_wallet_set", { p_user: t.id, p_pln: w.pln, p_eur: w.eur, p_add: add });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    setWallet((x) => { const n = { ...x }; delete n[t.id]; return n; });
    void loadTesters();
  };
  const flags = async (t: Tester, simulate: boolean) => {
    const { error } = await sb.rpc("set_tester_flags", { p_user: t.id, p_simulate: simulate, p_label: null });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    void loadTesters();
  };
  const copy = (s: string) => { void navigator.clipboard?.writeText(s); toast("✓", "ok"); };

  const chip = (on: boolean) => cn("rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.12em]", on ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-black/5 text-black/45 dark:bg-white/10 dark:text-white/45");
  const small = "h-9 rounded-md border border-black/10 px-3 text-xs transition hover:bg-black/[0.04] disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/5";
  const buyOpts = [
    { kind: "premium_monthly", credits: 0, amount: plans.monthly, label: T.monthly[L] },
    { kind: "premium_yearly", credits: 0, amount: plans.yearly, label: T.yearly[L] },
    ...plans.packs.map((p) => ({ kind: "credits", credits: p.credits, amount: p.pln, label: `${T.pack[L]} · ${p.credits}` })),
  ];

  return (
    <div className="space-y-6">
      {(only === "site" ? !testMode.site : !testMode.app || !testMode.site) && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">{T.testModeOff[L]}</p>}

      {only !== "site" && (
        <div className="space-y-3">
          <div role="tablist" className="grid grid-cols-2 gap-2">
            {(["sim", "real"] as const).map((k) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-11 rounded-lg border px-3 py-2 text-center text-xs leading-snug font-medium", tab === k ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15")}>
                {k === "sim" ? T.tabSim[L] : T.tabReal[L]}
              </button>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-black/55 dark:text-white/55">{T.kinds[L]}</p>
        </div>
      )}

      {only !== "site" && tab === "sim" && <Card title={T.appTitle[L]} action={<button type="button" className={btnGhost} onClick={() => void loadPeople()}>{T.reload[L]}</button>}>
        <p className="mb-5 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.appLead[L]}</p>
        <Combo L={L} v={form} set={(p) => setForm((f) => ({ ...f, ...p }))} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={T.name[L]}><input className={inputClass} value={form.name} maxLength={60} placeholder={T.namePh[L]} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label={T.pln[L]}><NumInput type="number" min={0} inputMode="decimal" className={inputClass} value={form.pln} placeholder="1000" onChange={(e) => setForm({ ...form, pln: e.target.value })} /></Field>
          <Field label={T.eur[L]}><NumInput type="number" min={0} inputMode="decimal" className={inputClass} value={form.eur} placeholder="1000" onChange={(e) => setForm({ ...form, eur: e.target.value })} /></Field>
          <Field label={T.credits[L]}><NumInput type="number" min={0} className={inputClass} value={form.credits} onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })} /></Field>
          <Field label={T.premiumDays[L]}><NumInput type="number" min={0} className={inputClass} value={form.days} onChange={(e) => setForm({ ...form, days: Number(e.target.value) })} /></Field>
          <Field label={T.note[L]}><input className={inputClass} value={form.note} maxLength={120} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className={btnPrimary} onClick={() => void create()}>{T.create[L]}</button>
        </div>
        <p className="mt-2 text-xs text-black/45 dark:text-white/45">{T.quickNote[L]}</p>

        {simId && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sky-500/10 px-4 py-3 text-sm"><span>{people.find((p) => p.id === simId)?.name} · {T.active[L]}</span><button type="button" className={small} onClick={() => pickSim(null)}>{T.stop[L]}</button></div>}

        <ul className="mt-5 divide-y divide-black/5 rounded-lg border border-black/5 dark:divide-white/10 dark:border-white/10">
          {people.length === 0 && <li className="p-4 text-sm text-black/45 dark:text-white/45">{T.empty[L]}</li>}
          {people.map((p) => (
            <li key={p.id} className={cn("p-4", simId === p.id && "bg-sky-500/[0.06]")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{p.name}</p>
                  <p className="mt-1 flex flex-wrap gap-2 text-xs text-black/55 dark:text-white/55">
                    <span className="font-mono">{p.credits} {T.credits[L].toLowerCase()}</span>
                    <span className="font-mono">· {Number(p.pln ?? 0).toLocaleString(loc)} zł · {Number(p.eur ?? 0).toLocaleString(loc)} €</span>
                    <span className={chip(isPrem(p.premium_until))}>{isPrem(p.premium_until) ? `${T.premium[L]} ${date(p.premium_until)}` : T.noPremium[L]}</span>
                    {p.note && <span>· {p.note}</span>}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={cn(btnPrimary, "h-9 text-xs")} onClick={() => pickSim(simId === p.id ? null : p.id)}>{simId === p.id ? T.stop[L] : T.use[L]}</button>
                  <button type="button" className={small} onClick={() => setEd(ed?.id === p.id ? null : { kind: "p", id: p.id, f: { name: p.name, note: p.note ?? "", credits: String(p.credits), days: "", pln: String(Number(p.pln ?? 0)), eur: String(Number(p.eur ?? 0)) }, b: {} })}>✎ {T.edit[L]}</button>
                  <a href={`/${loc}/hovapp`} target="_blank" rel="noopener" onClick={() => pickSim(p.id)} className={small + " inline-flex items-center"}>↗ HOV APP</a>
                </div>
              </div>
              {ed?.kind === "p" && ed.id === p.id && edForm()}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <NumInput type="number" min={0} aria-label="PLN" className={cn(inputClass, "h-9 w-28")} value={(pw[p.id] ?? { pln: Number(p.pln), eur: Number(p.eur) }).pln} onChange={(e) => setPw({ ...pw, [p.id]: { ...(pw[p.id] ?? { pln: Number(p.pln), eur: Number(p.eur) }), pln: Number(e.target.value) } })} /><span>zł</span>
                <NumInput type="number" min={0} aria-label="EUR" className={cn(inputClass, "h-9 w-28")} value={(pw[p.id] ?? { pln: Number(p.pln), eur: Number(p.eur) }).eur} onChange={(e) => setPw({ ...pw, [p.id]: { ...(pw[p.id] ?? { pln: Number(p.pln), eur: Number(p.eur) }), eur: Number(e.target.value) } })} /><span>€</span>
                <button type="button" className={small} onClick={() => void setPersonaWallet(p, false)}>{T.setTo[L]}</button>
                <button type="button" className={small} onClick={() => { setPw({ ...pw, [p.id]: { pln: 1000, eur: 1000 } }); void sb.rpc("app_persona_wallet", { p_persona: p.id, p_pln: 1000, p_eur: 1000, p_add: true }).then(() => loadPeople()); }}>+1000 zł / +1000 €</button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[10, 50, 100].map((n) => <button key={n} type="button" className={small} onClick={() => void adjust(p, { credits: n })}>+{n}</button>)}
                <button type="button" className={small} onClick={() => void adjust(p, { credits: -10 })}>−10</button>
                <NumInput type="number" min={0} aria-label={T.setTo[L]} className={cn(inputClass, "h-9 w-24")} value={setVal[p.id] ?? p.credits} onChange={(e) => setSetVal({ ...setVal, [p.id]: Number(e.target.value) })} />
                <button type="button" className={small} onClick={() => void adjust(p, { set: setVal[p.id] ?? p.credits })}>{T.setTo[L]}</button>
                <button type="button" className={small} onClick={() => void adjust(p, { days: 30 })}>{T.plus30[L]}</button>
                {isPrem(p.premium_until) && <button type="button" className={small} onClick={() => void adjust(p, { clear: true })}>{T.endPremium[L]}</button>}
                <select aria-label={T.what[L]} className={cn(inputClass, "h-9 w-auto text-xs")} value="" onChange={(e) => { const o = buyOpts[Number(e.target.value)]; if (o) setBuy({ p, ...o }); }}>
                  <option value="">{T.buy[L]}…</option>
                  {buyOpts.map((o, i) => <option key={i} value={i}>{o.label} · {o.amount} zł</option>)}
                </select>
                <button type="button" className={small} onClick={() => setOpen(open === p.id ? null : p.id)}>{T.history[L]}</button>
                <button type="button" className={cn(btnDanger, "h-9 text-xs")} onClick={() => void del(p)}>{confirm === p.id ? T.sure[L] : T.del[L]}</button>
              </div>
              {open === p.id && (
                <ul className="mt-3 space-y-1 rounded-md bg-black/[0.03] p-3 text-xs dark:bg-white/[0.04]">
                  {ledger.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-black/55 dark:text-white/55">{new Date(e.created_at).toLocaleString(loc)} · {e.reason}{e.method ? ` · ${e.method}` : ""}{e.outcome ? ` · ${e.outcome}` : ""}{e.ref ? ` · ${e.ref}` : ""}</span>
                      <span className="flex items-center gap-2 font-mono">{e.delta > 0 ? `+${e.delta}` : e.delta} → {e.balance}{e.amount_pln ? ` · ${e.amount_pln} zł` : ""}
                        {e.reason === "pay" && e.outcome === "success" && (e.refunded ? <span className="text-black/40">{T.refunded[L]}</span> : <button type="button" className="underline" onClick={() => void refund(e)}>{T.refund[L]}</button>)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Card>}

      {(only === "site" || tab === "real") && <Card title={T.siteTitle[L]} action={<button type="button" className={btnGhost} onClick={() => void loadTesters()}>{T.reload[L]}</button>}>
        <p className="mb-3 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.siteLead[L]}</p>
        <p className="mb-5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed">{T.enterNote[L]}</p>
        <Combo L={L} v={acc} set={(p) => { setPreset(""); setAcc((a) => ({ ...a, ...p })); }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={T.name[L]}><input className={inputClass} value={acc.name} maxLength={60} placeholder={T.namePh[L]} onChange={(e) => setAcc({ ...acc, name: e.target.value })} /></Field>
          <Field label={T.handle[L]}><input className={inputClass} value={acc.handle} maxLength={24} placeholder={T.handlePh[L]} autoCapitalize="none" onChange={(e) => setAcc({ ...acc, handle: e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, "") })} /></Field>
          <Field label={T.label[L]}><input className={inputClass} value={acc.label} maxLength={60} onChange={(e) => setAcc({ ...acc, label: e.target.value })} /></Field>
        </div>
        <fieldset className="mt-4">
          <legend className="mb-2 text-xs font-medium">{T.emailMode[L]}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(["mine", "fake", "custom"] as const).map((m) => (
              <label key={m} className={cn("flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs leading-snug", acc.emailMode === m ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                <input type="radio" name="emailMode" checked={acc.emailMode === m} onChange={() => setAcc({ ...acc, emailMode: m })} className="h-4 w-4 shrink-0 accent-[#B08D57]" />
                {m === "mine" ? T.mMine[L] : m === "fake" ? T.mFake[L] : T.mCustom[L]}
              </label>
            ))}
          </div>
          {acc.emailMode === "custom" && <input type="email" className={cn(inputClass, "mt-2")} value={acc.email} placeholder="nome@esempio.it" onChange={(e) => setAcc({ ...acc, email: e.target.value })} />}
          {acc.emailMode === "mine" && (
            <div className="mt-2 rounded-lg border border-[#B08D57]/40 bg-[#B08D57]/[0.06] px-3 py-3 text-xs leading-relaxed">
              <p className="font-medium">{T.inbox[L]}</p>
              {inboxDraft === null ? (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="min-w-0 break-all font-mono text-[13px]">{baseInbox || "—"}</span>
                  <button type="button" className={small} onClick={() => setInboxDraft(baseInbox)}>{T.inboxEdit[L]}</button>
                  {inbox && <button type="button" className={small} onClick={() => void saveInbox(null)}>↺ {T.inboxReset[L]}</button>}
                </div>
              ) : (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <input type="email" className={cn(inputClass, "min-w-0 flex-1 basis-56")} value={inboxDraft} placeholder="nome@gmail.com" autoComplete="email" onChange={(e) => setInboxDraft(e.target.value)} />
                  <button type="button" className={small} onClick={() => void saveInbox(inboxDraft)}>{T.inboxSave[L]}</button>
                  <button type="button" className={small} onClick={() => setInboxDraft(null)}>✕</button>
                </div>
              )}
              {baseInbox && <p className="mt-2 text-black/55 dark:text-white/55">{T.inboxEx[L]}: <span className="break-all font-mono">{(baseInbox.split("@")[0] ?? "").split("+")[0]}+hovtest-anna123@{baseInbox.split("@")[1]}</span></p>}
              <p className="mt-1 text-black/50 dark:text-white/50">{T.inboxHelp[L]}</p>
            </div>
          )}
          <p className="mt-2 text-xs leading-relaxed text-black/50 dark:text-white/50">{T.modeNote[L]}</p>
        </fieldset>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Field label={T.passwordOpt[L]}><input className={inputClass} value={acc.password} placeholder={T.passwordPh[L]} autoComplete="new-password" onChange={(e) => setAcc({ ...acc, password: e.target.value })} /></Field>
          <Field label={T.pln[L]}><NumInput type="number" min={0} inputMode="decimal" className={inputClass} value={acc.pln} placeholder="1000" onChange={(e) => setAcc({ ...acc, pln: e.target.value })} /></Field>
          <Field label={T.eur[L]}><NumInput type="number" min={0} inputMode="decimal" className={inputClass} value={acc.eur} placeholder="1000" onChange={(e) => setAcc({ ...acc, eur: e.target.value })} /></Field>
          <Field label={T.credits[L]}><NumInput type="number" min={0} className={inputClass} value={acc.credits} onChange={(e) => setAcc({ ...acc, credits: Number(e.target.value) })} /></Field>
          <Field label={T.premiumDays[L]}><NumInput type="number" min={0} className={inputClass} value={acc.days} onChange={(e) => setAcc({ ...acc, days: Number(e.target.value) })} /></Field>
        </div>
        <fieldset className="mt-4 rounded-lg border border-black/10 p-3 dark:border-white/15">
          <legend className="px-1 text-xs font-medium">{T.birth[L]}</legend>
          <div className="grid gap-3 sm:grid-cols-[1fr_8rem_2fr]">
            <Field label={T.birthDate[L]}><span className="flex gap-2"><input type="date" className={inputClass} value={acc.bDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setAcc({ ...acc, bDate: e.target.value })} /><button type="button" className={cn(small, "shrink-0")} onClick={randomBirth}>{T.random[L]}</button></span></Field>
            <Field label={T.birthTime[L]}><input type="time" className={inputClass} value={acc.bTime} onChange={(e) => setAcc({ ...acc, bTime: e.target.value })} /></Field>
            <CityField label={T.birthCity[L]} hint={T.cityHint[L]} placeholder={T.cityPh[L]} emptyText={T.cityEmpty[L]} value={city} onChange={setCity} tone={only === "site" ? "light" : "dark"} />
          </div>
        </fieldset>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={acc.site} onChange={(e) => setAcc({ ...acc, site: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{T.site[L]}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={acc.app} onChange={(e) => setAcc({ ...acc, app: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{T.app[L]}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={acc.simulate} onChange={(e) => setAcc({ ...acc, simulate: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{T.simulate[L]}</label>
          {acc.handle && <label className="flex items-center gap-2"><input type="checkbox" checked={acc.community} onChange={(e) => setAcc({ ...acc, community: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{T.community[L]}</label>}
        </div>
        <div className="mt-4"><button type="button" className={btnPrimary} disabled={busy === "create"} onClick={() => void createAcc()}>{busy === "create" ? "…" : T.createAcc[L]}</button></div>
        {createErr && <p role="alert" className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm leading-relaxed text-red-800 dark:text-red-200">{createErr}</p>}
        {made && (
          <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
            <p className="font-medium">{T.made[L]}</p>
            <p className="mt-2 flex flex-wrap items-center gap-2 font-mono text-xs">{made.email} <button type="button" className={small} onClick={() => copy(made.email)}>{T.copy[L]}</button></p>
            <p className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs">{T.password[L]}: {made.password} <button type="button" className={small} onClick={() => copy(made.password)}>{T.copy[L]}</button></p>
            {made.handle && <p className="mt-1 font-mono text-xs">@{made.handle}</p>}
            {made.fake && <p className="mt-2 text-xs leading-relaxed">{T.madeFake[L]}</p>}
          </div>
        )}

        <ul className="mt-5 divide-y divide-black/5 rounded-lg border border-black/5 dark:divide-white/10 dark:border-white/10">
          {testers.length === 0 && <li className="p-4 text-sm text-black/45 dark:text-white/45">{T.empty[L]}</li>}
          {testers.map((t) => {
            const w = wallet[t.id] ?? { pln: t.pln, eur: t.eur };
            return (
              <li key={t.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{t.name || t.email} {t.label && <span className="text-black/45 dark:text-white/45">· {t.label}</span>}</p>
                    <p className="mt-0.5 truncate font-mono text-xs text-black/50 dark:text-white/50">{t.email}</p>
                    <p className="mt-1.5 flex flex-wrap gap-1.5">
                      <span className={chip(t.puppet)}>{t.puppet ? T.puppet[L] : T.tester[L]}</span>
                      <span className={chip(t.site)}>{T.site[L]}</span>
                      <span className={chip(t.app)}>{T.app[L]}</span>
                      {/@test\.houseofvenus\.pl$/.test(t.email) && <span className={chip(false)}>{T.fakeChip[L]}</span>}
                      <button type="button" onClick={() => void flags(t, !t.simulate)} className={chip(t.simulate)}>{t.simulate ? T.simOn[L] : T.simOff[L]}</button>
                      <span className={chip(isPrem(t.premium_until))}>{isPrem(t.premium_until) ? `Premium ${date(t.premium_until)}` : T.noPremium[L]}</span>
                      <span className="text-xs text-black/50 dark:text-white/50">{t.credits} {T.credits[L].toLowerCase()}</span>
                    </p>
                  </div>
                  {t.puppet && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={cn(btnPrimary, "h-9 text-xs")} disabled={!!busy} onClick={async () => { setBusy(t.id); const r = await enterAs(t.id, t.name || t.email, `/${loc}/account`); setBusy(""); if (r !== "ok") toast(r, "error"); }}>{T.enterSite[L]}</button>
                      {t.app && <button type="button" className={small} disabled={!!busy} onClick={async () => { setBusy(t.id); const r = await enterAs(t.id, t.name || t.email, `/${loc}/hovapp`); setBusy(""); if (r !== "ok") toast(r, "error"); }}>{T.enterApp[L]}</button>}
                      <button type="button" className={small} onClick={() => setEd(ed?.id === t.id ? null : { kind: "t", id: t.id, f: { name: t.name ?? "", label: t.label ?? "", credits: String(t.credits), days: "", pln: String(Number(t.pln)), eur: String(Number(t.eur)) }, b: { site: t.site, app: t.app, simulate: t.simulate } })}>✎ {T.edit[L]}</button>
                      <button type="button" className={small} disabled={!!busy} onClick={async () => { setBusy(t.id); const r = await call({ action: "link", user: t.id, next: "/account" }); setBusy(""); if (r?.url) setLink({ id: t.id, url: r.url }); }}>{T.link[L]}</button>
                      <button type="button" className={small} disabled={!!busy} onClick={async () => { const r = await call({ action: "password", user: t.id }); if (r?.password) setMade({ email: t.email, password: r.password }); }}>{T.newPass[L]}</button>
                      <button type="button" className={cn(btnDanger, "h-9 text-xs")} onClick={async () => { if (confirm !== t.id) { setConfirm(t.id); return toast(T.sure[L], "ok"); } setConfirm(""); const r = await call({ action: "delete", user: t.id }); if (r?.ok) void loadTesters(); }}>{confirm === t.id ? T.sure[L] : T.del[L]}</button>
                    </div>
                  )}
                </div>
                {ed?.kind === "t" && ed.id === t.id && edForm()}
                <div className="mt-3 text-xs">
                  <p className="mb-1.5 text-black/55 dark:text-white/55">{T.wallet[L]}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="relative block min-w-0"><NumInput type="number" min={0} aria-label="PLN" className={cn(inputClass, "h-10 w-full pr-10")} value={w.pln} onChange={(e) => setWallet({ ...wallet, [t.id]: { ...w, pln: Number(e.target.value) } })} /><span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-black/50 dark:text-white/50">zł</span></label>
                    <label className="relative block min-w-0"><NumInput type="number" min={0} aria-label="EUR" className={cn(inputClass, "h-10 w-full pr-10")} value={w.eur} onChange={(e) => setWallet({ ...wallet, [t.id]: { ...w, eur: Number(e.target.value) } })} /><span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-black/50 dark:text-white/50">€</span></label>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className={small} onClick={() => void saveWallet(t, false)}>{T.setTo[L]}</button>
                    <button type="button" className={small} onClick={() => void saveWallet(t, true)}>{T.add[L]}</button>
                  </div>
                </div>
                {t.app && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-black/55 dark:text-white/55">{T.grant[L]}:</span>
                    {[10, 100].map((n) => <button key={n} type="button" className={small} onClick={() => void grant(t, n, 0)}>+{n}</button>)}
                    <button type="button" className={small} onClick={() => void grant(t, -10, 0)}>−10</button>
                    <button type="button" className={small} onClick={() => void grant(t, 0, 30)}>{T.plus30[L]}</button>
                    {isPrem(t.premium_until) && <button type="button" className={small} onClick={() => void grant(t, 0, -3660)}>{T.endPremium[L]}</button>}
                  </div>
                )}
                {link?.id === t.id && (
                  <div className="mt-3 rounded-md bg-black/[0.03] p-3 text-xs dark:bg-white/[0.04]">
                    <p className="text-black/60 dark:text-white/60">{T.linkNote[L]}</p>
                    <p className="mt-2 flex items-center gap-2"><input readOnly value={link.url} className={cn(inputClass, "h-9 font-mono text-[11px]")} onFocus={(e) => e.currentTarget.select()} /><button type="button" className={small} onClick={() => copy(link.url)}>{T.copy[L]}</button></p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>}

      {buy && (
        <SimCheckout
          tone="site" title={`${buy.p.name} · ${buy.label}`} amount={buy.amount} currency="PLN"
          onPay={async (m: SimMethod, o: SimOutcome): Promise<SimResult> => {
            const { data, error } = await sb.rpc("app_persona_pay", { p_persona: buy.p.id, p_kind: buy.kind, p_credits: buy.credits, p_method: m, p_outcome: o });
            void loadPeople();
            if (open === buy.p.id) void loadLedger(buy.p.id);
            return error || !data ? { ok: false, outcome: "error" } : (data as SimResult);
          }}
          onClose={() => setBuy(null)}
        />
      )}
    </div>
  );
}
