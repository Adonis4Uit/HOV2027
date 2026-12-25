"use client";
import { SIGNS } from "@hov/astro/zodiac";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { loreTexts, saveContent } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { ARCANA, type Lang } from "@/lib/tarot";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, textareaClass } from "./ui";

/** Admin › Numerology and Matrix › Texts of the readings (N67): the brain, number by number and arcanum by arcanum (site_content `numlore.<n>`, `arclore.<n>`). */
type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it }), LANGS: Lang[] = ["pl", "en", "it"];
const F: Record<string, L3> = {
  kw: l("Słowa klucze", "Key words", "Parole chiave"), is: l("Kim jest", "Who it is", "Chi è"), light: l("Światło", "Light", "Luce"), shadow: l("Cień", "Shadow", "Ombra"), love: l("Miłość", "Love", "Amore"), work: l("Praca", "Work", "Lavoro"), money: l("Pieniądze", "Money", "Soldi"), rest: l("Odpoczynek", "Rest", "Riposo"),
  gift: l("Dar", "Gift", "Dono"), soul: l("Serce (liczba duszy)", "Heart (soul number)", "Cuore (numero dell'anima)"), mask: l("Z zewnątrz (liczba osobowości)", "From outside (personality number)", "Da fuori (numero della personalità)"), make: l("Co umiesz (liczba ekspresji)", "What you can do (expression number)", "Che cosa sai fare (numero di espressione)"), year: l("Rok osobisty", "Personal year", "Anno personale"), step: l("Mały krok", "A small step", "Un piccolo passo"),
  cut: l("Couture: krój", "Couture: cut", "Couture: taglio"), fabric: l("Couture: tkaniny", "Couture: fabrics", "Couture: tessuti"), colour: l("Couture: kolory", "Couture: colours", "Couture: colori"), detail: l("Couture: szczegół", "Couture: detail", "Couture: dettaglio"), scent: l("Couture: zapach", "Couture: scent", "Couture: profumo"), letgo: l("Couture: do oddania", "Couture: to let go", "Couture: da lasciare andare"), look: l("Couture: styl roku", "Couture: style of the year", "Couture: stile dell'anno"),
  lesson: l("Lekcja (ogon karmiczny)", "Lesson (karmic tail)", "Lezione (coda karmica)"), family: l("Ród", "Family", "Famiglia"), purpose: l("Cel", "Purpose", "Scopo"),
};
const T = {
  lead: l("Z tych tekstów układają się bezpłatne czytania. Tekst jest już w polu: popraw go i zapisz. Światło, cień, miłość i pieniądze arkanów zmienia się w zakładce Energie, a ich styl i kolory w Tarocie.", "The free readings are composed from these texts. The text is already in the field: correct it and save. Light, shadow, love and money of the arcana are changed in the Energies tab, their style and colours under Tarot.", "Da questi testi nascono le letture gratuite. Il testo è già nel campo: correggilo e salva. Luce, ombra, amore e soldi degli arcani si cambiano nella scheda Energie, il loro stile e i colori nei Tarocchi."),
  skyLead: l("Z tych tekstów układają się karta urodzenia i karta Couture. Tekst jest już w polu: popraw go i zapisz. Księżyc, Merkury, Mars i Ascendent w znakach mają teksty na swoich stronach (Treści).", "The birth chart and the Couture chart are composed from these texts. The text is already in the field: correct it and save. Moon, Mercury, Mars and Ascendant in the signs keep their texts with their own pages (Content).", "Da questi testi nascono la carta natale e la carta Couture. Il testo è già nel campo: correggilo e salva. Luna, Mercurio, Marte e Ascendente nei segni hanno i testi nelle loro pagine (Contenuti)."),
  styleLead: l("Z tych tekstów są zrobione strony Sekrety Wenus. Tekst jest już w polu: popraw go i zapisz. W tekstach o Księżycu zostaw {moon}: w tym miejscu pojawia się znak.", "The pages of the secrets of Venus are made of these texts. The text is already in the field: correct it and save. In the texts of the Moon keep {moon}: the sign appears there.", "Le pagine dei segreti di Venere sono fatte di questi testi. Il testo è già nel campo: correggilo e salva. Nei testi della Luna lascia {moon}: lì compare il segno."), one: l("Wróć do oryginału", "Back to the original", "Torna all'originale"),
  num: l("Liczby", "Numbers", "Numeri"), arc: l("Arkana Matrycy", "Arcana of the Matrix", "Arcani della Matrice"), which: l("Którą zmieniasz", "Which one", "Quale"), save: l("Zapisz", "Save", "Salva"), saved: l("Teksty zapisane", "Texts saved", "Testi salvati"), back: l("Teksty House of Venus", "House of Venus texts", "Testi di House of Venus"), wait: l("Chwila…", "One moment…", "Un momento…"), fail: l("Nie udało się wczytać tekstów.", "The texts could not be loaded.", "Non riesco a caricare i testi."),
};
const cap = (x: string) => x[0]!.toUpperCase() + x.slice(1);
type Patch = Record<string, Partial<L3> | undefined>;
type Kind = "numlore" | "arclore" | "skylore" | "stylelore";
/** The secrets of Venus (D10–D16): site_content `stylelore.<kind>-<sign>`, `stylelore.weather-<element>`, `stylelore.weather-moon`. */
const SK: Record<string, L3> = { scent: l("Zapach", "Scent", "Profumo"), jewels: l("Biżuteria i metale", "Jewels and metals", "Gioielli e metalli"), weather: l("Pogoda i niebo", "Weather and sky", "Meteo e cielo"), forbidden: l("Zakazany kolor", "Forbidden colour", "Colore proibito"), fifty: l("Po pięćdziesiątce", "After fifty", "Dopo i cinquanta"), wedding: l("Ślub", "Wedding", "Matrimonio"), beauty: l("Makijaż i włosy", "Make-up and hair", "Trucco e capelli") };
const SF: Record<string, L3> = {
  notes: l("Nuty (Głowa: … Serce: … Baza: …)", "Notes (Top: … Heart: … Base: …)", "Note (Testa: … Cuore: … Fondo: …)"), how: l("Jak nosić", "How to wear it", "Come portarlo"), evening: l("Wieczór", "Evening", "Sera"), season: l("Pora roku", "Season", "Stagione"), avoid: l("Czego unikać", "What to avoid", "Che cosa evitare"), choose: l("Jak wybrać", "How to choose", "Come sceglierlo"),
  metal: l("Metal i kamienie", "Metal and stones", "Metallo e pietre"), where: l("Gdzie nosić", "Where to wear them", "Dove portarli"), market: l("Na targu staroci", "At the flea market", "Al mercatino"), mix: l("Jak łączyć", "How to mix", "Come mescolare"), leave: l("Co zostawić w domu", "What to leave at home", "Che cosa lasciare a casa"),
  colour: l("Kolor", "Colour", "Colore"), allowed: l("Kiedy wolno", "When it is allowed", "Quando si può"), love: l("Jeśli go kochasz", "If you love it", "Se lo ami"), instead: l("Zamiast niego", "Instead", "Al suo posto"),
  stays: l("Co zostaje", "What stays", "Che cosa resta"), change: l("Co się zmienia", "What changes", "Che cosa cambia"), worth: l("Na co warto wydać", "Worth the money", "Per che cosa vale la spesa"), letgo: l("Co oddać", "What to let go", "Che cosa lasciare"),
  dress: l("Suknia albo garnitur", "Dress or suit", "Abito o completo"), white: l("Biel", "White", "Bianco"), head: l("Głowa i detal", "Head and detail", "Testa e dettaglio"), guest: l("Jako gość", "As a guest", "Da invitati"), after: l("Dzień po", "The day after", "Il giorno dopo"),
  day: l("Dzień", "Day", "Giorno"), hair: l("Włosy", "Hair", "Capelli"), drop: l("Co odpuścić", "What to drop", "Che cosa lasciar perdere"),
  hot: l("Upał", "Hot", "Caldo"), mild: l("Łagodnie", "Mild", "Mite"), rain: l("Deszcz", "Rain", "Pioggia"), wind: l("Wiatr", "Wind", "Vento"), cold: l("Zimno", "Cold", "Freddo"), snow: l("Śnieg", "Snow", "Neve"),
};
const SECRETS: Record<string, string[]> = Object.fromEntries(Object.keys(SK).map((k) => [k, (k === "weather" ? ["fire", "earth", "air", "water", "moon"] : [...SIGNS]).map((x) => `${k}-${x}`)]));
/** The birth chart (N71): site_content `skylore.<chapter>`, inside it one text for each house, sign, planet or star. */
const P: Record<string, L3> = { sun: l("Słońce", "Sun", "Sole"), moon: l("Księżyc", "Moon", "Luna"), mercury: l("Merkury", "Mercury", "Mercurio"), venus: l("Wenus", "Venus", "Venere"), mars: l("Mars", "Mars", "Marte"), jupiter: l("Jowisz", "Jupiter", "Giove"), saturn: l("Saturn", "Saturn", "Saturno"), uranus: l("Uran", "Uranus", "Urano"), neptune: l("Neptun", "Neptune", "Nettuno"), pluto: l("Pluton", "Pluto", "Plutone") };
const G: Record<string, L3> = { house: l("w domach", "in the houses", "nelle case"), sign: l("w znakach", "in the signs", "nei segni"), age: l("Pokolenie", "Generation", "Generazione"), retro: l("Planety wsteczne przy urodzeniu", "Planets retrograde at birth", "Pianeti retrogradi alla nascita"), balance: l("Równowaga żywiołów", "Balance of the elements", "Equilibrio degli elementi"), stars: l("Gwiazdy stałe", "Fixed stars", "Stelle fisse"),
  "three-moon": l("Trzy głosy: Księżyc", "Three voices: the Moon", "Tre voci: la Luna"), "three-link": l("Trzy głosy: ile znaków od Księżyca", "Three voices: how many signs from the Moon", "Tre voci: a quanti segni dalla Luna"), "three-mix": l("Trzy głosy: żywioły", "Three voices: elements", "Tre voci: gli elementi"), "three-odd": l("Trzy głosy: kto gra inaczej", "Three voices: who plays differently", "Tre voci: chi suona diverso"), "three-mode": l("Trzy głosy: rytm", "Three voices: rhythm", "Tre voci: il ritmo"), "three-wear": l("Trzy głosy: ubranie (żywioł Księżyca, żywioł Ascendentu)", "Three voices: clothes (element of the Moon, element of the Ascendant)", "Tre voci: vestiti (elemento della Luna, elemento dell'Ascendente)"), hour: l("Godziny planet", "Hours of the planets", "Ore dei pianeti") };
