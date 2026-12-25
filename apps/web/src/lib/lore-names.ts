import { SIGNS } from "@hov/astro/zodiac";
import type { Lang } from "./tarot";

/** Names of the sheets and fields of the readings, for Admin (editors of the texts and the library). */
type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
export const F: Record<string, L3> = {
  kw: l("Słowa klucze", "Key words", "Parole chiave"), is: l("Kim jest", "Who it is", "Chi è"), light: l("Światło", "Light", "Luce"), shadow: l("Cień", "Shadow", "Ombra"), love: l("Miłość", "Love", "Amore"), work: l("Praca", "Work", "Lavoro"), money: l("Pieniądze", "Money", "Soldi"), rest: l("Odpoczynek", "Rest", "Riposo"),
  gift: l("Dar", "Gift", "Dono"), soul: l("Serce (liczba duszy)", "Heart (soul number)", "Cuore (numero dell'anima)"), mask: l("Z zewnątrz (liczba osobowości)", "From outside (personality number)", "Da fuori (numero della personalità)"), make: l("Co umiesz (liczba ekspresji)", "What you can do (expression number)", "Che cosa sai fare (numero di espressione)"), year: l("Rok osobisty", "Personal year", "Anno personale"), step: l("Mały krok", "A small step", "Un piccolo passo"),
  cut: l("Couture: krój", "Couture: cut", "Couture: taglio"), fabric: l("Couture: tkaniny", "Couture: fabrics", "Couture: tessuti"), colour: l("Couture: kolory", "Couture: colours", "Couture: colori"), detail: l("Couture: szczegół", "Couture: detail", "Couture: dettaglio"), scent: l("Couture: zapach", "Couture: scent", "Couture: profumo"), letgo: l("Couture: do oddania", "Couture: to let go", "Couture: da lasciare andare"), look: l("Couture: styl roku", "Couture: style of the year", "Couture: stile dell'anno"),
  lesson: l("Lekcja (ogon karmiczny)", "Lesson (karmic tail)", "Lezione (coda karmica)"), family: l("Ród", "Family", "Famiglia"), purpose: l("Cel", "Purpose", "Scopo"),
};
export const cap = (x: string) => x[0]!.toUpperCase() + x.slice(1);
export const SK: Record<string, L3> = { scent: l("Zapach", "Scent", "Profumo"), jewels: l("Biżuteria i metale", "Jewels and metals", "Gioielli e metalli"), weather: l("Pogoda i niebo", "Weather and sky", "Meteo e cielo"), forbidden: l("Zakazany kolor", "Forbidden colour", "Colore proibito"), fifty: l("Po pięćdziesiątce", "After fifty", "Dopo i cinquanta"), wedding: l("Ślub", "Wedding", "Matrimonio"), beauty: l("Makijaż i włosy", "Make-up and hair", "Trucco e capelli") };
export const SF: Record<string, L3> = {
  notes: l("Nuty (Głowa: … Serce: … Baza: …)", "Notes (Top: … Heart: … Base: …)", "Note (Testa: … Cuore: … Fondo: …)"), how: l("Jak nosić", "How to wear it", "Come portarlo"), evening: l("Wieczór", "Evening", "Sera"), season: l("Pora roku", "Season", "Stagione"), avoid: l("Czego unikać", "What to avoid", "Che cosa evitare"), choose: l("Jak wybrać", "How to choose", "Come sceglierlo"),
  metal: l("Metal i kamienie", "Metal and stones", "Metallo e pietre"), where: l("Gdzie nosić", "Where to wear them", "Dove portarli"), market: l("Na targu staroci", "At the flea market", "Al mercatino"), mix: l("Jak łączyć", "How to mix", "Come mescolare"), leave: l("Co zostawić w domu", "What to leave at home", "Che cosa lasciare a casa"),
  colour: l("Kolor", "Colour", "Colore"), allowed: l("Kiedy wolno", "When it is allowed", "Quando si può"), love: l("Jeśli go kochasz", "If you love it", "Se lo ami"), instead: l("Zamiast niego", "Instead", "Al suo posto"),
  stays: l("Co zostaje", "What stays", "Che cosa resta"), change: l("Co się zmienia", "What changes", "Che cosa cambia"), worth: l("Na co warto wydać", "Worth the money", "Per che cosa vale la spesa"), letgo: l("Co oddać", "What to let go", "Che cosa lasciare"),
  dress: l("Suknia albo garnitur", "Dress or suit", "Abito o completo"), white: l("Biel", "White", "Bianco"), head: l("Głowa i detal", "Head and detail", "Testa e dettaglio"), guest: l("Jako gość", "As a guest", "Da invitati"), after: l("Dzień po", "The day after", "Il giorno dopo"),
  day: l("Dzień", "Day", "Giorno"), hair: l("Włosy", "Hair", "Capelli"), drop: l("Co odpuścić", "What to drop", "Che cosa lasciar perdere"),
  hot: l("Upał", "Hot", "Caldo"), mild: l("Łagodnie", "Mild", "Mite"), rain: l("Deszcz", "Rain", "Pioggia"), wind: l("Wiatr", "Wind", "Vento"), cold: l("Zimno", "Cold", "Freddo"), snow: l("Śnieg", "Snow", "Neve"),
};
export const SECRETS: Record<string, string[]> = Object.fromEntries(Object.keys(SK).map((k) => [k, (k === "weather" ? ["fire", "earth", "air", "water", "moon"] : [...SIGNS]).map((x) => `${k}-${x}`)]));
export const P: Record<string, L3> = { sun: l("Słońce", "Sun", "Sole"), moon: l("Księżyc", "Moon", "Luna"), mercury: l("Merkury", "Mercury", "Mercurio"), venus: l("Wenus", "Venus", "Venere"), mars: l("Mars", "Mars", "Marte"), jupiter: l("Jowisz", "Jupiter", "Giove"), saturn: l("Saturn", "Saturn", "Saturno"), uranus: l("Uran", "Uranus", "Urano"), neptune: l("Neptun", "Neptune", "Nettuno"), pluto: l("Pluton", "Pluto", "Plutone") };
export const G: Record<string, L3> = { house: l("w domach", "in the houses", "nelle case"), sign: l("w znakach", "in the signs", "nei segni"), age: l("Pokolenie", "Generation", "Generazione"), retro: l("Planety wsteczne przy urodzeniu", "Planets retrograde at birth", "Pianeti retrogradi alla nascita"), balance: l("Równowaga żywiołów", "Balance of the elements", "Equilibrio degli elementi"), stars: l("Gwiazdy stałe", "Fixed stars", "Stelle fisse"),
  "three-moon": l("Trzy głosy: Księżyc", "Three voices: the Moon", "Tre voci: la Luna"), "three-link": l("Trzy głosy: ile znaków od Księżyca", "Three voices: how many signs from the Moon", "Tre voci: a quanti segni dalla Luna"), "three-mix": l("Trzy głosy: żywioły", "Three voices: elements", "Tre voci: gli elementi"), "three-odd": l("Trzy głosy: kto gra inaczej", "Three voices: who plays differently", "Tre voci: chi suona diverso"), "three-mode": l("Trzy głosy: rytm", "Three voices: rhythm", "Tre voci: il ritmo"), "three-wear": l("Trzy głosy: ubranie (żywioł Księżyca, żywioł Ascendentu)", "Three voices: clothes (element of the Moon, element of the Ascendant)", "Tre voci: vestiti (elemento della Luna, elemento dell'Ascendente)"), hour: l("Godziny planet", "Hours of the planets", "Ore dei pianeti") };
