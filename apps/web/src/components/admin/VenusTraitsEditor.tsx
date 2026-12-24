"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { VenusTraits as TraitsView } from "@/components/venus/VenusTraits";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { FAB_EXTRAS, FAB_KINDS, MIX_PARTS, MODEL_IDS, swatchStyle, type Base, type Fab, type FabExtra, type FabKind, type FabricPart, type L3, type MixPart, type ModelId, type PalettePart, type Swatch, type SwatchFx, type TraitModel, type VenusTraits } from "@/lib/venus-traits";
import { coreHex, coreOf, fabricOf, localTraits, modelFabric, modelFor, modelPalette, paletteOf } from "@/lib/venus-traits-server";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, labelClass, textareaClass } from "./ui";

type L = "pl" | "en" | "it";
type Tab = "mix" | "palette" | "fabrics" | "view";
const T = {
  save: { pl: "Zapisz na stronie", en: "Save to the site", it: "Salva sul sito" }, saved: { pl: "Zapisano. Strona pokaże to za chwilę.", en: "Saved. The site shows it in a moment.", it: "Salvato. Il sito lo mostra tra un attimo." },
  dirty: { pl: "Niezapisane", en: "Not saved yet", it: "Da salvare" }, clean: { pl: "Wszystko zapisane", en: "Everything saved", it: "Tutto salvato" }, undo: { pl: "Cofnij", en: "Discard", it: "Annulla" },
  models: { pl: "Modele palet", en: "Palette models", it: "Modelli di palette" },
  modelsX: { pl: "Model to palety i tkaniny wszystkich 12 znaków. Wybierz ten, który widać na stronie; pojedynczy znak może wziąć coś z innego. Nic nie trafia na stronę, dopóki nie zapiszesz.", en: "A model is the palettes and fabrics of all 12 signs. Choose the one the site shows; a single sign can take something from another. Nothing reaches the site until you save.", it: "Un modello contiene palette e tessuti di tutti i 12 segni. Scegli quello che si vede sul sito; un singolo segno può prendere qualcosa da un altro. Sul sito non arriva nulla finché non salvi." },
  model: { pl: "Model", en: "Model", it: "Modello" },
  m1: { pl: "Karty z garderoby: kolory w pełnej sile. Tak było do 24 grudnia 2026.", en: "The wardrobe sheets: colours at full strength. How it was until 24 December 2026.", it: "Le schede guardaroba: colori a piena forza. Com'era fino al 24 dicembre 2026." },
  m2: { pl: "Przejrzane kolory, łagodniejsze dla oczu. Bliźnięta: błękit, maślana żółć i atrament.", en: "Reviewed colours, gentler on the eyes. Gemini: sky, butter and ink.", it: "Colori rivisti, più riposanti. Gemelli: cielo, burro e inchiostro." },
  mine: { pl: "Twój model.", en: "Your own model.", it: "Un modello tuo." },
  inUse: { pl: "Na stronie", en: "On the site", it: "Sul sito" }, def: { pl: "Domyślny", en: "Default", it: "Predefinito" }, edited: { pl: "zmienione", en: "edited", it: "modificato" }, mixed: { pl: "mieszany", en: "mixed", it: "misto" },
  useAll: { pl: "Użyj dla wszystkich znaków", en: "Use for all the signs", it: "Usa per tutti i segni" }, edit: { pl: "Edytuj", en: "Edit", it: "Modifica" }, copy: { pl: "Kopiuj do nowego", en: "Copy to a new one", it: "Copia in uno nuovo" }, reset: { pl: "Przywróć model", en: "Reset the model", it: "Ripristina il modello" }, del: { pl: "Usuń", en: "Delete", it: "Elimina" }, sure: { pl: "Na pewno?", en: "Are you sure?", it: "Sei sicuro?" },
  modelName: { pl: "Nazwa modelu", en: "Name of the model", it: "Nome del modello" }, newModel: { pl: "Nowy model", en: "New model", it: "Nuovo modello" }, free: { pl: "wolne miejsca: {n}", en: "free places: {n}", it: "posti liberi: {n}" }, from: { pl: "Zacznij od", en: "Start from", it: "Parti da" }, fromNow: { pl: "To, co jest wybrane teraz (z miksem)", en: "What is chosen now (mix included)", it: "Quello scelto adesso (mix compreso)" }, fromOrigin: { pl: "Początki: 3 kolory na znak", en: "The beginning: 3 colours per sign", it: "Le origini: 3 colori per segno" }, create: { pl: "Utwórz", en: "Create", it: "Crea" }, full: { pl: "Masz już 5 modeli. Usuń jeden, aby dodać nowy.", en: "You already have 5 models. Delete one to add another.", it: "Hai già 5 modelli. Eliminane uno per aggiungerne un altro." },
  loaded: { pl: "Gotowe. Sprawdź i zapisz.", en: "Done. Check it, then save.", it: "Fatto. Controlla e poi salva." },
  tabM: { pl: "Wybierz i mieszaj", en: "Choose and mix", it: "Scegli e mescola" }, mixX: { pl: "Dla każdej części wybierz model. Zmienia się tylko ten znak.", en: "Choose a model for each part. Only this sign changes.", it: "Per ogni parte scegli il modello. Cambia solo questo segno." }, allFrom: { pl: "Wszystko z", en: "All from", it: "Tutto dal" },
  parts: {
    colours: { pl: ["Duża paleta", "Sześć kolorów i wzorów z nazwami: strony znaków, karta stylu, paszport, skaner."], en: ["Big palette", "The six colours and patterns with their names: pages of the signs, style sheet, passport, scanner."], it: ["Palette grande", "I sei colori e fantasie con i nomi: pagine dei segni, scheda di stile, passaporto, scanner."] },
    core: { pl: ["Mała paleta", "Trzy główne kolory: tła, kropki, karty, elementy 3D, HOV APP."], en: ["Small palette", "The three main colours: backgrounds, dots, cards, 3D pieces, HOV APP."], it: ["Palette piccola", "I tre colori principali: sfondi, puntini, carte, elementi 3D, HOV APP."] },
    mixes: { pl: ["Gotowe połączenia", "Paski «kolory, które lubią się razem» na stronie znaku."], en: ["Ready-made mixes", "The stripes of colours that go together on the page of the sign."], it: ["Abbinamenti pronti", "Le strisce dei colori che stanno bene insieme, nella pagina del segno."] },
    fabrics: { pl: ["Tkaniny i 3D", "Sześć tkanin ze zdjęciem i ruchem w 3D."], en: ["Fabrics and 3D", "The six fabrics, with photo and 3D cloth."], it: ["Tessuti e 3D", "I sei tessuti, con foto e stoffa in 3D."] },
    silhouette: { pl: ["Sylwetka", "Trzy słowa i opis kroju."], en: ["Silhouette", "The three phrases and the text on the cut."], it: ["Silhouette", "Le tre parole e il testo sul taglio."] },
  },
  editing: { pl: "Edytujesz", en: "You are editing", it: "Stai modificando" }, notShown: { pl: "Ta część znaku jest teraz brana z innego modelu, więc tej zmiany nie widać na stronie.", en: "This sign now takes this part from another model, so the change is not shown on the site.", it: "Questo segno prende questa parte da un altro modello: la modifica non si vede sul sito." },
  before: { pl: "Teraz na stronie", en: "On the site now", it: "Adesso sul sito" }, after: { pl: "Po zapisaniu", en: "After saving", it: "Dopo il salvataggio" },
  sign: { pl: "Znak", en: "Sign", it: "Segno" }, tabP: { pl: "Paleta", en: "Palette", it: "Palette" }, tabF: { pl: "Tkaniny i sylwetka", en: "Fabrics and silhouette", it: "Tessuti e silhouette" }, tabV: { pl: "Podgląd", en: "Preview", it: "Anteprima" },
  textLang: { pl: "Język tekstów", en: "Language of the texts", it: "Lingua dei testi" },
  resetSign: { pl: "Przywróć ten znak", en: "Reset this sign", it: "Ripristina questo segno" },
  name: { pl: "Nazwa", en: "Name", it: "Nome" }, colour: { pl: "Kolor", en: "Colour", it: "Colore" }, second: { pl: "Drugi kolor", en: "Second colour", it: "Secondo colore" }, type: { pl: "Rodzaj", en: "Type", it: "Tipo" }, photo: { pl: "Zdjęcie", en: "Photo", it: "Foto" }, effect: { pl: "Efekt tkaniny", en: "Fabric effect", it: "Effetto del tessuto" },
  fx: { plain: { pl: "Gładki kolor", en: "Plain colour", it: "Colore pieno" }, photo: { pl: "Wzór ze zdjęcia", en: "Pattern from a photo", it: "Fantasia da foto" }, dots: { pl: "Grochy", en: "Dots", it: "Pois" }, "dots-fine": { pl: "Drobne kropki", en: "Tiny dots", it: "Micro pois" }, sheen: { pl: "Połysk", en: "Sheen", it: "Riflesso" }, pearl: { pl: "Perłowy", en: "Pearl", it: "Perlato" } },
  add: { pl: "Dodaj kolor", en: "Add a colour", it: "Aggiungi un colore" }, addF: { pl: "Dodaj tkaninę", en: "Add a fabric", it: "Aggiungi un tessuto" }, up: { pl: "Wyżej", en: "Up", it: "Su" }, down: { pl: "Niżej", en: "Down", it: "Giù" }, remove: { pl: "Usuń", en: "Remove", it: "Togli" },
  core: { pl: "Trzy główne kolory", en: "The three main colours", it: "I tre colori principali" }, coreX: { pl: "Używane w tłach i drobnych akcentach strony.", en: "Used in backgrounds and small accents of the site.", it: "Usati negli sfondi e nei piccoli dettagli del sito." }, core3: { pl: ["Ciemny", "Średni", "Jasny"], en: ["Dark", "Middle", "Light"], it: ["Scuro", "Medio", "Chiaro"] },
  mixes: { pl: "Gotowe połączenia", en: "Ready-made mixes", it: "Abbinamenti pronti" }, mixesX: { pl: "Dotykaj kolorów w kolejności: baza, struktura, akcent.", en: "Tap the colours in order: base, structure, accent.", it: "Tocca i colori in ordine: base, struttura, accento." }, addMix: { pl: "Dodaj połączenie", en: "Add a mix", it: "Aggiungi un abbinamento" },
  quote: { pl: "Krótkie zdanie", en: "Short line", it: "Frase breve" }, text: { pl: "Opis palety", en: "Palette text", it: "Testo della palette" }, ftext: { pl: "Opis tkanin", en: "Fabrics text", it: "Testo dei tessuti" }, sil: { pl: "Sylwetka w trzech słowach (oddziel znakiem ·)", en: "Silhouette in three phrases (separate with ·)", it: "Silhouette in tre parole (separa con ·)" }, silText: { pl: "Opis sylwetki", en: "Silhouette text", it: "Testo della silhouette" },
  flat: { pl: "Zdjęcie na płasko, do 3D (opcjonalnie)", en: "Flat photo, for the 3D (optional)", it: "Foto piatta, per il 3D (facoltativa)" }, flatHelp: { pl: "Ta sama tkanina z góry, bez fałd i cieni. Bez niej 3D oczyszcza zdjęcie karty.", en: "The same fabric from above, no folds or shadows. Without it the 3D cleans the photo of the card.", it: "Lo stesso tessuto dall'alto, senza pieghe né ombre. Se manca, il 3D ripulisce la foto della carta." },
  extra: { pl: "Detal w 3D", en: "3D detail", it: "Dettaglio in 3D" }, extras: { none: { pl: "Brak", en: "None", it: "Nessuno" }, pearls: { pl: "Sznur pereł", en: "String of pearls", it: "Filo di perle" }, buckle: { pl: "Pasek z klamrą", en: "Belt with buckle", it: "Cintura con fibbia" }, furleather: { pl: "Pół futro, pół skóra", en: "Half fur, half leather", it: "Metà pelliccia, metà pelle" }, mohair: { pl: "Meszek moheru", en: "Mohair fuzz", it: "Pelo di mohair" } },
  upload: { pl: "Wybierz", en: "Choose", it: "Scegli" }, uploading: { pl: "Wysyłam…", en: "Uploading…", it: "Carico…" }, photoHelp: { pl: "Pionowe, 3:4, sama tkanina na całym kadrze", en: "Upright, 3:4, only the fabric, full frame", it: "Verticale, 3:4, solo il tessuto a tutto riquadro" },
} as const;
const KIND: Record<FabKind, L3> = {
  satin: { pl: "Jedwab, satyna", en: "Silk, satin", it: "Seta, raso" }, velvet: { pl: "Aksamit", en: "Velvet", it: "Velluto" }, sequin: { pl: "Cekiny", en: "Sequins", it: "Paillettes" }, leather: { pl: "Skóra", en: "Leather", it: "Pelle" }, suede: { pl: "Zamsz", en: "Suede", it: "Suede" }, scales: { pl: "Wzór wężowy", en: "Snake", it: "Serpente" }, sheer: { pl: "Przezroczysta", en: "Sheer", it: "Trasparente" }, lace: { pl: "Koronka", en: "Lace", it: "Pizzo" }, knit: { pl: "Dzianina, kaszmir", en: "Knit, cashmere", it: "Maglia, cashmere" }, wool: { pl: "Wełna", en: "Wool", it: "Lana" }, crisp: { pl: "Bawełna, len", en: "Cotton, linen", it: "Cotone, lino" }, denim: { pl: "Denim", en: "Denim", it: "Denim" }, cord: { pl: "Sztruks", en: "Corduroy", it: "Velluto a coste" }, fur: { pl: "Futro, moher", en: "Fur, mohair", it: "Pelliccia, mohair" }, feather: { pl: "Pióra", en: "Feathers", it: "Piume" }, brocade: { pl: "Brokat, żakard", en: "Brocade, jacquard", it: "Broccato, jacquard" }, embroidery: { pl: "Haft", en: "Embroidery", it: "Ricamo" }, print: { pl: "Nadruk", en: "Print", it: "Stampa" }, metal: { pl: "Metalik", en: "Metallic", it: "Metallico" },
};
const LANGS: L[] = ["pl", "en", "it"];
const empty: L3 = { pl: "", en: "", it: "" };
const swap = <X,>(a: X[], i: number, j: number) => { if (j < 0 || j >= a.length) return a; const n = [...a]; [n[i], n[j]] = [n[j]!, n[i]!]; return n; };

