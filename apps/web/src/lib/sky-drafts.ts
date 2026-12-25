import type { Body, Sign } from "@hov/astro";
import { eclipticLongitude, toZodiac } from "@hov/astro";
import { nextEclipses } from "./eclipses";
import { ingresses, nextPhase } from "./sky";

/**
 * From the sky to the contents (idea B43): for every moon, eclipse and change of sign of the next weeks, the words ready in three
 * languages for a post, a Letter and the strip at the top of the site. Nothing leaves by itself: these are drafts to read and correct.
 */
export type T3 = { pl: string; en: string; it: string };
type Lg = keyof T3;
export type SkyKind = "new" | "full" | "solar" | "lunar" | "Sun" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn";
export type SkyMoment = { id: string; kind: SkyKind; sign: Sign; at: string; exact: boolean; back?: boolean };
export type SkyDraft = SkyMoment & { /** The day in Warsaw. */ day: string; name: T3; strip: T3; title: T3; text: T3; button: T3; href: string };
/** What the dictionaries already say of each sign: read by the page and handed in. */
export type SignWords = Record<Lg, Record<string, { in: string; fabrics: string; piece: string }>>;

const DAY = 86_400_000, LGS: Lg[] = ["pl", "en", "it"], TZ = "Europe/Warsaw";
const l = (pl: string, en: string, it: string): T3 => ({ pl, en, it });
export const warsawDay = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: TZ });