const W: Record<string, L3> = { fire: l("Ogień", "Fire", "Fuoco"), earth: l("Ziemia", "Earth", "Terra"), air: l("Powietrze", "Air", "Aria"), water: l("Woda", "Water", "Acqua"), much: l("dużo", "a lot", "tanto"), none: l("brak", "none", "assente"), cardinal: l("Znaki kardynalne", "Cardinal signs", "Segni cardinali"), fixed: l("Znaki stałe", "Fixed signs", "Segni fissi"), mutable: l("Znaki zmienne", "Mutable signs", "Segni mobili"), life: l("klasycznie", "classic", "classica"), style: l("Couture", "Couture", "Couture"), asc: l("Ascendent", "Ascendant", "Ascendente"), night: l("co uspokaja", "what calms", "che cosa calma"), hidden: l("pod spodem", "underneath", "che cosa sta sotto"), all: l("trzy razy", "three times", "tre volte"), mixed: l("Każdy inny", "All different", "Tutti diversi"), good: l("do czego", "good for", "a che cosa serve"), leave: l("co zostawić", "leave for later", "che cosa lasciare") };
const SKY = [...["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"].map((p) => `house-${p}`), "sign-jupiter", "sign-saturn", "sign-sun", "sign-mercury", "age-uranus", "age-neptune", "age-pluto", "retro", "balance", "stars", "three-moon", "three-link", "three-mix", "three-odd", "three-mode", "three-wear", "hour"];
export function LoreEditor({ patches, book, signs = {} }: { patches: Record<string, Record<string, unknown>>; /** Astrology: the birth chart or the secrets of Venus. Without it: numbers and Matrix. */ book?: "skylore" | "stylelore"; signs?: Record<string, string> }) {
  const sky = !!book, style = book === "stylelore";
  const L = useLocale() as Lang, t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [kind, setKind] = useState<Kind>(book ?? "numlore"), [n, setN] = useState<number | string>(style ? "scent-aries" : sky ? SKY[0]! : 1), [lang, setLang] = useState<Lang>(L), id = `${kind}.${n}`;
  const [base, setBase] = useState<Partial<Record<Kind, Record<string, Record<string, L3>>>>>({}), [bad, setBad] = useState(false), [edits, setEdits] = useState<Record<string, Patch>>({}), toast = useToast(), router = useRouter(), [pending, start] = useTransition();
  useEffect(() => { if (base[kind]) return; let on = true; loreTexts(kind).then((r) => { if (!on) return; if (r.ok) { setBad(false); setBase((b) => ({ ...b, [kind]: r.base })); } else setBad(true); }, () => on && setBad(true)); return () => { on = false; }; }, [kind, base]);
  const v = edits[id] ?? ((patches[id] ?? {}) as Patch), b = base[kind]?.[String(n)], list: (number | string)[] = style ? [] : sky ? SKY : kind === "numlore" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33] : ARCANA.map((a) => a.n);
  const save = (value: Patch | null) => start(async () => {
    const clean = value && Object.fromEntries(Object.entries(value).flatMap(([k, x]) => { const y = Object.fromEntries(LANGS.flatMap((g) => (x?.[g]?.trim() && x[g]!.trim() !== b?.[k]?.[g] ? [[g, x[g]!.trim().slice(0, 900)]] : []))); return Object.keys(y).length ? [[k, y]] : []; }));
    const r = await saveContent(id, clean && Object.keys(clean).length ? clean : null);
    toast(r.ok ? t("saved") : `✗ ${r.error}`, r.ok ? "ok" : "error");
    if (r.ok) { setEdits((e) => ({ ...e, [id]: (clean ?? {}) as Patch })); router.refresh(); }
  });
  const title = (x: string) => { const [a, b = ""] = x.split("-"); if (G[x]) return G[x]![L]; if (style) return b === "moon" ? l("Księżyc dnia", "The Moon of the day", "La Luna del giorno")[L] : signs[b] ?? W[b]?.[L] ?? b; return b ? (a === "age" ? `${G.age![L]}: ${P[b]![L]}` : `${P[b]![L]} ${G[a!]![L]}`) : G[a!]![L]; };
  const field = (k: string) => (style && SF[k] ? SF[k]![L] : !sky ? (F[k] ?? { [L]: k })[L] : /^\d+$/.test(k) ? `${l("Dom", "House", "Casa")[L]} ${k}` : k.split(".").map((x) => signs[x] ?? P[x.toLowerCase()]?.[L] ?? W[x]?.[L] ?? cap(x)).join(", "));
  const changed = (k: string) => v[k]?.[lang] !== undefined && v[k]![lang] !== b?.[k]?.[lang];
  const put = (k: string, x: string | undefined) => setEdits((e) => ({ ...e, [id]: { ...v, [k]: { ...v[k], [lang]: x } } }));
  const pill = (on: boolean) => cn("min-h-11 rounded-full border px-5 text-[15px]", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15");
  return (
    <Card>
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t(style ? "styleLead" : sky ? "skyLead" : "lead")}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {!sky && (["numlore", "arclore"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setN(1); }} className={pill(kind === k)}>{t(k === "numlore" ? "num" : "arc")}</button>)}
        <select value={n} onChange={(e) => setN(sky ? e.target.value : Number(e.target.value))} aria-label={t("which")} className="h-11 min-w-0 flex-1 basis-48 rounded-md border border-black/10 bg-white px-3 text-[16px] sm:max-w-xs dark:border-white/15 dark:bg-[#1C1A20]">{style && Object.entries(SECRETS).map(([k, g]) => <optgroup key={k} label={SK[k]![L]}>{g.map((x) => <option key={x} value={x}>{SK[k]![L]}: {title(x)}{patches[`stylelore.${x}`] ? " •" : ""}</option>)}</optgroup>)}{list.map((x) => <option key={x} value={x}>{sky ? title(String(x)) : x}{kind === "arclore" ? `. ${ARCANA[Number(x) - 1]!.name[L]}` : ""}{patches[`${kind}.${x}`] ? " •" : ""}</option>)}</select>
        <span className="ml-auto flex gap-1">{LANGS.map((g) => <button key={g} type="button" aria-pressed={lang === g} onClick={() => setLang(g)} className={cn("h-11 w-12 rounded-full border text-[14px] uppercase", lang === g ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{g}</button>)}</span>
      </div>
      {!b && <p role={bad ? "alert" : "status"} className="mt-6 text-[15px]">{t(bad ? "fail" : "wait")}</p>}
      {b && <div className="mt-6 grid gap-5 md:grid-cols-2">{Object.keys(b).map((k) => (
        <div key={k}><span className="mb-1.5 flex min-h-8 items-center gap-2 text-[15px] font-medium"><label htmlFor={`${id}-${k}`}>{field(k)}</label>{changed(k) && <button type="button" onClick={() => put(k, undefined)} className="ml-auto min-h-8 text-[14px] text-[#8A6A3A] underline underline-offset-4 dark:text-[#D9BC8A]">{t("one")}</button>}</span>
          <textarea id={`${id}-${k}`} rows={3} value={v[k]?.[lang] ?? b[k]![lang]} onChange={(e) => put(k, e.target.value)} onBlur={(e) => { if (!e.target.value.trim()) put(k, undefined); }} className={cn(textareaClass, "w-full text-[16px] leading-relaxed [field-sizing:content]", changed(k) && "!border-[#C6A15B]")} /></div>
      ))}</div>}
      <div className="mt-6 flex flex-wrap gap-2"><button type="button" disabled={pending || !edits[id]} onClick={() => save(v)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {t("save")}</button><button type="button" disabled={pending || !patches[id]} onClick={() => save(null)} className={btnGhost}>↺ {t("back")}</button></div>
    </Card>
  );
}
