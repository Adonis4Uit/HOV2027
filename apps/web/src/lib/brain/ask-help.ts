import "server-only";
import type { Room } from "../spreads";
import type { Lang } from "../tarot";
/**
 * F18 (26/12/2026) «Help me ask the question»: from what is on somebody's mind to three questions the cards can answer, each with its spread. No AI.
 * The questions are open (what, how), about the person who asks, never about spying on somebody else. `look` = words in the three languages, without accents.
 */
type T = Record<Lang, string>;
type Theme = { id: string; room: Room; look: RegExp; ask: [string, T][] };
const l = (pl: string, en: string, it: string): T => ({ pl, en, it });

export const ASK_THEMES: Theme[] = [
  { id: "choice", room: "classic", look: /wybra|wybor|wyboru|decyzj|zdecydow|\balbo\b|waham|dwie (opcje|oferty)|choos|choice|decid|decision|between|either|torn|scegli|scelta|decid|decision|indecis|oppure|tra due|fra due/g, ask: [
    ["paths", l("Co znajdę na każdej z tych dwóch dróg?", "What will I find on each of these two paths?", "Che cosa trovo su ciascuna di queste due strade?")],
    ["times2", l("Jak będę patrzeć na ten wybór za miesiąc, a jak za rok?", "How will I look at this choice in a month, and in a year?", "Come guarderò questa scelta fra un mese, e fra un anno?")],
    ["sao", l("Co utrudnia mi podjęcie tej decyzji i co mi w niej pomoże?", "What makes this decision hard for me, and what will help me?", "Che cosa mi rende difficile questa decisione, e che cosa mi aiuta?")]] },
  { id: "ex", room: "classic", look: /\bbyl(y|a|ego|ej|ym) (chlopak|dziewczyn|maz|zon|partner)|rozsta|rozwod|zerwa|zostawil|wroci|\bex\b|broke up|break ?up|divorc|left me|come back|lasciat|separa|divorz|tornera|ritorna/g, ask: [
    ["heart", l("Co we mnie jeszcze trwa po tym rozstaniu?", "What is still alive in me after this break-up?", "Che cosa resta vivo in me dopo questa rottura?")],
    ["sao", l("Co pomoże mi domknąć tę historię?", "What will help me close this story?", "Che cosa mi aiuta a chiudere questa storia?")],
    ["ppf", l("Czego nauczyła mnie ta relacja i dokąd mnie teraz prowadzi?", "What did this relationship teach me, and where does it lead me now?", "Che cosa mi ha insegnato questa relazione, e dove mi porta adesso?")]] },
  { id: "crush", room: "classic", look: /podoba mi sie|zakoch|randk|poznal(am|em)|nie odpisuje|nie pisze|czy (mnie )?(lubi|kocha)|crush|\bdate\b|dating|likes? me|does (he|she)|not (reply|answer|writ)|text(s|ed)? me|mi piace|innamorat|appuntament|conosciut|non (mi )?(scrive|risponde)|gli piaccio|le piaccio|mi ama/g, ask: [
    ["heart", l("Czego naprawdę szukam w tej osobie?", "What am I really looking for in this person?", "Che cosa cerco davvero in questa persona?")],
    ["couple", l("Co może wyrosnąć między nami, jeśli dam temu czas?", "What can grow between us if I give it time?", "Che cosa può crescere tra noi, se gli do tempo?")],
    ["one", l("Jaki jeden prosty krok mogę teraz zrobić?", "What one simple step can I take now?", "Quale passo semplice posso fare adesso?")]] },
  { id: "couple", room: "classic", look: /zwiaz(ek|ku)|\bmaz\b|mezem|\bzon(a|y|e)\b|partner|chlopak|dziewczyn|klocim|malzenst|slub|relationship|husband|wife|boyfriend|girlfriend|marriage|wedding|we (fight|argue)|coppia|marito|moglie|compagn|fidanzat|ragazz[oa]\b|matrimoni|litighiamo|amore|milosc|\blove\b/g, ask: [
    ["couple", l("Czego nasz związek potrzebuje teraz ode mnie?", "What does our relationship need from me now?", "Di che cosa ha bisogno da me, adesso, la nostra relazione?")],
    ["sao", l("Co stoi między nami i jak o tym porozmawiać?", "What stands between us, and how can we talk about it?", "Che cosa c'è fra noi, e come possiamo parlarne?")],
    ["ppf", l("Skąd przyszliśmy i dokąd idziemy razem?", "Where do we come from, and where are we going together?", "Da dove veniamo, e dove stiamo andando insieme?")]] },
  { id: "jobnew", room: "classic", look: /cercarne|cercare (un )?(altro|nuovo)|szukac (innej|nowej|prac)|look(ing)? for (another|a new)|now(a|ej|ą) prac|zmian(a|e|y) prac|zmienic prac|rozmow(a|e|y) (o prace|kwalifik)|rekrut|\bcv\b|awans|ofert(a|e|y) prac|new job|change (my )?job|interview|promotion|career|nuovo lavoro|lavoro nuovo|cambi(o|are) lavoro|colloqui|promozion|carriera|curriculum/g, ask: [
    ["job", l("Na czym mogę się oprzeć, szukając nowego miejsca?", "What can I rely on while I look for a new place?", "Su che cosa posso contare mentre cerco un posto nuovo?")],
    ["yesno3", l("Czy to dobry moment, żeby zmienić pracę?", "Is this a good moment to change jobs?", "È un buon momento per cambiare lavoro?")],
    ["sao", l("Co pokazać na rozmowie, a co przygotować wcześniej?", "What should I show at the interview, and what should I prepare?", "Che cosa mostrare al colloquio, e che cosa preparare prima?")]] },
  { id: "work", room: "classic", look: /prac(a|y|e|uj)|szef|kierowni|wspolpracown|biur(o|ze)|projekt|klient|firm(a|y|e)|\bwork|\bjob\b|\bboss\b|colleague|office|project|business|lavor|\bcapo\b|colleg|ufficio|progetto|azienda|client/g, ask: [
    ["min-work", l("Od czego zacząć ten tydzień w pracy?", "Where should I begin this week at work?", "Da dove comincio questa settimana di lavoro?")],
    ["job", l("Jaki mój talent czeka w pracy na użycie?", "Which talent of mine is waiting to be used at work?", "Quale mio talento aspetta di essere usato nel lavoro?")],
    ["sao", l("Co mogę zmienić w tej sytuacji w pracy, a co lepiej odpuścić?", "What can I change in this situation at work, and what is better left alone?", "Che cosa posso cambiare in questa situazione di lavoro, e che cosa è meglio lasciare andare?")]] },
  { id: "money", room: "classic", look: /pieniad|dlug|kredyt|oszczed|wydat|zarob|czynsz|rachunk|money|debt|loan|saving|spend|rent\b|bills|salary|afford|sold[io]|denar|debit|mutuo|rispar|spes[ae]|affitto|bollett|stipendio/g, ask: [
    ["purse", l("Dokąd uciekają mi pieniądze i jak to spokojnie zatrzymać?", "Where does my money slip away, and how can I calmly stop it?", "Dove mi scappano i soldi, e come posso fermarli con calma?")],
    ["min-money", l("Który wydatek ma teraz sens?", "Which expense makes sense now?", "Quale spesa ha senso adesso?")],
    ["sao", l("Co zmienić w moich nawykach, żeby było mi lżej?", "What should I change in my habits to feel lighter?", "Che cosa cambio nelle mie abitudini per stare più a mio agio?")]] },
  { id: "family", room: "classic", look: /rodzin|\bmam(a|y|e)\b|matk|ojc(iec|a|em)|\btat(a|y)\b|siostr|\bbrat|corka|\bsyn(a|em)?\b|dzieck|dzieci|tesciow|family|mother|father|\bmum\b|\bmom\b|\bdad\b|sister|brother|daughter|\bson\b|child|kids|famigli|madre|padre|mamma|papa\b|sorell|fratell|figli|suocer/g, ask: [
    ["couple", l("Jak zbliżyć się do tej osoby, nie gubiąc siebie?", "How can I get closer to this person without losing myself?", "Come posso avvicinarmi a questa persona senza perdere me?")],
    ["sao", l("Co w tej rodzinnej sprawie zależy ode mnie, a co nie?", "What in this family matter depends on me, and what does not?", "Che cosa, in questa storia di famiglia, dipende da me e che cosa no?")],
    ["horseshoe", l("Czego nie widzę w tej rodzinnej historii?", "What do I not see in this family story?", "Che cosa non vedo in questa storia di famiglia?")]] },
  { id: "friend", room: "classic", look: /przyjaci|kolezank|znajom|samotn|friend|lonely|alone|amic[aoih]|amicizi|sol[oa]\b|solitudin/g, ask: [
    ["heart", l("Czego potrzebuję od ludzi wokół mnie?", "What do I need from the people around me?", "Di che cosa ho bisogno dalle persone intorno a me?")],
    ["couple", l("Co wnosi do mojego życia ta przyjaźń?", "What does this friendship bring into my life?", "Che cosa porta nella mia vita questa amicizia?")],
    ["one", l("Do kogo warto się dziś odezwać?", "Who is worth a word from me today?", "A chi vale la pena scrivere, oggi?")]] },
  { id: "tired", room: "classic", look: /zmecz|stres|wypal|nie mam sily|smutn|\bzle\b.*czuj|nerwow|przytlo|nudz|tired|stress|burn ?out|exhaust|sad\b|overwhelm|bored|low mood|stanc|stress|esaurit|triste|giu di|nervos|sopraffatt|annoi|umore/g, ask: [
    ["min-mood", l("Skąd bierze się ten nastrój i co mi dziś pomoże?", "Where does this mood come from, and what helps me today?", "Da dove viene questo umore, e che cosa mi aiuta oggi?")],
    ["mbs", l("Czego potrzebują teraz moja głowa, ciało i serce?", "What do my mind, body and heart need now?", "Di che cosa hanno bisogno, adesso, la mia testa, il mio corpo e il mio cuore?")],
    ["fullmoon", l("Co mogę już odłożyć?", "What can I put down now?", "Che cosa posso posare, ormai?")]] },
  { id: "move", room: "classic", look: /przeprowadz|mieszkani|\bdom(u|em)?\b|wyjazd|wyjecha|podroz|inn(ym|ego) kraj|mov(e|ing) (house|home|to|out)|\bflat\b|apartment|abroad|travel|\btrip\b|trasloc|casa\b|appartament|estero|viaggi|partire|trasferi/g, ask: [
    ["ppf", l("Co zostawiam, co zabieram i co mnie czeka w nowym miejscu?", "What do I leave, what do I take, and what waits for me in the new place?", "Che cosa lascio, che cosa porto, e che cosa mi aspetta nel posto nuovo?")],
    ["paths", l("Zostać czy wyjechać: co daje mi każda z tych dróg?", "Stay or go: what does each path give me?", "Restare o partire: che cosa mi dà ciascuna strada?")],
    ["sao", l("Co przygotować, zanim ruszę?", "What should I prepare before I set off?", "Che cosa preparo prima di muovermi?")]] },
  { id: "study", room: "classic", look: /egzamin|matur|studi(a|ow|uj)|nauk|uczy(c|e) sie|kurs\b|szkol|exam|stud(y|ies|ying)|learn|school|course|university|esam|studi|scuola|corso|universit|impar/g, ask: [
    ["sao", l("Co pomaga mi się uczyć, a co mnie rozprasza?", "What helps me study, and what distracts me?", "Che cosa mi aiuta a studiare, e che cosa mi distrae?")],
    ["week", l("Jak rozłożyć siły na najbliższe siedem dni?", "How should I share out my strength over the next seven days?", "Come distribuisco le forze nei prossimi sette giorni?")],
    ["one", l("O czym warto pamiętać w dniu egzaminu?", "What is worth remembering on the day of the exam?", "Che cosa vale la pena ricordare il giorno dell'esame?")]] },
  { id: "wear", room: "classic", look: /ubra(c|n|ni)|ciuch|szaf(a|y|ie)|sukien|stylu?\b|nie mam co (na siebie|wlozyc)|wear|clothes|dress|outfit|wardrobe|style|vesti|abit[oi]\b|armadio|mettere|mettermi|look\b|stile/g, ask: [
    ["min-wear", l("W czym poczuję się dziś dobrze?", "What will make me feel well today?", "In che cosa mi sentirò bene, oggi?")],
    ["one", l("Jaki kolor albo szczegół doda mi dziś odwagi?", "Which colour or detail gives me courage today?", "Quale colore o dettaglio mi dà coraggio, oggi?")],
    ["mbs", l("Co mój styl mówi teraz o mnie?", "What does my style say about me now?", "Che cosa dice di me, adesso, il mio stile?")]] },
  { id: "future", room: "classic", look: /przyszl|rok\b|roku|co mnie czeka|plan(y|ow)|marzeni|\bcel(u|e)?\b|future|\byear\b|what awaits|plans|dream|goal|futuro|\banno\b|mi aspetta|progetti|sogn|obiettiv/g, ask: [
    ["year", l("Jaki ton będą miały kolejne miesiące?", "What tone will the coming months have?", "Che tono avranno i prossimi mesi?")],
    ["horseshoe", l("Co wspiera mój plan, a co jeszcze trzeba w nim zmienić?", "What supports my plan, and what still has to change in it?", "Che cosa sostiene il mio progetto, e che cosa va ancora cambiato?")],
    ["one", l("Jaki pierwszy krok zrobić w tym miesiącu?", "What first step should I take this month?", "Quale primo passo faccio questo mese?")]] },
  { id: "any", room: "classic", look: /(?!)/g, ask: [
    ["sao", l("Jak naprawdę wygląda ta sprawa i co mogę zrobić?", "How do things really stand, and what can I do?", "Come stanno davvero le cose, e che cosa posso fare?")],
    ["ppf", l("Skąd się to wzięło i dokąd zmierza?", "Where does this come from, and where is it heading?", "Da dove viene tutto questo, e dove sta andando?")],
    ["grow", l("O co tak naprawdę chcę zapytać?", "What do I really want to ask?", "Che cosa voglio chiedere davvero?")]] },
  /* Tarot Couture */
  { id: "c-date", room: "couture", look: /randk|kolacj|spotkani|urodzin|imprez|wesel|slub|\bdate\b|dinner|party|wedding|birthday|appuntament|cena\b|festa|matrimoni|compleann|sera\b/g, ask: [
    ["c-date", l("Co założyć, żeby czuć się sobą tego wieczoru?", "What should I wear to feel like myself that evening?", "Che cosa metto per sentirmi me quella sera?")],
    ["c-body", l("Jaki cały strój pasuje do tej okazji?", "Which complete outfit suits this occasion?", "Quale outfit intero va bene per questa occasione?")],
    ["c-one", l("Jaki jeden szczegół zostanie w pamięci?", "Which one detail will be remembered?", "Quale dettaglio resterà nella memoria?")]] },
  { id: "c-work", room: "couture", look: /prac|biur|rozmow|prezentacj|szef|work|office|interview|presentation|lavor|ufficio|colloqui|presentazion/g, ask: [
    ["c-work", l("Co ubrać, żeby mnie słuchano?", "What should I wear to be listened to?", "Che cosa mi metto per farmi ascoltare?")],
    ["c-body", l("Jak złożyć strój do pracy od góry do dołu?", "How do I put together a work outfit from top to bottom?", "Come compongo un completo da lavoro, da capo a piedi?")],
    ["c-one", l("Od czego zacząć jutro rano?", "What should I start from tomorrow morning?", "Da che cosa comincio domani mattina?")]] },
  { id: "c-clear", room: "couture", look: /porzad|za duzo|wyrzuc|sprzeda|odda(c|m)|szaf|kapsul|declutter|too (much|many)|give away|sell|wardrobe|capsule|ordine|troppi|troppa|butt|vend|regal|armadio|capsula/g, ask: [
    ["c-edit", l("Co zostawić w szafie, a co puścić dalej?", "What stays in my wardrobe, and what moves on?", "Che cosa resta nell'armadio, e che cosa va avanti?")],
    ["c-capsule", l("Jakie rzeczy zbudują moją szafę na ten sezon?", "Which pieces build my wardrobe for this season?", "Quali capi costruiscono il mio guardaroba per questa stagione?")],
    ["c-one", l("Od której półki zacząć?", "Which shelf do I start with?", "Da quale ripiano comincio?")]] },
  { id: "c-any", room: "couture", look: /(?!)/g, ask: [
    ["c-look", l("Dokąd idzie mój styl?", "Where is my style going?", "Dove sta andando il mio stile?")],
    ["c-venus", l("Co mnie powstrzymuje przed ubieraniem się po swojemu?", "What holds me back from dressing my own way?", "Che cosa mi trattiene dal vestirmi a modo mio?")],
    ["c-one", l("W czym poczuję się dziś dobrze?", "What will make me feel well today?", "In che cosa mi sentirò bene, oggi?")]] },
];
const plain = (s: string) => ` ${s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/\p{M}/gu, "").replace(/[’`]/g, "'").replace(/\s+/g, " ")} `;
/** The three questions: the theme found most often gives two or three, a second theme gives the last one. `open` = the spreads that are switched on. */
export function askHelp(text: string, room: Room, lang: Lang, open: string[]): { theme: string; rows: { q: string; spread: string }[] } {
  const s = plain(text.slice(0, 600)), any = ASK_THEMES.find((t) => t.room === room && t.id.endsWith("any"))!, ok = (id: string) => open.includes(id);
  const found = ASK_THEMES.filter((t) => t.room === room).map((t, i) => ({ t, i, n: (s.match(t.look) ?? []).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.t), first = found[0] ?? any, second = found[1];
  const pool = [...first.ask.slice(0, second ? 2 : 3), ...(second ? second.ask.slice(0, 1) : []), ...first.ask, ...any.ask], rows: { q: string; spread: string }[] = [];
  for (const [id, q] of pool) { if (rows.length > 2) break; if (rows.some((r) => r.q === q[lang])) continue; const spread = ok(id) && !rows.some((r) => r.spread === id) ? id : ""; if (spread) rows.push({ q: q[lang], spread }); }
  return { theme: first.id, rows };
}
