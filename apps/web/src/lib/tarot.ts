import { bothNames } from "./both-names";
import type { StaticImageData } from "next/image";
import c01 from "../../public/media/tarot/01.jpg";
import c02 from "../../public/media/tarot/02.jpg";
import c03 from "../../public/media/tarot/03.jpg";
import c04 from "../../public/media/tarot/04.jpg";
import c05 from "../../public/media/tarot/05.jpg";
import c06 from "../../public/media/tarot/06.jpg";
import c07 from "../../public/media/tarot/07.jpg";
import c08 from "../../public/media/tarot/08.jpg";
import c09 from "../../public/media/tarot/09.jpg";
import c10 from "../../public/media/tarot/10.jpg";
import c11 from "../../public/media/tarot/11.jpg";
import c12 from "../../public/media/tarot/12.jpg";
import c13 from "../../public/media/tarot/13.jpg";
import c14 from "../../public/media/tarot/14.jpg";
import c15 from "../../public/media/tarot/15.jpg";
import c16 from "../../public/media/tarot/16.jpg";
import c17 from "../../public/media/tarot/17.jpg";
import c18 from "../../public/media/tarot/18.jpg";
import c19 from "../../public/media/tarot/19.jpg";
import c20 from "../../public/media/tarot/20.jpg";
import c21 from "../../public/media/tarot/21.jpg";
import c22 from "../../public/media/tarot/22.jpg";

/** The Venus Tarot: 22 Major Arcana redrawn for the house (Higgsfield, Dec 2026). */
export type Lang = "en" | "pl" | "it";
type T = Record<Lang, string>;
export type Arcanum = {
  n: number;
  numeral: string;
  /** The number printed on the card, when the chosen deck prints another one (Strength VIII, Justice XI, the Fool 0). */
  mark?: string;
  image: StaticImageData | string;
  name: T; // classical name
  title: T; // the name on the card of the deck in use
  /** Both names, «The Bloom (The Empress)», when the deck has names of its own; otherwise the only one. This is what the pages write (N97). */
  full: T;
  style: T; // what it means for the wardrobe
  shadow: T; // the trap to avoid
  keywords: Record<Lang, [string, string, string]>;
  palette: [string, string, string];
};

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI", "XXII"];

