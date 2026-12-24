/**
 * The question of the week in the Salon (idea 42 of N48, switch «weekQuestion»). One question for every ISO week, the same for everybody;
 * the answers are in the table week_answers. The house writes its own for a week in Admin › Salon › Question of the week (setting «week_questions»).
 */
import { isoWeek } from "./extras";

export type L3 = { pl: string; en: string; it: string };
export type WeekQuestions = { own: Record<string, Partial<L3>> };
export type WeekQ = { week: string; q: string; dates: string };
/** The first week the Salon had a question: before it there is nothing to look back at. */
export const FIRST_WEEK = "2026-W52";

const Q: [pl: string, en: string, it: string][] = [
  ["Jedno słowo, które zabierasz w nowy rok?", "One word you are taking into the new year?", "Una parola che porti nell'anno nuovo?"],
  ["Która rzecz jest w Twojej szafie najdłużej?", "Which piece has been in your wardrobe the longest?", "Qual è il capo che sta nel tuo armadio da più tempo?"],
  ["Jaki kolor nosisz, gdy potrzebujesz odwagi?", "Which colour do you wear when you need courage?", "Che colore metti quando ti serve coraggio?"],
  ["Co odziedziczyłaś po kimś bliskim i nosisz do dziś?", "What did you inherit from someone close and still wear?", "Che cosa hai ereditato da una persona cara e porti ancora?"],
  ["Zapach, który od razu kogoś Ci przypomina?", "A scent that brings someone back at once?", "Un profumo che ti riporta subito una persona?"],
  ["Czego nauczyła Cię największa modowa pomyłka?", "What did your biggest fashion mistake teach you?", "Che cosa ti ha insegnato il tuo errore di stile più grande?"],
  ["Jak pokazujesz komuś, że go kochasz?", "How do you show someone you love them?", "Come fai capire a qualcuno che gli vuoi bene?"],
  ["Rzecz z drugiej ręki, z której jesteś najbardziej dumna?", "The second-hand find you are proudest of?", "Il capo di seconda mano di cui vai più fiera?"],
  ["Szafa pełna, a Ty nie masz się w co ubrać. Co wtedy robisz?", "The wardrobe is full and there is nothing to wear. What do you do then?", "L'armadio è pieno e non hai niente da metterti. Che cosa fai?"],
  ["Jaka karta chodzi za Tobą w tym miesiącu?", "Which card is following you this month?", "Quale carta ti sta seguendo questo mese?"],
  ["Piosenka, przy której najlepiej się ubierasz?", "The song you get dressed to best?", "La canzone con cui ti vesti meglio?"],
  ["Co ma się zacząć tej wiosny?", "What should begin this spring?", "Che cosa deve cominciare questa primavera?"],
  ["Który drobiazg zmienia cały Twój strój?", "Which small detail changes your whole outfit?", "Quale dettaglio cambia tutto il tuo look?"],
  ["Miejsce, w którym zawsze lepiej Ci się oddycha?", "A place where you always breathe better?", "Un posto dove respiri sempre meglio?"],
  ["Kto nauczył Cię się ubierać?", "Who taught you how to dress?", "Chi ti ha insegnato a vestirti?"],
  ["Który materiał poznasz z zamkniętymi oczami?", "Which fabric would you know with your eyes closed?", "Quale tessuto riconosci a occhi chiusi?"],
  ["Co nosisz na szczęście?", "What do you wear for luck?", "Che cosa porti come portafortuna?"],
  ["Twój znak Wenus: pasuje do Ciebie czy wcale?", "Your Venus sign: does it suit you, or not at all?", "Il tuo segno di Venere: ti somiglia o per niente?"],
  ["Komplement, którego nie zapomniałaś?", "A compliment you have never forgotten?", "Un complimento che non hai mai dimenticato?"],
  ["Co byś włożyła, gdyby nikt nie patrzył?", "What would you wear if nobody were looking?", "Che cosa metteresti se nessuno guardasse?"],
  ["Kwiat, który chciałabyś dostać bez okazji?", "The flower you would like to receive for no reason?", "Il fiore che vorresti ricevere senza motivo?"],
  ["Co ostatnio naprawiłaś, zamiast wyrzucić?", "What did you last mend instead of throwing away?", "Che cosa hai aggiustato di recente invece di buttarla?"],
  ["Jak wygląda Twój idealny poranek?", "What does your perfect morning look like?", "Com'è la tua mattina perfetta?"],
  ["Sukienka, o której myślisz do dziś?", "The dress you still think about?", "Il vestito a cui pensi ancora?"],
  ["Jednym słowem: jakie ma być to lato?", "In one word: what should this summer be like?", "In una parola: come deve essere questa estate?"],
  ["Co masz zawsze w torebce, a nikt by nie zgadł?", "What is always in your bag that nobody would guess?", "Che cosa c'è sempre nella tua borsa che nessuno indovinerebbe?"],
  ["Najpiękniejsze miasto, które przeszłaś pieszo?", "The most beautiful city you have walked through?", "La città più bella che hai girato a piedi?"],
  ["Co pakujesz do walizki jako pierwsze?", "What goes into your suitcase first?", "Che cosa metti in valigia per prima?"],
  ["Smak Twojego dzieciństwa?", "The taste of your childhood?", "Il sapore della tua infanzia?"],
  ["Kiedy ostatnio zmieniłaś zdanie o sobie?", "When did you last change your mind about yourself?", "Quando hai cambiato idea su di te l'ultima volta?"],
  ["Biżuteria, której nigdy nie zdejmujesz?", "The jewel you never take off?", "Il gioiello che non togli mai?"],
  ["Film, z którego wzięłabyś całą garderobę?", "The film whose whole wardrobe you would take?", "Il film di cui vorresti tutto il guardaroba?"],
  ["O co najczęściej pytasz karty?", "What do you ask the cards most often?", "Che cosa chiedi più spesso alle carte?"],
  ["Co odpuściłaś i od razu zrobiło się lżej?", "What did you let go of, and at once it was lighter?", "Che cosa hai lasciato andare, e subito è stato più leggero?"],
  ["Zdjęcie z rodzinnego albumu: co masz na sobie?", "A photo in the family album: what are you wearing?", "Una foto dell'album di famiglia: che cosa indossi?"],
  ["Czego chcesz się nauczyć tej jesieni?", "What would you like to learn this autumn?", "Che cosa vuoi imparare quest'autunno?"],
  ["Czyj styl podziwiasz, choć to nikt sławny?", "Whose style do you admire, though they are not famous?", "Di chi ammiri lo stile, anche se non è famoso?"],
  ["Płaszcz czy kurtka, i dlaczego?", "Coat or jacket, and why?", "Cappotto o giacca, e perché?"],
  ["Pierwsza rzecz kupiona za własne pieniądze?", "The first piece you bought with your own money?", "Il primo capo comprato con i tuoi soldi?"],
  ["Jak odpoczywasz, kiedy naprawdę odpoczywasz?", "How do you rest when you really rest?", "Come ti riposi, quando ti riposi davvero?"],
  ["Kolor, którego unikasz: jaka to historia?", "A colour you avoid: what is the story?", "Un colore che eviti: qual è la storia?"],
  ["Za co lubisz swój znak Słońca?", "What do you like about your Sun sign?", "Che cosa ti piace del tuo segno solare?"],
  ["Co oddałaś i cieszysz się, że poszło dalej?", "What did you give away and are glad went on?", "Che cosa hai dato via, contenta che continuasse il suo viaggio?"],
  ["Kto przychodzi Ci na myśl, gdy zapalasz świecę?", "Who comes to mind when you light a candle?", "Chi ti viene in mente quando accendi una candela?"],
  ["Opowiedz o swetrze, w którym świat jest cichszy.", "Tell us about the jumper that makes the world quieter.", "Raccontaci il maglione che rende il mondo più silenzioso."],
  ["Co powiedziałabyś sobie sprzed dziesięciu lat?", "What would you tell yourself of ten years ago?", "Che cosa diresti alla te di dieci anni fa?"],
  ["Gdyby Twój styl był miejscem, gdzie by leżał?", "If your style were a place, where would it be?", "Se il tuo stile fosse un luogo, dove sarebbe?"],
  ["Prezent od Ciebie, który trafił w samo serce?", "A gift of yours that went straight to the heart?", "Un tuo regalo che è arrivato dritto al cuore?"],
  ["Co chcesz zachować z tego roku?", "What do you want to keep from this year?", "Che cosa vuoi tenere di quest'anno?"],
  ["Jak się ubierasz, gdy chcesz świętować?", "How do you dress when you want to celebrate?", "Come ti vesti quando vuoi festeggiare?"],
  ["Czym pachnie grudzień w Twoim domu?", "What does December smell of in your home?", "Che profumo ha dicembre a casa tua?"],
  ["W czym ostatnio czułaś się naprawdę sobą?", "What were you wearing the last time you felt fully yourself?", "Che cosa indossavi l'ultima volta che ti sei sentita davvero te?"],
  ["Co w tym roku było piękniejsze, niż się spodziewałaś?", "What was more beautiful this year than you expected?", "Che cosa è stato più bello di come te l'aspettavi, quest'anno?"],
];