/** Moons, eclipses (in the place of their moon) and changes of sign, in order. */
export function skyMoments(from = new Date(), days = 75): SkyMoment[] {
  const end = from.getTime() + days * DAY, out: SkyMoment[] = [];
  const ecl = nextEclipses(6, from.getTime()).filter((e) => Date.parse(e.at) <= end);
  for (const e of ecl) out.push({ id: `${e.solar ? "solar" : "lunar"}-${e.at.slice(0, 10)}`, kind: e.solar ? "solar" : "lunar", sign: e.sign, at: e.at, exact: false });
  for (const [kind, angle] of [["new", 0], ["full", 180]] as const) {
    for (let t = nextPhase(angle, from); t.getTime() <= end; t = nextPhase(angle, new Date(t.getTime() + 20 * DAY))) {
      const at = t.toISOString();
      if (ecl.some((e) => Math.abs(Date.parse(e.at) - t.getTime()) < DAY)) continue;
      out.push({ id: `${kind}-${at.slice(0, 10)}`, kind, sign: toZodiac(eclipticLongitude("Moon", t)).sign, at, exact: true });
    }
  }
  for (const body of ["Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as Body[]) {
    let t = from;
    for (let i = 0; i < 5; i++) {
      const n = ingresses(t, [body])[0];
      if (!n || Date.parse(n.date) > end) break;
      out.push({ id: `${body}-${n.date.slice(0, 10)}`, kind: body as SkyKind, sign: n.sign, at: n.date, exact: true, back: n.back });
      t = new Date(Date.parse(n.date) + DAY);
    }
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

const NAME: Record<SkyKind, T3> = {
  new: l("Nów w znaku {s}", "New Moon in {s}", "Luna nuova in {s}"), full: l("Pełnia w znaku {s}", "Full Moon in {s}", "Luna piena in {s}"),
  solar: l("Zaćmienie Słońca w znaku {s}", "Solar eclipse in {s}", "Eclissi di Sole in {s}"), lunar: l("Zaćmienie Księżyca w znaku {s}", "Lunar eclipse in {s}", "Eclissi di Luna in {s}"),
  Sun: l("Słońce wchodzi w znak {s}", "The Sun enters {s}", "Il Sole entra in {s}"), Mercury: l("Merkury wchodzi w znak {s}", "Mercury enters {s}", "Mercurio entra in {s}"),
  Venus: l("Wenus wchodzi w znak {s}", "Venus enters {s}", "Venere entra in {s}"), Mars: l("Mars wchodzi w znak {s}", "Mars enters {s}", "Marte entra in {s}"),
  Jupiter: l("Jowisz wchodzi w znak {s}", "Jupiter enters {s}", "Giove entra in {s}"), Saturn: l("Saturn wchodzi w znak {s}", "Saturn enters {s}", "Saturno entra in {s}"),
};
/** A retrograde planet goes back to the sign it has just left. */
const BACK: Partial<Record<SkyKind, T3>> = {
  Mercury: l("Merkury wraca do znaku {s}", "Mercury goes back to {s}", "Mercurio torna in {s}"), Venus: l("Wenus wraca do znaku {s}", "Venus goes back to {s}", "Venere torna in {s}"), Mars: l("Mars wraca do znaku {s}", "Mars goes back to {s}", "Marte torna in {s}"),
  Jupiter: l("Jowisz wraca do znaku {s}", "Jupiter goes back to {s}", "Giove torna in {s}"), Saturn: l("Saturn wraca do znaku {s}", "Saturn goes back to {s}", "Saturno torna in {s}"),
};
/** One line for the strip (after the name and the day). */
const LINE: Record<SkyKind, T3> = {
  new: l("Jeden pusty wieszak, jedno życzenie.", "One empty hanger, one wish.", "Un gancio vuoto, un desiderio solo."),
  full: l("Załóż to, co trzymasz na okazję.", "Wear the one you keep for an occasion.", "Metti il capo che tieni per l'occasione."),
  solar: l("Zaczyna się nowe pół roku.", "A new half-year begins.", "Comincia un nuovo mezzo anno."),
  lunar: l("Dobry dzień, żeby coś puścić dalej.", "A good day to let something go.", "Un buon giorno per lasciar andare qualcosa."),
  Sun: l("Nowy miesiąc dla wszystkich znaków.", "A new month for every sign.", "Un mese nuovo per tutti i segni."),
  Mercury: l("Przeczytaj jeszcze raz swoją listę ulubionych.", "Read your list of favourites again.", "Rileggi la tua lista dei preferiti."),
  Venus: l("Zmienia się gust, zmieniają się kolory.", "Taste changes, and the colours with it.", "Cambia il gusto, cambiano i colori."),
  Mars: l("Czas na rzecz, na którą nie było odwagi.", "Time for the piece you did not dare.", "È ora del capo che non osavi."),
  Jupiter: l("Szczęście zmienia adres na cały rok.", "Luck changes address for a whole year.", "La fortuna cambia indirizzo per un anno."),
  Saturn: l("Czas na rzeczy, które zostają.", "Time for the things that last.", "È tempo di cose che durano."),
};
/** What it means, said through the wardrobe. */
const SENSE: Record<SkyKind, T3> = {
  new: l("W nów nie widać nic, a wszystko się zaczyna. Z szafą jest tak samo: zostaw jeden pusty wieszak i postanów, co ma na nim zawisnąć, zanim zaczniesz szukać.", "At the new moon there is nothing to see, and everything begins. The wardrobe works the same way: leave one hanger empty and decide what you want on it before you go looking.", "Con la luna nuova non si vede niente e tutto comincia. Nell'armadio vale lo stesso: lascia un gancio vuoto e decidi che cosa ci vuoi, prima di cercarlo."),
  full: l("W pełnię widać wszystko, nawet wieczorem. To dobra noc, żeby założyć rzecz trzymaną na okazję, i żeby oddać tę, której od roku nie nosisz.", "At the full moon everything shows, even in the evening. It is the right night to wear the piece you keep for an occasion, and to let go of the one you have not worn for a year.", "Con la luna piena si vede tutto, anche di sera. È la notte giusta per mettere il capo che tieni da parte per un'occasione, e per lasciar andare quello che non porti da un anno."),
  solar: l("Księżyc staje na chwilę między nami a Słońcem. Astrologia czyta zaćmienie Słońca jako początek na najbliższe pół roku. Nic nie trzeba dziś robić: wystarczy wiedzieć, od czego zaczynasz.", "For a moment the Moon stands between us and the Sun. Astrology reads a solar eclipse as a beginning for the next six months. There is nothing to do today: it is enough to know where you start from.", "Per un momento la Luna si mette tra noi e il Sole. L'astrologia legge l'eclissi di Sole come un inizio per i prossimi sei mesi. Oggi non serve fare niente: basta sapere da dove riparti."),
  lunar: l("Ziemia staje między Słońcem a Księżycem i zabiera mu trochę światła. Astrologia czyta zaćmienie Księżyca jako koniec historii sprzed pół roku. Zobacz, czego już nie nosisz, i pożegnaj się z tym dobrze.", "The Earth stands between the Sun and the Moon and takes away some of her light. Astrology reads a lunar eclipse as the end of a story that began six months ago. See what you no longer wear, and say goodbye to it well.", "La Terra si mette tra il Sole e la Luna e le toglie un po' di luce. L'astrologia legge l'eclissi di Luna come la fine di una storia cominciata sei mesi fa. Guarda che cosa non porti più, e salutalo bene."),
  Sun: l("Słońce zmienia znak i zaczyna się nowy miesiąc dla wszystkich, nie tylko dla solenizantek. To dobry dzień na małą zmianę: szminkę, pasek, sposób noszenia płaszcza.", "The Sun changes sign and a new month begins for everybody, not only for those with a birthday. It is a good day for a small change: a lipstick, a belt, the way you wear your coat.", "Il Sole cambia segno e comincia un mese nuovo per tutte, non solo per chi compie gli anni. È un buon giorno per cambiare una cosa piccola: il rossetto, la cintura, il modo di portare il cappotto."),
  Mercury: l("Merkury rządzi słowami, wiadomościami i listami. Kiedy zmienia znak, zmienia się sposób, w jaki szukamy: przejrzyj swoje ulubione i usuń to, co już nic Ci nie mówi.", "Mercury rules words, messages and lists. When he changes sign, the way we look for things changes too: go through your favourites and take out what no longer says anything to you.", "Mercurio governa le parole, i messaggi e le liste. Quando cambia segno cambia il modo in cui cerchiamo: ripassa i tuoi preferiti e togli quello che non ti dice più niente."),
  Venus: l("Wenus to planeta gustu. Kiedy zmienia znak, na kilka tygodni zmieniają się kolory, na które patrzymy, i tkaniny, których chcemy dotknąć. Nie trzeba wymieniać szafy: wystarczy jedna rzecz.", "Venus is the planet of taste. When she changes sign, for a few weeks the colours we look at and the fabrics we want to touch change with her. There is no need for a new wardrobe: one piece is enough.", "Venere è il pianeta del gusto. Quando cambia segno, per qualche settimana cambiano i colori che guardiamo e i tessuti che vogliamo toccare. Non serve rifare l'armadio: basta un capo."),
  Mars: l("Mars to odwaga. Kiedy zmienia znak, inaczej się poruszamy: jeśli jest rzecz, która Ci się podoba, ale brakuje Ci śmiałości, to są jej tygodnie.", "Mars is courage. When he changes sign we move differently: if there is a piece you like and do not dare to wear, these are its weeks.", "Marte è il coraggio. Quando cambia segno ci muoviamo in un altro modo: se c'è un capo che ti piace ma non osi, queste sono le sue settimane."),
  Jupiter: l("Jowisz zmienia znak mniej więcej raz w roku i zanosi szczęście do innej części życia. Zobacz, do której Twojej: zależy to od dnia urodzenia.", "Jupiter changes sign about once a year and takes luck to another part of life. See which part of yours: it depends on your birthday.", "Giove cambia segno circa una volta l'anno e porta la fortuna in un'altra parte della vita. Guarda in quale della tua: dipende dal giorno in cui sei nata."),
  Saturn: l("Saturn zmienia znak co dwa i pół roku. Lubi rzeczy zrobione porządnie: to planeta płaszczy, które nosi się dziesięć lat, i kieszeni, które ktoś naprawił.", "Saturn changes sign every two and a half years. He likes things done properly: he is the planet of coats worn for ten years, and of pockets somebody has mended.", "Saturno cambia segno ogni due anni e mezzo. Gli piacciono le cose fatte bene: è il pianeta dei cappotti che si portano dieci anni e delle tasche che qualcuno ha rammendato."),
};
const TAIL = l("Tkaniny tego nieba: {f}. Jedna rzecz, która mówi to najlepiej: {p}.", "The fabrics of this sky: {f}. One piece that says it best: {p}.", "I tessuti di questo cielo: {f}. Un capo solo che lo dice bene: {p}.");
const BUTTON: Record<"moon" | "eclipse" | "venus" | "shop" | "horo" | "jupiter", { href: string; t: T3 }> = {
  moon: { href: "/astrology/moon", t: l("Twój Księżyc", "Your Moon", "La tua Luna") }, eclipse: { href: "/astrology#eclipses", t: l("Zaćmienia i Ty", "The eclipses and you", "Le eclissi e te") },
  venus: { href: "/venus/{sign}", t: l("Jej szafa", "Her wardrobe", "Il suo guardaroba") }, shop: { href: "/shop", t: l("Zobacz rzeczy", "See the pieces", "Guarda i capi") },
  horo: { href: "/horoscope", t: l("Horoskop dla Twojego znaku", "The horoscope of your sign", "L'oroscopo del tuo segno") }, jupiter: { href: "/astrology/jupiter", t: l("Twój Jowisz w tym roku", "Your Jupiter this year", "Il tuo Giove quest'anno") },
};
const GO: Record<SkyKind, keyof typeof BUTTON> = { new: "moon", full: "moon", solar: "eclipse", lunar: "eclipse", Sun: "horo", Mercury: "shop", Venus: "venus", Mars: "shop", Jupiter: "jupiter", Saturn: "shop" };
const INTL: Record<Lg, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" };
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function skyDraft(m: SkyMoment, words: SignWords): SkyDraft {
  const each = (f: (g: Lg) => string): T3 => ({ pl: f("pl"), en: f("en"), it: f("it") }), d = new Date(m.at);
  const w = (g: Lg) => words[g][m.sign]!, name = each((g) => ((m.back && BACK[m.kind]) || NAME[m.kind])[g].replace("{s}", w(g).in));
  const short = (g: Lg) => new Intl.DateTimeFormat(INTL[g], { timeZone: TZ, day: "numeric", month: "long" }).format(d);
  const when = (g: Lg) => {
    const day = new Intl.DateTimeFormat(INTL[g], { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(d), h = new Intl.DateTimeFormat(INTL[g], { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d);
    return !m.exact ? day : { pl: `${day}, godz. ${h} czasu warszawskiego`, en: `${day} at ${h}, Warsaw time`, it: `${day} alle ${h}, ora di Varsavia` }[g];
  };
  const go = BUTTON[GO[m.kind]];
  return {
    ...m, day: warsawDay(m.at), name, title: name, button: go.t, href: go.href.replace("{sign}", m.sign),
    strip: each((g) => `${name[g]}, ${short(g)}. ${LINE[m.kind][g]}`.slice(0, 160)),
    text: each((g) => [`${name[g]}: ${when(g)}.`, SENSE[m.kind][g], TAIL[g].replace("{f}", w(g).fabrics.split(" · ").map(low).join(", ")).replace("{p}", low(w(g).piece))].join("\n\n")),
  };
}
/** The words of the signs out of the three dictionaries. */
export function signWords(msgs: Record<Lg, Record<string, unknown>>): SignWords {
  return Object.fromEntries(LGS.map((g) => {
    const m = msgs[g] as { SignsIn: Record<string, string>; Style: Record<string, { fabrics: string; signature: string }> };
    return [g, Object.fromEntries(Object.keys(m.SignsIn).map((s) => [s, { in: m.SignsIn[s]!, fabrics: m.Style[s]!.fabrics, piece: m.Style[s]!.signature }]))];
  })) as SignWords;
}