const raw: Omit<Arcanum, "numeral" | "image" | "full">[] = [
  { n: 1, palette: ["#111014", "#B08D57", "#F3EEE6"],
    name: { en: "The Magician", pl: "Mag", it: "Il Mago" },
    title: { en: "The Atelier", pl: "Atelier", it: "L'Atelier" },
    style: { en: "You make the look, you don't find it: sharp tailoring, one tool-like accessory, everything chosen with intent.", pl: "Tworzysz look, a nie go znajdujesz: ostre krawiectwo, jeden dodatek jak narzędzie, wszystko z intencją.", it: "Il look lo crei, non lo trovi: sartoria netta, un accessorio come uno strumento, tutto scelto con intenzione." },
    shadow: { en: "Styling for the trick, not for yourself.", pl: "Stylizacja dla efektu, nie dla siebie.", it: "Vestirsi per stupire, non per sé." },
    keywords: { en: ["will", "craft", "precision"], pl: ["wola", "warsztat", "precyzja"], it: ["volontà", "mestiere", "precisione"] } },
  { n: 2, palette: ["#EDE6DA", "#9FB4C7", "#1A1C2C"],
    name: { en: "The High Priestess", pl: "Kapłanka", it: "La Papessa" },
    title: { en: "The Silk Veil", pl: "Jedwabny welon", it: "Il Velo di Seta" },
    style: { en: "Quiet luxury that reveals slowly: bias-cut silk, ivory and moon tones, layers that hide as much as they show.", pl: "Cichy luksus, który odsłania się powoli: jedwab cięty po skosie, kość słoniowa i księżycowe tony.", it: "Lusso silenzioso che si rivela piano: seta in sbieco, avorio e toni lunari, strati che nascondono quanto mostrano." },
    shadow: { en: "Disappearing into neutrals.", pl: "Znikanie w neutralnych kolorach.", it: "Sparire nei neutri." },
    keywords: { en: ["intuition", "mystery", "softness"], pl: ["intuicja", "tajemnica", "miękkość"], it: ["intuizione", "mistero", "morbidezza"] } },
  { n: 3, palette: ["#D9A3A0", "#C9B07A", "#5B3A4A"],
    name: { en: "The Empress", pl: "Cesarzowa", it: "L'Imperatrice" },
    title: { en: "The Bloom", pl: "Rozkwit", it: "La Fioritura" },
    style: { en: "Venus at home: florals, dusty rose, generous volumes and fabrics that ask to be touched.", pl: "Wenus u siebie: kwiaty, pudrowy róż, hojne objętości i tkaniny, które chce się dotykać.", it: "Venere a casa sua: fiori, rosa antico, volumi generosi e tessuti che chiedono di essere toccati." },
    shadow: { en: "Comfort that turns into hiding.", pl: "Wygoda, która staje się ukryciem.", it: "Il comfort che diventa nascondersi." },
    keywords: { en: ["abundance", "beauty", "sensuality"], pl: ["obfitość", "piękno", "zmysłowość"], it: ["abbondanza", "bellezza", "sensualità"] } },
  { n: 4, palette: ["#8E1B22", "#2A2626", "#C6A15B"],
    name: { en: "The Emperor", pl: "Cesarz", it: "L'Imperatore" },
    title: { en: "The Shoulder", pl: "Ramię", it: "La Spalla" },
    style: { en: "Structure is your power: strong shoulders, a red that commands, a coat that closes like a decision.", pl: "Struktura to twoja siła: mocne ramiona, czerwień, która rządzi, płaszcz zapinany jak decyzja.", it: "La struttura è il tuo potere: spalle forti, un rosso che comanda, un cappotto che si chiude come una decisione." },
    shadow: { en: "Armour you can't take off.", pl: "Zbroja, której nie da się zdjąć.", it: "Un'armatura che non si toglie." },
    keywords: { en: ["authority", "structure", "stability"], pl: ["autorytet", "struktura", "stabilność"], it: ["autorità", "struttura", "stabilità"] } },
  { n: 5, palette: ["#B08D57", "#3B2A3F", "#E9E1D3"],
    name: { en: "The Hierophant", pl: "Kapłan", it: "Il Papa" },
    title: { en: "The Archive", pl: "Archiwum", it: "L'Archivio" },
    style: { en: "You love the codes of a house: heritage brocade, classic cuts, a wardrobe that could be taught.", pl: "Kochasz kody domu mody: dziedziczny brokat, klasyczne kroje, garderoba, której można uczyć.", it: "Ami i codici di una maison: broccato, tagli classici, un guardaroba che si potrebbe insegnare." },
    shadow: { en: "Rules worn instead of you.", pl: "Zasady noszone zamiast ciebie.", it: "Regole indossate al posto tuo." },
    keywords: { en: ["tradition", "knowledge", "codes"], pl: ["tradycja", "wiedza", "kody"], it: ["tradizione", "sapere", "codici"] } },
  { n: 6, palette: ["#F3EEE6", "#D8C29A", "#7B4B5A"],
    name: { en: "The Lovers", pl: "Kochankowie", it: "Gli Amanti" },
    title: { en: "The Pair", pl: "Para", it: "La Coppia" },
    style: { en: "Pieces in dialogue: masculine and feminine together, a white suit with a champagne slip, choices made from the heart.", pl: "Rzeczy w dialogu: męskie i kobiece razem, biały garnitur z szampańską halką, wybory z serca.", it: "Capi in dialogo: maschile e femminile insieme, un completo bianco con una sottoveste champagne, scelte fatte col cuore." },
    shadow: { en: "Dressing for someone else's eyes.", pl: "Ubieranie się dla cudzych oczu.", it: "Vestirsi per gli occhi di un altro." },
    keywords: { en: ["choice", "harmony", "attraction"], pl: ["wybór", "harmonia", "przyciąganie"], it: ["scelta", "armonia", "attrazione"] } },
  { n: 7, palette: ["#C8CCD2", "#16161A", "#B08D57"],
    name: { en: "The Chariot", pl: "Rydwan", it: "Il Carro" },
    title: { en: "The Runway", pl: "Wybieg", it: "La Passerella" },
    style: { en: "Clothes that move forward: metallics, long coats in motion, shoes made for distance.", pl: "Ubrania, które idą naprzód: metaliki, długie płaszcze w ruchu, buty na długie dystanse.", it: "Abiti che vanno avanti: metallizzati, cappotti lunghi in movimento, scarpe fatte per la distanza." },
    shadow: { en: "Speed over meaning.", pl: "Tempo zamiast sensu.", it: "La velocità al posto del senso." },
    keywords: { en: ["momentum", "victory", "direction"], pl: ["rozpęd", "zwycięstwo", "kierunek"], it: ["slancio", "vittoria", "direzione"] } },
  { n: 8, palette: ["#4A4A50", "#E8E3DA", "#B08D57"],
    name: { en: "Justice", pl: "Sprawiedliwość", it: "La Giustizia" },
    title: { en: "The Fit", pl: "Dopasowanie", it: "La Vestibilità" },
    style: { en: "Everything at the right measure: perfect tailoring, balanced proportions, alterations as a ritual.", pl: "Wszystko w odpowiedniej mierze: idealne krawiectwo, wyważone proporcje, poprawki jako rytuał.", it: "Tutto alla giusta misura: sartoria perfetta, proporzioni bilanciate, le modifiche come rituale." },
    shadow: { en: "Perfection that forbids pleasure.", pl: "Perfekcja, która zabrania przyjemności.", it: "Una perfezione che vieta il piacere." },
    keywords: { en: ["balance", "truth", "measure"], pl: ["równowaga", "prawda", "miara"], it: ["equilibrio", "verità", "misura"] } },
  { n: 9, palette: ["#B98A55", "#2B2533", "#EFE8DC"],
    name: { en: "The Hermit", pl: "Pustelnik", it: "L'Eremita" },
    title: { en: "The Collector", pl: "Kolekcjonerka", it: "La Collezionista" },
    style: { en: "Few pieces, searched for a long time: camel cashmere, archive finds, a wardrobe built in silence.", pl: "Niewiele rzeczy, długo szukanych: wielbłądzi kaszmir, perełki z archiwum, garderoba budowana w ciszy.", it: "Pochi capi, cercati a lungo: cashmere cammello, scoperte d'archivio, un guardaroba costruito nel silenzio." },
    shadow: { en: "Searching forever, wearing never.", pl: "Wieczne szukanie, nigdy noszenie.", it: "Cercare sempre, non indossare mai." },
    keywords: { en: ["depth", "solitude", "wisdom"], pl: ["głębia", "samotność", "mądrość"], it: ["profondità", "solitudine", "saggezza"] } },
  { n: 10, palette: ["#C6A15B", "#5B3A6B", "#F2ECE2"],
    name: { en: "The Wheel of Fortune", pl: "Koło Fortuny", it: "La Ruota della Fortuna" },
    title: { en: "The Cycle", pl: "Cykl", it: "Il Ciclo" },
    style: { en: "You move through decades: a seventies flare today, a nineties slip tomorrow. Vintage is your natural element.", pl: "Przechodzisz przez dekady: dziś dzwony z lat 70., jutro halka z lat 90. Vintage to twój żywioł.", it: "Attraversi i decenni: oggi un pantalone a zampa anni Settanta, domani una sottoveste anni Novanta. Il vintage è il tuo elemento." },
    shadow: { en: "Chasing every trend that turns.", pl: "Gonienie każdego trendu.", it: "Inseguire ogni tendenza che gira." },
    keywords: { en: ["change", "luck", "timing"], pl: ["zmiana", "szczęście", "wyczucie czasu"], it: ["cambiamento", "fortuna", "tempismo"] } },
  { n: 11, palette: ["#24402F", "#C6A15B", "#F1E9DB"],
    name: { en: "Strength", pl: "Moc", it: "La Forza" },
    title: { en: "The Velvet", pl: "Aksamit", it: "Il Velluto" },
    style: { en: "Power with a soft hand: velvet, deep green and gold, a gown that tames the room without raising its voice.", pl: "Siła w miękkiej dłoni: aksamit, głęboka zieleń i złoto, suknia, która ujarzmia salę bez podnoszenia głosu.", it: "Potere con mano morbida: velluto, verde profondo e oro, un abito che doma la sala senza alzare la voce." },
    shadow: { en: "Holding in what wants to roar.", pl: "Tłumienie tego, co chce ryczeć.", it: "Trattenere ciò che vuole ruggire." },
    keywords: { en: ["courage", "grace", "control"], pl: ["odwaga", "wdzięk", "panowanie"], it: ["coraggio", "grazia", "controllo"] } },
  { n: 12, palette: ["#A9C1D9", "#3C2D4F", "#C6A15B"],
    name: { en: "The Hanged Man", pl: "Wisielec", it: "L'Appeso" },
    title: { en: "The Pause", pl: "Pauza", it: "La Pausa" },
    style: { en: "See your wardrobe upside down: restyle what you own, wear it backwards, find the new in the old.", pl: "Zobacz garderobę do góry nogami: przestylizuj to, co masz, załóż odwrotnie, znajdź nowe w starym.", it: "Guarda il guardaroba a testa in giù: ristilizza ciò che hai, indossalo al contrario, trova il nuovo nel vecchio." },
    shadow: { en: "Waiting for the perfect piece.", pl: "Czekanie na idealną rzecz.", it: "Aspettare il capo perfetto." },
    keywords: { en: ["perspective", "surrender", "rewear"], pl: ["perspektywa", "poddanie", "ponowne noszenie"], it: ["prospettiva", "abbandono", "riuso"] } },
  { n: 13, palette: ["#111014", "#E9E4DC", "#6E5A70"],
    name: { en: "Death", pl: "Śmierć", it: "La Morte" },
    title: { en: "The Reinvention", pl: "Odrodzenie", it: "La Reinvenzione" },
    style: { en: "Let a version of you go: black lace, a radical edit, the courage to give away what no longer fits who you are.", pl: "Pozwól odejść jednej wersji siebie: czarna koronka, radykalna selekcja, odwaga oddania tego, co już nie pasuje.", it: "Lascia andare una versione di te: pizzo nero, una selezione radicale, il coraggio di regalare ciò che non ti somiglia più." },
    shadow: { en: "Mourning clothes you never wore.", pl: "Żałoba po ubraniach, których nie nosiłaś.", it: "Piangere abiti mai indossati." },
    keywords: { en: ["ending", "renewal", "edit"], pl: ["koniec", "odnowa", "selekcja"], it: ["fine", "rinnovamento", "selezione"] } },
  { n: 14, palette: ["#C9B6D9", "#E8DFC9", "#6D8FA8"],
    name: { en: "Temperance", pl: "Umiarkowanie", it: "La Temperanza" },
    title: { en: "The Blend", pl: "Mieszanka", it: "La Fusione" },
    style: { en: "The art of mixing: pastel chiffon with denim, vintage with new, colours poured slowly into each other.", pl: "Sztuka mieszania: pastelowy szyfon z denimem, vintage z nowym, kolory przelewane powoli.", it: "L'arte di mescolare: chiffon pastello con denim, vintage con nuovo, colori versati piano l'uno nell'altro." },
    shadow: { en: "So balanced it says nothing.", pl: "Tak wyważone, że nic nie mówi.", it: "Così equilibrato da non dire nulla." },
    keywords: { en: ["harmony", "mixing", "patience"], pl: ["harmonia", "łączenie", "cierpliwość"], it: ["armonia", "mescolanza", "pazienza"] } },
  { n: 15, palette: ["#0E0D10", "#8E1B22", "#C6A15B"],
    name: { en: "The Devil", pl: "Diabeł", it: "Il Diavolo" },
    title: { en: "The Desire", pl: "Pożądanie", it: "Il Desiderio" },
    style: { en: "Magnetism on purpose: black leather, red silk, gold chains. You know exactly the effect you have.", pl: "Magnetyzm z premedytacją: czarna skóra, czerwony jedwab, złote łańcuchy. Wiesz dokładnie, jak działasz.", it: "Magnetismo voluto: pelle nera, seta rossa, catene d'oro. Sai esattamente che effetto fai." },
    shadow: { en: "Buying the craving, not the piece.", pl: "Kupowanie pragnienia, nie rzeczy.", it: "Comprare la voglia, non il capo." },
    keywords: { en: ["magnetism", "desire", "power"], pl: ["magnetyzm", "pożądanie", "władza"], it: ["magnetismo", "desiderio", "potere"] } },
  { n: 16, palette: ["#3B2A3F", "#E9E1D3", "#C6A15B"],
    name: { en: "The Tower", pl: "Wieża", it: "La Torre" },
    title: { en: "The Deconstruction", pl: "Dekonstrukcja", it: "La Decostruzione" },
    style: { en: "Break the rules on purpose: raw hems, inside-out seams, a silhouette that collapses and rebuilds.", pl: "Łam zasady celowo: surowe brzegi, szwy na wierzchu, sylwetka, która się rozpada i odbudowuje.", it: "Rompi le regole apposta: orli grezzi, cuciture a vista, una silhouette che crolla e si ricostruisce." },
    shadow: { en: "Destroying without building.", pl: "Burzenie bez budowania.", it: "Distruggere senza costruire." },
    keywords: { en: ["shock", "liberation", "avant-garde"], pl: ["wstrząs", "wyzwolenie", "awangarda"], it: ["scossa", "liberazione", "avanguardia"] } },
  { n: 17, palette: ["#D9DEE6", "#2A3A5C", "#C6A15B"],
    name: { en: "The Star", pl: "Gwiazda", it: "La Stella" },
    title: { en: "The Shimmer", pl: "Połysk", it: "Lo Scintillio" },
    style: { en: "Light on the skin: sequins, silver, sheer layers. You dress like hope looks.", pl: "Światło na skórze: cekiny, srebro, przejrzyste warstwy. Ubierasz się tak, jak wygląda nadzieja.", it: "Luce sulla pelle: paillettes, argento, strati trasparenti. Ti vesti come appare la speranza." },
    shadow: { en: "Saving the best for a day that never comes.", pl: "Odkładanie najlepszego na dzień, który nie nadchodzi.", it: "Tenere il meglio per un giorno che non arriva." },
    keywords: { en: ["hope", "radiance", "inspiration"], pl: ["nadzieja", "blask", "inspiracja"], it: ["speranza", "luce", "ispirazione"] } },
  { n: 18, palette: ["#1E2440", "#8F9BB8", "#C6A15B"],
    name: { en: "The Moon", pl: "Księżyc", it: "La Luna" },
    title: { en: "The Mystery", pl: "Tajemnica", it: "Il Mistero" },
    style: { en: "Night dressing: iridescent satin, midnight blue, pieces that change with the light and with your mood.", pl: "Nocne stylizacje: opalizująca satyna, granat nocy, rzeczy zmieniające się ze światłem i nastrojem.", it: "Vestirsi di notte: raso iridescente, blu mezzanotte, capi che cambiano con la luce e con l'umore." },
    shadow: { en: "Buying from fear of missing out.", pl: "Kupowanie ze strachu, że coś przepadnie.", it: "Comprare per paura di perdere qualcosa." },
    keywords: { en: ["dreams", "intuition", "illusion"], pl: ["sny", "intuicja", "iluzja"], it: ["sogni", "intuizione", "illusione"] } },
  { n: 19, palette: ["#D4A93C", "#F4EBD6", "#7A4E2D"],
    name: { en: "The Sun", pl: "Słońce", it: "Il Sole" },
    title: { en: "The Radiance", pl: "Promienność", it: "Lo Splendore" },
    style: { en: "Gold, warmth and joy: lamé in daylight, yellow you are not afraid of, a smile as the main accessory.", pl: "Złoto, ciepło i radość: lama w dzień, żółty bez strachu, uśmiech jako główny dodatek.", it: "Oro, calore e gioia: lamé alla luce del giorno, un giallo che non ti fa paura, il sorriso come accessorio principale." },
    shadow: { en: "Shining only when watched.", pl: "Błyszczenie tylko pod obserwacją.", it: "Brillare solo se guardata." },
    keywords: { en: ["joy", "confidence", "warmth"], pl: ["radość", "pewność", "ciepło"], it: ["gioia", "fiducia", "calore"] } },
  { n: 20, palette: ["#E8DFC9", "#5B3A4A", "#C6A15B"],
    name: { en: "Judgement", pl: "Sąd", it: "Il Giudizio" },
    title: { en: "The Revival", pl: "Wskrzeszenie", it: "La Rinascita" },
    style: { en: "You bring pieces back to life: archive revivals, a grandmother's coat restored, the vintage calling you by name.", pl: "Przywracasz rzeczy do życia: wskrzeszenia z archiwum, odnowiony płaszcz babci, vintage, które woła cię po imieniu.", it: "Riporti in vita i capi: revival d'archivio, il cappotto della nonna restaurato, il vintage che ti chiama per nome." },
    shadow: { en: "Living in the past instead of wearing it.", pl: "Życie przeszłością zamiast jej noszenia.", it: "Vivere nel passato invece di indossarlo." },
    keywords: { en: ["awakening", "calling", "revival"], pl: ["przebudzenie", "powołanie", "wskrzeszenie"], it: ["risveglio", "vocazione", "rinascita"] } },
  { n: 21, palette: ["#5B3A6B", "#C6A15B", "#2F5E4E"],
    name: { en: "The World", pl: "Świat", it: "Il Mondo" },
    title: { en: "The Wardrobe", pl: "Garderoba", it: "Il Guardaroba" },
    style: { en: "A complete wardrobe that travels: pieces from many countries, draped silk, everything working with everything.", pl: "Kompletna garderoba, która podróżuje: rzeczy z wielu krajów, drapowany jedwab, wszystko pasuje do wszystkiego.", it: "Un guardaroba completo che viaggia: capi da molti paesi, seta drappeggiata, tutto che sta bene con tutto." },
    shadow: { en: "Owning everything, loving nothing.", pl: "Mieć wszystko, nie kochać niczego.", it: "Possedere tutto, non amare niente." },
    keywords: { en: ["completion", "wholeness", "travel"], pl: ["spełnienie", "całość", "podróż"], it: ["compimento", "pienezza", "viaggio"] } },
  { n: 22, palette: ["#C2543C", "#E8C870", "#4F7BA0"],
    name: { en: "The Fool", pl: "Głupiec", it: "Il Matto" },
    title: { en: "The Wanderer", pl: "Wędrowniczka", it: "La Viandante" },
    style: { en: "Freedom first: patchwork, clashing prints, a suitcase of finds. You dress like the journey has already started.", pl: "Najpierw wolność: patchwork, gryzące się wzory, walizka znalezisk. Ubierasz się, jakby podróż już się zaczęła.", it: "Prima la libertà: patchwork, stampe che litigano, una valigia di scoperte. Ti vesti come se il viaggio fosse già cominciato." },
    shadow: { en: "Starting a new style every week.", pl: "Nowy styl co tydzień.", it: "Un nuovo stile ogni settimana." },
    keywords: { en: ["freedom", "play", "beginnings"], pl: ["wolność", "zabawa", "początki"], it: ["libertà", "gioco", "inizi"] } },
];

