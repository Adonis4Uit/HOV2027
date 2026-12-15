import type { Lang } from "./tarot";

type T = Record<Lang, string>;
export type NumberMeaning = { title: T; essence: T; style: T };

/** Pythagorean numbers read for the wardrobe. 6 is Venus's own number. */
export const NUMBERS: Record<number, NumberMeaning> = {
  1: {
    title: { en: "The Pioneer", pl: "Pionierka", it: "La Pioniera" },
    essence: { en: "Will, beginnings, a life led from the front.", pl: "Wola, początki, życie prowadzone z przodu.", it: "Volontà, inizi, una vita guidata in prima fila." },
    style: { en: "Signature pieces and strong lines; one colour worn with conviction.", pl: "Rzeczy-podpisy i mocne linie; jeden kolor noszony z przekonaniem.", it: "Capi firma e linee forti; un colore indossato con convinzione." },
  },
  2: {
    title: { en: "The Diplomat", pl: "Dyplomatka", it: "La Diplomatica" },
    essence: { en: "Sensitivity, partnership, the art of listening.", pl: "Wrażliwość, partnerstwo, sztuka słuchania.", it: "Sensibilità, relazione, l'arte di ascoltare." },
    style: { en: "Soft textures, tonal pairings, pieces that work in twos.", pl: "Miękkie faktury, tonalne zestawienia, rzeczy działające w parach.", it: "Texture morbide, abbinamenti tono su tono, capi che vivono in coppia." },
  },
  3: {
    title: { en: "The Muse", pl: "Muza", it: "La Musa" },
    essence: { en: "Expression, charm, joy shared out loud.", pl: "Ekspresja, urok, radość dzielona na głos.", it: "Espressione, fascino, gioia condivisa ad alta voce." },
    style: { en: "Prints, colour and playful accessories; the outfit that starts a conversation.", pl: "Wzory, kolor i zabawne dodatki; strój, który zaczyna rozmowę.", it: "Stampe, colore e accessori giocosi; l'outfit che fa iniziare una conversazione." },
  },
  4: {
    title: { en: "The Architect", pl: "Architektka", it: "L'Architetta" },
    essence: { en: "Order, patience, things built to last.", pl: "Porządek, cierpliwość, rzeczy zbudowane na lata.", it: "Ordine, pazienza, cose costruite per durare." },
    style: { en: "A capsule wardrobe of tailoring and heavy fabrics, chosen once and worn for decades.", pl: "Garderoba kapsułowa z krawiectwa i ciężkich tkanin, wybrana raz na dekady.", it: "Un guardaroba capsula di sartoria e tessuti pesanti, scelto una volta e portato per decenni." },
  },
  5: {
    title: { en: "The Traveller", pl: "Podróżniczka", it: "La Viaggiatrice" },
    essence: { en: "Freedom, curiosity, change as a way of life.", pl: "Wolność, ciekawość, zmiana jako styl życia.", it: "Libertà, curiosità, il cambiamento come stile di vita." },
    style: { en: "Mix of eras and places, pieces that pack light and transform.", pl: "Mieszanka epok i miejsc, rzeczy lekkie w walizce i zmienne.", it: "Mix di epoche e luoghi, capi che viaggiano leggeri e si trasformano." },
  },
  6: {
    title: { en: "The Venusian", pl: "Wenusjanka", it: "La Venusiana" },
    essence: { en: "Love, beauty, harmony and care: Venus's own number.", pl: "Miłość, piękno, harmonia i troska: liczba samej Wenus.", it: "Amore, bellezza, armonia e cura: il numero di Venere stessa." },
    style: { en: "Romance done well: rose tones, silk, lace and a perfectly balanced silhouette.", pl: "Romantyzm w dobrym wydaniu: róże, jedwab, koronka i idealnie wyważona sylwetka.", it: "Il romanticismo fatto bene: rosa, seta, pizzo e una silhouette perfettamente bilanciata." },
  },
  7: {
    title: { en: "The Seeker", pl: "Poszukiwaczka", it: "La Cercatrice" },
    essence: { en: "Depth, solitude, the inner life.", pl: "Głębia, samotność, życie wewnętrzne.", it: "Profondità, solitudine, la vita interiore." },
    style: { en: "Quiet, intellectual dressing: archive pieces, dark neutrals, details only you notice.", pl: "Ciche, intelektualne ubranie: rzeczy z archiwum, ciemne neutralne, detale widoczne tylko dla ciebie.", it: "Un vestire silenzioso e intellettuale: capi d'archivio, neutri scuri, dettagli che noti solo tu." },
  },
  8: {
    title: { en: "The Sovereign", pl: "Władczyni", it: "La Sovrana" },
    essence: { en: "Power, ambition, mastery of the material world.", pl: "Władza, ambicja, panowanie nad światem materii.", it: "Potere, ambizione, padronanza del mondo materiale." },
    style: { en: "Investment pieces: leather, cashmere, gold. Quality you can read from across the room.", pl: "Rzeczy-inwestycje: skóra, kaszmir, złoto. Jakość widoczna z drugiego końca sali.", it: "Capi investimento: pelle, cashmere, oro. Una qualità che si legge dall'altra parte della sala." },
  },
  9: {
    title: { en: "The Romantic Sage", pl: "Romantyczna mędrczyni", it: "La Saggia Romantica" },
    essence: { en: "Compassion, completion, a wide heart.", pl: "Współczucie, spełnienie, szerokie serce.", it: "Compassione, compimento, un cuore grande." },
    style: { en: "Flowing, generous shapes and pieces with a past; vintage feels like home.", pl: "Płynne, hojne formy i rzeczy z przeszłością; vintage to dom.", it: "Forme fluide e generose e capi con un passato; il vintage è casa." },
  },
  11: {
    title: { en: "The Visionary (master number)", pl: "Wizjonerka (liczba mistrzowska)", it: "La Visionaria (numero maestro)" },
    essence: { en: "Intuition raised to a calling; inspiration for others.", pl: "Intuicja podniesiona do rangi powołania; inspiracja dla innych.", it: "Intuizione elevata a vocazione; ispirazione per gli altri." },
    style: { en: "Ethereal and luminous: silver, sheer layers, looks that feel like a message.", pl: "Eteryczna i świetlista: srebro, przejrzyste warstwy, stylizacje jak przesłanie.", it: "Eterea e luminosa: argento, strati trasparenti, look che sembrano un messaggio." },
  },
  22: {
    title: { en: "The Master Builder (master number)", pl: "Mistrzyni budowniczych (liczba mistrzowska)", it: "La Grande Costruttrice (numero maestro)" },
    essence: { en: "Vision made real at scale.", pl: "Wizja urzeczywistniona na wielką skalę.", it: "Una visione resa reale in grande." },
    style: { en: "Architecture you can wear: monumental coats, exact proportions, heirloom quality.", pl: "Architektura do noszenia: monumentalne płaszcze, dokładne proporcje, jakość na pokolenia.", it: "Architettura da indossare: cappotti monumentali, proporzioni esatte, qualità da tramandare." },
  },
  33: {
    title: { en: "The Teacher of Love (master number)", pl: "Nauczycielka miłości (liczba mistrzowska)", it: "La Maestra dell'Amore (numero maestro)" },
    essence: { en: "Venus's number doubled: devotion, beauty in service of others.", pl: "Liczba Wenus podwojona: oddanie, piękno w służbie innym.", it: "Il numero di Venere raddoppiato: dedizione, bellezza al servizio degli altri." },
    style: { en: "Softness with presence: handmade, restored, passed on. Clothes that carry care.", pl: "Miękkość z obecnością: ręcznie robione, odnowione, przekazane. Ubrania niosące troskę.", it: "Morbidezza con presenza: fatto a mano, restaurato, tramandato. Abiti che portano cura." },
  },
};

export const meaning = (n: number) => NUMBERS[n] ?? NUMBERS[((n - 1) % 9) + 1]!;

export type NumberPatch = Partial<Record<keyof NumberMeaning, Partial<T>>>;
export function applyNumberPatches(patches: Record<number, NumberPatch>): Record<number, NumberMeaning> {
  const out: Record<number, NumberMeaning> = {};
  for (const [k, base] of Object.entries(NUMBERS)) {
    const o = patches[Number(k)];
    const m = (b: T, x?: Partial<T>): T => ({ en: x?.en?.trim() || b.en, pl: x?.pl?.trim() || b.pl, it: x?.it?.trim() || b.it });
    out[Number(k)] = o ? { title: m(base.title, o.title), essence: m(base.essence, o.essence), style: m(base.style, o.style) } : base;
  }
  return out;
}
export const meaningIn = (set: Record<number, NumberMeaning>, n: number) => set[n] ?? set[((n - 1) % 9) + 1]!;