export const W: Record<string, L3> = { fire: l("Ogień", "Fire", "Fuoco"), earth: l("Ziemia", "Earth", "Terra"), air: l("Powietrze", "Air", "Aria"), water: l("Woda", "Water", "Acqua"), much: l("dużo", "a lot", "tanto"), none: l("brak", "none", "assente"), cardinal: l("Znaki kardynalne", "Cardinal signs", "Segni cardinali"), fixed: l("Znaki stałe", "Fixed signs", "Segni fissi"), mutable: l("Znaki zmienne", "Mutable signs", "Segni mobili"), life: l("klasycznie", "classic", "classica"), style: l("Couture", "Couture", "Couture"), asc: l("Ascendent", "Ascendant", "Ascendente"), night: l("co uspokaja", "what calms", "che cosa calma"), hidden: l("pod spodem", "underneath", "che cosa sta sotto"), all: l("trzy razy", "three times", "tre volte"), mixed: l("Każdy inny", "All different", "Tutti diversi"), good: l("do czego", "good for", "a che cosa serve"), leave: l("co zostawić", "leave for later", "che cosa lasciare") };
export const SKY = [...["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"].map((p) => `house-${p}`), "sign-jupiter", "sign-saturn", "sign-sun", "sign-mercury", "age-uranus", "age-neptune", "age-pluto", "retro", "balance", "stars", "three-moon", "three-link", "three-mix", "three-odd", "three-mode", "three-wear", "hour"];
export const MOON_DAY = l("Księżyc dnia", "The Moon of the day", "La Luna del giorno"), HOUSE = l("Dom", "House", "Casa");
export type LoreKind = "numlore" | "arclore" | "skylore" | "stylelore";
/** Name of a sheet of the birth chart or of the secrets of Venus. */
export function loreTitle(kind: LoreKind, x: string, L: Lang, signs: Record<string, string>): string {
  const [a, b = ""] = x.split("-");
  if (G[x]) return G[x]![L];
  if (kind === "stylelore") return b === "moon" ? MOON_DAY[L] : signs[b] ?? W[b]?.[L] ?? b;
  return b ? (a === "age" ? `${G.age![L]}: ${P[b]![L]}` : `${P[b]![L]} ${G[a!]![L]}`) : G[a!]![L];
}
/** Name of a field inside a sheet. */
export function loreField(kind: LoreKind, k: string, L: Lang, signs: Record<string, string>): string {
  if (kind === "stylelore" && SF[k]) return SF[k]![L];
  if (kind === "numlore" || kind === "arclore") return (F[k] ?? { [L]: k } as L3)[L];
  return /^\d+$/.test(k) ? `${HOUSE[L]} ${k}` : k.split(".").map((x) => signs[x] ?? P[x.toLowerCase()]?.[L] ?? W[x]?.[L] ?? cap(x)).join(", ");
}
