/**
 * House of Venus e-mails: every message in three languages (pl, en, it) and three designs.
 *
 * ONE SOURCE for two places:
 *  - the dashboard (Admin › E-mails) renders previews with it;
 *  - the Supabase Edge Function `hov-mail` sends with it (a copy is made by
 *    `apps/web/scripts/sync-mail-function.mjs` into `supabase/functions/hov-mail/`).
 * So this file must stay dependency-free and run in Node, browsers and Deno.
 */

export const LOCALES = ["pl", "en", "it"] as const;
export type Locale = (typeof LOCALES)[number];

export const DESIGNS = ["noir", "atelier", "celeste"] as const;
export type Design = (typeof DESIGNS)[number];

export const KINDS = [
  // Accounts (Supabase Auth, through the send-email hook)
  "signup", "invite", "magiclink", "recovery", "email_change_current", "email_change_new", "reauthentication",
  "password_changed", "email_changed", "security_notice",
  // Joining two accounts: the code (to the address of the other one) and the notice when it is done (to both)
  "account_join_code", "account_joined",
  // House life (database events)
  "welcome", "newsletter_welcome",
  "order_reserved", "order_paid", "order_shipped", "order_delivered", "order_cancelled",
  "reading_received", "reading_ready",
  // The stylist and the Matrix pack (N103): paid, dates proposed, meeting arranged, lookbook ready
  "style",
  // HOV APP (credits and Premium confirmed)
  "app_order_paid",
  // A new 1-of-1 piece for the member's Venus (opt-in alert)
  "venus_match",
  // One letter for a bag left alone (only after the member's yes)
  "bag_reminder",
  // D3: something like the sold piece she asked about has arrived; who has no account confirms the address first
  "similar_confirm", "similar_arrived",
  // Monday morning: the sky of the week, a card and a piece (only for those who asked)
  "monday_letter",
  // Withdrawal from the contract received (the «Withdraw here» button): receipt on a durable medium
  "withdrawal_received",
  // Campaign layout (sent from Resend Broadcasts or Brevo)
  "newsletter",
  // A Letter to a group of clients (Admin › Groups and Letters): only to those who asked for the Letters
  "house_letter",
] as const;
export type Kind = (typeof KINDS)[number];

export const GROUPS: { id: "account" | "house" | "campaign"; kinds: Kind[] }[] = [
  { id: "account", kinds: ["signup", "recovery", "magiclink", "email_change_new", "email_change_current", "reauthentication", "invite", "password_changed", "email_changed", "security_notice", "account_join_code", "account_joined"] },
  { id: "house", kinds: ["welcome", "newsletter_welcome", "order_reserved", "order_paid", "order_shipped", "order_delivered", "order_cancelled", "reading_received", "reading_ready", "style", "app_order_paid", "venus_match", "bag_reminder", "similar_confirm", "similar_arrived", "monday_letter", "withdrawal_received"] },
  { id: "campaign", kinds: ["house_letter", "newsletter"] },
];

export type OrderLine = { title: string; price: number; image?: string | null };
export type MailVars = {
  site?: string;
  name?: string | null;
  url?: string;
  token?: string;
  email?: string;
  newEmail?: string;
  /** Joined accounts: days before the closed one is removed. */
  days?: number;
  /** How the person asked to be addressed: f / m / x (neutral). Unknown = neutral. */
  gender?: "f" | "m" | "x" | null;
  /** Newsletter: personal unsubscribe page. */
  unsub?: string;
  order?: {
    number: number | string;
    items: OrderLine[];
    currency: string;
    subtotal: number;
    shipping: number;
    discount?: number;
    total: number;
    method?: string | null;
    tracking?: string | null;
    bank?: { iban?: string; holder?: string; blik?: string; note?: string } | null;
  };
  /** Consultations of style and the Matrix pack. */
  style?: { number: number | string; kind: string; state: string; when?: string | null; place?: string | null };
  reading?: { number: number | string; kind: string; price: number; currency: string; forName?: string | null; bank?: { iban?: string; holder?: string; blik?: string; note?: string } | null };
  /** HOV APP order: credits bought, or Premium for some months. */
  app?: { number: number | string; kind: string; credits?: number; months?: number; amount: number; balance?: number | null; until?: string | null };
  /** Withdrawal from the contract: what was received and when. */
  withdrawal?: { number: string; kind: string; ref?: string | null; items?: string | null; date: string };
  /** A Letter to a group: written in Admin › Groups and Letters. The text is plain, an empty line makes a paragraph. */
  letter?: { title: string; text: string; button?: string; image?: string | null };
  /** The Monday letter: one sentence a day, and the card of the week. Written by the site (/api/monday). */
  monday?: { days: { d: string; say: string }[]; card?: { name: string; image: string; text: string } | null };
  /** D3: the sold piece the request was about. */
  about?: string;
  newsletter?: { kicker: string; title: string; italic: string; text: string; button: string; href: string; pieces?: { title: string; meta: string; image: string; href: string }[] };
};

export type MailSettings = {
  /** Design used when a message has none of its own. */
  design: Design;
  /** Per-message design. */
  per?: Partial<Record<Kind, Design>>;
  /** Messages switched off (house events only: account e-mails always go out). */
  off?: Kind[];
  from?: string;
  replyTo?: string;
};
export const DEFAULT_MAIL_SETTINGS: MailSettings = { design: "noir", per: {}, off: [], from: "House of Venus <hov@houseofvenus.pl>", replyTo: "hov@houseofvenus.pl" };

export const SITE = "https://houseofvenus.pl";

export function designFor(kind: Kind, s?: Partial<MailSettings> | null): Design {
  const d = s?.per?.[kind] ?? s?.design;
  return d && (DESIGNS as readonly string[]).includes(d) ? d : "noir";
}

export function pickLocale(...candidates: (string | null | undefined)[]): Locale {
  for (const c of candidates) {
    const v = (c ?? "").slice(0, 2).toLowerCase();
    if ((LOCALES as readonly string[]).includes(v)) return v as Locale;
  }
  return "pl";
}

// ————————————————————————————————————————————————————————— palettes and fonts

const SERIF = "'Bodoni Moda','Didot','Bodoni 72',Georgia,'Times New Roman',serif";
const SANS = "'Inter Tight','Helvetica Neue',Helvetica,Arial,sans-serif";
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',monospace";

type Palette = {
  page: string; card: string; ink: string; text: string; muted: string; accent: string; gold: string;
  line: string; soft: string; btnBg: string; btnText: string; band: string; bandText: string; logo: string; scheme: "light" | "dark";
};
const P: Record<Design, Palette> = {
  noir: { page: "#F6F1E9", card: "#FFFFFF", ink: "#0C0B0D", text: "#3B3536", muted: "#7A716A", accent: "#6E2340", gold: "#C9A46A", line: "#EEE7DC", soft: "#F6F1E9", btnBg: "#0C0B0D", btnText: "#FFFFFF", band: "#0C0B0D", bandText: "#C9A46A", logo: "email-logo-white.png", scheme: "light" },
  atelier: { page: "#EFE8DC", card: "#FBF8F2", ink: "#1A1416", text: "#3F3739", muted: "#857A70", accent: "#7A2948", gold: "#B08D57", line: "#E4D9C7", soft: "#F3ECE0", btnBg: "#7A2948", btnText: "#FBF8F2", band: "#FBF8F2", bandText: "#B08D57", logo: "email-logo-black.png", scheme: "light" },
  celeste: { page: "#0B0910", card: "#15111C", ink: "#F4EEE4", text: "#CFC6BC", muted: "#8E8497", accent: "#E3B8C9", gold: "#D9B87A", line: "#2A2333", soft: "#1D1726", btnBg: "#D9B87A", btnText: "#0B0910", band: "#0B0910", bandText: "#D9B87A", logo: "email-logo-white.png", scheme: "dark" },
};