function Colour({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [txt, setTxt] = useState(value);
  useEffect(() => setTxt(value), [value]);
  return (
    <label className="block"><span className={labelClass}>{label}</span>
      <span className="flex gap-2">
        <input type="color" value={value.toLowerCase()} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-black/10 bg-transparent p-1 dark:border-white/15" />
        <input value={txt} spellCheck={false} onChange={(e) => { const v = e.target.value.trim(); setTxt(v); if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toUpperCase()); }} onBlur={() => setTxt(value)} className={cn(inputClass, "min-w-0 font-mono")} />
      </span>
    </label>
  );
}

const FLEX = [6, 3, 1];
/** The three main colours as an outfit wears them: 60, 30, 10. */
const Bar = ({ hex, className }: { hex: string[]; className?: string }) => <span aria-hidden className={cn("flex overflow-hidden rounded-lg", className)}>{hex.map((h, i) => <span key={i} style={{ background: h, flexGrow: FLEX[i], flexBasis: 0 }} />)}</span>;
/** All the twelve signs at a glance: one striped column each. */
const Twelve = ({ of, signs, on }: { of: (s: Sign) => string[]; signs: Record<string, string>; on?: Sign }) => (
  <span className="grid grid-cols-12 gap-1">{SIGNS.map((s) => <span key={s} title={signs[s]} className="min-w-0"><span aria-hidden className={cn("flex h-24 flex-col overflow-hidden rounded-md", on === s && "ring-2 ring-[#B08D57] ring-offset-1 dark:ring-offset-black")}>{of(s).map((h, i) => <span key={i} style={{ background: h, flexGrow: FLEX[i], flexBasis: 0 }} />)}</span><Icon name={ZODIAC_ICONS[s]} className="mx-auto mt-1.5 h-3.5 w-3.5 opacity-60" /></span>)}</span>
);
/** What one part of a sign looks like in a model. */
function PartPreview({ part, m, s, g }: { part: MixPart; m: TraitModel; s: Sign; g: L }) {
  const p = modelPalette(m, s), f = modelFabric(m, s);
  if (part === "colours") return <span aria-hidden className="grid grid-cols-6 gap-1">{p.colours.slice(0, 6).map((c, i) => <span key={i} className="h-16 rounded-md border border-black/5 dark:border-white/10" style={swatchStyle(c)} />)}</span>;
  if (part === "core") return <Bar hex={coreHex(p)} className="h-16" />;
  if (part === "mixes") return <span aria-hidden className="grid grid-cols-2 gap-1.5">{p.mixes.slice(0, 4).map((x, i) => <span key={i} className="flex h-8 overflow-hidden rounded-md">{x.map((k, n) => <span key={n} style={{ ...swatchStyle(p.colours[k]!), flexGrow: [6, 3, 1.4, 1][n], flexBasis: 0 }} />)}</span>)}</span>;
  if (part === "fabrics") return <span aria-hidden className="grid grid-cols-6 gap-1">{f.fabrics.slice(0, 6).map((x, i) => <span key={i} className="h-16 rounded-md bg-cover bg-center" style={{ backgroundColor: x.hex, ...(x.img ? { backgroundImage: `url("${x.img}")` } : {}) }} />)}</span>;
  return <span className="block text-sm leading-snug">{f.silhouette[g] || f.silhouette.en}</span>;
}

