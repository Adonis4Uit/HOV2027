"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Image studio of AI Venus Studio: every image model of NanoGPT, ArliAI and the free services (read live), size,
 * how many, steps, guidance, seed, negative prompt, a reference photo (upload or library) for img2img, house style
 * (Venus + AI) or raw (Pure AI), effects saved as a new image, upscale, prompts saved in the archive with their
 * results. Light and dark.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon as SIcon } from "./Icon";
import { useLocale } from "next-intl";
import { aiImage, aiImgModels, aiSaveImage, aiUpscale, askAi, photoData, type AiImg, type ImgModel } from "@/lib/ai-client";
import { libUpdate, libUpload, pickMedia, pickPrompt, promptQuick } from "@/lib/ai-library";
import { vaultOn } from "@/lib/ai-vault";
import { MakePrivate, PrivateNote, PrivateToggle } from "./Vault";
import { AI_IMAGE_SIZES, modeOf, type AiMode, type AiSettings } from "@/lib/ai-settings";
import { BillLegend, BillTag, ProviderFilter, provName } from "./BillTag";
import { ModelChip } from "./ModelChip";
import { BILL_DOT, BILL_TEXT, modelBill, useBill } from "@/lib/ai-bill";

const T = {
  en: {
    prompt: "Describe the image", ph: "e.g. a vintage boutique window in Warsaw at dusk, warm light, silk dresses, film photo", neg: "Negative prompt (what to avoid)", improve: "Improve the prompt", fromP: "From prompts", saveP: "Save prompt", savedP: "Saved in the prompts",
    model: "Model", auto: "Automatic (saved order)", all: "All", free: "Free / included", nsfw: "18+", i2i: "Accepts a photo", search: "Search models",
    size: "Format", n: "How many", steps: "Steps", cfg: "Guidance", seed: "Seed (empty = random)", strength: "How much to change the photo", album: "Album",
    ref: "Reference photo", up: "Upload", lib: "Library", rm: "Remove", go: "Create", busy: "Creating…", venus: "Venus + AI", pure: "Pure AI", modeH: "Venus + AI adds the house image style; Pure AI uses your prompt as it is.",
    results: "Results", none: "Your images will appear here.", fav: "Favourite", upx: "Upscale ×2", asRef: "Use as reference", again: "Again", open: "Open", fx: "Effects", fxSave: "Save as new image", fxReset: "Reset", cost: "cost", hypo: "hypothetical", freeC: "free", sec: "s", err: "No image",
    fxn: { brightness: "Brightness", contrast: "Contrast", saturate: "Saturation", sepia: "Vintage", grayscale: "Black & white", hue: "Hue", blur: "Blur", warm: "Warmth" } as Record<string, string>,
    styles: [["Editorial", "editorial fashion photograph, soft natural light, 35mm film grain, muted vintage palette"], ["Flat-lay", "flat lay on linen, top view, soft shadows, minimal, warm neutral tones"], ["Tarot", "art nouveau tarot card illustration, gold line work, deep plum and ivory, ornamental border"], ["Emblem", "minimal gold emblem on dark plum background, centered, elegant, vector style"], ["Moodboard", "collage moodboard of fabrics, photos and colour swatches, editorial layout"], ["Night sky", "starry night sky over an old European city, dreamy, deep blue and gold"], ["Studio", "clean studio photo, seamless backdrop, softbox light, high detail"], ["Film still", "cinematic film still, anamorphic lens, moody colour grade"]],
  },
  it: {
    prompt: "Descrivi l'immagine", ph: "es. vetrina di una boutique vintage a Varsavia al tramonto, luce calda, abiti di seta, foto su pellicola", neg: "Prompt negativo (cosa evitare)", improve: "Migliora il prompt", fromP: "Dai prompt", saveP: "Salva il prompt", savedP: "Salvato nei prompt",
    model: "Modello", auto: "Automatico (ordine salvato)", all: "Tutti", free: "Gratis / inclusi", nsfw: "18+", i2i: "Accetta una foto", search: "Cerca modelli",
    size: "Formato", n: "Quante", steps: "Passi", cfg: "Guida", seed: "Seed (vuoto = casuale)", strength: "Quanto cambiare la foto", album: "Album",
    ref: "Foto di riferimento", up: "Carica", lib: "Libreria", rm: "Togli", go: "Crea", busy: "Sto creando…", venus: "Venus + IA", pure: "IA pura", modeH: "Venus + IA aggiunge lo stile immagine della casa; IA pura usa il tuo prompt così com'è.",
    results: "Risultati", none: "Qui appariranno le tue immagini.", fav: "Preferita", upx: "Ingrandisci ×2", asRef: "Usa come riferimento", again: "Ancora", open: "Apri", fx: "Effetti", fxSave: "Salva come nuova immagine", fxReset: "Azzera", cost: "costo", hypo: "ipotetico", freeC: "gratis", sec: "s", err: "Nessuna immagine",
    fxn: { brightness: "Luminosità", contrast: "Contrasto", saturate: "Saturazione", sepia: "Vintage", grayscale: "Bianco e nero", hue: "Tonalità", blur: "Sfocatura", warm: "Calore" } as Record<string, string>,
    styles: [["Editoriale", "editorial fashion photograph, soft natural light, 35mm film grain, muted vintage palette"], ["Flat-lay", "flat lay on linen, top view, soft shadows, minimal, warm neutral tones"], ["Tarocco", "art nouveau tarot card illustration, gold line work, deep plum and ivory, ornamental border"], ["Emblema", "minimal gold emblem on dark plum background, centered, elegant, vector style"], ["Moodboard", "collage moodboard of fabrics, photos and colour swatches, editorial layout"], ["Cielo notturno", "starry night sky over an old European city, dreamy, deep blue and gold"], ["Studio", "clean studio photo, seamless backdrop, softbox light, high detail"], ["Film", "cinematic film still, anamorphic lens, moody colour grade"]],
  },
  pl: {
    prompt: "Opisz obraz", ph: "np. witryna butiku vintage w Warszawie o zmierzchu, ciepłe światło, jedwabne suknie, zdjęcie na kliszy", neg: "Opis negatywny (czego unikać)", improve: "Popraw opis", fromP: "Z opisów", saveP: "Zapisz opis", savedP: "Zapisano w opisach",
    model: "Model", auto: "Automatycznie (zapisana kolejność)", all: "Wszystkie", free: "Darmowe / w planie", nsfw: "18+", i2i: "Przyjmuje zdjęcie", search: "Szukaj modeli",
    size: "Format", n: "Ile", steps: "Kroki", cfg: "Guidance", seed: "Seed (puste = losowy)", strength: "Jak bardzo zmienić zdjęcie", album: "Album",
    ref: "Zdjęcie odniesienia", up: "Prześlij", lib: "Biblioteka", rm: "Usuń", go: "Utwórz", busy: "Tworzę…", venus: "Venus + AI", pure: "Czyste AI", modeH: "Venus + AI dodaje styl obrazów domu; czyste AI używa opisu bez zmian.",
    results: "Wyniki", none: "Tu pojawią się twoje obrazy.", fav: "Ulubiony", upx: "Powiększ ×2", asRef: "Użyj jako odniesienia", again: "Jeszcze raz", open: "Otwórz", fx: "Efekty", fxSave: "Zapisz jako nowy obraz", fxReset: "Wyzeruj", cost: "koszt", hypo: "hipotetyczny", freeC: "darmowe", sec: "s", err: "Brak obrazu",
    fxn: { brightness: "Jasność", contrast: "Kontrast", saturate: "Nasycenie", sepia: "Vintage", grayscale: "Czarno-białe", hue: "Odcień", blur: "Rozmycie", warm: "Ciepło" } as Record<string, string>,
    styles: [["Redakcyjny", "editorial fashion photograph, soft natural light, 35mm film grain, muted vintage palette"], ["Flat-lay", "flat lay on linen, top view, soft shadows, minimal, warm neutral tones"], ["Tarot", "art nouveau tarot card illustration, gold line work, deep plum and ivory, ornamental border"], ["Emblemat", "minimal gold emblem on dark plum background, centered, elegant, vector style"], ["Moodboard", "collage moodboard of fabrics, photos and colour swatches, editorial layout"], ["Nocne niebo", "starry night sky over an old European city, dreamy, deep blue and gold"], ["Studio", "clean studio photo, seamless backdrop, softbox light, high detail"], ["Kadr filmowy", "cinematic film still, anamorphic lens, moody colour grade"]],
  },
};
type Out = AiImg & { model?: string; ms?: number; cost?: number | null; est?: number | null; billing?: string; prompt?: string };
type Fx = { brightness: number; contrast: number; saturate: number; sepia: number; grayscale: number; hue: number; blur: number; warm: number };
const FX0: Fx = { brightness: 100, contrast: 100, saturate: 100, sepia: 0, grayscale: 0, hue: 0, blur: 0, warm: 0 };
const FXR: Record<keyof Fx, [number, number]> = { brightness: [40, 180], contrast: [40, 180], saturate: [0, 220], sepia: [0, 100], grayscale: [0, 100], hue: [-180, 180], blur: [0, 8], warm: [0, 60] };
const filterOf = (f: Fx) => `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturate}%) sepia(${Math.min(100, f.sepia + f.warm * 0.5)}%) grayscale(${f.grayscale}%) hue-rotate(${f.hue - f.warm * 0.15}deg) blur(${f.blur}px)`;
const field = "mt-1 h-10 w-full min-w-0 rounded-lg border border-black/10 bg-transparent px-2.5 text-sm dark:border-white/15";
const usd = (n: number) => `$${n < 0.01 ? n.toFixed(4) : n.toFixed(3)}`;