const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function money(n: number, currency: string, locale: Locale): string {
  try {
    return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : locale === "it" ? "it-IT" : "en-GB", { style: "currency", currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  } catch {
    return `${n} ${currency}`;
  }
}

// ————————————————————————————————————————————————————————— copy

type Copy = {
  subject: string; pre: string; kicker: string; title: string; italic: string; text: string;
  button?: string; small?: string;
};
type CopyFn = (v: MailVars, l: Locale) => Copy;

const hi = (v: MailVars, l: Locale) => {
  const n = (v.name ?? "").trim().split(/\s+/)[0];
  if (!n) return "";
  return { pl: `${esc(n)}, `, en: `${esc(n)}, `, it: `${esc(n)}, ` }[l];
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Gendered wording only when the person chose it; neutral otherwise. */
const g = (v: MailVars, f: string, m: string, x: string) => (v.gender === "f" ? f : v.gender === "m" ? m : x);

/** What an app order bought, in words: "60 credits" or "Premium for 12 months". */
const appWhat = (v: MailVars, l: Locale) => {
  const a = v.app;
  if (!a) return "";
  if (a.kind === "credits") return { pl: `${a.credits ?? 0} kredytów`, en: `${a.credits ?? 0} credits`, it: `${a.credits ?? 0} crediti` }[l];
  const m = a.months ?? (a.kind === "premium_yearly" ? 12 : 1);
  return { pl: `Premium na ${m} ${m === 1 ? "miesiąc" : "miesięcy"}`, en: `Premium for ${m} ${m === 1 ? "month" : "months"}`, it: `Premium per ${m} ${m === 1 ? "mese" : "mesi"}` }[l];
};
const appExtra = (v: MailVars, l: Locale) => {
  const a = v.app;
  if (!a) return "";
  const out: string[] = [];
  if (typeof a.balance === "number") out.push({ pl: ` Twoje saldo: <b>${a.balance} kredytów</b>.`, en: ` Your balance: <b>${a.balance} credits</b>.`, it: ` Il tuo saldo: <b>${a.balance} crediti</b>.` }[l]);
  if (a.until) {
    const d = new Date(a.until);
    if (!Number.isNaN(d.getTime())) {
      const when = new Intl.DateTimeFormat(l === "pl" ? "pl-PL" : l === "it" ? "it-IT" : "en-GB", { dateStyle: "long" }).format(d);
      out.push({ pl: ` Premium jest aktywne do <b>${when}</b>.`, en: ` Premium is active until <b>${when}</b>.`, it: ` Premium è attivo fino al <b>${when}</b>.` }[l]);
    }
  }
  return out.join("");
};

const READING_KINDS: Record<string, Record<Locale, string>> = {
  astral: { pl: "Czytanie astralne", en: "Astral reading", it: "Lettura astrale" },
  matrix: { pl: "Matryca Przeznaczenia", en: "Destiny Matrix reading", it: "Lettura della Matrice" },
  numerology: { pl: "Numerologia", en: "Numerology reading", it: "Lettura numerologica" },
  complete: { pl: "Pełny portret", en: "The complete portrait", it: "Il ritratto completo" },
  tarot: { pl: "Czytanie tarota", en: "Tarot reading", it: "Lettura dei tarocchi" },
};
export const readingLabel = (k: string, l: Locale) => READING_KINDS[k]?.[l] ?? k;

const C: Record<Kind, Record<Locale, CopyFn>> = {
  signup: {
    pl: (v) => ({ subject: "Potwierdź swój e-mail · House of Venus", pre: "Jedno kliknięcie i twoja Wenus czeka.", kicker: "Witamy w House of Venus", title: "Twoja Wenus", italic: "czeka.", text: `${cap(hi(v, "pl"))}dziękujemy, że dołączasz do House of Venus. Potwierdź e-mail, aby otworzyć konto: profil astralny, zapisane rzeczy, czytania i Matryca Przeznaczenia będą na ciebie czekać.`, button: "Potwierdzam e-mail", small: `${g(v, "Nie zakładałaś konta?", "Nie zakładałeś konta?", "To nie ty zakładasz konto?")} Zignoruj tę wiadomość.` }),
    en: (v) => ({ subject: "Confirm your e-mail · House of Venus", pre: "One click and your Venus is waiting.", kicker: "Welcome to House of Venus", title: "Your Venus", italic: "is waiting.", text: `${cap(hi(v, "en"))}thank you for joining House of Venus. Confirm your e-mail to open your account: your astral profile, saved pieces, readings and the Destiny Matrix will be ready for you.`, button: "Confirm my e-mail", small: "Didn't create an account? You can ignore this e-mail." }),
    it: (v) => ({ subject: "Conferma la tua email · House of Venus", pre: "Un clic e la tua Venere ti aspetta.", kicker: g(v, "Benvenuta in House of Venus", "Benvenuto in House of Venus", "Ti diamo il benvenuto"), title: "La tua Venere", italic: "ti aspetta.", text: `${cap(hi(v, "it"))}grazie di far parte di House of Venus. Conferma l'email per aprire il tuo account: profilo astrale, capi salvati, letture e Matrice del Destino saranno pronti per te.`, button: "Confermo l'email", small: "Non hai creato un account? Ignora questa email." }),
  },
  invite: {
    pl: (v) => ({ subject: "Zaproszenie · House of Venus", pre: "House of Venus otwiera się dla ciebie.", kicker: "Zaproszenie", title: "House of Venus", italic: "otwiera się dla ciebie.", text: "Zaproszono cię do House of Venus. Przyjmij zaproszenie, ustaw hasło i wejdź.", button: "Przyjmuję zaproszenie", small: `${g(v, "Nie spodziewałaś się tego?", "Nie spodziewałeś się tego?", "To pomyłka?")} Zignoruj tę wiadomość.` }),
    en: () => ({ subject: "You're invited · House of Venus", pre: "House of Venus opens for you.", kicker: "An invitation", title: "House of Venus", italic: "opens for you.", text: "You have been invited to House of Venus. Accept, choose a password and come in.", button: "Accept the invitation", small: "Not expecting this? You can ignore this e-mail." }),
    it: (v) => ({ subject: `${g(v, "Sei invitata", "Sei invitato", "Un invito per te")} · House of Venus`, pre: "House of Venus si apre per te.", kicker: "Un invito", title: "House of Venus", italic: "si apre per te.", text: `${g(v, "Sei stata invitata", "Sei stato invitato", "Hai ricevuto un invito")} in House of Venus. Accetta, scegli una password ed entra.`, button: "Accetto l'invito", small: "Non te lo aspettavi? Ignora questa email." }),
  },
  magiclink: {
    pl: (v) => ({ subject: "Twój link logowania · House of Venus", pre: "Wejdź jednym kliknięciem.", kicker: "Logowanie", title: "Wejdź", italic: "do House of Venus.", text: "Kliknij, aby zalogować się bez hasła. Link jest jednorazowy i działa przez godzinę.", button: "Zaloguj się", small: `${g(v, "Nie prosiłaś o link?", "Nie prosiłeś o link?", "To nie ty prosisz o link?")} Zignoruj tę wiadomość.` }),
    en: () => ({ subject: "Your sign-in link · House of Venus", pre: "Step inside with one click.", kicker: "Sign in", title: "Step", italic: "inside.", text: "Click to sign in without a password. The link works once, for one hour.", button: "Sign in", small: "Didn't ask for it? Ignore this e-mail." }),
    it: () => ({ subject: "Il tuo link di accesso · House of Venus", pre: "Entra con un clic.", kicker: "Accesso", title: "Entra", italic: "in House of Venus.", text: "Clicca per accedere senza password. Il link vale una sola volta, per un'ora.", button: "Accedi", small: "Non l'hai chiesto? Ignora questa email." }),
  },
  recovery: {
    pl: (v) => ({ subject: "Nowe hasło · House of Venus", pre: "Ustaw nowe hasło do konta.", kicker: "Twoje konto", title: "Nowe", italic: "hasło.", text: `${cap(hi(v, "pl"))}poproszono o zmianę hasła do twojego konta House of Venus. Kliknij poniżej, aby ustawić nowe. Link działa przez godzinę i tylko raz.`, button: "Ustaw nowe hasło", small: "Jeśli to nie ty, zignoruj tę wiadomość: hasło się nie zmieni." }),
    en: (v) => ({ subject: "Reset your password · House of Venus", pre: "Choose a new password.", kicker: "Your account", title: "A new", italic: "password.", text: `${cap(hi(v, "en"))}someone asked to reset the password of your House of Venus account. Click below to choose a new one. The link works once, for one hour.`, button: "Choose a new password", small: "If it wasn't you, ignore this e-mail: your password stays the same." }),
    it: (v) => ({ subject: "Nuova password · House of Venus", pre: "Scegli una nuova password.", kicker: "Il tuo account", title: "Una nuova", italic: "password.", text: `${cap(hi(v, "it"))}è stato chiesto di reimpostare la password del tuo account House of Venus. Clicca qui sotto per sceglierne una nuova. Il link vale una sola volta, per un'ora.`, button: "Scegli una nuova password", small: `${g(v, "Se non sei stata tu", "Se non sei stato tu", "Se la richiesta non è tua")}, ignora questa email: la password resta la stessa.` }),
  },
  email_change_new: {
    pl: (v) => ({ subject: "Potwierdź nowy e-mail · House of Venus", pre: "Jeszcze jedno kliknięcie.", kicker: "Twoje konto", title: "Nowy", italic: "adres.", text: `Potwierdź, że od teraz piszemy na ${esc(v.newEmail || v.email)}.`, button: "Potwierdzam nowy adres", small: "Jeśli to nie ty, napisz do nas: hov@houseofvenus.pl" }),
    en: (v) => ({ subject: "Confirm your new e-mail · House of Venus", pre: "One more click.", kicker: "Your account", title: "A new", italic: "address.", text: `Confirm that from now on we write to ${esc(v.newEmail || v.email)}.`, button: "Confirm the new address", small: "If it wasn't you, write to us: hov@houseofvenus.pl" }),
    it: (v) => ({ subject: "Conferma la nuova email · House of Venus", pre: "Ancora un clic.", kicker: "Il tuo account", title: "Un nuovo", italic: "indirizzo.", text: `Conferma che da ora in poi ti scriviamo a ${esc(v.newEmail || v.email)}.`, button: "Confermo il nuovo indirizzo", small: "Se la richiesta non è tua, scrivici: hov@houseofvenus.pl" }),
  },
  email_change_current: {
    pl: (v) => ({ subject: "Zmiana adresu e-mail · House of Venus", pre: "Potwierdź zmianę z obecnego adresu.", kicker: "Bezpieczeństwo", title: "Zmiana", italic: "adresu.", text: `Poproszono o zmianę e-maila konta z ${esc(v.email)} na ${esc(v.newEmail)}. Potwierdź z tego adresu, aby zmiana weszła w życie.`, button: "Potwierdzam zmianę", small: "To nie ty? Nic nie klikaj i zmień hasło." }),
    en: (v) => ({ subject: "E-mail change requested · House of Venus", pre: "Confirm the change from your current address.", kicker: "Security", title: "A change of", italic: "address.", text: `Someone asked to change your account e-mail from ${esc(v.email)} to ${esc(v.newEmail)}. Confirm from this address for the change to take effect.`, button: "Confirm the change", small: "Not you? Don't click anything and change your password." }),
    it: (v) => ({ subject: "Cambio email richiesto · House of Venus", pre: "Conferma il cambio dall'indirizzo attuale.", kicker: "Sicurezza", title: "Cambio di", italic: "indirizzo.", text: `È stato chiesto di cambiare l'email del tuo account da ${esc(v.email)} a ${esc(v.newEmail)}. Conferma da questo indirizzo perché il cambio sia valido.`, button: "Confermo il cambio", small: "Non l'hai chiesto tu? Non cliccare nulla e cambia la password." }),
  },
  reauthentication: {
    pl: () => ({ subject: "Kod weryfikacyjny · House of Venus", pre: "Twój jednorazowy kod.", kicker: "Bezpieczeństwo", title: "Twój", italic: "kod.", text: "Wpisz ten kod, aby potwierdzić operację. Działa kilka minut.", small: "Jeśli to nie ty, zmień hasło i napisz do nas." }),
    en: () => ({ subject: "Your verification code · House of Venus", pre: "Your one-time code.", kicker: "Security", title: "Your", italic: "code.", text: "Enter this code to confirm the action. It works for a few minutes.", small: "If it wasn't you, change your password and write to us." }),
    it: () => ({ subject: "Codice di verifica · House of Venus", pre: "Il tuo codice monouso.", kicker: "Sicurezza", title: "Il tuo", italic: "codice.", text: "Inserisci questo codice per confermare l'operazione. Vale pochi minuti.", small: "Se non l'hai chiesto tu, cambia la password e scrivici." }),
  },
  password_changed: {
    pl: (v) => ({ subject: "Hasło zostało zmienione · House of Venus", pre: "Twoje hasło jest nowe.", kicker: "Bezpieczeństwo", title: "Hasło", italic: "zmienione.", text: `${cap(hi(v, "pl"))}hasło do twojego konta właśnie się zmieniło. Jeśli to ty, wszystko w porządku.`, button: "Moje konto", small: "To nie ty? Ustaw nowe hasło od razu i napisz do nas: hov@houseofvenus.pl" }),
    en: (v) => ({ subject: "Your password was changed · House of Venus", pre: "Your password is new.", kicker: "Security", title: "Password", italic: "changed.", text: `${cap(hi(v, "en"))}the password of your account has just been changed. If it was you, all is well.`, button: "My account", small: "Not you? Reset your password right away and write to us: hov@houseofvenus.pl" }),
    it: (v) => ({ subject: "Password cambiata · House of Venus", pre: "La tua password è nuova.", kicker: "Sicurezza", title: "Password", italic: "cambiata.", text: `${cap(hi(v, "it"))}la password del tuo account è appena stata cambiata. Se l'hai fatto tu, va tutto bene.`, button: "Il mio account", small: "Non sei tu? Reimposta subito la password e scrivici: hov@houseofvenus.pl" }),
  },
  email_changed: {
    pl: (v) => ({ subject: "E-mail konta zmieniony · House of Venus", pre: "Piszemy teraz na nowy adres.", kicker: "Bezpieczeństwo", title: "Nowy", italic: "adres.", text: `E-mail konta zmienił się na ${esc(v.newEmail || v.email)}.`, small: "To nie ty? Napisz od razu: hov@houseofvenus.pl" }),
    en: (v) => ({ subject: "Your account e-mail changed · House of Venus", pre: "We now write to your new address.", kicker: "Security", title: "A new", italic: "address.", text: `Your account e-mail is now ${esc(v.newEmail || v.email)}.`, small: "Not you? Write to us right away: hov@houseofvenus.pl" }),
    it: (v) => ({ subject: "Email dell'account cambiata · House of Venus", pre: "Ora ti scriviamo al nuovo indirizzo.", kicker: "Sicurezza", title: "Un nuovo", italic: "indirizzo.", text: `L'email del tuo account ora è ${esc(v.newEmail || v.email)}.`, small: "Non sei tu? Scrivici subito: hov@houseofvenus.pl" }),
  },
  security_notice: {
    pl: () => ({ subject: "Zmiana na koncie · House of Venus", pre: "Coś zmieniło się w ustawieniach konta.", kicker: "Bezpieczeństwo", title: "Zmiana", italic: "na koncie.", text: "W ustawieniach bezpieczeństwa twojego konta zaszła zmiana. Jeśli to ty, nie musisz nic robić.", button: "Moje konto", small: "To nie ty? Zmień hasło i napisz do nas." }),
    en: () => ({ subject: "A change to your account · House of Venus", pre: "Something changed in your account settings.", kicker: "Security", title: "A change", italic: "to your account.", text: "A security setting of your account has changed. If it was you, there is nothing to do.", button: "My account", small: "Not you? Change your password and write to us." }),
    it: () => ({ subject: "Una modifica al tuo account · House of Venus", pre: "Qualcosa è cambiato nelle impostazioni.", kicker: "Sicurezza", title: "Una modifica", italic: "al tuo account.", text: "Un'impostazione di sicurezza del tuo account è cambiata. Se l'hai fatto tu, non serve fare nulla.", button: "Il mio account", small: "Non sei tu? Cambia la password e scrivici." }),
  },
  account_join_code: {
    pl: (v) => ({ subject: "Kod do połączenia kont · House of Venus", pre: "Ktoś chce przenieść to konto do innego.", kicker: "Bezpieczeństwo", title: "Połączenie", italic: "kont.", text: `Z konta ${esc(v.newEmail)} poproszono, aby przenieść tam wszystko z konta ${esc(v.email)}. Jeśli to Ty, wpisz ten kod na stronie. Działa dwadzieścia minut.`, small: "To nie Ty? Nikomu nie podawaj tego kodu. Bez niego nic się nie stanie, a Twoje konto zostaje takie, jakie jest." }),
    en: (v) => ({ subject: "Code to join your accounts · House of Venus", pre: "Someone wants to move this account into another one.", kicker: "Security", title: "Joining", italic: "two accounts.", text: `From the account ${esc(v.newEmail)} someone asked to bring over everything in the account ${esc(v.email)}. If it is you, enter this code on the site. It works for twenty minutes.`, small: "Not you? Do not give this code to anyone. Without it nothing happens, and your account stays as it is." }),
    it: (v) => ({ subject: "Codice per unire i tuoi account · House of Venus", pre: "Qualcuno vuole portare questo account in un altro.", kicker: "Sicurezza", title: "Unire", italic: "due account.", text: `Dall'account ${esc(v.newEmail)} è stato chiesto di portare lì tutto quello che c'è nell'account ${esc(v.email)}. Se sei tu, scrivi questo codice sul sito. Vale venti minuti.`, small: "Non sei tu? Non dare questo codice a nessuno. Senza il codice non succede niente e il tuo account resta com'è." }),
  },
  account_joined: {
    pl: (v) => ({ subject: "Konta zostały połączone · House of Venus", pre: "Wszystko jest teraz w jednym miejscu.", kicker: "Twoje konto", title: "Jedno", italic: "konto.", text: `Wszystko z konta ${esc(v.email)} jest teraz w koncie ${esc(v.newEmail)}. Od dziś loguj się tylko tam. Drugie konto jest zamknięte i za ${v.days ?? 30} dni zostanie usunięte.`, button: "Moje konto", small: "To nie Ty? Napisz do nas od razu, możemy to jeszcze cofnąć: hov@houseofvenus.pl" }),
    en: (v) => ({ subject: "Your accounts are joined · House of Venus", pre: "Everything is in one place now.", kicker: "Your account", title: "One", italic: "account.", text: `Everything from the account ${esc(v.email)} is now in the account ${esc(v.newEmail)}. From today sign in only there. The other account is closed and will be removed in ${v.days ?? 30} days.`, button: "My account", small: "Not you? Write to us right away, we can still undo it: hov@houseofvenus.pl" }),
    it: (v) => ({ subject: "I tuoi account sono uniti · House of Venus", pre: "Ora è tutto in un posto solo.", kicker: "Il tuo account", title: "Un solo", italic: "account.", text: `Tutto quello che c'era nell'account ${esc(v.email)} ora è nell'account ${esc(v.newEmail)}. Da oggi entra solo da lì. L'altro account è chiuso e tra ${v.days ?? 30} giorni sarà eliminato.`, button: "Il mio account", small: "Non sei tu? Scrivici subito, possiamo ancora tornare indietro: hov@houseofvenus.pl" }),
  },
  welcome: {
    pl: (v) => ({ subject: "Witaj w House of Venus", pre: "Twój profil astralny jest gotowy do odkrycia.", kicker: "Konto otwarte", title: "Witaj", italic: "w House of Venus.", text: `${cap(hi(v, "pl"))}twoje konto jest aktywne. Zacznij od kalkulatora: data, godzina i miejsce urodzenia odsłonią twoją Wenus, a z nią kolory, tkaniny i rzeczy, które do ciebie mówią.`, button: "Odkryj swoją Wenus", small: "Wszystko o koncie, zamówieniach i czytaniach znajdziesz w zakładce Profil." }),
    en: (v) => ({ subject: "Welcome to House of Venus", pre: "Your astral profile is ready to be discovered.", kicker: "Account open", title: "Welcome", italic: "home.", text: `${cap(hi(v, "en"))}your account is active. Start with the calculator: your date, time and place of birth reveal your Venus, and with it the colours, fabrics and pieces that speak to you.`, button: "Discover your Venus", small: "Your account, orders and readings are always under Profile." }),
    it: (v) => ({ subject: `${g(v, "Benvenuta", "Benvenuto", "Benvenuti")} in House of Venus`, pre: "Il tuo profilo astrale è pronto da scoprire.", kicker: "Account aperto", title: g(v, "Benvenuta", "Benvenuto", "Ti diamo il benvenuto"), italic: "a casa.", text: `${cap(hi(v, "it"))}il tuo account è attivo. Comincia dal calcolatore: data, ora e luogo di nascita rivelano la tua Venere e con lei i colori, i tessuti e i capi che ti parlano.`, button: "Scopri la tua Venere", small: "Account, ordini e letture sono sempre in Profilo." }),
  },
  newsletter_welcome: {
    pl: (v) => ({ subject: "Listy od Wenus: jesteś na liście", pre: "Nowe rzeczy 1 of 1, dropy i prognoza twojej Wenus.", kicker: "Listy od Wenus", title: "Jesteś", italic: "na liście.", text: "Dziękujemy. Będziemy pisać rzadko i tylko z powodem: nowe rzeczy 1 of 1, dropy na wejście Wenus w nowy znak i krótka prognoza dla twojej Wenus.", button: "Zobacz, co nowego", small: `Wypisać się możesz w każdej chwili: <a href="${esc(v.unsub || `${SITE}/pl/account/settings`)}">wypisz mnie</a>.` }),
    en: (v) => ({ subject: "Letters from Venus: you're on the list", pre: "New 1 of 1 arrivals, drops and your Venus forecast.", kicker: "Letters from Venus", title: "You're", italic: "on the list.", text: "Thank you. We write rarely and only with a reason: new 1 of 1 arrivals, drops timed to Venus entering a new sign and a short forecast for your Venus.", button: "See what's new", small: `You can leave any time: <a href="${esc(v.unsub || `${SITE}/en/account/settings`)}">unsubscribe</a>.` }),
    it: (v) => ({ subject: "Lettere da Venere: sei nella lista", pre: "Nuovi pezzi 1 of 1, drop e la previsione della tua Venere.", kicker: "Lettere da Venere", title: "Sei", italic: "nella lista.", text: "Grazie. Scriviamo di rado e solo con un motivo: nuovi pezzi 1 of 1, drop all'ingresso di Venere in un nuovo segno e una breve previsione per la tua Venere.", button: "Guarda le novità", small: `Puoi uscire quando vuoi: <a href="${esc(v.unsub || `${SITE}/it/account/settings`)}">disiscriviti</a>.` }),
  },
  order_reserved: {
    pl: (v) => ({ subject: `Zamówienie HOV-${v.order?.number} zarezerwowane`, pre: "Trzymamy twoją rzecz przez 48 godzin.", kicker: `Zamówienie HOV-${v.order?.number}`, title: "Zarezerwowane", italic: "dla ciebie.", text: `${cap(hi(v, "pl"))}dziękujemy. Twoja rzecz czeka na ciebie przez 48 godzin, aż dotrze płatność. Dane do przelewu są poniżej.`, button: "Moje zamówienie", small: "Każda rzecz jest jedyna: po 48 godzinach bez płatności wraca do sprzedaży." }),
    en: (v) => ({ subject: `Order HOV-${v.order?.number} reserved`, pre: "Your piece is held for 48 hours.", kicker: `Order HOV-${v.order?.number}`, title: "Reserved", italic: "for you.", text: `${cap(hi(v, "en"))}thank you. Your piece is held for 48 hours while we wait for the payment. The transfer details are below.`, button: "My order", small: "Every piece is one of a kind: after 48 hours without payment it goes back on sale." }),
    it: (v) => ({ subject: `Ordine HOV-${v.order?.number} riservato`, pre: "Il tuo capo è tenuto da parte per 48 ore.", kicker: `Ordine HOV-${v.order?.number}`, title: "Riservato", italic: "per te.", text: `${cap(hi(v, "it"))}grazie. Il tuo capo resta da parte per 48 ore, in attesa del pagamento. I dati del bonifico sono qui sotto.`, button: "Il mio ordine", small: "Ogni capo è unico: dopo 48 ore senza pagamento torna in vendita." }),
  },
  order_paid: {
    pl: (v) => ({ subject: `Płatność otrzymana · HOV-${v.order?.number}`, pre: "Twoja rzecz jest twoja.", kicker: `Zamówienie HOV-${v.order?.number}`, title: "Jest", italic: "twoja.", text: `${cap(hi(v, "pl"))}płatność dotarła. Pakujemy twoją rzecz w bibułę i zapach House of Venus; napiszemy, gdy wyruszy w drogę.`, button: "Moje zamówienie" }),
    en: (v) => ({ subject: `Payment received · HOV-${v.order?.number}`, pre: "Your piece is yours.", kicker: `Order HOV-${v.order?.number}`, title: "It's", italic: "yours.", text: `${cap(hi(v, "en"))}your payment has arrived. We are wrapping your piece in tissue and the scent of House of Venus; we will write when it is on its way.`, button: "My order" }),
    it: (v) => ({ subject: `Pagamento ricevuto · HOV-${v.order?.number}`, pre: "Il capo è tuo.", kicker: `Ordine HOV-${v.order?.number}`, title: "È", italic: "tuo.", text: `${cap(hi(v, "it"))}il pagamento è arrivato. Stiamo avvolgendo il tuo capo nella carta velina e nel profumo di House of Venus; ti scriviamo quando parte.`, button: "Il mio ordine" }),
  },
  order_shipped: {
    pl: (v) => ({ subject: `W drodze · HOV-${v.order?.number}`, pre: "Twoja paczka wyruszyła.", kicker: `Zamówienie HOV-${v.order?.number}`, title: "W", italic: "drodze.", text: `Twoja rzecz wyjechała z Warszawy.${v.order?.tracking ? ` Numer przesyłki: <b>${esc(v.order.tracking)}</b>.` : ""}`, button: "Śledź zamówienie" }),
    en: (v) => ({ subject: `On its way · HOV-${v.order?.number}`, pre: "Your parcel has left.", kicker: `Order HOV-${v.order?.number}`, title: "On its", italic: "way.", text: `Your piece has left Warsaw.${v.order?.tracking ? ` Tracking number: <b>${esc(v.order.tracking)}</b>.` : ""}`, button: "Follow my order" }),
    it: (v) => ({ subject: `In viaggio · HOV-${v.order?.number}`, pre: "Il tuo pacco è partito.", kicker: `Ordine HOV-${v.order?.number}`, title: "In", italic: "viaggio.", text: `Il tuo capo è partito da Varsavia.${v.order?.tracking ? ` Numero di spedizione: <b>${esc(v.order.tracking)}</b>.` : ""}`, button: "Segui l'ordine" }),
  },
  order_delivered: {
    pl: (v) => ({ subject: `Dostarczone · HOV-${v.order?.number}`, pre: "Niech ci dobrze służy.", kicker: `Zamówienie HOV-${v.order?.number}`, title: "Jest", italic: "u ciebie.", text: `${cap(hi(v, "pl"))}twoja rzecz dotarła. Niech nosi się dobrze i długo. Jeśli chcesz, pokaż nam ją na sobie: oznacz @houseofvenus.`, button: "Zobacz nowe rzeczy" }),
    en: (v) => ({ subject: `Delivered · HOV-${v.order?.number}`, pre: "Wear it well.", kicker: `Order HOV-${v.order?.number}`, title: "It's", italic: "with you.", text: `${cap(hi(v, "en"))}your piece has arrived. May it be worn well and for a long time. If you like, show it to us: tag @houseofvenus.`, button: "See new arrivals" }),
    it: (v) => ({ subject: `Consegnato · HOV-${v.order?.number}`, pre: "Portalo bene.", kicker: `Ordine HOV-${v.order?.number}`, title: "È", italic: "da te.", text: `${cap(hi(v, "it"))}il tuo capo è arrivato. Che sia portato bene e a lungo. Se ti va, mostracelo: tagga @houseofvenus.`, button: "Guarda le novità" }),
  },
  order_cancelled: {
    pl: (v) => ({ subject: `Zamówienie HOV-${v.order?.number} anulowane`, pre: "Rezerwacja wygasła.", kicker: `Zamówienie HOV-${v.order?.number}`, title: "Rezerwacja", italic: "zakończona.", text: "Zamówienie zostało anulowane, a rzecz wróciła do sprzedaży. Jeśli wpłata była w drodze, zwrócimy ją w ciągu kilku dni.", button: "Wróć do sklepu", small: "Pytania? Odpowiedz na tę wiadomość." }),
    en: (v) => ({ subject: `Order HOV-${v.order?.number} cancelled`, pre: "The reservation has ended.", kicker: `Order HOV-${v.order?.number}`, title: "Reservation", italic: "ended.", text: "The order has been cancelled and the piece is back on sale. If a payment was on its way, we will return it within a few days.", button: "Back to the shop", small: "Questions? Reply to this e-mail." }),
    it: (v) => ({ subject: `Ordine HOV-${v.order?.number} annullato`, pre: "La prenotazione è finita.", kicker: `Ordine HOV-${v.order?.number}`, title: "Prenotazione", italic: "conclusa.", text: "L'ordine è stato annullato e il capo è tornato in vendita. Se un pagamento era in arrivo, lo restituiamo entro pochi giorni.", button: "Torna allo shop", small: "Domande? Rispondi a questa email." }),
  },
  reading_received: {
    pl: (v) => ({ subject: `${readingLabel(v.reading?.kind ?? "", "pl")} · zamówienie R-${v.reading?.number}`, pre: "Zaczynamy czytać twoje niebo.", kicker: `Czytanie R-${v.reading?.number}`, title: "Twoje niebo", italic: "jest w naszych rękach.", text: `${cap(hi(v, "pl"))}dziękujemy za zamówienie: ${readingLabel(v.reading?.kind ?? "", "pl")}. Po zaksięgowaniu płatności czytanie otworzy się w twoim profilu i napiszemy do ciebie.`, button: "Moje czytania" }),
    en: (v) => ({ subject: `${readingLabel(v.reading?.kind ?? "", "en")} · order R-${v.reading?.number}`, pre: "We begin reading your sky.", kicker: `Reading R-${v.reading?.number}`, title: "Your sky", italic: "is in our hands.", text: `${cap(hi(v, "en"))}thank you for ordering: ${readingLabel(v.reading?.kind ?? "", "en")}. Once the payment is in, the reading opens in your profile and we will write to you.`, button: "My readings" }),
    it: (v) => ({ subject: `${readingLabel(v.reading?.kind ?? "", "it")} · ordine R-${v.reading?.number}`, pre: "Cominciamo a leggere il tuo cielo.", kicker: `Lettura R-${v.reading?.number}`, title: "Il tuo cielo", italic: "è nelle nostre mani.", text: `${cap(hi(v, "it"))}grazie per l'ordine: ${readingLabel(v.reading?.kind ?? "", "it")}. Appena arriva il pagamento, la lettura si apre nel tuo profilo e ti scriviamo.`, button: "Le mie letture" }),
  },
  style: { pl: (v) => styleCopy(v, "pl"), en: (v) => styleCopy(v, "en"), it: (v) => styleCopy(v, "it") },
  withdrawal_received: {
    pl: (v) => ({ subject: `Otrzymaliśmy Twoje odstąpienie od umowy · ${v.withdrawal?.number ?? ""}`, pre: "Potwierdzenie otrzymania oświadczenia.", kicker: `Odstąpienie ${v.withdrawal?.number ?? ""}`, title: "Otrzymaliśmy", italic: "Twoje oświadczenie.", text: `${cap(hi(v, "pl"))}potwierdzamy otrzymanie oświadczenia o odstąpieniu od umowy. Jeśli dotyczy ono rzeczy, odeślij ją w ciągu 14 dni; pieniądze zwrócimy w ciągu 14 dni od otrzymania oświadczenia, tą samą metodą płatności.`, button: "Moje zamówienia", small: "To potwierdzenie na trwałym nośniku. Pytania? Odpowiedz na tę wiadomość." }),
    en: (v) => ({ subject: `We received your withdrawal from the contract · ${v.withdrawal?.number ?? ""}`, pre: "Confirmation that your notice arrived.", kicker: `Withdrawal ${v.withdrawal?.number ?? ""}`, title: "We received", italic: "your notice.", text: `${cap(hi(v, "en"))}we confirm that we received your notice of withdrawal from the contract. If it concerns a piece, send it back within 14 days; we refund you within 14 days of receiving the notice, by the same payment method.`, button: "My orders", small: "This is your confirmation on a durable medium. Questions? Reply to this e-mail." }),
    it: (v) => ({ subject: `Abbiamo ricevuto il tuo recesso dal contratto · ${v.withdrawal?.number ?? ""}`, pre: "Conferma di ricezione della dichiarazione.", kicker: `Recesso ${v.withdrawal?.number ?? ""}`, title: "Abbiamo ricevuto", italic: "la tua dichiarazione.", text: `${cap(hi(v, "it"))}confermiamo di aver ricevuto la tua dichiarazione di recesso dal contratto. Se riguarda un capo, rispediscilo entro 14 giorni; ti rimborsiamo entro 14 giorni dalla ricezione della dichiarazione, con lo stesso metodo di pagamento.`, button: "I miei ordini", small: "Questa è la conferma su supporto durevole. Domande? Rispondi a questa email." }),
  },
  venus_match: {
    pl: (v) => ({ subject: `Nowa rzecz dla twojej Wenus: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "Jedna rzecz, jeden egzemplarz. Właśnie przyszła.", kicker: "Venus match", title: "Mówi do", italic: "twojej Wenus.", text: `${cap(hi(v, "pl"))}w House of Venus pojawiła się rzecz 1 of 1, która rezonuje z twoją Wenus. Jest tylko jedna: jeśli ci się podoba, możesz ją zatrzymać na kilka godzin przyciskiem „Zatrzymaj dla mnie”.`, button: "Zobacz rzecz", small: `Te powiadomienia włączyłaś lub włączyłeś w ustawieniach konta. <a href="${esc(`${SITE}/pl/account/settings`)}">Wyłącz je</a>.` }),
    en: (v) => ({ subject: `A new piece for your Venus: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "One piece, one of one. It has just arrived.", kicker: "Venus match", title: "It speaks to", italic: "your Venus.", text: `${cap(hi(v, "en"))}a 1 of 1 piece that resonates with your Venus has just come into House of Venus. There is only one: if you love it, you can keep it aside for a few hours with "Hold it for me".`, button: "See the piece", small: `You turned these alerts on in your account settings. <a href="${esc(`${SITE}/en/account/settings`)}">Turn them off</a>.` }),
    it: (v) => ({ subject: `Un nuovo capo per la tua Venere: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "Un capo, uno solo. È appena arrivato.", kicker: "Venus match", title: "Parla alla", italic: "tua Venere.", text: `${cap(hi(v, "it"))}è appena arrivato un capo 1 of 1 in sintonia con la tua Venere. Ce n'è uno solo: se ti piace, puoi tenerlo da parte per qualche ora con "Tienilo per me".`, button: "Guarda il capo", small: `Hai attivato questi avvisi nelle impostazioni dell'account. <a href="${esc(`${SITE}/it/account/settings`)}">Disattivali</a>.` }),
  },
  bag_reminder: {
    pl: (v) => ({ subject: `Czeka w torbie: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "Jedna krótka wiadomość, o którą nas prosisz.", kicker: "Twoja torba", title: "Coś", italic: "na ciebie czeka.", text: `${cap(hi(v, "pl"))}w torbie ${(v.newsletter?.pieces?.length ?? 1) > 1 ? "zostały rzeczy" : "została rzecz"} 1 of 1. Nie trzymamy ich dla nikogo na stałe, więc jeśli coś jest dla ciebie, warto wrócić. Jeśli nie, nic się nie dzieje: to jedyny list w tej sprawie.`, button: "Wróć do torby", small: `Piszemy, bo w torbie jest zaznaczone przypomnienie. <a href="${esc(`${SITE}/pl/account/settings#bag`)}">Wyłącz je</a>, a usuniemy zapisaną torbę.` }),
    en: (v) => ({ subject: `Waiting in your bag: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "The one short note you asked us for.", kicker: "Your bag", title: "Something", italic: "is waiting for you.", text: `${cap(hi(v, "en"))}you left ${(v.newsletter?.pieces?.length ?? 1) > 1 ? "some 1 of 1 pieces" : "a 1 of 1 piece"} in your bag. We do not keep them aside for good, so if one of them is yours, come back to it. If not, all is well: this is the only letter about it.`, button: "Back to my bag", small: `We write because the reminder is ticked in your bag. <a href="${esc(`${SITE}/en/account/settings#bag`)}">Turn it off</a> and we delete the saved bag.` }),
    it: (v) => ({ subject: `Ti aspetta nella borsa: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "L'unica email breve che ci hai chiesto.", kicker: "La tua borsa", title: "Qualcosa", italic: "ti aspetta.", text: `${cap(hi(v, "it"))}nella tua borsa ${(v.newsletter?.pieces?.length ?? 1) > 1 ? "sono rimasti dei capi" : "è rimasto un capo"} 1 of 1. Non li teniamo da parte per sempre, quindi se uno è il tuo conviene tornare. Se no, va bene così: è l'unica email che ti mandiamo su questa borsa.`, button: "Torna alla borsa", small: `Ti scriviamo perché nella borsa è attivo il promemoria. <a href="${esc(`${SITE}/it/account/settings#bag`)}">Spegnilo</a> e cancelliamo la borsa salvata.` }),
  },
  similar_confirm: {
    pl: (v) => ({ subject: `Potwierdź: damy znać, gdy przyjdzie coś podobnego`, pre: "Jedno kliknięcie i już.", kicker: "Podobna rzecz", title: "Damy", italic: "znać.", text: `Ktoś, pewnie Ty, zostawił ten adres przy rzeczy, która już ma nową szafę: <strong>${esc(v.about ?? "")}</strong>. Potwierdź, a napiszemy raz, gdy przyjdzie coś podobnego: ta sama kategoria i ten sam rozmiar.`, button: "Potwierdzam", small: "Bez kliknięcia nic nie wyślemy, a adres zniknie po siedmiu dniach. To nie jest zapis na newsletter." }),
    en: (v) => ({ subject: `Please confirm: we'll tell you when something similar arrives`, pre: "One click and that's it.", kicker: "A similar piece", title: "We'll", italic: "tell you.", text: `Someone, probably you, left this address on a piece that has already found its owner: <strong>${esc(v.about ?? "")}</strong>. Confirm, and we write once, when something similar arrives: same category, same size.`, button: "Yes, tell me", small: "Without the click we send nothing, and the address is deleted after seven days. This is not a newsletter sign-up." }),
    it: (v) => ({ subject: `Conferma: ti avvisiamo se arriva qualcosa di simile`, pre: "Un clic e basta.", kicker: "Un capo simile", title: "Ti", italic: "avvisiamo.", text: `Qualcuno, probabilmente tu, ha lasciato questo indirizzo su un capo che ha già trovato chi lo indossa: <strong>${esc(v.about ?? "")}</strong>. Conferma e ti scriviamo una volta sola, quando arriva qualcosa di simile: stessa categoria e stessa taglia.`, button: "Sì, avvisami", small: "Senza il clic non mandiamo niente e l'indirizzo sparisce dopo sette giorni. Non è un'iscrizione alla newsletter." }),
  },
  similar_arrived: {
    pl: (v) => ({ subject: `Przyszło coś podobnego: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "Rzecz, którą lubisz, ma siostrę.", kicker: "Podobna rzecz", title: "Przyszło", italic: "coś podobnego.", text: `${cap(hi(v, "pl"))}${v.about ? `<strong>${esc(v.about)}</strong> wisi już w innej szafie. ` : ""}Dziś w sklepie pojawiła się rzecz z tej samej kategorii i w tym samym rozmiarze. Jest jedna.`, button: "Zobacz tę rzecz", small: v.unsub ? `To jedyny list w tej sprawie, zgodnie z prośbą. <a href="${esc(v.unsub)}">Usuń mój adres</a>.` : "To jedyny list w tej sprawie, zgodnie z prośbą." }),
    en: (v) => ({ subject: `Something similar has arrived: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "The piece you liked has a sister.", kicker: "A similar piece", title: "Something similar", italic: "is here.", text: `${cap(hi(v, "en"))}${v.about ? `<strong>${esc(v.about)}</strong> has gone to someone else. ` : ""}Today a piece of the same category and size has arrived in the shop. There is one.`, button: "See the piece", small: v.unsub ? `This is the only letter about it, as you asked. <a href="${esc(v.unsub)}">Delete my address</a>.` : "This is the only letter about it, as you asked." }),
    it: (v) => ({ subject: `È arrivato qualcosa di simile: ${v.newsletter?.pieces?.[0]?.title ?? ""}`, pre: "Il capo che ti piaceva ha un gemello.", kicker: "Un capo simile", title: "È arrivato", italic: "qualcosa di simile.", text: `${cap(hi(v, "it"))}${v.about ? `<strong>${esc(v.about)}</strong> è andato a qualcun altro. ` : ""}Oggi nel negozio è arrivato un capo della stessa categoria e della stessa taglia. Ce n'è uno.`, button: "Guarda il capo", small: v.unsub ? `È l'unica email che ti mandiamo su questo, come hai chiesto. <a href="${esc(v.unsub)}">Cancella il mio indirizzo</a>.` : "È l'unica email che ti mandiamo su questo, come hai chiesto." }),
  },
  monday_letter: {
    pl: (v) => ({ subject: `Twój tydzień na niebie: ${v.monday?.days?.[0]?.say ?? ""}`, pre: "Siedem zdań o niebie, jedna karta, jedna rzecz.", kicker: "Poniedziałek", title: "Dobrego", italic: "tygodnia.", text: `${cap(hi(v, "pl"))}oto siedem dni, zdanie po zdaniu. Czyta się w minutę.`, button: "Zobacz niebo dzisiaj", small: `Ten list przychodzi w poniedziałek rano, bo włączono go w ustawieniach konta. <a href="${esc(`${SITE}/pl/account/settings#monday`)}">Wyłącz go</a>.` }),
    en: (v) => ({ subject: `Your week in the sky: ${v.monday?.days?.[0]?.say ?? ""}`, pre: "Seven lines about the sky, one card, one piece.", kicker: "Monday", title: "Have a good", italic: "week.", text: `${cap(hi(v, "en"))}here are your seven days, one line each. It takes a minute to read.`, button: "See the sky today", small: `This letter comes on Monday morning because it is switched on in your account settings. <a href="${esc(`${SITE}/en/account/settings#monday`)}">Turn it off</a>.` }),
    it: (v) => ({ subject: `La tua settimana nel cielo: ${v.monday?.days?.[0]?.say ?? ""}`, pre: "Sette frasi sul cielo, una carta, un capo.", kicker: "Lunedì", title: "Buona", italic: "settimana.", text: `${cap(hi(v, "it"))}ecco i tuoi sette giorni, una frase per ciascuno. Si legge in un minuto.`, button: "Guarda il cielo di oggi", small: `Questa lettera arriva il lunedì mattina perché è accesa nelle impostazioni dell'account. <a href="${esc(`${SITE}/it/account/settings#monday`)}">Spegnila</a>.` }),
  },
  app_order_paid: {
    pl: (v) => ({ subject: `HOV APP · ${appWhat(v, "pl")} aktywne`, pre: "Płatność dotarła: wszystko jest już na twoim koncie.", kicker: `HOV APP · zamówienie A-${v.app?.number}`, title: "Aktywne", italic: "na twoim koncie.", text: `${cap(hi(v, "pl"))}płatność dotarła. <b>${appWhat(v, "pl")}</b> ${v.app?.kind === "credits" ? "czekają" : "czeka"} na twoim koncie.${appExtra(v, "pl")}`, button: "Otwórz HOV APP", small: `Kwota: ${money(v.app?.amount ?? 0, "PLN", "pl")}. Kredyty otwierają Matrycę, duże rozkłady i stylizację pary; z Premium wszystko jest otwarte.` }),
    en: (v) => ({ subject: `HOV APP · ${appWhat(v, "en")} active`, pre: "Your payment arrived: everything is on your account.", kicker: `HOV APP · order A-${v.app?.number}`, title: "Active", italic: "on your account.", text: `${cap(hi(v, "en"))}your payment has arrived. <b>${appWhat(v, "en")}</b> ${v.app?.kind === "credits" ? "are" : "is"} on your account now.${appExtra(v, "en")}`, button: "Open the HOV APP", small: `Amount: ${money(v.app?.amount ?? 0, "PLN", "en")}. Credits open the Matrix, the large spreads and the couple styling; with Premium everything is open.` }),
    it: (v) => ({ subject: `HOV APP · ${appWhat(v, "it")} ${v.app?.kind === "credits" ? "attivi" : "attivo"}`, pre: "Il pagamento è arrivato: è tutto sul tuo account.", kicker: `HOV APP · ordine A-${v.app?.number}`, title: v.app?.kind === "credits" ? "Attivi" : "Attivo", italic: "sul tuo account.", text: `${cap(hi(v, "it"))}il pagamento è arrivato. <b>${appWhat(v, "it")}</b> ${v.app?.kind === "credits" ? "sono" : "è"} sul tuo account.${appExtra(v, "it")}`, button: "Apri la HOV APP", small: `Importo: ${money(v.app?.amount ?? 0, "PLN", "it")}. I crediti aprono la Matrice, le stese grandi e lo styling di coppia; con Premium è tutto aperto.` }),
  },
  reading_ready: {
    pl: (v) => ({ subject: "Twoje czytanie jest gotowe · House of Venus", pre: "Otwórz je w profilu.", kicker: `Czytanie R-${v.reading?.number}`, title: "Gotowe", italic: "do czytania.", text: `${cap(hi(v, "pl"))}${readingLabel(v.reading?.kind ?? "", "pl")} czeka w twoim profilu.${v.reading?.price === 0 ? " To prezent od House of Venus." : ""} Czytaj powoli, wracaj do niego przy każdym nowym księżycu.`, button: "Otwórz czytanie" }),
    en: (v) => ({ subject: "Your reading is ready · House of Venus", pre: "Open it in your profile.", kicker: `Reading R-${v.reading?.number}`, title: "Ready", italic: "to be read.", text: `${cap(hi(v, "en"))}your ${readingLabel(v.reading?.kind ?? "", "en").toLowerCase()} is waiting in your profile.${v.reading?.price === 0 ? " It is a gift from House of Venus." : ""} Read it slowly, come back to it at every new moon.`, button: "Open my reading" }),
    it: (v) => ({ subject: "La tua lettura è pronta · House of Venus", pre: "Aprila nel tuo profilo.", kicker: `Lettura R-${v.reading?.number}`, title: "Pronta", italic: "da leggere.", text: `${cap(hi(v, "it"))}la tua ${readingLabel(v.reading?.kind ?? "", "it").toLowerCase()} ti aspetta nel profilo.${v.reading?.price === 0 ? " È un regalo di House of Venus." : ""} Leggila piano, tornaci a ogni luna nuova.`, button: "Apri la lettura" }),
  },
  house_letter: {
    pl: (v) => hl(v, "pl"), en: (v) => hl(v, "en"), it: (v) => hl(v, "it"),
  },
  newsletter: {
    pl: (v) => nl(v, "pl"), en: (v) => nl(v, "en"), it: (v) => nl(v, "it"),
  },
};

const STYLE_WHAT: Record<string, Record<Locale, string>> = {
  pack: { pl: "Pełna Matryca", en: "The whole Matrix", it: "La Matrice completa" },
  online: { pl: "Szafa online", en: "Wardrobe online", it: "Armadio online" },
  home: { pl: "Szafa u Ciebie w domu", en: "Your wardrobe, at your home", it: "L'armadio, a casa tua" },
  shopping: { pl: "Wspólne zakupy", en: "Shopping together", it: "Acquisti insieme" },
  look: { pl: "Osobisty wizerunek", en: "A personal look", it: "Un look personale" },
};
/** The letters of the stylist (N103): one kind, four moments. */
function styleCopy(v: MailVars, l: Locale): Copy {
  const x = v.style, what = STYLE_WHAT[x?.kind ?? "online"]?.[l] ?? "", nr = `STYLE-${x?.number ?? ""}`, h = cap(hi(v, l)), pack = x?.kind === "pack", state = pack ? "pack" : x?.state === "dates" || x?.state === "set" || x?.state === "ready" ? x.state : "paid", when = x?.when ? `<b>${esc(x.when)}</b>` : "", place = x?.place ? ` ${esc(x.place)}.` : "";
  const T: Record<string, Record<Locale, [string, string, string, string, string, string]>> = {
    pack: {
      pl: ["Pełna Matryca jest otwarta", "Wszystkie okazje, fryzury, programy i kody lat.", "Pełna Matryca", "jest otwarta.", `${h}na Twoim koncie otworzyły się wszystkie okazje i rzeczy każdego arkanum, programy Twojej daty i kody kolejnych lat, także dla dwojga.`, "Otwórz Matrycę"],
      en: ["The whole Matrix is open", "Every occasion, hairstyle, program and code of the years.", "The whole Matrix", "is open.", `${h}every occasion and piece of each arcanum, the programs of your date and the codes of the coming years are now open in your account, for two people as well.`, "Open the Matrix"],
      it: ["La Matrice completa è aperta", "Tutte le occasioni, le pettinature, i programmi e i codici degli anni.", "La Matrice completa", "è aperta.", `${h}nel tuo account si sono aperti tutte le occasioni e i capi di ogni arcano, i programmi della tua data e i codici dei prossimi anni, anche per la coppia.`, "Apri la Matrice"],
    },
    paid: {
      pl: [`${what} · zamówienie ${nr}`, "Zaczynamy od krótkiej ankiety.", "Zaczynamy", "od Twojej szafy.", `${h}płatność dotarła: <b>${what}</b>. Na Twoim koncie czeka krótka ankieta i miejsce na zdjęcia ubrań. Gdy ją wyślesz, stylistka zabierze się do pracy.`, "Wypełnij ankietę"],
      en: [`${what} · order ${nr}`, "We begin with a short survey.", "We begin", "with your wardrobe.", `${h}your payment has arrived: <b>${what}</b>. A short survey is waiting in your account, with room for photographs of your clothes. Once you send it, the stylist gets to work.`, "Fill in the survey"],
      it: [`${what} · ordine ${nr}`, "Si comincia da un breve questionario.", "Cominciamo", "dal tuo armadio.", `${h}il pagamento è arrivato: <b>${what}</b>. Nel tuo account c'è un breve questionario, con lo spazio per le foto dei vestiti. Quando lo mandi, la stilista si mette al lavoro.`, "Compila il questionario"],
    },
    dates: {
      pl: ["Wybierz termin spotkania ze stylistką", "Kilka propozycji czeka na Twoim koncie.", "Wybierz", "swój termin.", `${h}stylistka przeczytała Twoją ankietę i proponuje kilka terminów. Wybierz ten, który Ci pasuje.`, "Zobacz terminy"],
      en: ["Choose the date with your stylist", "A few proposals are waiting in your account.", "Choose", "your date.", `${h}your stylist has read the survey and proposes a few dates. Choose the one that suits you.`, "See the dates"],
      it: ["Scegli la data con la stilista", "Qualche proposta ti aspetta nell'account.", "Scegli", "la tua data.", `${h}la stilista ha letto il questionario e propone alcune date. Scegli quella che ti va bene.`, "Guarda le date"],
    },
    set: {
      pl: ["Spotkanie ze stylistką umówione", x?.when ?? "", "Do", "zobaczenia.", `${h}widzimy się: ${when}.${place} Termin i miejsce znajdziesz też na swoim koncie, tam możesz go zmienić.`, "Otwórz zamówienie"],
      en: ["Your meeting with the stylist is arranged", x?.when ?? "", "See", "you soon.", `${h}we meet on ${when}.${place} You find date and place in your account too, and you can change it there.`, "Open the order"],
      it: ["L'incontro con la stilista è fissato", x?.when ?? "", "A", "presto.", `${h}ci vediamo: ${when}.${place} Trovi data e luogo anche nel tuo account, e lì puoi cambiarla.`, "Apri l'ordine"],
    },
    ready: {
      pl: ["Twój lookbook jest gotowy", "Co zostaje, co zmienić, czego szukać.", "Twój lookbook", "jest gotowy.", `${h}stylistka skończyła pracę nad Twoją szafą. W lookbooku są gotowe zestawy, opinie przy zdjęciach i lista rzeczy, których warto szukać.`, "Otwórz lookbook"],
      en: ["Your lookbook is ready", "What stays, what changes, what to look for.", "Your lookbook", "is ready.", `${h}the stylist has finished working on your wardrobe. The lookbook holds ready outfits, a word beside each photograph and the list of what is worth looking for.`, "Open the lookbook"],
      it: ["Il tuo lookbook è pronto", "Che cosa resta, che cosa cambia, che cosa cercare.", "Il tuo lookbook", "è pronto.", `${h}la stilista ha finito di lavorare sul tuo armadio. Nel lookbook ci sono i look già pronti, un parere accanto a ogni foto e la lista di ciò che vale la pena cercare.`, "Apri il lookbook"],
    },
  };
  const c = T[state]![l];
  return { subject: c[0], pre: c[1], kicker: `${what} · ${nr}`, title: c[2], italic: c[3], text: c[4], button: c[5], small: { pl: "Pytania? Odpowiedz na tę wiadomość.", en: "Questions? Reply to this e-mail.", it: "Domande? Rispondi a questa email." }[l] };
}

function hl(v: MailVars, l: Locale): Copy {
  const n = v.letter, plain = (n?.text ?? "").trim(), unsub = esc(v.unsub || `${SITE}/${l}/account/settings`);
  return {
    subject: n?.title || "House of Venus",
    pre: plain.split(/\n+/)[0]!.slice(0, 140),
    kicker: { pl: "Listy od Wenus", en: "Letters from Venus", it: "Lettere da Venere" }[l],
    title: n?.title || "House of Venus", italic: "",
    text: esc(plain).replace(/\r/g, "").replace(/\n{2,}/g, "<br><br>").replace(/\n/g, "<br>"),
    button: n?.button || undefined,
    small: {
      pl: `Piszemy, bo Twój adres jest na liście Listów od Wenus. Nie chcesz ich już dostawać? <a href="${unsub}">Wypisz mnie</a>.`,
      en: `We write because your address is on the list of the Letters from Venus. No longer interested? <a href="${unsub}">Unsubscribe</a>.`,
      it: `Ti scriviamo perché il tuo indirizzo è nella lista delle Lettere da Venere. Non le vuoi più? <a href="${unsub}">Disiscriviti</a>.`,
    }[l],
  };
}
export type LetterRow = { title: Partial<Record<Locale, string>> | null; body: Partial<Record<Locale, string>> | null; button: Partial<Record<Locale, string>> | null; href: string | null; image: string | null };
/** A Letter goes in the reader's language when it is written in it, otherwise in Polish. */
export const letterLocale = (r: LetterRow, l: Locale): Locale => (r.title?.[l]?.trim() && r.body?.[l]?.trim() ? l : "pl");
export function letterVars(r: LetterRow, l: Locale, site = SITE): MailVars {
  const url = !r.href ? undefined : r.href.startsWith("http") ? r.href : `${site}/${l}${r.href}`;
  return { site, url, letter: { title: r.title?.[l]?.trim() ?? "", text: r.body?.[l] ?? "", button: url ? (r.button?.[l]?.trim() || r.button?.pl?.trim() || "") : "", image: !r.image ? null : r.image.startsWith("http") ? r.image : `${site}${r.image}` } };
}

function nl(v: MailVars, l: Locale): Copy {
  const n = v.newsletter;
  const ph = { pl: "Wypisz się", en: "Unsubscribe", it: "Disiscriviti" }[l];
  return {
    subject: n?.title ? `${n.title} ${n.italic}`.trim() : "[[Subject]]",
    pre: n?.kicker || "[[Preheader]]",
    kicker: n?.kicker || "[[Kicker · e.g. Venus enters Capricorn]]",
    title: n?.title || "[[Title]]",
    italic: n?.italic || "[[in italics.]]",
    text: n?.text || "[[Opening paragraph: two or three sentences in the House of Venus voice.]]",
    button: n?.button || "[[Button]]",
    small: `<a href="{{{RESEND_UNSUBSCRIBE_URL}}}">${ph}</a>`,
  };
}

/** The main link of a message when the caller did not give one. */
function defaultHref(kind: Kind, l: Locale, site: string): string {
  const m: Partial<Record<Kind, string>> = {
    welcome: "/calculator", newsletter_welcome: "/shop", order_delivered: "/shop", order_cancelled: "/shop",
    order_reserved: "/account/orders", order_paid: "/account/orders", order_shipped: "/account/orders",
    reading_received: "/account/readings", reading_ready: "/account/readings", style: "/account/style-consult", app_order_paid: "/hovapp/me", venus_match: "/shop", similar_arrived: "/shop", monday_letter: "/astrology/one-line", withdrawal_received: "/account/orders", password_changed: "/account", security_notice: "/account",
  };
  return `${site}/${l}${m[kind] ?? "/account"}`;
}

// ————————————————————————————————————————————————————————— blocks

const LABELS = {
  pl: { code: "Kod", piece: "Rzecz", subtotal: "Rzeczy", shipping: "Dostawa", discount: "Rabat", total: "Razem", transfer: "Przelew", holder: "Odbiorca", iban: "Numer konta", title: "Tytuł przelewu", blik: "BLIK na telefon", fallback: "Jeśli przycisk nie działa, skopiuj ten link:", tag: "Vintage · Couture · Astrologia", city: "Warszawa", free: "gratis" },
  en: { code: "Code", piece: "Piece", subtotal: "Pieces", shipping: "Shipping", discount: "Discount", total: "Total", transfer: "Bank transfer", holder: "Holder", iban: "Account number", title: "Reference", blik: "BLIK to phone", fallback: "If the button doesn't work, copy this link:", tag: "Vintage · Couture · Astrology", city: "Warsaw", free: "free" },
  it: { code: "Codice", piece: "Capo", subtotal: "Capi", shipping: "Spedizione", discount: "Sconto", total: "Totale", transfer: "Bonifico", holder: "Intestatario", iban: "IBAN", title: "Causale", blik: "BLIK al telefono", fallback: "Se il pulsante non funziona, copia questo link:", tag: "Vintage · Couture · Astrologia", city: "Varsavia", free: "gratis" },
} as const;

function button(p: Palette, d: Design, label: string, href: string, center: boolean): string {
  const radius = d === "celeste" ? "999px" : "0";
  return `<table role="presentation" cellpadding="0" cellspacing="0" ${center ? 'align="center" ' : ""}style="margin:34px ${center ? "auto" : "0"} 0;"><tr><td style="background:${p.btnBg};border-radius:${radius};">
<a href="${esc(href)}" style="display:inline-block;padding:17px 34px;font:600 11px/1 ${SANS};letter-spacing:3px;text-transform:uppercase;color:${p.btnText};text-decoration:none;border-radius:${radius};">${esc(label)} &rarr;</a>
</td></tr></table>`;
}

function codeBox(p: Palette, label: string, token: string): string {
  return `<div style="margin:30px 0 0;padding:24px;text-align:center;background:${p.soft};border:1px solid ${p.line};">
<div style="font:500 10px/1 ${SANS};letter-spacing:3px;text-transform:uppercase;color:${p.muted};">${esc(label)}</div>
<div style="margin-top:14px;font:600 34px/1 ${MONO};letter-spacing:10px;color:${p.ink};">${esc(token)}</div></div>`;
}

function orderTable(p: Palette, v: MailVars, l: Locale): string {
  const o = v.order;
  if (!o) return "";
  const L = LABELS[l];
  const row = (a: string, b: string, strong = false) =>
    `<tr><td align="left" style="text-align:left;padding:10px 0;border-bottom:1px solid ${p.line};font:${strong ? 600 : 400} 14px/1.5 ${SANS};color:${p.ink};">${a}</td><td align="right" style="padding:10px 0;border-bottom:1px solid ${p.line};font:${strong ? 600 : 400} 14px/1.5 ${MONO};color:${p.ink};white-space:nowrap;">${b}</td></tr>`;
  const items = o.items
    .map(
      (i) => `<tr><td align="left" style="text-align:left;padding:12px 0;border-bottom:1px solid ${p.line};"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
${i.image ? `<td style="padding-right:14px;"><img src="${esc(i.image)}" width="56" height="70" alt="" style="display:block;width:56px;height:70px;object-fit:cover;border:0;"></td>` : ""}
<td style="text-align:left;font:400 18px/1.25 ${SERIF};color:${p.ink};">${esc(i.title)}<div style="margin-top:4px;font:500 9px/1 ${SANS};letter-spacing:2px;text-transform:uppercase;color:${p.gold};">1 of 1</div></td></tr></table></td>
<td align="right" style="padding:12px 0;border-bottom:1px solid ${p.line};font:400 14px/1.5 ${MONO};color:${p.ink};white-space:nowrap;vertical-align:middle;">${money(i.price, o.currency, l)}</td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0 0;border-top:1px solid ${p.line};">
${items}
${row(L.subtotal, money(o.subtotal, o.currency, l))}
${row(L.shipping + (o.method ? ` · ${esc(o.method)}` : ""), o.shipping ? money(o.shipping, o.currency, l) : L.free)}
${o.discount ? row(L.discount, `−${money(o.discount, o.currency, l)}`) : ""}
${row(L.total, money(o.total, o.currency, l), true)}
</table>`;
}

function bankBox(p: Palette, v: MailVars, l: Locale): string {
  const b = v.order?.bank ?? v.reading?.bank;
  if (!b || (!b.iban && !b.blik)) return "";
  const ref = v.order ? `HOV-${v.order.number}` : `HOV-R${v.reading?.number}`;
  const L = LABELS[l];
  const line = (k: string, val: string) => `<tr><td align="left" style="text-align:left;padding:6px 0;font:500 10px/1.4 ${SANS};letter-spacing:2px;text-transform:uppercase;color:${p.muted};">${k}</td><td align="right" style="padding:6px 0;font:500 13px/1.4 ${MONO};color:${p.ink};">${esc(val)}</td></tr>`;
  return `<div style="margin:24px 0 0;padding:20px 22px;background:${p.soft};border-left:3px solid ${p.gold};text-align:left;">
<div style="font:400 20px/1.2 ${SERIF};color:${p.ink};">${L.transfer}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;">
${b.holder ? line(L.holder, b.holder) : ""}${b.iban ? line(L.iban, b.iban) : ""}${line(L.title, ref)}${b.blik ? line(L.blik, b.blik) : ""}
</table>${b.note ? `<p style="margin:10px 0 0;font:400 12px/1.6 ${SANS};color:${p.muted};">${esc(b.note)}</p>` : ""}</div>`;
}

function piecesGrid(p: Palette, v: MailVars): string {
  const list = v.newsletter?.pieces ?? [
    { title: "[[Piece 1]]", meta: "[[1987 · Paris · 4 200 zł]]", image: "[[IMAGE 1 URL]]", href: "[[LINK 1]]" },
    { title: "[[Piece 2]]", meta: "[[1974 · Milan · 2 900 zł]]", image: "[[IMAGE 2 URL]]", href: "[[LINK 2]]" },
  ];
  const cell = (x: (typeof list)[number], side: "l" | "r") =>
    `<td width="50%" class="stack" style="padding-${side === "l" ? "right" : "left"}:8px;vertical-align:top;"><a href="${esc(x.href)}" style="text-decoration:none;"><img src="${esc(x.image)}" width="248" alt="" style="display:block;width:100%;height:auto;border:0;"><div style="margin-top:12px;font:400 20px/1.2 ${SERIF};color:${p.ink};">${esc(x.title)}</div><div style="margin-top:4px;font:400 12px/1.5 ${SANS};color:${p.muted};">${esc(x.meta)}</div></a></td>`;
  let rows = "";
  for (let i = 0; i < list.length; i += 2) rows += `<tr>${cell(list[i]!, "l")}${list[i + 1] ? cell(list[i + 1]!, "r") : "<td></td>"}</tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:36px 0 0;">${rows}</table>`;
}

// ————————————————————————————————————————————————————————— shells (the three designs)

function header(p: Palette, d: Design, site: string, l: Locale): string {
  const L = LABELS[l];
  if (d === "atelier")
    return `<tr><td align="center" style="padding:44px 24px 10px;">
<a href="${site}" style="text-decoration:none;"><img src="${site}/brand/${p.logo}" width="170" alt="House of Venus" style="display:block;width:170px;max-width:55%;height:auto;border:0;margin:0 auto;"></a>
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:20px auto 0;"><tr>
<td style="width:46px;border-top:1px solid ${p.gold};font-size:0;">&nbsp;</td><td style="padding:0 12px;font:400 16px/1 ${SERIF};color:${p.gold};">&#9792;</td><td style="width:46px;border-top:1px solid ${p.gold};font-size:0;">&nbsp;</td></tr></table>
<div style="margin-top:14px;font:500 9px/1 ${SANS};letter-spacing:4px;text-transform:uppercase;color:${p.muted};">${L.tag}</div>
</td></tr>`;
  if (d === "celeste")
    return `<tr><td align="center" style="padding:40px 24px 28px;background:${p.band};">
<div style="font:400 12px/1 ${SERIF};letter-spacing:14px;color:${p.gold};opacity:.8;">&#10022; &#10023; &#10022;</div>
<a href="${site}" style="text-decoration:none;"><img src="${site}/brand/${p.logo}" width="190" alt="House of Venus" style="display:block;width:190px;max-width:60%;height:auto;border:0;margin:18px auto 0;"></a>
<div style="margin-top:16px;font:500 10px/1 ${SANS};letter-spacing:4px;text-transform:uppercase;color:${p.bandText};">${L.tag}</div>
</td></tr>`;
  return `<tr><td align="center" style="background:${p.band};padding:34px 24px 30px;">
<a href="${site}" style="text-decoration:none;"><img src="${site}/brand/${p.logo}" width="200" alt="House of Venus" style="display:block;width:200px;max-width:60%;height:auto;border:0;margin:0 auto;"></a>
<div style="margin-top:18px;font:500 10px/1 ${SANS};letter-spacing:4px;text-transform:uppercase;color:${p.bandText};">${L.tag}</div>
</td></tr>
<tr><td style="height:3px;background:${p.gold};background-image:linear-gradient(90deg,${p.accent},${p.gold},${p.accent});font-size:0;line-height:0;">&nbsp;</td></tr>`;
}

/** The house's social profiles, linked under every e-mail. */
export const SOCIAL = { instagram: "https://www.instagram.com/houseofvenus.pl", tiktok: "https://www.tiktok.com/@houseofvenus.pl" };

function footer(p: Palette, site: string, l: Locale): string {
  return `<tr><td align="center" style="padding:30px 24px 10px;font:400 11px/1.8 ${SANS};color:${p.muted};">
<div style="font:400 22px/1 ${SERIF};color:${p.gold};">&#9792;</div>
<div style="margin-top:10px;letter-spacing:2px;text-transform:uppercase;">House of Venus · ${LABELS[l].city}</div>
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:14px auto 12px;"><tr>
<td style="padding:0 6px;"><a href="${SOCIAL.instagram}" title="Instagram"><img src="${site}/brand/social/instagram.png" width="30" height="30" alt="Instagram" style="display:block;border:0;width:30px;height:30px;"></a></td>
<td style="padding:0 6px;"><a href="${SOCIAL.tiktok}" title="TikTok"><img src="${site}/brand/social/tiktok.png" width="30" height="30" alt="TikTok" style="display:block;border:0;width:30px;height:30px;"></a></td>
</tr></table>
<div><a href="${site}/${l}" style="color:${p.muted};">houseofvenus.pl</a> · <a href="mailto:hov@houseofvenus.pl" style="color:${p.muted};">hov@houseofvenus.pl</a> · <a href="${SOCIAL.instagram}" style="color:${p.muted};">@houseofvenus.pl</a></div>
</td></tr>`;
}

function shell(d: Design, l: Locale, site: string, pre: string, inner: string): string {
  const p = P[d];
  const center = d === "atelier";
  const cardStyle =
    d === "atelier"
      ? `background:${p.card};padding:44px 48px 40px;border:1px solid ${p.line};outline:1px solid ${p.gold};outline-offset:-8px;text-align:center;`
      : d === "celeste"
        ? `background:${p.card};padding:48px 48px 40px;border:1px solid ${p.line};border-radius:18px;`
        : `background:${p.card};padding:48px 48px 40px;`;
  return `<!doctype html>
<html lang="${l}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="${p.scheme === "dark" ? "dark" : "light only"}"><meta name="supported-color-schemes" content="${p.scheme === "dark" ? "dark" : "light only"}">
<title>House of Venus</title>
<style>
  @media (max-width:620px) { .card { padding:32px 22px !important; } .h1 { font-size:34px !important; } .stack { display:block !important; width:100% !important; padding:0 0 18px !important; } }
  a { color:${p.accent}; }
</style>
</head>
<body style="margin:0;padding:0;background:${p.page};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(pre)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${p.page};">
  <tr><td align="center" style="padding:32px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;">
      ${header(p, d, site, l)}
      <tr><td class="card" style="${cardStyle}"${center ? ' align="center"' : ""}>
${inner}
      </td></tr>
      ${footer(p, site, l)}
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/** The seven days in a quiet list, then the card of the week with its picture. */
function mondayBlock(p: Palette, v: MailVars, l: Locale): string {
  const m = v.monday;
  if (!m?.days?.length) return "";
  const days = m.days.map((x) => `<tr><td class="stack" align="left" valign="top" width="130" style="text-align:left;padding:12px 14px 12px 0;border-bottom:1px solid ${p.line};font:400 14px/1.5 ${SANS};color:${p.muted};">${esc(x.d)}</td><td align="left" valign="top" style="text-align:left;padding:12px 0;border-bottom:1px solid ${p.line};font:400 18px/1.4 ${SERIF};color:${p.ink};">${esc(x.say)}</td></tr>`).join("");
  const lb = { pl: "Karta tygodnia", en: "The card of the week", it: "La carta della settimana" }[l];
  const card = m.card ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:34px 0 0;background:${p.soft};"><tr><td width="132" valign="top" style="padding:18px 0 18px 18px;"><img src="${esc(m.card.image)}" width="114" alt="" style="display:block;width:114px;height:auto;border:0;border-radius:8px;"></td><td align="left" valign="middle" style="text-align:left;padding:18px;"><div style="font:400 13px/1.4 ${SANS};color:${p.muted};">${lb}</div><div style="margin:6px 0 0;font:400 25px/1.15 ${SERIF};color:${p.ink};">${esc(m.card.name)}</div><div style="margin:8px 0 0;font:400 14px/1.65 ${SANS};color:${p.text};">${esc(m.card.text)}</div></td></tr></table>` : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0 0;">${days}</table>${card}`;
}

// ————————————————————————————————————————————————————————— render

export type Rendered = { subject: string; html: string; text: string; preheader: string };

export function renderEmail(kind: Kind, locale: Locale, design: Design, vars: MailVars = {}): Rendered {
  const site = (vars.site || SITE).replace(/\/$/, "");
  const p = P[design];
  const center = design === "atelier";
  const c = C[kind][locale](vars, locale);
  const href = vars.url || defaultHref(kind, locale, site);
  const L = LABELS[locale];

  let extra = "";
  if (kind === "reauthentication" || kind === "account_join_code") extra += codeBox(p, L.code, vars.token || "000000");
  if (kind.startsWith("order_")) extra += orderTable(p, vars, locale);
  if (kind === "order_reserved") extra += bankBox(p, vars, locale);
  if (kind === "reading_received" && vars.reading) {
    const r = vars.reading;
    const line = (k: string, val: string, strong = false) => `<tr><td align="left" style="text-align:left;padding:10px 0;border-bottom:1px solid ${p.line};font:500 10px/1.4 ${SANS};letter-spacing:2px;text-transform:uppercase;color:${p.muted};">${k}</td><td align="right" style="padding:10px 0;border-bottom:1px solid ${p.line};font:${strong ? 600 : 400} ${strong ? 16 : 14}px/1.4 ${strong ? SERIF : SANS};color:${p.ink};">${esc(val)}</td></tr>`;
    extra += `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 0;">${line(L.piece === "Capo" ? "Lettura" : L.piece === "Rzecz" ? "Czytanie" : "Reading", readingLabel(r.kind, locale))}${r.forName ? line(locale === "it" ? "Per" : locale === "pl" ? "Dla" : "For", r.forName) : ""}${line(L.total, money(r.price, r.currency, locale), true)}</table>`;
    extra += bankBox(p, vars, locale);
  }
  if (kind === "withdrawal_received" && vars.withdrawal) {
    const w = vars.withdrawal;
    const line = (k: string, val: string) => `<tr><td align="left" style="text-align:left;padding:10px 0;border-bottom:1px solid ${p.line};font:500 10px/1.4 ${SANS};letter-spacing:2px;text-transform:uppercase;color:${p.muted};">${k}</td><td align="right" style="padding:10px 0;border-bottom:1px solid ${p.line};font:400 14px/1.4 ${SANS};color:${p.ink};">${esc(val)}</td></tr>`;
    const lb = { pl: ["Numer", "Zamówienie", "Dotyczy", "Data"], en: ["Number", "Order", "Concerns", "Date"], it: ["Numero", "Ordine", "Riguarda", "Data"] }[locale];
    extra += `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 0;">${line(lb[0]!, w.number)}${w.ref ? line(lb[1]!, w.ref) : ""}${w.items ? line(lb[2]!, w.items) : ""}${line(lb[3]!, w.date)}</table>`;
  }
  if (kind === "monday_letter") extra += mondayBlock(p, vars, locale);
  if (kind === "newsletter" || kind === "venus_match" || kind === "similar_arrived" || kind === "bag_reminder" || ((kind === "house_letter" || kind === "monday_letter") && vars.newsletter?.pieces?.length)) extra += piecesGrid(p, vars);
  const auth = ["signup", "invite", "magiclink", "recovery", "email_change_new", "email_change_current"].includes(kind);

  const kicker = `<div style="font:500 10px/1 ${SANS};letter-spacing:4px;text-transform:uppercase;color:${p.gold};">${esc(c.kicker)}</div>`;
  const h1 = `<h1 class="h1" style="margin:18px 0 0;font:400 ${design === "atelier" ? 46 : 42}px/1.05 ${SERIF};color:${p.ink};letter-spacing:-0.5px;">${esc(c.title)} ${c.italic ? `<em style="color:${p.accent};">${esc(c.italic)}</em>` : ""}</h1>`;
  const photo = kind === "house_letter" && vars.letter?.image ? `<img src="${esc(vars.letter.image)}" width="504" alt="" style="display:block;width:100%;height:auto;border:0;margin:0 0 34px;">` : "";
  const text = `<p style="margin:22px 0 0;font:400 15px/1.75 ${SANS};color:${p.text};">${c.text}</p>`;
  const btn = c.button ? button(p, design, c.button, href, center) : "";
  const fallback = auth
    ? `<p style="margin:26px 0 0;font:400 11px/1.6 ${SANS};color:${p.muted};word-break:break-all;">${L.fallback}<br><a href="${esc(href)}" style="color:${p.muted};">${esc(href)}</a></p>`
    : "";
  const small = c.small ? `<p style="margin:30px 0 0;padding-top:22px;border-top:1px solid ${p.line};font:400 12px/1.7 ${SANS};color:${p.muted};">${c.small}</p>` : "";
  const html = shell(design, locale, site, c.pre, photo + kicker + h1 + text + btn + extra + fallback + small);

  const plain = [
    c.kicker.toUpperCase(),
    `${c.title} ${c.italic}`.trim(),
    "",
    kind === "house_letter" ? (vars.letter?.text ?? "").trim() : c.text.replace(/<[^>]+>/g, ""),
    c.button ? `\n${c.button}: ${href}` : "",
    vars.token && (kind === "reauthentication" || kind === "account_join_code") ? `\n${L.code}: ${vars.token}` : "",
    kind === "monday_letter" && vars.monday ? `\n${vars.monday.days.map((x) => `${x.d}: ${x.say}`).join("\n")}${vars.monday.card ? `\n\n${vars.monday.card.name}. ${vars.monday.card.text}` : ""}` : "",
    vars.order ? `\n${vars.order.items.map((i) => `· ${i.title} — ${money(i.price, vars.order!.currency, locale)}`).join("\n")}\n${L.total}: ${money(vars.order.total, vars.order.currency, locale)}` : "",
    c.small ? `\n${c.small.replace(/<[^>]+>/g, "")}` : "",
    "\n— House of Venus · houseofvenus.pl",
  ].join("\n");

  return { subject: c.subject, html, text: plain.trim(), preheader: c.pre };
}

/** Sample data for previews and test sends. */
export function sampleVars(kind: Kind, l: Locale, site = SITE, gender: MailVars["gender"] = null): MailVars {
  const base: MailVars = { site, name: { pl: "Anna Nowak", en: "Anna Nowak", it: "Anna Rossi" }[l], email: "anna@example.com", newEmail: "anna.nowak@example.com", token: "482913", gender };
  if (["signup", "invite", "magiclink", "recovery", "email_change_new", "email_change_current"].includes(kind)) base.url = `${site}/api/auth/confirm?token_hash=sample&type=recovery&next=/${l}/account`;
  if (kind.startsWith("order_"))
    base.order = {
      number: 1042, currency: "PLN", subtotal: 4200, shipping: 25, discount: 0, total: 4225, method: "InPost", tracking: kind === "order_shipped" ? "6203 5410 0187 22" : null,
      items: [{ title: "Silk Corset Gown", price: 4200, image: `${site}/media/products/1987-silk-corset-gown.jpg` }],
      bank: { holder: "House of Venus", iban: "PL00 0000 0000 0000 0000 0000 0000", note: "" },
    };
  if (kind.startsWith("reading_")) base.reading = { number: 207, kind: "complete", price: 299, currency: "PLN" };
  if (kind === "similar_confirm" || kind === "similar_arrived") base.about = "Satin Slip Dress";
  if (kind === "similar_confirm") base.url = `${site}/${l}/alert/sample`;
  if (kind === "venus_match" || kind === "similar_arrived" || kind === "bag_reminder" || kind === "monday_letter") base.newsletter = { kicker: "", title: "", italic: "", text: "", button: "", href: "", pieces: [{ title: "Silk Corset Gown", meta: "1987 · Paris · 4 200 zł", image: `${site}/media/products/1987-silk-corset-gown.jpg`, href: `${site}/${l}/shop/1987-silk-corset-gown` }] };
  if (kind === "monday_letter") {
    base.monday = {
      days: ({ pl: [["poniedziałek", "Dobry dzień na jedno trudne zdanie."], ["wtorek", "Zjedz coś ciepłego i nie spiesz się."], ["środa", "Kolor przy twarzy robi dziś więcej niż makijaż."]], en: [["Monday", "A good day for one difficult sentence."], ["Tuesday", "Eat something warm and take your time."], ["Wednesday", "A colour near the face does more than make-up today."]], it: [["lunedì", "Buon giorno per una frase difficile."], ["martedì", "Mangia qualcosa di caldo e non correre."], ["mercoledì", "Oggi un colore vicino al viso fa più del trucco."]] }[l] as [string, string][]).map(([d, say]) => ({ d, say })),
      card: { name: { pl: "Cesarzowa", en: "The Empress", it: "L'Imperatrice" }[l], image: `${site}/media/tarot/03.jpg`, text: { pl: "Tydzień na miękkie rzeczy.", en: "A week for soft things.", it: "Una settimana per le cose morbide." }[l] },
    };
  }
  if (kind === "house_letter") {
    base.url = `${site}/${l}/shop`;
    base.letter = {
      title: { pl: "Trzy płaszcze na zimę", en: "Three coats for the winter", it: "Tre cappotti per l'inverno" }[l], image: `${site}/media/products/1987-silk-corset-gown.jpg`, button: { pl: "Zobacz rzeczy", en: "See the pieces", it: "Guarda i capi" }[l],
      text: { pl: "Przyjechały wczoraj, każdy w jednym egzemplarzu.\n\nPokazujemy je najpierw Tobie, zanim trafią na stronę główną.", en: "They arrived yesterday, one of each.\n\nWe show them to you first, before they reach the front page.", it: "Sono arrivati ieri, uno per tipo.\n\nLi mostriamo prima a te, poi andranno in prima pagina." }[l],
    };
  }
  if (kind === "app_order_paid") base.app = { number: 58, kind: "credits", credits: 60, amount: 49, balance: 72 };
  if (kind === "withdrawal_received") base.withdrawal = { number: "W-3F9A21", kind: "shop", ref: "HOV-1042", items: "Silk Corset Gown", date: new Date().toISOString().slice(0, 10) };
  return base;
}

/** Message names for the dashboard. */
export const KIND_NAMES: Record<Kind, Record<Locale, string>> = {
  signup: { pl: "Potwierdzenie rejestracji", en: "Sign-up confirmation", it: "Conferma registrazione" },
  invite: { pl: "Zaproszenie", en: "Invitation", it: "Invito" },
  magiclink: { pl: "Link logowania", en: "Sign-in link", it: "Link di accesso" },
  recovery: { pl: "Reset hasła", en: "Password reset", it: "Reimposta password" },
  email_change_new: { pl: "Zmiana e-maila (nowy adres)", en: "E-mail change (new address)", it: "Cambio email (nuovo indirizzo)" },
  email_change_current: { pl: "Zmiana e-maila (stary adres)", en: "E-mail change (current address)", it: "Cambio email (indirizzo attuale)" },
  reauthentication: { pl: "Kod weryfikacyjny", en: "Verification code", it: "Codice di verifica" },
  password_changed: { pl: "Hasło zmienione", en: "Password changed", it: "Password cambiata" },
  email_changed: { pl: "E-mail zmieniony", en: "E-mail changed", it: "Email cambiata" },
  account_join_code: { pl: "Kod do połączenia kont", en: "Code to join two accounts", it: "Codice per unire due account" },
  account_joined: { pl: "Konta połączone (do obu adresów)", en: "Accounts joined (to both addresses)", it: "Account uniti (ai due indirizzi)" },
  security_notice: { pl: "Inna zmiana bezpieczeństwa", en: "Other security change", it: "Altra modifica di sicurezza" },
  welcome: { pl: "Powitanie (konto aktywne)", en: "Welcome (account active)", it: "Benvenuto (account attivo)" },
  newsletter_welcome: { pl: "Zapis do newslettera", en: "Newsletter sign-up", it: "Iscrizione newsletter" },
  order_reserved: { pl: "Zamówienie zarezerwowane", en: "Order reserved", it: "Ordine riservato" },
  order_paid: { pl: "Płatność otrzymana", en: "Payment received", it: "Pagamento ricevuto" },
  order_shipped: { pl: "Wysłane", en: "Shipped", it: "Spedito" },
  order_delivered: { pl: "Dostarczone", en: "Delivered", it: "Consegnato" },
  order_cancelled: { pl: "Anulowane", en: "Cancelled", it: "Annullato" },
  reading_received: { pl: "Czytanie zamówione", en: "Reading ordered", it: "Lettura ordinata" },
  reading_ready: { pl: "Czytanie gotowe", en: "Reading ready", it: "Lettura pronta" },
  style: { pl: "Stylistka: płatność, terminy, spotkanie, lookbook", en: "Stylist: payment, dates, meeting, lookbook", it: "Stilista: pagamento, date, incontro, lookbook" },
  venus_match: { pl: "Venus match: nowa rzecz dla twojej Wenus", en: "Venus match: a new piece for your Venus", it: "Venus match: un nuovo capo per la tua Venere" },
  bag_reminder: { pl: "Torba, która czeka (za zgodą)", en: "The bag that waits (with consent)", it: "La borsa che aspetta (con consenso)" },
  similar_confirm: { pl: "Podobna rzecz: potwierdzenie adresu", en: "A similar piece: confirm the address", it: "Un capo simile: conferma dell'indirizzo" },
  similar_arrived: { pl: "Przyszła podobna rzecz (na prośbę)", en: "A similar piece has arrived (on request)", it: "È arrivato un capo simile (su richiesta)" },
  monday_letter: { pl: "List poniedziałkowy (za zgodą)", en: "The Monday letter (with consent)", it: "La lettera del lunedì (con consenso)" },
  withdrawal_received: { pl: "Odstąpienie od umowy otrzymane", en: "Withdrawal from the contract received", it: "Recesso dal contratto ricevuto" },
  app_order_paid: { pl: "HOV APP: kredyty lub Premium aktywne", en: "HOV APP: credits or Premium active", it: "HOV APP: crediti o Premium attivi" },
  house_letter: { pl: "List do grupy klientek", en: "Letter to a group of clients", it: "Lettera a un gruppo di clienti" },
  newsletter: { pl: "Newsletter (układ kampanii)", en: "Newsletter (campaign layout)", it: "Newsletter (layout campagna)" },
};

export const DESIGN_NAMES: Record<Design, Record<Locale, string>> = {
  noir: { pl: "Noir · czarny pas", en: "Noir · black band", it: "Noir · fascia nera" },
  atelier: { pl: "Atelier · krem i złoto", en: "Atelier · cream and gold", it: "Atelier · crema e oro" },
  celeste: { pl: "Celeste · nocne niebo", en: "Celeste · night sky", it: "Celeste · cielo notturno" },
};