const IMAGES = [c01, c02, c03, c04, c05, c06, c07, c08, c09, c10, c11, c12, c13, c14, c15, c16, c17, c18, c19, c20, c21, c22];

export const ARCANA: Arcanum[] = raw.map((a) => ({ ...a, full: bothNames(a.title, a.name), numeral: ROMAN[a.n]!, image: IMAGES[a.n - 1]! }));
export const arcanum = (n: number) => ARCANA[((n - 1) % 22 + 22) % 22]!;
export const pickLang = (locale: string): Lang => (locale === "pl" || locale === "it" ? locale : "en");

/** Merges the dashboard's edits (site_content "tarot.N") over the built-in deck. */
export type ArcanumPatch = Partial<{ image: string; name: Partial<T>; title: Partial<T>; style: Partial<T>; shadow: Partial<T>; keywords: Partial<Record<Lang, string[]>> }>;
const mergeT = (base: T, o?: Partial<T>): T => ({ en: o?.en?.trim() || base.en, pl: o?.pl?.trim() || base.pl, it: o?.it?.trim() || base.it });
export function applyArcanaPatches(patches: Record<number, ArcanumPatch>): Arcanum[] {
  return ARCANA.map((a) => {
    const o = patches[a.n];
    if (!o) return a;
    const kw = (l: Lang) => {
      const k = (o.keywords?.[l] ?? []).map((x) => x.trim()).filter(Boolean);
      return (k.length ? [k[0] ?? "", k[1] ?? "", k[2] ?? ""] : a.keywords[l]) as [string, string, string];
    };
    const name = mergeT(a.name, o.name), title = mergeT(a.title, o.title);
    return {
      ...a,
      image: o.image || a.image,
      name, title, full: bothNames(title, name),
      style: mergeT(a.style, o.style),
      shadow: mergeT(a.shadow, o.shadow),
      keywords: { en: kw("en"), pl: kw("pl"), it: kw("it") },
    };
  });
}
export const arcanumIn = (deck: Arcanum[], n: number) => deck[((n - 1) % 22 + 22) % 22]!;
export const placeholderFor = (src: StaticImageData | string) => (typeof src === "string" ? "empty" : "blur");

/** The picture of an arcanum of the house deck, for small doors and links. */
export const arcanumFace = (n: number) => { const i = ARCANA[n - 1]!.image as string | { src: string }; return typeof i === "string" ? i : i.src; };
