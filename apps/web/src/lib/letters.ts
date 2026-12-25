import type { SignWords } from "./sky-drafts";

/** Groups of clients that make themselves, and a Letter to begin with for each (idea B41, switch «clientGroups»). The people are counted by the database (group_people). */
type T3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): T3 => ({ pl, en, it });
export const GROUPS = ["letter", "new", "first", "loyal", "looking", "quiet", "hearts", "readers"] as const;
export type GroupId = (typeof GROUPS)[number] | `sign:${string}`;
export type Letter = { id: string; grp: string; title: Partial<T3>; body: Partial<T3>; button: Partial<T3>; href: string | null; image: string | null; pieces: string[]; status: "draft" | "sending" | "sent" | "stopped"; total: number; created_at: string; updated_at: string; started_at: string | null; done_at: string | null };
/** [everybody, those who asked for the Letters]. */
export type Counts = Record<string, [number, number]>;
export type GroupPerson = { user_id: string | null; email: string; name: string | null; locale: string | null; letter: boolean };

export const GROUP_TEXT: Record<(typeof GROUPS)[number], { name: T3; what: T3 }> = {
  letter: { name: l("Wszystkie z listy", "Everyone on the list", "Tutte le iscritte"), what: l("Każda osoba, która poprosiła o Listy od Wenus, także bez konta.", "Everybody who asked for the Letters from Venus, also without an account.", "Tutte quelle che hanno chiesto le Lettere da Venere, anche senza account.") },
  new: { name: l("Nowe", "New", "Nuove"), what: l("Konto założone w ostatnich 30 dniach.", "Account opened in the last 30 days.", "Account aperto negli ultimi 30 giorni.") },
  first: { name: l("Pierwsza rzecz", "First piece", "Primo capo"), what: l("Mają od nas jedną rzecz.", "They have one piece of ours.", "Hanno preso un capo da noi.") },
  loyal: { name: l("Wierne", "Loyal", "Fedeli"), what: l("Trzy rzeczy albo więcej.", "Three pieces or more.", "Tre capi o più.") },
  looking: { name: l("Oglądają", "Looking", "Guardano"), what: l("Konto od ponad dwóch tygodni i żadnego zamówienia.", "An account for more than two weeks and no order yet.", "Account da più di due settimane e nessun ordine.") },
  quiet: { name: l("Dawno niewidziane", "Not seen for a while", "Ferme da un po'"), what: l("Ani wizyty, ani zamówienia od 90 dni.", "No visit and no order for 90 days.", "Nessuna visita e nessun ordine da 90 giorni.") },
  hearts: { name: l("Z ulubionymi", "With favourites", "Con i preferiti"), what: l("Na ich liście jest rzecz, która nadal jest dostępna.", "Their list has a piece that is still free.", "Nella loro lista c'è un capo ancora libero.") },
  readers: { name: l("Z czytaniem", "With a reading", "Con una lettura"), what: l("Zamówiły choć jedno czytanie.", "They ordered at least one reading.", "Hanno preso almeno una lettura.") },
};
export const SIGN_GROUP = { name: l("Wenus w znaku {s}", "Venus in {s}", "Venere in {s}"), what: l("Wenus w dniu urodzenia była w tym znaku.", "Venus was in this sign on the day they were born.", "Il giorno della loro nascita Venere era in questo segno.") };

