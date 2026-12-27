"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { SpreadMap } from "@/components/tarot-room/kit";
import { Link, useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { GROUPS, SPREADS, type Room, type SpreadGroup } from "@/lib/spreads";
import type { Lang } from "@/lib/tarot";
import { ownSpread, patched, ROOMS_DEFAULT, SHAPES, FREQS, WAYS, type Freq, type OwnSpread, type RoomCfg, type RoomSwitch, type Way, type Shape, type SpreadPatch, type T as Txt, type TarotRooms } from "@/lib/tarot-rooms";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./Toaster";
import { SpreadCalendar } from "./SpreadCalendar";
import { SpreadDraw } from "./SpreadDraw";
import { OwnInput } from "./OwnInput";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

/** Admin › Tarot › Reading rooms (N66): the options of the two rooms, the 23 spreads and the ones invented by the owner. */
type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it }), LANGS: Lang[] = ["pl", "en", "it"];
const X = {
  classic: l("Tarot (klasyczny)", "Tarot (classic)", "Tarocchi (classici)"), couture: l("Tarot Couture", "Tarot Couture", "Tarot Couture"),
  lead: l("Dwa pokoje na pełnym ekranie. Każdy ma swoje opcje i swoje rozkłady; nic nie wychodzi na stronę, dopóki nie zapiszesz.", "Two full-screen rooms. Each has its own options and its own spreads; nothing reaches the site until you save.", "Due sale a schermo intero. Ognuna ha le sue opzioni e le sue stese; niente arriva sul sito finché non salvi."),
  options: l("Opcje pokoju", "Options of the room", "Opzioni della sala"), picture: l("Zdjęcie na drzwiach pokoju", "Picture on the door of the room", "Immagine sulla porta della sala"), pictureHelp: l("Poziome, co najmniej 1600 px. Puste = malowane sukno House of Venus.", "Landscape, at least 1600 px. Empty = the painted cloth of House of Venus.", "Orizzontale, almeno 1600 px. Vuota = il drappo dipinto di House of Venus."),
  reversed: l("Szansa na kartę odwróconą", "Chance of a reversed card", "Probabilità di una carta rovesciata"),
  prices: l("Ceny w Venus Point: HOV APP › Dostęp › Głębokie odczyty", "Prices in Venus Point: HOV APP › Access › Deep readings", "Prezzi in Venus Point: HOV APP › Accesso › Letture profonde"),
  spreads: l("Rozkłady", "Spreads", "Stese"), own: l("Twoje rozkłady", "Your own spreads", "Le tue stese"), ownLead: l("Wymyśl rozkład: nazwa, miejsca kart i ich pytania. Pojawia się w pokoju obok innych, a karty czytają się same.", "Invent a spread: name, places of the cards and their questions. It shows in the room next to the others, and the cards read themselves.", "Inventa una stesa: nome, posti delle carte e le loro domande. Appare nella sala accanto alle altre, e le carte si leggono da sole."),
  cards: l("kart", "cards", "carte"), card1: l("karta", "card", "carta"), cards2: l("karty", "cards", "carte"), edit: l("Teksty", "Texts", "Testi"), close: l("Zamknij", "Close", "Chiudi"), add: l("Nowy rozkład", "New spread", "Nuova stesa"), addPos: l("Dodaj kartę", "Add a card", "Aggiungi una carta"), del: l("Usuń", "Delete", "Elimina"), delPos: l("Usuń kartę", "Remove the card", "Togli la carta"),
  name: l("Nazwa", "Name", "Nome"), when: l("Kiedy się go kładzie", "When to lay it", "Quando si usa"), place: l("Miejsce", "Place", "Posto"), hint: l("Pytanie tego miejsca", "Question of this place", "Domanda di questo posto"), group: l("Grupa", "Group", "Gruppo"), shape: l("Kształt", "Shape", "Forma"),
  back: l("Teksty House of Venus", "House of Venus texts", "Testi di House of Venus"), save: l("Zapisz", "Save", "Salva"), undo: l("Cofnij zmiany", "Undo the changes", "Annulla le modifiche"), reset: l("Domyślne opcje pokoju", "Default options of the room", "Opzioni predefinite della sala"), saved: l("Pokoje tarota zapisane", "Tarot rooms saved", "Sale dei tarocchi salvate"), changed: l("Zmiany niezapisane", "Changes not saved", "Modifiche non salvate"),
  empty: l("Tekst jest już w polu: popraw go i zapisz. Puste pole przywraca oryginał.", "The text is already in the field: correct it and save. An empty field brings the original back.", "Il testo è già nel campo: correggilo e salva. Un campo vuoto rimette l'originale."), need: l("Podaj nazwę choć w jednym języku.", "Give the name in at least one language.", "Scrivi il nome almeno in una lingua."), upload: l("Wgraj", "Upload", "Carica"), uploading: l("Wgrywam…", "Uploading…", "Carico…"),
};
const OPT: [RoomSwitch, L3, L3][] = [
  ["on", l("Pokój otwarty", "Room open", "Sala aperta"), l("Wyłączony: na stronie zostają karta dnia i małe narzędzia.", "Off: the page keeps the card of the day and the small tools.", "Spenta: sulla pagina restano la carta del giorno e gli strumenti piccoli.")],
  ["shuffle", l("Tasowanie palcem lub myszą", "Shuffling with finger or mouse", "Mescolare col dito o col mouse"), l("Wyłączone: karty są już potasowane.", "Off: the cards are already shuffled.", "Spento: le carte sono già mescolate.")],
  ["cut", l("Przełożenie talii na kupki", "Cutting the deck into piles", "Taglio del mazzo in mazzetti"), l("Klientka wybiera, od której kupki zacząć.", "The visitor chooses which pile to start from.", "Chi legge sceglie da quale mazzetto partire.")],
  ["majorsOnly", l("Można czytać samymi 22 Arkanami Wielkimi", "May read with the 22 Major Arcana only", "Si può leggere con i soli 22 Arcani Maggiori"), l("Wybór «22 / 78 kart» przed rozkładem.", "The «22 / 78 cards» choice before the spread.", "La scelta «22 / 78 carte» prima della stesa.")],
  ["sound", l("Dźwięki włączone od początku", "Sounds on from the start", "Suoni accesi da subito"), l("Szelest kart. Każdy może go wyłączyć na górze.", "The rustle of the cards. Anyone can turn it off at the top.", "Il fruscio delle carte. Chiunque può spegnerlo in alto.")],
  ["synthesis", l("Synteza całego rozkładu", "Synthesis of the whole spread", "Sintesi di tutta la stesa"), l("Żywioły, liczby, dwory, karta-klucz.", "Elements, numbers, courts, the key card.", "Elementi, numeri, corti, la carta chiave.")],
  ["whole", l("Czytanie całego rozkładu", "The whole spread as one", "Lettura di tutta la stesa"), l("Pełna interpretacja według tematu, po kartach: kilka krótkich rozdziałów, bez AI. Teksty w Pracowni czytań, «Cały rozkład».", "A full interpretation by subject after the cards: a few short chapters, no AI. Texts in the Studio of the readings, «The whole spread».", "Un'interpretazione completa per argomento dopo le carte: pochi capitoli brevi, senza AI. Testi nello Studio delle letture, «Tutta la stesa».")],
  ["history", l("Czytania zostają na koncie", "Readings stay in the account", "Le letture restano nell'account"), l("Konto › Moje czytania tarota, z płatnymi tekstami w środku. Każda osoba może to u siebie wyłączyć.", "Account › My tarot readings, with the paid texts inside. Each person can turn it off for herself.", "Account › Le mie letture dei tarocchi, con i testi pagati dentro. Ogni persona può spegnerlo per sé.")],
  ["pairs", l("Karty razem", "The cards together", "Le carte insieme"), l("Co mówią dwie karty położone w tym samym rozkładzie.", "What two cards of the same spread say to each other.", "Che cosa si dicono due carte della stessa stesa.")],
  ["steps", l("Co możesz zrobić", "What you can do", "Che cosa puoi fare"), l("Trzy małe kroki z kart.", "Three small steps from the cards.", "Tre piccoli passi dalle carte.")],
  ["time", l("Kiedy", "When", "Quando"), l("Orientacyjny czas z żywiołów.", "A rough time from the elements.", "Un tempo indicativo dagli elementi.")],
  ["cross", l("Sprzymierzeniec i przeszkoda", "Ally and obstacle", "Alleato e ostacolo"), l("Najmocniejsza i najtrudniejsza karta.", "The strongest and the hardest card.", "La carta più forte e la più difficile.")],
  ["deep", l("Czytanie pogłębione (płatne)", "Deeper reading (paid)", "Lettura approfondita (a pagamento)"), l("Pod bezpłatnym czytaniem: 900–1400 słów napisanych dla tej osoby.", "Under the free reading: 900–1400 words written for that person.", "Sotto la lettura gratuita: 900–1400 parole scritte per quella persona.")],
  ["deeper", l("Czytanie najgłębsze (płatne)", "Deepest reading (paid)", "Lettura ancora più profonda (a pagamento)"), l("Dwa razy dłuższe, z niebem urodzenia i sześcioma tygodniami krok po kroku.", "Twice as long, with the birth sky and six weeks step by step.", "Lunga il doppio, con il cielo di nascita e sei settimane passo per passo.")],
  ["talk", l("Rozmowa z kartami (płatna za pytanie)", "Talk with the cards (paid per question)", "Parla con le carte (a pagamento per domanda)"), l("Pytania o ten rozkład, najwyżej 40 dziennie na osobę. Pod spodem jest napisane, że odpowiada system automatyczny: wymaga tego unijne prawo.", "Questions about this spread, at most 40 a day per person. A line says that an automatic system answers: EU law asks for it.", "Domande su questa stesa, al massimo 40 al giorno per persona. Una riga dice che risponde un sistema automatico: lo chiede la legge europea.")],
  ["bridge", l("Most do drugiego tarota", "Bridge to the other tarot", "Ponte verso l'altro tarocco"), l("«A dla Twojego stylu?» pod klasycznym, «A w życiu?» pod Couture.", "«And for your style?» under the classic one, «And in life?» under Couture.", "«E per il tuo stile?» sotto i classici, «E nella vita?» sotto il Couture.")],
];
/** N88 (26/12): what the table can do beyond the spread. */
const NEW: [RoomSwitch, L3, L3][] = [
  ["helpQ", l("Pomóż mi zadać pytanie", "Help me ask the question", "Aiutami a fare la domanda"), l("Osoba pisze, co chodzi jej po głowie, i dostaje trzy dobre pytania, każde ze swoim rozkładem. Bez AI, nic nie jest zapisywane.", "The visitor writes what is on her mind and gets three good questions, each with its spread. No AI, nothing is kept.", "Chi legge scrive che cosa ha in testa e riceve tre buone domande, ognuna con la sua stesa. Senza IA, non si salva niente.")],
  ["helpAi", l("Pytania pisane na miarę przez AI", "Questions written to measure by the AI", "Domande scritte su misura dall'IA"), l("Dodatkowy przycisk dla zalogowanych, najwyżej 10 razy dziennie. Liczy się do limitu «Pomoc» w Admin › Kontrola. Domyślnie wyłączone.", "One more button for signed-in people, at most 10 times a day. It counts in the «Help» ceiling of Admin › Control. Off by default.", "Un pulsante in più per chi ha un account, al massimo 10 volte al giorno. Conta nel tetto «Aiuto» di Admin › Controllo. Spento di serie.")],
  ["layers", l("Czytanie warstwami", "The reading in layers", "La lettura a strati"), l("Najpierw jedno zdanie, potem opowieść, potem karta po karcie, na końcu symbole. Każdy może wybrać «Wszystko naraz».", "First one sentence, then the story, then card by card, at last the symbols. Anyone can choose «All together».", "Prima una frase, poi il racconto, poi carta per carta, infine i simboli. Chiunque può scegliere «Tutto insieme».")],
  ["dates", l("Kroki z datą i przypomnieniem", "Steps with a date and a reminder", "Passi con la data e il promemoria"), l("Trzy małe kroki dostają datę; można poprosić o przypomnienie albo zapisać je w kalendarzu.", "The three small steps get a date; one can ask for a reminder or save them in the calendar.", "I tre piccoli passi hanno una data; si può chiedere un promemoria o metterli nel calendario.")],
  ["dignity", l("Światło między kartami", "Light between the cards", "Linee di luce fra le carte"), l("Sąsiednie karty, które się wspierają albo gaszą według żywiołów, z jednym zdaniem przy każdej.", "Neighbours that help or quench each other by element, with one sentence under each card.", "Le carte vicine che si aiutano o si spengono secondo gli elementi, con una frase sotto ognuna.")],
  ["signif", l("Moja karta (sygnifikator)", "My card (significator)", "La mia carta (significatore)"), l("Kto czyta, wybiera postać dworską albo bierze tę ze znaku Słońca.", "The visitor picks a court card, or takes the one of the Sun sign.", "Chi legge sceglie una figura di corte, o prende quella del proprio segno solare.")],
  ["ownDeck", l("Mam przy sobie prawdziwą talię", "I have my own real deck", "Ho in mano il mio mazzo vero"), l("Karty wyciągnięte w domu wskazuje się na ekranie, a czytanie jest to samo.", "Cards drawn at home are pointed out on the screen; the reading is the same.", "Le carte pescate a casa si indicano sullo schermo; la lettura è la stessa.")],
  ["photo", l("Zdjęcie rozkładu", "A photo of the spread", "Foto della stesa"), l("Kto czyta z własnej talii, robi jedno zdjęcie, a karty same trafiają na miejsca; błędy poprawia przed czytaniem. Zdjęcie czyta AI z listy modeli do zdjęć (Admin › AI), z limitami dla osoby i na dzień. Domyślnie wyłączone.", "Whoever reads with a real deck takes one photo and the cards go to their places by themselves; mistakes are corrected before the reading. The photo is read by the AI models for photos (Admin › AI), with the limits per person and per day. Off at the start.", "Chi legge con il suo mazzo vero scatta una foto e le carte vanno al loro posto da sole; gli errori si correggono prima della lettura. La foto la leggono i modelli AI per le foto (Admin › AI), con i limiti per persona e al giorno. Spenta di partenza.")],
  ["clean", l("Oczyszczanie talii", "Cleaning the deck", "Pulire il mazzo"), l("Gest przed czytaniem: światło pod palcem i trzy puknięcia. Zaznacza go osoba, która czyta.", "A gesture before reading: a light under the finger and three knocks. The visitor ticks it.", "Un gesto prima di leggere: una luce sotto il dito e tre colpi. Lo spunta chi legge.")],
  ["ways", l("Trzy sposoby czytania odwróconych", "Three ways to read reversed cards", "Tre modi di leggere le rovesciate"), l("Na opak, energia zatrzymana, ciszej. Wyłączone: zawsze sposób wybrany obok.", "The opposite, energy held back, a lower voice. Off: always the way chosen beside.", "Al contrario, energia trattenuta, voce più bassa. Spento: sempre il modo scelto qui accanto.")],
];
const FR: Record<Freq, L3> = { never: l("Nigdy", "Never", "Mai"), some: l("Czasem", "Sometimes", "A volte"), always: l("Zawsze", "Always", "Sempre") };
const WY: Record<Way, L3> = { contrary: l("Na opak", "The opposite", "Al contrario"), inner: l("Energia zatrzymana", "Energy held back", "Energia trattenuta"), slow: l("Ciszej", "Lower voice", "Voce più bassa") };
const XX = {
  more: l("Karty poza rozkładem i nowe gesty", "Cards beyond the spread, and new gestures", "Carte oltre la stesa e gesti nuovi"),
  jump: l("Szansa, że karta wyskoczy przy tasowaniu", "Chance of a card jumping out while shuffling", "Probabilità che una carta salti fuori mentre si mescola"), jumpHelp: l("0% = nigdy.", "0% = never.", "0% = mai."),
  clarify: l("Wyjaśnij tę kartę", "Clarify this card", "Chiarisci questa carta"), clarifyHelp: l("Czasem = tylko przy kartach odwróconych, trudnych albo niejasnych.", "Sometimes = only for cards that come out reversed, hard or unclear.", "A volte = solo per le carte rovesciate, difficili o poco chiare."),
  max: l("Najwięcej wyjaśnień w jednym czytaniu", "Most clarifications in one reading", "Massimo di chiarimenti in una lettura"),
  under: l("Karta na spodzie talii", "Card at the bottom of the deck", "Carta in fondo al mazzo"), underHelp: l("Czasem = tylko w rozkładach od pięciu kart.", "Sometimes = only in spreads of five cards or more.", "A volte = solo nelle stese da cinque carte in su."),
  way: l("Odwrócone: sposób proponowany na początku", "Reversed cards: the way proposed first", "Rovesciate: il modo proposto per primo"),
};
function Pick<K extends string>({ label, help, value, list, names, set, L }: { label: L3; help?: L3; value: K; list: readonly K[]; names: Record<K, L3>; set: (k: K) => void; L: Lang }) {
  return <div role="group" aria-label={label[L]} className="border-b border-black/5 py-4 last:border-0 dark:border-white/10"><p className="text-[15px] font-medium">{label[L]}</p>{help && <p className="mt-0.5 text-[13px] leading-relaxed text-black/60 dark:text-white/60">{help[L]}</p>}<div className="mt-3 flex flex-wrap gap-2">{list.map((k) => <button key={k} type="button" aria-pressed={value === k} onClick={() => set(k)} className={cn("min-h-11 rounded-full border px-4 text-[14px]", value === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/15 dark:border-white/20")}>{names[k][L]}</button>)}</div></div>;
}
const G: Record<SpreadGroup, L3> = { minor: l("Na co dzień (same Arkana Małe)", "Everyday (Minor Arcana only)", "Vita di tutti i giorni (solo Arcani Minori)"), base: l("Na każdą okazję", "For every occasion", "Per ogni occasione"), drawn: l("Rozkłady rysowane", "Drawn spreads", "Stese disegnate"), love: l("Miłość i więzi", "Love and bonds", "Amore e legami"), work: l("Praca i pieniądze", "Work and money", "Lavoro e soldi"), choice: l("Wybory", "Choices", "Scelte"), time: l("W czasie", "In time", "Nel tempo"), deep: l("Głębiej", "Deeper", "Per andare a fondo"), look: l("Twój styl", "Your style", "Il tuo stile"), occasion: l("Na okazję", "For an occasion", "Per un'occasione"), wardrobe: l("Cała szafa", "The whole wardrobe", "Tutto l'armadio") };
const CAL = l("Kalendarz rozkładów", "Calendar of the spreads", "Calendario delle stese");
const SH: Record<Shape, L3> = { row: l("Rząd", "Row", "Fila"), two: l("Dwa rzędy", "Two rows", "Due file"), cross: l("Krzyż", "Cross", "Croce"), arch: l("Łuk", "Arch", "Arco"), circle: l("Krąg", "Circle", "Cerchio"), free: l("Rysowany palcem", "Drawn by hand", "Disegnata col dito") };

function Switch({ on, set, label, help }: { on: boolean; set: (v: boolean) => void; label: string; help?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex min-h-14 w-full items-start justify-between gap-4 border-b border-black/5 py-3 text-left last:border-0 dark:border-white/10">
      <span><span className="block text-[15px] font-medium">{label}</span>{help && <span className="mt-0.5 block text-[13px] leading-relaxed text-black/60 dark:text-white/60">{help}</span>}</span>
      <Dot on={on} />
    </button>
  );
}
const Dot = ({ on }: { on: boolean }) => <span aria-hidden className={cn("relative mt-0.5 block h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} /></span>;

/** One text in the three languages, one under the other. */
function Three({ label, value, base, set, area }: { label: string; value?: Txt; base?: L3; set: (v: Txt) => void; area?: boolean }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-[13px] font-medium text-black/65 dark:text-white/65">{label}</legend>
      <div className="space-y-1.5">{LANGS.map((k) => <label key={k} className="flex items-center gap-2"><span className="w-6 shrink-0 text-[12px] text-black/50 uppercase dark:text-white/50">{k}</span><OwnInput value={value?.[k]} base={base?.[k]} maxLength={area ? 300 : 120} label={`${label} ${k}`} onChange={(x) => set({ ...value, [k]: x })} className="min-w-0 flex-1" /></label>)}</div>
    </fieldset>
  );
}

export function TarotRoomsEditor({ initial }: { initial: TarotRooms }) {
  const L = useLocale() as Lang, t = (k: keyof typeof X) => X[k][L] ?? X[k].en, toast = useToast(), router = useRouter(), [pending, start] = useTransition();
  const [v, setV] = useState(initial), [was, setWas] = useState(() => JSON.stringify(initial)), [room, setRoom] = useState<Room>("classic"), [open, setOpen] = useState<string | null>(null);
  const howMany = (n: number) => `${n} ${t(n === 1 ? "card1" : n < 5 ? "cards2" : "cards")}`;
  const cfg = v[room], dirty = JSON.stringify(v) !== was, d = ROOMS_DEFAULT[room];
  const opt = (p: Partial<RoomCfg>) => setV((x) => ({ ...x, [room]: { ...x[room], ...p } }));
  const patch = (id: string, p: Partial<SpreadPatch>) => setV((x) => ({ ...x, spreads: { ...x.spreads, [id]: { ...x.spreads[id], ...p } } }));
  const own = (id: string, p: Partial<OwnSpread>) => setV((x) => ({ ...x, own: x.own.map((s) => (s.id === id ? { ...s, ...p } : s)) }));
  const add = () => { const id = `my-${Date.now().toString(36)}`; setV((x) => ({ ...x, own: [...x.own, { id, room, group: GROUPS[room][0]!, shape: "row", name: {}, when: {}, pos: [{ name: {}, hint: {} }, { name: {}, hint: {} }, { name: {}, hint: {} }] }] })); setOpen(id); };
  const save = () => {
    if (v.own.some((s) => !LANGS.some((k) => s.name[k]?.trim()))) { toast(t("need"), "error"); return; }
    start(async () => { const r = await setSetting("tarot_rooms", v); toast(r.ok ? t("saved") : `✗ ${r.error}`, r.ok ? "ok" : "error"); if (r.ok) { setWas(JSON.stringify(v)); router.refresh(); } });
  };
  const mine = v.own.filter((s) => s.room === room);
  const mini = "h-14 w-20 shrink-0 rounded-md bg-[#2a1022] p-1.5";
  return (
    <div className="space-y-5 pb-24">
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t("lead")}</p>
      <div className="flex flex-wrap gap-2">{(["classic", "couture"] as const).map((r) => <button key={r} type="button" aria-pressed={room === r} onClick={() => { setRoom(r); setOpen(null); }} className={cn("min-h-11 rounded-full border px-5 text-[15px]", room === r ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/15 dark:border-white/20")}>{t(r)}</button>)}</div>
      <Card title={t("options")}>
        <div className="grid gap-x-10 lg:grid-cols-2">
          <div>{OPT.slice(0, 7).map(([k, a, b]) => <Switch key={k} on={cfg[k]} set={(x) => opt({ [k]: x })} label={a[L]} help={b[L]} />)}</div>
          <div>{OPT.slice(7).map(([k, a, b]) => <Switch key={k} on={cfg[k]} set={(x) => opt({ [k]: x })} label={a[L]} help={b[L]} />)}
            <label className="block pt-4"><span className="flex justify-between gap-4 text-[15px] font-medium"><span>{t("reversed")}</span><output>{cfg.reversed}%</output></span><input type="range" min={0} max={60} step={5} value={cfg.reversed} onChange={(e) => opt({ reversed: Number(e.target.value) })} className="mt-3 h-6 w-full accent-[#B08D57]" /></label>
            <Link href="/admin/hovapp?tab=access" className="mt-5 inline-block text-[14px] underline underline-offset-4">{t("prices")}</Link>
          </div>
        </div>
        <h3 className="mt-8 border-t border-black/5 pt-6 font-display text-xl dark:border-white/10">{XX.more[L]}</h3>
        <div className="mt-2 grid gap-x-10 lg:grid-cols-2">
          <div>{NEW.map(([k, a, b]) => <Switch key={k} on={cfg[k]} set={(x) => opt({ [k]: x })} label={a[L]} help={b[L]} />)}
            <Pick label={XX.way} value={cfg.way} list={WAYS} names={WY} set={(way) => opt({ way })} L={L} /></div>
          <div>
            <label className="block border-b border-black/5 py-4 dark:border-white/10"><span className="flex justify-between gap-4 text-[15px] font-medium"><span>{XX.jump[L]}</span><output>{cfg.jump}%</output></span><span className="mt-0.5 block text-[13px] text-black/60 dark:text-white/60">{XX.jumpHelp[L]}</span><input type="range" min={0} max={100} step={2} value={cfg.jump} onChange={(e) => opt({ jump: Number(e.target.value) })} className="mt-3 h-6 w-full accent-[#B08D57]" /></label>
            <Pick label={XX.clarify} help={XX.clarifyHelp} value={cfg.clarify} list={FREQS} names={FR} set={(clarify) => opt({ clarify })} L={L} />
            {cfg.clarify !== "never" && <label className="block border-b border-black/5 py-4 dark:border-white/10"><span className="flex justify-between gap-4 text-[15px] font-medium"><span>{XX.max[L]}</span><output>{cfg.clarifyMax}</output></span><input type="range" min={1} max={6} value={cfg.clarifyMax} onChange={(e) => opt({ clarifyMax: Number(e.target.value) })} className="mt-3 h-6 w-full accent-[#B08D57]" /></label>}
            <Pick label={XX.under} help={XX.underHelp} value={cfg.under} list={FREQS} names={FR} set={(under) => opt({ under })} L={L} />
          </div>
        </div>
        <div className="mt-6 border-t border-black/5 pt-5 dark:border-white/10"><p className="mb-3 text-[15px] font-medium">{t("picture")}</p><div className="max-w-sm"><ImageUploader value={cfg.image ? [cfg.image] : []} onChange={(x) => opt({ image: x[0] ?? "" })} folder="tarot" max={1} labels={{ upload: t("upload"), uploading: t("uploading"), help: t("pictureHelp") }} /></div></div>
        <button type="button" disabled={JSON.stringify(cfg) === JSON.stringify(d)} onClick={() => opt(d)} className={cn(btnGhost, "mt-5")}>↺ {t("reset")}</button>
      </Card>

      <Card title={`${t("spreads")} · ${SPREADS.filter((s) => s.room === room).length}`}>
        {GROUPS[room].map((g) => (
          <div key={g} className="mb-6 last:mb-0">
            <h3 className="font-display text-xl">{G[g][L]}</h3>
            <ul className="mt-2">
              {SPREADS.filter((s) => s.room === room && s.group === g).map((s) => {
                const p = v.spreads[s.id], x = patched(s, p), on = !p?.off, ed = open === s.id, changed = !!(p?.name || p?.when || p?.pos);
                return (
                  <li key={s.id} className="border-b border-black/5 py-3 last:border-0 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <SpreadMap pos={s.pos} figure={s.figure} on className={cn(mini, !on && "opacity-40")} />
                      <span className={cn("min-w-0 flex-1 basis-40", !on && "opacity-50")}><span className="block text-[15.5px] leading-tight font-medium">{x.name[L]}{changed && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-[#C6A15B]" />}</span><span className="mt-0.5 block text-[13px] text-black/60 dark:text-white/60">{howMany(s.pos.length)} · {x.when[L]}</span></span>
                      <button type="button" onClick={() => setOpen(ed ? null : s.id)} aria-expanded={ed} className={btnGhost}><Icon name="edit" className="h-4 w-4" /> {t(ed ? "close" : "edit")}</button>
                      <button type="button" role="switch" aria-checked={on} aria-label={x.name[L]} onClick={() => patch(s.id, { off: on })} className="ml-auto p-2 sm:ml-0"><Dot on={on} /></button>
                    </div>
                    {ed && (
                      <div className="mt-4 rounded-xl bg-black/[0.03] p-4 dark:bg-white/[0.04]">
                        <p className="mb-4 text-[13px] text-black/60 dark:text-white/60">{t("empty")}</p>
                        <div className="grid gap-5 md:grid-cols-2"><Three label={t("name")} value={p?.name} base={s.name} set={(n) => patch(s.id, { name: n })} /><Three label={t("when")} value={p?.when} base={s.when} area set={(n) => patch(s.id, { when: n })} /></div>
                        {s.pos.map((q, i) => { const e = p?.pos?.[i], put = (y: { name?: Txt; hint?: Txt }) => patch(s.id, { pos: s.pos.map((_, j) => ({ ...p?.pos?.[j], ...(j === i ? y : {}) })) }); return <div key={i} className="mt-5 grid gap-5 border-t border-black/5 pt-4 md:grid-cols-2 dark:border-white/10"><Three label={`${i + 1}. ${t("place")}`} value={e?.name} base={q.name} set={(n) => put({ name: n })} /><Three label={t("hint")} value={e?.hint} base={q.hint} area set={(n) => put({ hint: n })} /></div>; })}
                        {changed && <button type="button" onClick={() => setV((y) => ({ ...y, spreads: { ...y.spreads, [s.id]: p?.off ? { off: true } : {} } }))} className={cn(btnGhost, "mt-5")}>↺ {t("back")}</button>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </Card>

      <Card title={`${t("own")} · ${mine.length}`}>
        <p className="mb-4 max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t("ownLead")}</p>
        <ul>
          {mine.map((s) => {
            const ed = open === s.id, x = ownSpread(s);
            return (
              <li key={s.id} className="border-b border-black/5 py-3 last:border-0 dark:border-white/10">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <SpreadMap pos={x.pos} figure={x.figure} on className={cn(mini, s.off && "opacity-40")} />
                  <span className={cn("min-w-0 flex-1 basis-40", s.off && "opacity-50")}><span className="block text-[15.5px] leading-tight font-medium">{x.name[L] || t("add")}</span><span className="mt-0.5 block text-[13px] text-black/60 dark:text-white/60">{howMany(s.pos.length)} · {G[s.group][L]}</span></span>
                  <button type="button" onClick={() => setOpen(ed ? null : s.id)} aria-expanded={ed} className={btnGhost}><Icon name="edit" className="h-4 w-4" /> {t(ed ? "close" : "edit")}</button>
                  <button type="button" role="switch" aria-checked={!s.off} aria-label={x.name[L] || t("add")} onClick={() => own(s.id, { off: !s.off })} className="ml-auto p-2 sm:ml-0"><Dot on={!s.off} /></button>
                </div>
                {ed && (
                  <div className="mt-4 rounded-xl bg-black/[0.03] p-4 dark:bg-white/[0.04]">
                    <div className="grid gap-5 md:grid-cols-2"><Three label={t("name")} value={s.name} set={(n) => own(s.id, { name: n })} /><Three label={t("when")} value={s.when} area set={(n) => own(s.id, { when: n })} /></div>
                    <div className="mt-5 flex flex-wrap items-end gap-5">
                      <Field label={t("group")}><select value={s.group} onChange={(e) => own(s.id, { group: e.target.value as SpreadGroup })} className={cn(inputClass, "w-56")}>{GROUPS[room].map((g) => <option key={g} value={g}>{G[g][L]}</option>)}</select></Field>
                      <div role="group" aria-label={t("shape")} className="flex flex-wrap gap-2">{SHAPES.map((k) => <button key={k} type="button" aria-pressed={s.shape === k} onClick={() => own(s.id, k === "free" && s.shape !== "free" ? { shape: k, pos: s.pos.map((q, i) => (q.x !== undefined ? q : { ...q, x: Math.round((ownSpread(s).pos[i]!.x + 1) * 100) / 100, y: Math.round((ownSpread(s).pos[i]!.y + 1) * 100) / 100 })) } : { shape: k })} className={cn("min-h-11 rounded-full border px-4 text-[14px]", s.shape === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{SH[k][L]}</button>)}</div>
                    </div>
                    {s.shape === "free" && <SpreadDraw spread={s} set={(pos) => own(s.id, { pos })} names={SH} L={L} />}
                    {s.pos.map((q, i) => { const put = (y: Partial<{ name: Txt; hint: Txt }>) => own(s.id, { pos: s.pos.map((z, j) => (j === i ? { ...z, ...y } : z)) }); return <div key={i} className="mt-5 grid gap-5 border-t border-black/5 pt-4 md:grid-cols-2 dark:border-white/10"><Three label={`${i + 1}. ${t("place")}`} value={q.name} set={(n) => put({ name: n })} /><div><Three label={t("hint")} value={q.hint} area set={(n) => put({ hint: n })} />{s.pos.length > 1 && <button type="button" onClick={() => own(s.id, { pos: s.pos.filter((_, j) => j !== i) })} className={cn(btnDanger, "mt-2")}>{t("delPos")}</button>}</div></div>; })}
                    <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={s.pos.length >= 12} onClick={() => own(s.id, { pos: [...s.pos, { name: {}, hint: {}, ...(s.shape === "free" ? { x: 7, y: 3.6 } : {}) }] })} className={btnGhost}><Icon name="plus" className="h-4 w-4" /> {t("addPos")}</button><button type="button" onClick={() => setV((y) => ({ ...y, own: y.own.filter((z) => z.id !== s.id) }))} className={btnDanger}>{t("del")}</button></div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={add} disabled={v.own.length >= 40} className={cn(btnGhost, "mt-4")}><Icon name="plus" className="h-4 w-4" /> {t("add")}</button>
      </Card>

      <Card title={CAL[L]}><SpreadCalendar v={v} set={(plan) => setV((x) => ({ ...x, plan }))} room={room} L={L} /></Card>

      {dirty && <div className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-xl dark:border-white/15 dark:bg-[#1C1A20]"><span className="px-2 text-[14px]">{t("changed")}</span><span className="flex gap-2"><button type="button" onClick={() => setV(JSON.parse(was) as TarotRooms)} className={btnGhost}>{t("undo")}</button><button type="button" disabled={pending} onClick={save} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {t("save")}</button></span></div>}
    </div>
  );
}