const text = (x: unknown) => (typeof x === "string" ? x.trim().slice(0, 160) : "");
export function normalizeWeekQuestions(v: unknown): WeekQuestions {
  const own = (v as WeekQuestions | null)?.own, out: WeekQuestions["own"] = {};
  if (own && typeof own === "object") for (const [w, x] of Object.entries(own)) {
    const y = { pl: text(x?.pl), en: text(x?.en), it: text(x?.it) };
    if (/^\d{4}-W\d{2}$/.test(w) && (y.pl || y.en || y.it)) out[w] = y;
  }
  return { own: out };
}
/** The week it is in Warsaw, wherever the server or the phone are. */
export const weekNow = (d = new Date()) => isoWeek(new Date(d.toLocaleString("en-US", { timeZone: "Europe/Warsaw" })));
/** Monday of a week, at noon UTC (the same day in every time zone of Europe). */
export function mondayOf(week: string): Date {
  const [y, n] = week.split("-W").map(Number) as [number, number], jan4 = new Date(Date.UTC(y, 0, 4, 12));
  return new Date(jan4.getTime() + ((n - 1) * 7 - ((jan4.getUTCDay() || 7) - 1)) * 864e5);
}
export function moveWeek(week: string, by: number): string {
  const thu = new Date(mondayOf(week).getTime() + (by * 7 + 3) * 864e5);
  return isoWeek(new Date(thu.getUTCFullYear(), thu.getUTCMonth(), thu.getUTCDate()));
}
/** The question written by us for a week, without the changes of the house. */
export const houseQuestion = (week: string): L3 => { const [pl, en, it] = Q[(Number(week.slice(6)) - 1) % Q.length]!; return { pl, en, it }; };
export function questionOf(week: string, set: WeekQuestions, locale: string): string {
  const own = set.own[week], l = locale === "pl" || locale === "it" ? locale : "en", d = houseQuestion(week);
  return own ? own[l] || own.pl || own.en || own.it || d[l] : d[l];
}
type Fmt = { dateTimeRange: (a: Date, b: Date, o: { day: "numeric"; month: "long"; timeZone: string }) => string };
export const datesOf = (week: string, fmt: Fmt) => { const a = mondayOf(week); return fmt.dateTimeRange(a, new Date(a.getTime() + 6 * 864e5), { day: "numeric", month: "long", timeZone: "Europe/Warsaw" }).replace(/(^|\D)0(\d)(?!\d)/g, "$1$2"); };
/** This week and the ones before it, the newest first. */
export function weekList(set: WeekQuestions, locale: string, fmt: Fmt, n = 12): WeekQ[] {
  const out: WeekQ[] = [];
  for (let w = weekNow(); out.length < n && w >= FIRST_WEEK; w = moveWeek(w, -1)) out.push({ week: w, q: questionOf(w, set, locale), dates: datesOf(w, fmt) });
  return out;
}
/** This week and the next ones, for the dashboard. */
export const nextWeeks = (fmt: Fmt, n = 12) => Array.from({ length: n }, (_, i) => { const week = moveWeek(weekNow(), i); return { week, dates: datesOf(week, fmt) }; });