export function ImageStudio({ ai, seed, refUrl }: { ai: AiSettings; seed?: string; refUrl?: string }) {
  const locale = useLocale();
  const t = T[(locale as keyof typeof T)] ?? T.en;
  const [prompt, setPrompt] = useState(seed ?? "");
  const [neg, setNeg] = useState("");
  const [style, setStyle] = useState("");
  const [mode, setMode] = useState<AiMode>(modeOf(ai.brain, "image"));
  const [cat, setCat] = useState<ImgModel[] | null>(null);
  const [mq, setMq] = useState("");
  const [mf, setMf] = useState<"all" | "free" | "nsfw" | "i2i">("all");
  const [mp, setMp] = useState("");
  const bctx = useBill();
  const [model, setModel] = useState("");
  const [size, setSize] = useState(ai.imageSize);
  const [n, setN] = useState(1);
  const [steps, setSteps] = useState("");
  const [cfg, setCfg] = useState("");
  const [seedV, setSeedV] = useState("");
  const [strength, setStrength] = useState(0.6);
  const [album, setAlbum] = useState("");
  const [ref, setRef] = useState<{ data: string; url?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [out, setOut] = useState<Out[]>([]);
  const [fxFor, setFxFor] = useState<Out | null>(null);
  const [fx, setFx] = useState<Fx>(FX0);
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => { void aiImgModels("all").then((r) => setCat("models" in r && r.models ? r.models : [])); }, []);
  useEffect(() => { if (seed) setPrompt(seed); }, [seed]);
  useEffect(() => { if (refUrl) void photoData(refUrl, 1280).then((d) => d && setRef({ data: d, url: refUrl })); }, [refUrl]);
  const cur = cat?.find((m) => m.id === model);
  const models = useMemo(() => {
    const s = mq.trim().toLowerCase();
    return (cat ?? []).filter((m) => (mf === "all" || (mf === "free" ? ["free", "sub", "trial"].includes(modelBill(m.id, { price: m.price, image: true }, bctx)) : mf === "nsfw" ? m.nsfw : m.i2i)) && (!s || `${m.id} ${m.name} ${m.maker} ${provName(m.provider)}`.toLowerCase().includes(s)));
  }, [cat, mq, mf, bctx]);
  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const m of models) c[m.provider] = (c[m.provider] ?? 0) + 1; return c; }, [models]);
  const shown = useMemo(() => (mp ? models.filter((m) => m.provider === mp) : models), [models, mp]);
  const groups = useMemo(() => { const g: Record<string, ImgModel[]> = {}; for (const m of shown) (g[m.provider] ??= []).push(m); return Object.entries(g); }, [shown]);
  const sizes = cur?.sizes?.length ? cur.sizes : AI_IMAGE_SIZES.map(([v]) => v);

  const go = async () => {
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setErr("");
    const full = style ? `${prompt.trim()}. ${style}` : prompt.trim();
    const r = await aiImage({ prompt: full, size, model: model || undefined, negative: neg || undefined, n, steps: steps ? Number(steps) : undefined, cfg: cfg ? Number(cfg) : undefined, seed: seedV ? Number(seedV) : undefined, init: ref?.data, strength: ref ? strength : undefined, album: album || undefined, nsfw: !!cur?.nsfw, source: "images", mode, raw: mode === "pure" });
    setBusy(false);
    if (!r.ok) { setErr(`${t.err}: ${r.error}${"tried" in r && r.tried?.length ? ` · ${r.tried.join(" | ")}` : ""}`); return; }
    const each = r.images.length || 1;
    const add: Out[] = r.images.map((x) => ({ ...x, model: r.model, ms: r.ms, prompt: full, cost: r.cost != null ? r.cost / each : null, est: r.est != null ? r.est / each : null, billing: r.billing }));
    setOut((o) => [...add, ...o].slice(0, 60));
    if (!vaultOn()) void promptQuick({ prompt: prompt.trim(), negative: neg, kind: "image", model: r.model, params: { size, n, steps, cfg, seed: seedV, style, strength: ref ? strength : undefined, mode }, refs: ref?.url ? [{ url: ref.url }] : [], results: add.map((x) => ({ id: x.id, url: x.url })), source: "images" }).catch(() => null);
  };
  const improve = async () => {
    if (!prompt.trim()) return;
    setBusy(true);
    const r = await askAi("write", [{ role: "user", content: `Rewrite this as one rich English prompt for an image generator (subject, setting, light, lens, palette, mood), max 80 words, no quotes:\n${prompt}` }], locale, undefined, { place: "image", mode });
    setBusy(false);
    if (r.ok) setPrompt(r.reply.replace(/^["']|["']$/g, "").trim());
  };
  const setRefFile = async (f?: File) => {
    if (!f) return;
    const d = await photoData(f, 1280);
    if (!d) return;
    setRef({ data: d });
    const saved = await libUpload(d, { source: "images", name: f.name });
    if (saved) setRef({ data: d, url: saved.url });
  };
  const saveFx = async () => {
    if (!fxFor) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = fxFor.url;
    await img.decode().catch(() => null);
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext("2d")!;
    g.filter = filterOf(fx);
    g.drawImage(img, 0, 0);
    const r = await aiSaveImage(c.toDataURL("image/jpeg", 0.92), { prompt: fxFor.prompt, parent: fxFor.id, effects: JSON.stringify(fx) });
    if (r.ok) { setOut((o) => [{ ...r.images[0]!, prompt: fxFor.prompt, model: "studio:edit" }, ...o]); setFxFor(null); setFx(FX0); } else setNote(r.error);
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,420px)_1fr]">
      <section className="min-w-0 space-y-3 rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
        <label className="block text-[11px]">{t.prompt}<textarea rows={5} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t.ph} className="mt-1 w-full rounded-lg border border-black/10 bg-transparent p-2.5 text-sm dark:border-white/15" /></label>
        <div className="flex flex-wrap gap-1.5">
          {t.styles.map(([nm, s]) => <button key={nm} type="button" onClick={() => setStyle(style === s ? "" : s!)} className={`h-8 rounded-full px-3 text-xs ${style === s ? "bg-[#B08D57] text-white" : "border border-black/10 dark:border-white/15"}`}>{nm}</button>)}
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button type="button" onClick={() => void improve()} disabled={busy || !prompt.trim()} className="h-9 rounded-full border border-black/10 px-3 disabled:opacity-50 dark:border-white/15">✦ {t.improve}</button>
          <button type="button" onClick={async () => { const p = await pickPrompt("image"); if (p) { setPrompt(p.prompt); setNeg(p.negative); if (p.model) setModel(p.model); if (p.refs?.[0]) void photoData(p.refs[0].url, 1280).then((d) => d && setRef({ data: d, url: p.refs[0]!.url })); } }} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">✎ {t.fromP}</button>
          <button type="button" disabled={!prompt.trim()} onClick={async () => { await promptQuick({ prompt: prompt.trim(), negative: neg, kind: "image", model, params: { size, n, steps, cfg, style, mode }, refs: ref?.url ? [{ url: ref.url }] : [], source: "images" }).catch(() => null); setNote(t.savedP); setTimeout(() => setNote(""), 1800); }} className="h-9 rounded-full border border-black/10 px-3 disabled:opacity-50 dark:border-white/15">★ {t.saveP}</button>
        </div>
        <label className="block text-[11px]">{t.neg}<input value={neg} onChange={(e) => setNeg(e.target.value)} className={field} /></label>

        <div className="rounded-xl border border-dashed border-black/15 p-3 dark:border-white/20">
          <p className="text-[11px]">{t.ref}</p>
          {ref ? (
            <div className="mt-2 flex items-start gap-3">
              <img src={ref.data} alt="" className="h-24 w-24 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <label className="block text-[11px]">{t.strength}: {Math.round(strength * 100)}%<input type="range" min={0.1} max={1} step={0.05} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="mt-1 w-full accent-[#B08D57]" /></label>
                {cur && !cur.i2i && <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-300"><SIcon name="info" size={14} className="mr-1 inline-block align-[-2px]" />{t.i2i}: ✗</p>}
                <button type="button" onClick={() => setRef(null)} className="mt-2 text-xs underline">{t.rm}</button>
              </div>
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void setRefFile(e.target.files?.[0]); e.target.value = ""; }} />
              <button type="button" onClick={() => file.current?.click()} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">⤒ {t.up}</button>
              <button type="button" onClick={async () => { const l = await pickMedia({ max: 1, source: "images" }); if (l[0]) { const d = await photoData(l[0].url, 1280); if (d) setRef({ data: d, url: l[0].url }); } }} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15"><SIcon name="images" size={14} className="mr-1 inline-block align-[-2px]" />{t.lib}</button>
            </div>
          )}
        </div>

        <div>
          <p className="text-[11px]">{t.model}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {(["all", "free", "i2i", "nsfw"] as const).map((k) => <button key={k} type="button" onClick={() => setMf(k)} className={`h-8 rounded-full px-3 text-xs ${mf === k ? "bg-[#17151A] text-white dark:bg-[#E8D4A8] dark:text-[#1c1424]" : "border border-black/10 dark:border-white/15"}`}>{k === "all" ? t.all : k === "free" ? t.free : k === "i2i" ? t.i2i : t.nsfw}</button>)}
          </div>
          <input type="search" value={mq} onChange={(e) => setMq(e.target.value)} placeholder={t.search} className={field} />
          <ProviderFilter counts={counts} value={mp} onChange={(v) => { setMp(v); if (v && model && cur?.provider !== v) setModel(""); }} className="mt-2" />
          <BillLegend className="mt-2" />
          <select value={model} onChange={(e) => setModel(e.target.value)} className={field}>
            <option value="">{t.auto}</option>
            {groups.map(([p, list]) => {
              const B = BILL_TEXT[locale === "it" || locale === "pl" ? locale : "en"]!;
              return (
                <optgroup key={p} label={`${provName(p)} · ${list.length}`}>
                  {list.slice(0, 400).map((m) => { const b = modelBill(m.id, { price: m.price, image: true }, bctx); return <option key={m.id} value={m.id}>{BILL_DOT[b]} {m.name || m.id} · {B[b]}{m.price ? ` · $${m.price}` : ""}{m.nsfw ? " · 18+" : ""}</option>; })}
                </optgroup>
              );
            })}
          </select>
          {model ? <div className="mt-2"><ModelChip id={model} price={cur?.price} image /></div> : mp ? <div className="mt-2 flex items-center gap-1.5 text-[11px] opacity-80">{provName(mp)} <BillTag provider={mp} /></div> : null}
          {cur?.note && <p className="mt-1 text-[10px] break-words opacity-60">{cur.note}</p>}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="min-w-0 text-[11px]">{t.size}<select value={size} onChange={(e) => setSize(e.target.value)} className={field}>{[...new Set([size, ...sizes])].map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
          <label className="min-w-0 text-[11px]">{t.n}<select value={n} onChange={(e) => setN(Number(e.target.value))} className={field}>{[1, 2, 3, 4].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="min-w-0 text-[11px]">{t.steps}<input inputMode="numeric" value={steps} onChange={(e) => setSteps(e.target.value.replace(/\D/g, ""))} placeholder={String(cur?.steps ?? "")} className={field} /></label>
          <label className="min-w-0 text-[11px]">{t.cfg}<input inputMode="decimal" value={cfg} onChange={(e) => setCfg(e.target.value.replace(/[^\d.]/g, ""))} placeholder={String(cur?.cfg ?? "")} className={field} /></label>
          <label className="min-w-0 text-[11px]">{t.seed}<input inputMode="numeric" value={seedV} onChange={(e) => setSeedV(e.target.value.replace(/[^\d-]/g, ""))} className={field} /></label>
          <label className="min-w-0 text-[11px]">{t.album}<input value={album} onChange={(e) => setAlbum(e.target.value)} className={field} /></label>
        </div>

        <div title={t.modeH} className="flex flex-wrap items-center gap-2">
          <span className="inline-flex overflow-hidden rounded-full border border-black/10 text-xs dark:border-white/15">
            {(["venus", "pure"] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={`h-9 px-3 whitespace-nowrap ${mode === m ? "bg-[#B08D57] text-white" : ""}`}>{m === "venus" ? `♀ ${t.venus}` : t.pure}</button>)}
          </span>
          <span className="min-w-0 flex-1 basis-40 text-[10px] leading-snug opacity-60">{t.modeH}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2"><PrivateToggle /></div>
        <PrivateNote />
        <button type="button" onClick={() => void go()} disabled={busy || !prompt.trim()} className="h-12 w-full rounded-xl bg-[linear-gradient(135deg,#B08D57,#6B4E7A)] text-sm font-medium text-white disabled:opacity-50">{busy ? t.busy : `✦ ${t.go}`}</button>
        {err && <p className="text-xs break-words text-red-600 dark:text-red-300">{err}</p>}
        {note && <p className="text-xs text-emerald-600 dark:text-emerald-300">{note}</p>}
      </section>

      <section className="min-w-0">
        <h3 className="mb-3 font-display text-xl">{t.results}</h3>
        {busy && <div className="mb-3 h-1 overflow-hidden rounded bg-black/10 dark:bg-white/10"><div className="h-full w-1/3 animate-pulse bg-[#B08D57]" /></div>}
        {!out.length && <p className="text-sm opacity-60">{t.none}</p>}
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {out.map((o) => (
            <figure key={o.path || o.url} className="min-w-0 overflow-hidden rounded-xl border border-black/[0.08] bg-white dark:border-white/10 dark:bg-white/[0.03]">
              <a href={o.url} target="_blank" rel="noreferrer"><img src={o.url} alt="" className="aspect-square w-full bg-black/5 object-contain dark:bg-black/30" /></a>
              <figcaption className="space-y-2 p-2.5 text-[11px]">
                {o.model && <ModelChip id={o.model} />}
                <p className="opacity-70">{o.ms ? `${(o.ms / 1000).toFixed(1)} ${t.sec} · ` : ""}{t.cost}: {o.cost ? usd(o.cost) : t.freeC}{o.est != null ? ` · ${t.hypo} ${usd(o.est)}` : ""}</p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => { if (o.id) void libUpdate(o.id, { favorite: !o.favorite }); setOut((l) => l.map((x) => (x.url === o.url ? { ...x, favorite: !x.favorite } : x))); }} className="h-8 rounded-full border border-black/10 px-2.5 dark:border-white/15">{o.favorite ? "♥" : "♡"}</button>
                  <button type="button" onClick={() => void photoData(o.url, 1280).then((d) => d && setRef({ data: d, url: o.url }))} className="h-8 rounded-full border border-black/10 px-2.5 dark:border-white/15">◎ {t.asRef}</button>
                  <button type="button" onClick={async () => { setBusy(true); const r = await aiUpscale(o.id, o.url, 2); setBusy(false); if (r.ok) setOut((l) => [{ ...r.images[0]!, prompt: o.prompt, model: "arliai:upscale" }, ...l]); else setErr(r.error); }} className="h-8 rounded-full border border-black/10 px-2.5 dark:border-white/15">⤢ {t.upx}</button>
                  <button type="button" onClick={() => { setFxFor(o); setFx(FX0); }} className="h-8 rounded-full border border-black/10 px-2.5 dark:border-white/15">◐ {t.fx}</button>
                  {o.prompt && <button type="button" onClick={() => setPrompt(o.prompt!)} className="h-8 rounded-full border border-black/10 px-2.5 dark:border-white/15">↺ {t.again}</button>}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {fxFor && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 sm:items-center sm:p-6" onClick={() => setFxFor(null)}>
          <div className="grid max-h-[94dvh] w-full max-w-4xl overflow-y-auto rounded-t-2xl bg-white text-[#1c1424] sm:rounded-2xl md:grid-cols-[1.3fr_1fr] dark:bg-[#1c1424] dark:text-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-center bg-black p-2"><img src={fxFor.url} alt="" style={{ filter: filterOf(fx) }} className="max-h-[60dvh] w-auto max-w-full object-contain" /></div>
            <div className="space-y-2 p-4">
              <p className="font-display text-xl">{t.fx}</p>
              {(Object.keys(FX0) as (keyof Fx)[]).map((k) => (
                <label key={k} className="block text-[11px]">{t.fxn[k]}: {fx[k]}<input type="range" min={FXR[k][0]} max={FXR[k][1]} step={k === "blur" ? 0.5 : 1} value={fx[k]} onChange={(e) => setFx({ ...fx, [k]: Number(e.target.value) })} className="w-full accent-[#B08D57]" /></label>
              ))}
              <div className="flex flex-wrap gap-2 pt-2">
                <button type="button" onClick={() => void saveFx()} className="h-10 rounded-lg bg-[#B08D57] px-4 text-sm text-white">{t.fxSave}</button>
                <button type="button" onClick={() => setFx(FX0)} className="h-10 rounded-lg border border-black/10 px-3 text-sm dark:border-white/15">{t.fxReset}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