type Start = { title: T3; body: T3; button: T3; href: string };
const START: Record<Exclude<(typeof GROUPS)[number], "letter"> | "sign", Start> = {
  new: {
    title: l("Rozgość się", "Make yourself at home", "Fai come a casa tua"), href: "/calculator", button: l("Znajdź swoją Wenus", "Find your Venus", "Trova la tua Venere"),
    body: l("Jesteś z nami od niedawna i bardzo nas to cieszy.\n\nKażda rzecz w sklepie ma już swoją historię, jest sprawdzona ręcznie i jest tylko jedna: kiedy ktoś ją weźmie, nie wraca. Jeśli znasz dzień, godzinę i miejsce urodzenia, Twoja Wenus podpowie Ci, od czego zacząć.", "You have not been here long, and we are glad you came.\n\nEvery piece in the shop is pre-loved, checked by hand and the only one: once somebody takes it, it does not come back. If you know the day, hour and place of your birth, your Venus tells you where to begin.", "Sei qui da poco, e ci fa piacere.\n\nOgni capo del negozio è usato, controllato a mano e uno solo: quando lo prende un'altra, non torna. Se conosci giorno, ora e luogo della tua nascita, la tua Venere ti dice da dove cominciare."),
  },
  first: {
    title: l("Jak się nosi Twoja pierwsza rzecz?", "How is your first piece?", "Come sta il tuo primo capo?"), href: "/shop", button: l("Zobacz nowości", "See what is new", "Guarda i nuovi arrivi"),
    body: l("Jest z Tobą już od jakiegoś czasu. Mamy nadzieję, że często ją zakładasz: rzeczom z drugiej ręki lepiej na ludziach niż w szafie.\n\nJeśli chcesz znaleźć jej towarzystwo, zobacz, co przyszło później.", "It has been with you for a while. We hope you wear it often: pre-loved clothes are better worn than stored.\n\nIf you want to find it some company, see what has arrived since.", "È con te da un po'. Speriamo che lo porti spesso: i capi usati stanno meglio addosso che nell'armadio.\n\nSe vuoi trovargli compagnia, guarda che cosa è arrivato dopo di lui."),
  },
  loyal: {
    title: l("Dziękujemy, naprawdę", "Thank you, truly", "Grazie, davvero"), href: "/shop", button: l("Zobacz nowości", "See the new arrivals", "Guarda i nuovi arrivi"),
    body: l("Masz już od nas co najmniej trzy rzeczy.\n\nTym razem to Ty pierwsza widzisz nowości. Jeśli szukasz czegoś konkretnego, odpowiedz na tę wiadomość: będziemy mieć to na oku.", "You have already chosen three or more of our pieces.\n\nThis time you see the new arrivals first. If you are looking for something in particular, answer this e-mail: we will keep an eye out for you.", "Hai già scelto da noi almeno tre capi.\n\nQuesta volta i nuovi arrivi li vedi prima tu. Se cerchi qualcosa di preciso, rispondi a questa email: lo teniamo d'occhio per te."),
  },
  looking: {
    title: l("Jeszcze się zastanawiasz?", "Still deciding?", "Ancora indecisa?"), href: "/shop", button: l("Zajrzyj jeszcze raz", "Have another look", "Torna a guardare"),
    body: l("Niełatwo kupić rzecz z drugiej ręki, nie dotykając jej. Dlatego przy każdej opisujemy stan i pokazujemy zdjęcia z bliska, a na zwrot masz 14 dni.\n\nJeśli brakuje Ci szczegółu, odpowiedz na tę wiadomość: pójdziemy i sprawdzimy.", "Buying a pre-loved piece without touching it is not easy. That is why every page tells its condition and shows it from close up, and you have 14 days to send it back.\n\nIf you miss a detail, answer this e-mail: we will go and look.", "Comprare un capo usato senza toccarlo non è facile, lo sappiamo. Per questo di ognuno raccontiamo lo stato e mostriamo le foto da vicino, e per rimandarlo hai 14 giorni.\n\nSe ti manca un dettaglio, rispondi a questa email: andiamo a guardare."),
  },
  quiet: {
    title: l("Dawno Cię nie było", "It has been a while", "È passato un po' di tempo"), href: "/shop", button: l("Zobacz, co jest teraz", "See what is here now", "Guarda cosa c'è adesso"),
    body: l("Minęło kilka miesięcy od Twojej ostatniej wizyty. W tym czasie Wenus kilka razy zmieniła znak, a do sklepu przyszły nowe rzeczy.\n\nJeśli nie chcesz już naszych Listów, na dole jest sposób, żeby ich nie dostawać. A jeśli masz ochotę, zajrzyj.", "We have not seen you for a few months. Meanwhile Venus has changed sign several times and new pieces have come into the shop.\n\nIf our Letters no longer interest you, there is a way out at the foot of this one. If they do, come and have a look.", "Non ti vediamo da qualche mese. Nel frattempo Venere ha cambiato segno più volte e in negozio sono arrivati capi nuovi.\n\nSe le nostre Lettere non ti interessano più, qui in fondo c'è il modo per non riceverle. Se invece ti va, passa a dare un'occhiata."),
  },
  hearts: {
    title: l("Nadal Ci się podobają?", "Do you still like them?", "Ti piacciono ancora?"), href: "/account/wishlist", button: l("Otwórz ulubione", "Open my favourites", "Apri i miei preferiti"),
    body: l("Co najmniej jedna rzecz z Twojej listy jest wciąż dostępna. Jest tylko jedna, więc nie obiecamy, że długo poczeka.\n\nObejrzyj ją jeszcze raz na spokojnie: jeśli nadal ją chcesz, teraz jest.", "At least one piece of your list is still free. There is only one of it, so we cannot promise it will wait for long.\n\nLook at it again calmly: if you still want it, it is here now.", "Nella tua lista c'è almeno un capo ancora libero. Ne esiste uno solo, quindi non possiamo prometterti che aspetti a lungo.\n\nRiguardalo con calma: se lo vuoi ancora, adesso c'è."),
  },
  readers: {
    title: l("Twoje czytanie nie ma terminu", "Your reading does not expire", "La tua lettura non scade"), href: "/account/readings", button: l("Otwórz moje czytania", "Open my readings", "Apri le mie letture"),
    body: l("Czytanie, które masz od nas, zostaje w Twoim profilu, a niebo zdążyło się przesunąć.\n\nPrzeczytaj je dziś jeszcze raz: niektóre zdania po kilku miesiącach mówią coś innego.", "The reading you took with us stays in your profile, and the sky has moved in the meantime.\n\nRead it again today: some lines say something else after a few months.", "La lettura che hai preso da noi resta nel tuo profilo, e il cielo intanto si è mosso.\n\nRileggila oggi: dopo qualche mese alcune frasi dicono un'altra cosa."),
  },
  sign: {
    title: l("Dla Wenus w znaku {s}", "For a Venus in {s}", "Per chi ha Venere in {s}"), href: "/shop?venus={id}", button: l("Rzeczy dla Twojej Wenus", "The pieces for your Venus", "I capi per la tua Venere"),
    body: l("Twoja Wenus jest w znaku {s}. Jej tkaniny to {f}.\n\nZebraliśmy rzeczy, które są do niej najbardziej podobne.", "Your Venus is in {s}. Her fabrics are {f}.\n\nWe have put together the pieces that look most like her.", "La tua Venere è in {s}. I suoi tessuti sono {f}.\n\nAbbiamo messo insieme i capi che le somigliano di più."),
  },
};
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** A new Letter for a group, with words to begin with: all of them can be changed. */
export function startLetter(grp: string, words: SignWords): Pick<Letter, "grp" | "title" | "body" | "button" | "href" | "image" | "pieces"> {
  const sign = grp.startsWith("sign:") ? grp.slice(5) : "", s = sign ? START.sign : START[grp as "new"], empty = { pl: "", en: "", it: "" };
  if (!s) return { grp, title: empty, body: empty, button: l("Zobacz rzeczy", "See the pieces", "Guarda i capi"), href: "/shop", image: null, pieces: [] };
  const say = (o: T3): T3 => Object.fromEntries((["pl", "en", "it"] as const).map((g) => [g, o[g].replaceAll("{s}", words[g][sign]?.in ?? "").replaceAll("{f}", (words[g][sign]?.fabrics ?? "").split(" · ").map(low).join(", "))])) as T3;
  return { grp, title: say(s.title), body: say(s.body), button: s.button, href: s.href.replace("{id}", sign), image: null, pieces: [] };
}
export const LETTERS_PAGE = {
  pl: { title: "Grupy i Listy", lead: "Grupy klientek tworzą się same. Do każdej można napisać List." },
  en: { title: "Groups and Letters", lead: "The groups of clients make themselves. A Letter can be written to each." },
  it: { title: "Gruppi e Lettere", lead: "I gruppi di clienti si fanno da soli. A ognuno si può scrivere una Lettera." },
};
