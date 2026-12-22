"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { VenusTraits as TraitsView } from "@/components/venus/VenusTraits";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { FAB_EXTRAS, FAB_KINDS, swatchStyle, type Base, type Fab, type FabExtra, type FabKind, type FabricPart, type L3, type Layer, type PalettePart, type Swatch, type SwatchFx, type TraitPreset, type VenusTraits } from "@/lib/venus-traits";
import { fabricOf, localTraits, paletteOf } from "@/lib/venus-traits-server";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, labelClass, textareaClass } from "./ui";

type L = "pl" | "en" | "it";
type Scope = "palette" | "fabrics" | "both";
const T = {
  save: { pl: "Zapisz na stronie", en: "Save to the site", it: "Salva sul sito" }, saved: { pl: "Zapisano. Strona pokaże to za chwilę.", en: "Saved. The site shows it in a moment.", it: "Salvato. Il sito lo mostra tra un attimo." },
  dirty: { pl: "Niezapisane", en: "Not saved yet", it: "Da salvare" }, clean: { pl: "Wszystko zapisane", en: "Everything saved", it: "Tutto salvato" }, undo: { pl: "Cofnij", en: "Discard", it: "Annulla" },
  start: { pl: "Od czego zacząć", en: "Where to start from", it: "Da dove partire" },
  startLead: { pl: "Wybierz, co ma się zmienić, potem wersję. Nic nie trafia na stronę, dopóki nie zapiszesz.", en: "Choose what should change, then the version. Nothing reaches the site until you save.", it: "Scegli che cosa cambiare, poi la versione. Sul sito non arriva nulla finché non salvi." },
  scope: { palette: { pl: "Tylko palety", en: "Palettes only", it: "Solo palette" }, fabrics: { pl: "Tylko tkaniny", en: "Fabrics only", it: "Solo tessuti" }, both: { pl: "Palety i tkaniny", en: "Palettes and fabrics", it: "Palette e tessuti" } },
  guide: { pl: "Domyślna", en: "Default", it: "Predefinito" }, guideX: { pl: "12 kart «Edycja garderoby»: 6 kolorów i wzorów oraz 6 żywych tkanin na znak.", en: "The 12 «Wardrobe edition» sheets: 6 colours and patterns and 6 living fabrics per sign.", it: "Le 12 schede «Edizione guardaroba»: 6 colori e fantasie e 6 tessuti vivi per segno." },
  origin: { pl: "Oryginał", en: "Origin", it: "Origine" }, originX: { pl: "Przywraca stronę dokładnie taką, jaka była do 22 grudnia 2026: 3 kolory i 3 tkaniny na znak, bez zdjęć.", en: "Brings back the site exactly as it was until 22 December 2026: 3 colours and 3 fabrics per sign, no photos.", it: "Riporta il sito esattamente com'era fino al 22 dicembre 2026: 3 colori e 3 tessuti per segno, senza foto." },
  inUse: { pl: "w użyciu", en: "in use", it: "in uso" }, edited: { pl: "zmienione", en: "edited", it: "modificato" },
  presets: { pl: "Twoje wersje", en: "Your presets", it: "I tuoi preset" }, noPresets: { pl: "Nie masz jeszcze zapisanych wersji.", en: "No presets yet.", it: "Non hai ancora preset." }, presetName: { pl: "Nazwa, np. Wiosna 2027", en: "Name, e.g. Spring 2027", it: "Nome, per esempio Primavera 2027" }, addPreset: { pl: "Zapisz obecny stan jako wersję", en: "Save the current state as a preset", it: "Salva lo stato attuale come preset" }, use: { pl: "Użyj", en: "Use", it: "Usa" }, del: { pl: "Usuń", en: "Delete", it: "Elimina" }, sure: { pl: "Na pewno usunąć?", en: "Delete for sure?", it: "Eliminare davvero?" },
  loaded: { pl: "Wczytano. Sprawdź i zapisz.", en: "Loaded. Check it, then save.", it: "Caricato. Controlla e poi salva." },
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

/** Palettes and fabrics of the twelve signs, with the default, the origin and named presets. */
export function VenusTraitsEditor({ initial, signs }: { initial: VenusTraits; signs: Record<string, string> }) {
  const loc = useLocale();
  const g = (["pl", "en", "it"].includes(loc) ? loc : "en") as L;
  const toast = useToast();
  const [live, setLive] = useState(initial);
  const [v, setV] = useState(initial);
  const [sign, setSign] = useState<Sign>("aries");
  const [tab, setTab] = useState<"palette" | "fabrics" | "view">("palette");
  const [tl, setTl] = useState<L>(g);
  const [scope, setScope] = useState<Scope>("both");
  const [name, setName] = useState("");
  const [sure, setSure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = useMemo(() => JSON.stringify(v) !== JSON.stringify(live), [v, live]);
  useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, [dirty]);

  const p = paletteOf(v.palette, sign), f = fabricOf(v.fabrics, sign);
  const setP = (x: Partial<PalettePart>) => setV((s) => ({ ...s, palette: { ...s.palette, signs: { ...s.palette.signs, [sign]: { ...paletteOf(s.palette, sign), ...x } } } }));
  const setF = (x: Partial<FabricPart>) => setV((s) => ({ ...s, fabrics: { ...s.fabrics, signs: { ...s.fabrics.signs, [sign]: { ...fabricOf(s.fabrics, sign), ...x } } } }));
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
  const base = (b: Base) => { setV((s) => ({ ...s, ...(scope !== "fabrics" ? { palette: { base: b, signs: {} } } : {}), ...(scope !== "palette" ? { fabrics: { base: b, signs: {} } } : {}) })); toast(T.loaded[g], "ok"); };
  const usePreset = (x: TraitPreset) => { setV((s) => ({ ...s, ...(x.palette ? { palette: x.palette } : {}), ...(x.fabrics ? { fabrics: x.fabrics } : {}) })); toast(T.loaded[g], "ok"); };
  // Presets are kept at once, without publishing the rest of what is being edited.
  const presets = async (list: TraitPreset[]) => { const next = { ...live, presets: list }; setBusy(true); const r = await setSetting("venus_traits", next); setBusy(false); if (!r.ok) return toast(r.error ?? "error", "error"); setLive(next); setV((s) => ({ ...s, presets: list })); toast(T.saved[g], "ok"); };
  const addPreset = () => { const n = name.trim(); if (!n) return; setName(""); void presets([{ id: Date.now().toString(36), name: n, date: new Date().toISOString(), kind: scope, ...(scope !== "fabrics" ? { palette: v.palette } : {}), ...(scope !== "palette" ? { fabrics: v.fabrics } : {}) }, ...v.presets]); };
  const isBase = (b: Base) => { const ok = (x: Layer<unknown>) => x.base === b && !Object.keys(x.signs).length; return (scope === "fabrics" || ok(v.palette)) && (scope === "palette" || ok(v.fabrics)); };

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
      <Card title={T.start[g]}>
        <p className="mb-4 text-sm text-black/60 dark:text-white/60">{T.startLead[g]}</p>
        <div className="hov-noscrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">{(["both", "palette", "fabrics"] as Scope[]).map((k) => <button key={k} type="button" aria-pressed={scope === k} onClick={() => setScope(k)} className={pill(scope === k)}>{T.scope[k][g]}</button>)}</div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {([["guide", T.guide, T.guideX], ["origin", T.origin, T.originX]] as const).map(([b, n, x]) => (
            <button key={b} type="button" onClick={() => base(b)} aria-pressed={isBase(b)} className={cn("rounded-xl border p-4 text-left transition hover:border-[#B08D57]", isBase(b) ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
              <span className="flex items-center justify-between gap-3"><span className="font-medium">{n[g]}</span>{isBase(b) && <span className="rounded-full bg-[#B08D57] px-2 py-0.5 text-[11px] text-black">{T.inUse[g]}</span>}</span>
              <span className="mt-1 block text-sm text-black/60 dark:text-white/60">{x[g]}</span>
              <span aria-hidden className="mt-3 flex h-5 overflow-hidden rounded">{SIGNS.map((s) => <span key={s} className="flex-1" style={{ background: paletteOf({ base: b, signs: {} }, s).colours[b === "guide" ? 0 : 1]!.hex }} />)}</span>
            </button>
          ))}
        </div>
        <p className={cn(labelClass, "mt-6")}>{T.presets[g]}</p>
        {v.presets.length === 0 ? <p className="text-sm text-black/50 dark:text-white/50">{T.noPresets[g]}</p> : (
          <ul className="space-y-2">
            {v.presets.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-black/10 p-3 dark:border-white/15">
                <span className="min-w-0 flex-1 basis-40"><span className="block truncate text-sm font-medium">{x.name}</span><span className="block text-xs text-black/50 dark:text-white/50">{T.scope[x.kind][g]}{x.date && ` · ${new Date(x.date).toLocaleDateString(g)}`}</span></span>
                <button type="button" onClick={() => usePreset(x)} className={btnGhost}>{T.use[g]}</button>
                <button type="button" disabled={busy} onClick={() => { if (sure !== x.id) { setSure(x.id); setTimeout(() => setSure(null), 4000); return; } setSure(null); void presets(v.presets.filter((y) => y.id !== x.id)); }} className={btnDanger}>{sure === x.id ? T.sure[g] : T.del[g]}</button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addPreset()} placeholder={T.presetName[g]} className={inputClass} />
          <button type="button" disabled={busy || !name.trim()} onClick={addPreset} className={cn(btnGhost, "h-auto min-h-10 shrink-0 py-2")}>{T.addPreset[g]}: {T.scope[scope][g].toLowerCase()}</button>
        </div>
      </Card>

      <div>
        <p className={labelClass}>{T.sign[g]}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {SIGNS.map((s) => {
            const on = s === sign, ed = !!v.palette.signs[s] || !!v.fabrics.signs[s];
            return (
              <button key={s} type="button" aria-pressed={on} onClick={() => setSign(s)} className={cn("min-w-0 rounded-xl border p-2.5 text-left transition", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 bg-white hover:border-[#B08D57] dark:border-white/15 dark:bg-white/[0.03]")}>
                <span className="flex items-center gap-1.5 text-sm"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 shrink-0 text-[#B08D57]" /><span className="truncate">{signs[s]}</span></span>
                <span aria-hidden className="mt-2 flex h-4 overflow-hidden rounded">{paletteOf(v.palette, s).colours.map((c, i) => <span key={i} className="flex-1" style={swatchStyle(c)} />)}</span>
                <span className="mt-1 block h-4 text-[11px] text-black/50 dark:text-white/50">{ed ? T.edited[g] : ""}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {([["palette", T.tabP], ["fabrics", T.tabF], ["view", T.tabV]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={pill(tab === k)}>{n[g]}</button>)}
        <span className="ml-auto flex items-center gap-1" role="group" aria-label={T.textLang[g]}>{LANGS.map((k) => <button key={k} type="button" aria-pressed={tl === k} onClick={() => setTl(k)} className={cn("h-9 rounded-md px-3 text-xs uppercase", tl === k ? "bg-[#B08D57] text-black" : "border border-black/10 dark:border-white/15")}>{k}</button>)}</span>
      </div>

      {tab === "palette" && (
        <Card title={`${T.tabP[g]} · ${signs[sign]}`} action={v.palette.signs[sign] ? <button type="button" onClick={() => setV((s) => { const n = { ...s.palette.signs }; delete n[sign]; return { ...s, palette: { ...s.palette, signs: n } }; })} className={btnGhost}>{T.resetSign[g]}</button> : undefined}>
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
        <Card title={`${T.tabF[g]} · ${signs[sign]}`} action={v.fabrics.signs[sign] ? <button type="button" onClick={() => setV((s) => { const n = { ...s.fabrics.signs }; delete n[sign]; return { ...s, fabrics: { ...s.fabrics, signs: n } }; })} className={btnGhost}>{T.resetSign[g]}</button> : undefined}>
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

      {tab === "view" && <Card title={`${T.tabV[g]} · ${signs[sign]}`}><TraitsView key={sign} traits={localTraits(v, sign, tl)} /></Card>}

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