/** Admin › Palettes and textures of Venus: up to five models for the twelve signs, a mix for each sign, and the editor of every part. */
export function VenusTraitsEditor({ initial, signs }: { initial: VenusTraits; signs: Record<string, string> }) {
  const loc = useLocale();
  const g = (["pl", "en", "it"].includes(loc) ? loc : "en") as L;
  const toast = useToast();
  const [live, setLive] = useState(initial);
  const [v, setV] = useState(initial);
  const [sign, setSign] = useState<Sign>("aries");
  const [tab, setTab] = useState<Tab>("mix");
  const [tl, setTl] = useState<L>(g);
  const [ed, setEd] = useState<ModelId>(initial.use);
  const [from, setFrom] = useState("now");
  const work = useRef<HTMLDivElement>(null);
  const [sure, setSure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = useMemo(() => JSON.stringify(v) !== JSON.stringify(live), [v, live]);
  useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [dirty]);

  // The model whose colours and fabrics are being edited (not always the one on the site).
  const cur = v.models.find((m) => m.id === ed) ?? v.models[0]!;
  const p = modelPalette(cur, sign), f = modelFabric(cur, sign);
  const patch = (id: ModelId, x: (m: TraitModel) => TraitModel) => setV((s) => ({ ...s, models: s.models.map((m) => (m.id === id ? x(m) : m)) }));
  const setP = (x: Partial<PalettePart>) => patch(cur.id, (m) => ({ ...m, palette: { ...m.palette, [sign]: { ...modelPalette(m, sign), ...x } } }));
  const setF = (x: Partial<FabricPart>) => patch(cur.id, (m) => ({ ...m, fabrics: { ...m.fabrics, [sign]: { ...modelFabric(m, sign), ...x } } }));
  const drop = (k: "palette" | "fabrics") => patch(cur.id, (m) => { const n = { ...m[k] }; delete n[sign]; return { ...m, [k]: n }; });
  const label = (m: TraitModel) => `${T.model[g]} ${m.id[1]}${m.name ? ` · ${m.name}` : ""}`;
  const col = (i: number, x: Partial<Swatch>) => setP({ colours: p.colours.map((c, n) => (n === i ? { ...c, ...x } : c)) });
  const fab = (i: number, x: Partial<Fab>) => setF({ fabrics: f.fabrics.map((c, n) => (n === i ? { ...c, ...x } : c)) });
  /** Colours are named by their place in mixes and main colours: these follow when one moves or goes away. */
  const reorder = (list: Swatch[], map: (i: number) => number) => setP({ colours: list, core: p.core.map((i) => Math.max(0, map(i))) as PalettePart["core"], mixes: p.mixes.map((m) => m.map(map).filter((i) => i >= 0)).filter((m) => m.length > 1) });
  const moveCol = (i: number, j: number) => { if (j < 0 || j >= p.colours.length) return; reorder(swap(p.colours, i, j), (n) => (n === i ? j : n === j ? i : n)); };
  const dropCol = (i: number) => reorder(p.colours.filter((_, n) => n !== i), (n) => (n === i ? -1 : n > i ? n - 1 : n));

  const save = async (next = v) => {
    setBusy(true);
    const r = await setSetting("venus_traits", next);
    setBusy(false);
    if (r.ok) { setLive(next); setV(next); }
    toast(r.ok ? T.saved[g] : (r.error ?? "error"), r.ok ? "ok" : "error");
    return r.ok;
  };
  const useAll = (id: ModelId) => { setV((s) => ({ ...s, use: id, mix: {} })); toast(T.loaded[g], "ok"); };
  const take = (parts: readonly MixPart[], id: ModelId) => setV((s) => {
    const one = { ...s.mix[sign] };
    for (const k of parts) { if (id === s.use) delete one[k]; else one[k] = id; }
    const mix = { ...s.mix };
    if (Object.keys(one).length) mix[sign] = one; else delete mix[sign];
    return { ...s, mix };
  });
  const spare = MODEL_IDS.find((id) => !v.models.some((m) => m.id === id));
  /** A new model: a copy of another one, of what is chosen now with its mix, or the three colours of the beginning. */
  const create = (src: string) => {
    if (!spare) return toast(T.full[g], "error");
    const m = v.models.find((x) => x.id === src), all = <X,>(x: (s: Sign) => X) => Object.fromEntries(SIGNS.map((s) => [s, x(s)])) as Record<Sign, X>;
    const n: TraitModel = m ? { ...m, id: spare, name: "" } : src === "origin" ? { id: spare, name: "", from: "origin" as Base, palette: {}, fabrics: {} } : { id: spare, name: "", from: "soft" as Base, palette: all((s) => paletteOf(v, s)), fabrics: all((s) => fabricOf(v, s)) };
    setV((s) => ({ ...s, models: [...s.models, n].sort((a, b) => a.id.localeCompare(b.id)) }));
    setEd(spare); toast(T.loaded[g], "ok");
  };
  const remove = (id: ModelId) => {
    if (sure !== id) { setSure(id); setTimeout(() => setSure(null), 4000); return; }
    setSure(null);
    if (id === "m1" || id === "m2") return patch(id, (m) => ({ ...m, palette: {}, fabrics: {} }));
    setV((s) => ({ use: s.use === id ? "m2" : s.use, models: s.models.filter((m) => m.id !== id), mix: Object.fromEntries(Object.entries(s.mix).map(([k, x]) => [k, Object.fromEntries(Object.entries(x!).filter(([, y]) => y !== id))]).filter(([, x]) => Object.keys(x as object).length)) }));
    if (ed === id) setEd("m2");
  };
  const open = (id: ModelId) => { setEd(id); setTab("palette"); setTimeout(() => work.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };

  const up = { upload: T.upload[g], uploading: T.uploading[g], help: T.photoHelp[g] };
  const pill = (on: boolean) => cn("shrink-0 rounded-full border px-4 py-2 text-sm transition", on ? "border-transparent bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border-black/10 hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/10");
  const tools = (i: number, n: number, mv: (a: number, b: number) => void, rm: () => void) => (
    <span className="flex shrink-0 gap-1">
      <button type="button" aria-label={T.up[g]} title={T.up[g]} disabled={i === 0} onClick={() => mv(i, i - 1)} className="grid h-9 w-9 place-items-center rounded-md border border-black/10 disabled:opacity-30 dark:border-white/15">↑</button>
      <button type="button" aria-label={T.down[g]} title={T.down[g]} disabled={i === n - 1} onClick={() => mv(i, i + 1)} className="grid h-9 w-9 place-items-center rounded-md border border-black/10 disabled:opacity-30 dark:border-white/15">↓</button>
      <button type="button" aria-label={T.remove[g]} title={T.remove[g]} disabled={n < 4} onClick={rm} className="grid h-9 w-9 place-items-center rounded-md border border-black/10 text-red-700 disabled:opacity-30 dark:border-white/15 dark:text-red-300">✕</button>
    </span>
  );
  const long = (label: string, val: L3, set: (x: L3) => void, rows = 3) => <Field label={`${label} · ${tl.toUpperCase()}`}><textarea rows={rows} value={val[tl]} onChange={(e) => set({ ...val, [tl]: e.target.value })} className={textareaClass} /></Field>;

  return (
    <div className="space-y-6 pb-24">
      <Card title={T.models[g]}>
        <p className="mb-5 max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{T.modelsX[g]}</p>
        <ul className="grid gap-4 lg:grid-cols-2">
          {v.models.map((m) => {
            const on = v.use === m.id, own = m.id === "m1" || m.id === "m2", changed = Object.keys(m.palette).length + Object.keys(m.fabrics).length > 0;
            return (
              <li key={m.id} className={cn("rounded-2xl border p-4 transition", on ? "border-[#B08D57] bg-[#B08D57]/[0.07]" : "border-black/10 dark:border-white/15")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{T.model[g]} {m.id[1]}</span>
                  {live.use === m.id && <span className="rounded-full bg-[#B08D57] px-2.5 py-0.5 text-xs text-black">{T.inUse[g]}</span>}
                  {on && live.use !== m.id && <span className="rounded-full border border-[#B08D57] px-2.5 py-0.5 text-xs text-[#8A6A33] dark:text-[#C6A15B]">{T.dirty[g]}</span>}
                  {m.id === "m2" && <span className="rounded-full border border-current/25 px-2.5 py-0.5 text-xs">{T.def[g]}</span>}
                  {own && changed && <span className="text-xs text-black/50 dark:text-white/50">{T.edited[g]}</span>}
                  <input value={m.name} maxLength={60} onChange={(e) => patch(m.id, (x) => ({ ...x, name: e.target.value }))} placeholder={T.modelName[g]} aria-label={T.modelName[g]} className={cn(inputClass, "h-9 min-w-0 flex-1 basis-36")} />
                </div>
                <p className="mt-2 mb-3 text-sm leading-snug text-black/60 dark:text-white/60">{m.id === "m1" ? T.m1[g] : m.id === "m2" ? T.m2[g] : T.mine[g]}</p>
                <Twelve of={(s) => coreHex(modelPalette(m, s))} signs={signs} on={sign} />
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" disabled={on && !Object.keys(v.mix).length} onClick={() => useAll(m.id)} className={cn(on ? btnGhost : btnPrimary, "disabled:opacity-40")}>{T.useAll[g]}</button>
                  <button type="button" onClick={() => open(m.id)} className={btnGhost}>{T.edit[g]}</button>
                  {spare && <button type="button" onClick={() => create(m.id)} className={btnGhost}>{T.copy[g]}</button>}
                  {(!own || changed) && <button type="button" onClick={() => remove(m.id)} className={btnDanger}>{sure === m.id ? T.sure[g] : own ? T.reset[g] : T.del[g]}</button>}
                </div>
              </li>
            );
          })}
          <li className="flex flex-col justify-center gap-3 rounded-2xl border border-dashed border-black/20 p-4 dark:border-white/25">
            <p className="font-medium">{T.newModel[g]} <span className="text-sm font-normal text-black/50 dark:text-white/50">({T.free[g].replace("{n}", String(MODEL_IDS.length - v.models.length))})</span></p>
            {spare ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className="min-w-0 flex-1"><span className={labelClass}>{T.from[g]}</span><select value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass}><option value="now">{T.fromNow[g]}</option>{v.models.map((m) => <option key={m.id} value={m.id}>{label(m)}</option>)}<option value="origin">{T.fromOrigin[g]}</option></select></label>
                <button type="button" onClick={() => create(from)} className={btnPrimary}>{T.create[g]}</button>
              </div>
            ) : <p className="text-sm text-black/60 dark:text-white/60">{T.full[g]}</p>}
          </li>
        </ul>
      </Card>

      <div>
        <p className={labelClass}>{T.sign[g]}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {SIGNS.map((s) => {
            const on = s === sign, mx = !!v.mix[s];
            return (
              <button key={s} type="button" aria-pressed={on} onClick={() => setSign(s)} className={cn("min-w-0 rounded-xl border p-2.5 text-left transition", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 bg-white hover:border-[#B08D57] dark:border-white/15 dark:bg-white/[0.03]")}>
                <span className="flex items-center gap-1.5 text-sm"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 shrink-0 text-[#B08D57]" /><span className="truncate">{signs[s]}</span></span>
                <span aria-hidden className="mt-2 flex h-4 overflow-hidden rounded">{paletteOf(v, s).colours.map((c, i) => <span key={i} className="flex-1" style={swatchStyle(c)} />)}</span>
                <span className="mt-1 block h-4 text-[11px] text-black/50 dark:text-white/50">{mx ? T.mixed[g] : ""}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div ref={work} className="flex scroll-mt-24 flex-wrap items-center gap-2">
        {([["mix", T.tabM], ["palette", T.tabP], ["fabrics", T.tabF], ["view", T.tabV]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={pill(tab === k)}>{n[g]}</button>)}
        <span className="ml-auto flex items-center gap-1" role="group" aria-label={T.textLang[g]}>{LANGS.map((k) => <button key={k} type="button" aria-pressed={tl === k} onClick={() => setTl(k)} className={cn("h-9 rounded-md px-3 text-xs uppercase", tl === k ? "bg-[#B08D57] text-black" : "border border-black/10 dark:border-white/15")}>{k}</button>)}</span>
      </div>

      {tab === "mix" && (
        <Card title={`${T.tabM[g]} · ${signs[sign]}`}>
          <p className="text-sm text-black/60 dark:text-white/60">{T.mixX[g]}</p>
          <div className="mt-4 flex flex-wrap gap-2">{v.models.map((m) => { const on = MIX_PARTS.every((k) => modelFor(v, sign, k).id === m.id); return <button key={m.id} type="button" aria-pressed={on} onClick={() => take(MIX_PARTS, m.id)} className={pill(on)}>{T.allFrom[g]} {T.model[g].toLowerCase()} {m.id[1]}</button>; })}</div>
          {MIX_PARTS.map((k) => (
            <fieldset key={k} className="mt-8 border-t border-black/10 pt-5 dark:border-white/10">
              <legend className="sr-only">{T.parts[k][g][0]}</legend>
              <p className="font-medium">{T.parts[k][g][0]}</p>
              <p className="mt-0.5 text-sm text-black/60 dark:text-white/60">{T.parts[k][g][1]}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {v.models.map((m) => {
                  const on = modelFor(v, sign, k).id === m.id;
                  return (
                    <button key={m.id} type="button" role="radio" aria-checked={on} aria-label={`${T.parts[k][g][0]}: ${label(m)}`} onClick={() => take([k], m.id)} className={cn("rounded-xl border p-3 text-left transition", on ? "border-[#B08D57] bg-[#B08D57]/10 ring-1 ring-[#B08D57]" : "border-black/10 hover:border-[#B08D57] dark:border-white/15")}>
                      <span className="mb-2.5 flex items-center gap-2 text-sm"><span aria-hidden className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[11px]", on ? "border-[#B08D57] bg-[#B08D57] text-black" : "border-current/30")}>{on ? "✓" : ""}</span><span className="truncate">{label(m)}</span></span>
                      <PartPreview part={k} m={m} s={sign} g={g} />
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </Card>
      )}

      {(tab === "palette" || tab === "fabrics") && (
        <div>
          <p className={labelClass}>{T.editing[g]}</p>
          <div className="flex flex-wrap gap-2">{v.models.map((m) => <button key={m.id} type="button" aria-pressed={ed === m.id} onClick={() => setEd(m.id)} className={pill(ed === m.id)}>{label(m)}</button>)}</div>
          {modelFor(v, sign, tab === "palette" ? "colours" : "fabrics").id !== ed && <p className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">{T.notShown[g]}</p>}
        </div>
      )}

      {tab === "palette" && (
        <Card title={`${T.tabP[g]} · ${signs[sign]}`} action={cur.palette[sign] ? <button type="button" onClick={() => drop("palette")} className={btnGhost}>{T.resetSign[g]}</button> : undefined}>
          <ul className="space-y-3">
            {p.colours.map((c, i) => {
              const type = c.img !== undefined ? "photo" : (c.fx ?? "plain");
              return (
                <li key={i} className="rounded-xl border border-black/10 p-3 dark:border-white/15">
                  <div className="flex items-start gap-3">
                    <span aria-hidden className="h-20 w-14 shrink-0 rounded-lg border border-black/10 dark:border-white/15" style={swatchStyle(c)} />
                    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <Field label={`${T.name[g]} · ${tl.toUpperCase()}`}><input value={c.name[tl]} maxLength={60} onChange={(e) => col(i, { name: { ...c.name, [tl]: e.target.value } })} className={inputClass} /></Field>
                      <Colour label={T.colour[g]} value={c.hex} onChange={(x) => col(i, { hex: x })} />
                      <Field label={T.type[g]}><select value={type} onChange={(e) => { const k = e.target.value; col(i, k === "plain" ? { img: undefined, fx: undefined, hex2: undefined } : k === "photo" ? { img: c.img ?? "", fx: undefined } : { img: undefined, fx: k as SwatchFx, hex2: c.hex2 ?? "#FFFFFF" }); }} className={inputClass}>{(Object.keys(T.fx) as (keyof typeof T.fx)[]).map((k) => <option key={k} value={k}>{T.fx[k][g]}</option>)}</select></Field>
                      {c.fx && <Colour label={T.second[g]} value={c.hex2 ?? "#FFFFFF"} onChange={(x) => col(i, { hex2: x })} />}
                    </div>
                  </div>
                  {type === "photo" && <div className="mt-3"><ImageUploader value={c.img ? [c.img] : []} onChange={(x) => col(i, { img: x[x.length - 1] ?? "" })} folder="venus" max={1} labels={up} /></div>}
                  <div className="mt-3 flex justify-end">{tools(i, p.colours.length, moveCol, () => dropCol(i))}</div>
                </li>
              );
            })}
          </ul>
          <button type="button" disabled={p.colours.length >= 10} onClick={() => setP({ colours: [...p.colours, { hex: "#C9A46A", name: { ...empty } }] })} className={cn(btnGhost, "mt-3")}>+ {T.add[g]}</button>

          <h3 className="mt-8 text-sm font-medium">{T.core[g]}</h3>
          <p className="text-xs text-black/50 dark:text-white/50">{T.coreX[g]}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {T.core3[g].map((n, k) => <Field key={n} label={n}><span className="flex gap-2"><span aria-hidden className="h-10 w-10 shrink-0 rounded-md border border-black/10 dark:border-white/15" style={{ background: p.colours[p.core[k]!]?.hex }} /><select value={p.core[k]} onChange={(e) => setP({ core: p.core.map((x, m) => (m === k ? Number(e.target.value) : x)) as PalettePart["core"] })} className={cn(inputClass, "min-w-0")}>{p.colours.map((c, i) => <option key={i} value={i}>{c.name[g] || c.hex}</option>)}</select></span></Field>)}
          </div>

          <h3 className="mt-8 text-sm font-medium">{T.mixes[g]}</h3>
          <p className="text-xs text-black/50 dark:text-white/50">{T.mixesX[g]}</p>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {p.mixes.map((m, k) => (
              <li key={k} className="rounded-xl border border-black/10 p-3 dark:border-white/15">
                <span aria-hidden className="flex h-12 overflow-hidden rounded-lg">{m.map((i, n) => <span key={n} style={{ ...swatchStyle(p.colours[i]!), flexGrow: [6, 3, 1.4, 1][n], flexBasis: 0 }} />)}</span>
                <span className="mt-3 flex flex-wrap items-center gap-1.5">
                  {p.colours.map((c, i) => { const at = m.indexOf(i); return <button key={i} type="button" title={c.name[g] || c.hex} aria-label={c.name[g] || c.hex} aria-pressed={at >= 0} onClick={() => { const n = at >= 0 ? m.filter((x) => x !== i) : m.length < 4 ? [...m, i] : m; if (n.length) setP({ mixes: p.mixes.map((x, y) => (y === k ? n : x)) }); }} className={cn("grid h-9 w-9 place-items-center rounded-full border text-xs font-medium", at >= 0 ? "border-[#B08D57] ring-2 ring-[#B08D57]" : "border-black/15 dark:border-white/20")} style={swatchStyle(c)}>{at >= 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-black/70 text-white">{at + 1}</span>}</button>; })}
                  <button type="button" aria-label={T.remove[g]} onClick={() => setP({ mixes: p.mixes.filter((_, y) => y !== k) })} className="ml-auto h-9 px-2 text-sm text-red-700 dark:text-red-300">✕</button>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" disabled={p.mixes.length >= 8} onClick={() => setP({ mixes: [...p.mixes, [0, 1, 2]] })} className={cn(btnGhost, "mt-3")}>+ {T.addMix[g]}</button>
          <div className="mt-8 grid gap-4">{long(T.quote[g], p.quote, (x) => setP({ quote: x }), 2)}{long(T.text[g], p.text, (x) => setP({ text: x }))}</div>
        </Card>
      )}

      {tab === "fabrics" && (
        <Card title={`${T.tabF[g]} · ${signs[sign]}`} action={cur.fabrics[sign] ? <button type="button" onClick={() => drop("fabrics")} className={btnGhost}>{T.resetSign[g]}</button> : undefined}>
          <ul className="grid gap-3 lg:grid-cols-2">
            {f.fabrics.map((c, i) => (
              <li key={i} className="rounded-xl border border-black/10 p-3 dark:border-white/15">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={`${T.name[g]} · ${tl.toUpperCase()}`}><input value={c.name[tl]} maxLength={60} onChange={(e) => fab(i, { name: { ...c.name, [tl]: e.target.value } })} className={inputClass} /></Field>
                  <Field label={T.effect[g]}><select value={c.kind} onChange={(e) => fab(i, { kind: e.target.value as FabKind })} className={inputClass}>{FAB_KINDS.map((k) => <option key={k} value={k}>{KIND[k][g]}</option>)}</select></Field>
                  <Colour label={T.colour[g]} value={c.hex} onChange={(x) => fab(i, { hex: x })} />
                  <div><span className={labelClass}>{T.photo[g]}</span><ImageUploader value={c.img ? [c.img] : []} onChange={(x) => fab(i, { img: x[x.length - 1] || undefined })} folder="venus" max={1} labels={up} /></div>
                  <Field label={T.extra[g]}><select value={c.extra ?? "none"} onChange={(e) => fab(i, { extra: e.target.value === "none" ? undefined : (e.target.value as FabExtra) })} className={inputClass}>{(["none", ...FAB_EXTRAS] as const).map((k) => <option key={k} value={k}>{T.extras[k][g]}</option>)}</select></Field>
                  {(c.flat || (c.img && !c.img.startsWith("/media/fabrics/"))) && <div><span className={labelClass}>{T.flat[g]}</span><ImageUploader value={c.flat ? [c.flat] : []} onChange={(x) => fab(i, { flat: x[x.length - 1] || undefined })} folder="venus" max={1} labels={{ ...up, help: T.flatHelp[g] }} /></div>}
                </div>
                <div className="mt-3 flex justify-end">{tools(i, f.fabrics.length, (a, b) => setF({ fabrics: swap(f.fabrics, a, b) }), () => setF({ fabrics: f.fabrics.filter((_, n) => n !== i) }))}</div>
              </li>
            ))}
          </ul>
          <button type="button" disabled={f.fabrics.length >= 10} onClick={() => setF({ fabrics: [...f.fabrics, { name: { ...empty }, kind: "satin", hex: "#C9A46A" }] })} className={cn(btnGhost, "mt-3")}>+ {T.addF[g]}</button>
          <div className="mt-8 grid gap-4">{long(T.ftext[g], f.text, (x) => setF({ text: x }))}{long(T.sil[g], f.silhouette, (x) => setF({ silhouette: x }), 2)}{long(T.silText[g], f.silText, (x) => setF({ silText: x }))}</div>
        </Card>
      )}

      {tab === "view" && <Card title={`${T.tabV[g]} · ${signs[sign]}`}><div className="mb-10 grid gap-4 sm:grid-cols-2">{([[T.before, live], [T.after, v]] as const).map(([n, x], i) => <div key={i}><p className="mb-1.5 text-sm">{n[g]}</p><Bar hex={coreOf(x, sign)} className="h-16" /><span aria-hidden className="mt-1.5 flex h-10 gap-1">{paletteOf(x, sign).colours.map((c, k) => <span key={k} className="flex-1 rounded-md" style={swatchStyle(c)} />)}</span></div>)}</div><TraitsView key={sign} traits={localTraits(v, sign, tl)} /></Card>}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:left-64 dark:border-white/10 dark:bg-[#111014]/95">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          <p className={cn("min-w-0 flex-1 text-sm", dirty ? "text-[#8A6A33] dark:text-[#C6A15B]" : "text-black/50 dark:text-white/50")}>{dirty ? T.dirty[g] : T.clean[g]}</p>
          {dirty && <button type="button" onClick={() => setV(live)} className={btnGhost}>{T.undo[g]}</button>}
          <button type="button" disabled={!dirty || busy} onClick={() => void save()} className={btnPrimary}>{T.save[g]}</button>
        </div>
      </div>
    </div>
  );
}
