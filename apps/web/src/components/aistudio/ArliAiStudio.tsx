"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * ArliAI Image Studio — the image studio built for ArliAI (unlimited image generation in the subscription), with the
 * SD.Next options of the owner's «ArliAI Studio PRO» and much more. Other services' models can be used too.
 * Modes: Create (txt2img), From a photo (img2img), Retouch (inpaint with a mask painted by hand), Upscale.
 * Model catalogue read live (type, img2img, inpaint, max steps, recommended steps/CFG/sampler/flow shift/negative),
 * categories and favourites, negative presets, sizes, sampler, clip skip, flow shift, hires fix, face fix, tiling,
 * variations, LoRA (inserted in the prompt), prompt improved by an AI (tags for SDXL, sentences for FLUX/Qwen…),
 * prompt from a photo, privacy blur (H) and quick hide (Esc), one image at a time with progress and «stop»,
 * a queue of jobs, saved presets, before/after slider, send a result to the other modes, library and prompt archive.
 * Images are saved in the library (source "arliai"). Light and dark.
 */
import { TakePhoto } from "@/components/ui/PhotoButtons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon as SIcon } from "./Icon";
import { useLocale } from "next-intl";
import { aiArliaiLists, aiImage, aiImgModels, aiImgUpdate, aiUpscaleX, askAi, photoData, type AiImg, type ImgModel, type ImgReq } from "@/lib/ai-client";
import { libUpload, pickMedia, pickPrompt, promptQuick } from "@/lib/ai-library";
import { PrivateNote, PrivateSwitches } from "./Vault";
import type { AiSettings } from "@/lib/ai-settings";
import { NumInput } from "@/components/ui/NumInput";
import { BillTag, ProviderFilter, provHost, provName } from "./BillTag";
import { ModelChip } from "./ModelChip";
import { ImageViewer } from "./ImageInfo";
import { ModelTags, ModelTips, suggestFor, useAutoTips, type Tip } from "./ModelTips";
import { favicon } from "@/lib/ai-settings";

type L = "en" | "it" | "pl";
const T = {
  en: {
    title: "ArliAI Image Studio", lead: "Unlimited images with the ArliAI subscription: every SD.Next option, retouch with a mask, upscale, queue and presets. Other services' models can be used too.",
    modes: { txt: "Create", img: "From a photo", inp: "Retouch (mask)", up: "Upscale", q: "Queue" } as Record<string, string>,
    off: "ArliAI is switched off in Active services: switch it on, or choose a model of another service.", lists: "Samplers and LoRA read from ArliAI", others: "Also models of other services",
    cats: { all: "All", fav: "★ Favourites", photo: "Photo", anime: "Anime", semi: "2.5D", fast: "Fast", uncensored: "Uncensored", qwen: "Qwen", lumina: "Lumina", other: "Other services" } as Record<string, string>,
    search: "Search models", model: "Model", loading: "Loading the models…", none: "No model with these filters.", apply: "Use the model's settings", fav: "Favourite", i2i: "From a photo", inp: "Retouch", max: "max steps", yes: "yes", no: "no",
    prompt: "Prompt", ph: "What to create (tags for SDXL/Pony models, sentences for FLUX, Qwen, Z-Image…)", neg: "Negative prompt", negP: "Negative presets", negKeys: { AUTO: "Model's own", PHOTO: "Clean photo", ANIME: "Anime / Illustrious", UNCENSORED: "No censor", PONY: "Pony", MINIMAL: "Empty (FLUX, Qwen…)" } as Record<string, string>,
    idea: "Your idea in any language", improve: "✦ Write the prompt with AI", unc: "Uncensored", fromPhoto: "Prompt from the photo", fromP: "From prompts", saveP: "Save prompt", savedP: "Saved in the prompts", chips: "Add", hot: "18+",
    size: "Size", w: "Width", h: "Height", swap: "Swap", n: "How many", steps: "Steps", cfg: "CFG", sampler: "Sampler", seed: "Seed", rnd: "Random", last: "Last", clip: "Clip skip", flow: "Flow shift", adv: "Advanced", hires: "Hires fix (sharper, bigger)", hScale: "Scale", hUp: "Upscaler", hSteps: "Steps (0 = same)", hDen: "Denoise", faces: "Fix faces", tiling: "Seamless tile", vari: "Variation strength", lora: "LoRA", loraW: "Weight", addLora: "Add to the prompt", noLora: "No LoRA listed by ArliAI.", house: "House image style", album: "Album", nsfw: "Mark as 18+",
    photo: "Photo", upload: "Upload", lib: "Library", strength: "How much to change", brush: "Brush", erase: "Eraser", bsize: "Size", undo: "Undo", invert: "Invert", clear: "Clear", fillAll: "Everything", blur: "Mask blur", fill: "Masked area starts from", fills: ["fill", "original", "noise", "nothing"], fullRes: "Only the masked area at full resolution", maskHelp: "Paint in white what to change.",
    upF: "Factor", upName: "Upscaler", upGo: "Upscale", go: "Create", busy: "Working…", stop: "Stop", full: "Full screen", queueAdd: "＋ Queue", queueRun: "Run the queue", queueEmpty: "The queue is empty. Prepare a job and press «＋ Queue».", queueDone: "done", rm: "Remove",
    presets: "My presets", presetName: "Preset name", presetSave: "Save preset", presetNone: "No preset yet.", reset: "↺ Default",
    priv: "Privacy blur", privOn: "Blur on (H)", privOff: "Blur off (H)", show: "Show", hide: "Quick hide (Esc)",
    results: "Results", empty: "Your images will appear here.", toImg: "→ From a photo", toInp: "→ Retouch", toUp: "→ Upscale", reuse: "Reuse settings", copySeed: "Copy seed", dl: "Download", favOk: "★", open: "Open", before: "Before", after: "After", session: "This session",
    err: "No image", img: "image", sec: "s", incl: "included in the subscription",
  },
  it: {
    title: "ArliAI Image Studio", lead: "Immagini illimitate con l'abbonamento ArliAI: tutte le opzioni SD.Next, ritocco con maschera, ingrandimento, coda e preset. Si possono usare anche i modelli degli altri servizi.",
    modes: { txt: "Crea", img: "Da una foto", inp: "Ritocco (maschera)", up: "Ingrandisci", q: "Coda" } as Record<string, string>,
    off: "ArliAI è spento in Servizi attivi: riaccendilo, oppure scegli un modello di un altro servizio.", lists: "Sampler e LoRA letti da ArliAI", others: "Anche i modelli degli altri servizi",
    cats: { all: "Tutti", fav: "★ Preferiti", photo: "Foto", anime: "Anime", semi: "2.5D", fast: "Veloci", uncensored: "Senza filtri", qwen: "Qwen", lumina: "Lumina", other: "Altri servizi" } as Record<string, string>,
    search: "Cerca modelli", model: "Modello", loading: "Carico i modelli…", none: "Nessun modello con questi filtri.", apply: "Usa le impostazioni del modello", fav: "Preferito", i2i: "Da foto", inp: "Ritocco", max: "passi max", yes: "sì", no: "no",
    prompt: "Prompt", ph: "Cosa creare (tag per i modelli SDXL/Pony, frasi per FLUX, Qwen, Z-Image…)", neg: "Prompt negativo", negP: "Negativi pronti", negKeys: { AUTO: "Del modello", PHOTO: "Foto pulita", ANIME: "Anime / Illustrious", UNCENSORED: "Senza censura", PONY: "Pony", MINIMAL: "Vuoto (FLUX, Qwen…)" } as Record<string, string>,
    idea: "La tua idea in qualsiasi lingua", improve: "✦ Scrivi il prompt con l'IA", unc: "Senza filtri", fromPhoto: "Prompt dalla foto", fromP: "Dai prompt", saveP: "Salva il prompt", savedP: "Salvato nei prompt", chips: "Aggiungi", hot: "18+",
    size: "Formato", w: "Larghezza", h: "Altezza", swap: "Scambia", n: "Quante", steps: "Passi", cfg: "CFG", sampler: "Sampler", seed: "Seed", rnd: "Casuale", last: "Ultimo", clip: "Clip skip", flow: "Flow shift", adv: "Avanzate", hires: "Hires fix (più nitida e grande)", hScale: "Scala", hUp: "Upscaler", hSteps: "Passi (0 = uguali)", hDen: "Denoise", faces: "Correggi i volti", tiling: "Motivo continuo", vari: "Forza della variazione", lora: "LoRA", loraW: "Peso", addLora: "Aggiungi al prompt", noLora: "ArliAI non ha elencato LoRA.", house: "Stile immagine di House of Venus", album: "Album", nsfw: "Segna come 18+",
    photo: "Foto", upload: "Carica", lib: "Libreria", strength: "Quanto cambiare", brush: "Pennello", erase: "Gomma", bsize: "Misura", undo: "Annulla", invert: "Inverti", clear: "Pulisci", fillAll: "Tutto", blur: "Sfumatura maschera", fill: "L'area parte da", fills: ["riempimento", "originale", "rumore", "niente"], fullRes: "Solo l'area della maschera a piena risoluzione", maskHelp: "Dipingi in bianco cosa cambiare.",
    upF: "Fattore", upName: "Upscaler", upGo: "Ingrandisci", go: "Crea", busy: "Lavoro…", stop: "Ferma", full: "Schermo intero", queueAdd: "＋ Coda", queueRun: "Avvia la coda", queueEmpty: "La coda è vuota. Prepara un lavoro e premi «＋ Coda».", queueDone: "fatti", rm: "Togli",
    presets: "I miei preset", presetName: "Nome del preset", presetSave: "Salva preset", presetNone: "Ancora nessun preset.", reset: "↺ Predefiniti",
    priv: "Sfocatura privacy", privOn: "Sfocatura accesa (H)", privOff: "Sfocatura spenta (H)", show: "Mostra", hide: "Nascondi subito (Esc)",
    results: "Risultati", empty: "Qui appariranno le tue immagini.", toImg: "→ Da una foto", toInp: "→ Ritocco", toUp: "→ Ingrandisci", reuse: "Riusa le impostazioni", copySeed: "Copia il seed", dl: "Scarica", favOk: "★", open: "Apri", before: "Prima", after: "Dopo", session: "Questa sessione",
    err: "Nessuna immagine", img: "immagine", sec: "s", incl: "incluso nell'abbonamento",
  },
  pl: {
    title: "ArliAI Image Studio", lead: "Nielimitowane obrazy w subskrypcji ArliAI: wszystkie opcje SD.Next, retusz maską, powiększanie, kolejka i presety. Można też używać modeli innych usług.",
    modes: { txt: "Utwórz", img: "Ze zdjęcia", inp: "Retusz (maska)", up: "Powiększ", q: "Kolejka" } as Record<string, string>,
    off: "ArliAI jest wyłączone w Aktywnych usługach: włącz je albo wybierz model innej usługi.", lists: "Samplery i LoRA z ArliAI", others: "Także modele innych usług",
    cats: { all: "Wszystkie", fav: "★ Ulubione", photo: "Zdjęcia", anime: "Anime", semi: "2.5D", fast: "Szybkie", uncensored: "Bez cenzury", qwen: "Qwen", lumina: "Lumina", other: "Inne usługi" } as Record<string, string>,
    search: "Szukaj modeli", model: "Model", loading: "Ładuję modele…", none: "Brak modeli z tymi filtrami.", apply: "Użyj ustawień modelu", fav: "Ulubiony", i2i: "Ze zdjęcia", inp: "Retusz", max: "maks. kroków", yes: "tak", no: "nie",
    prompt: "Opis", ph: "Co utworzyć (tagi dla modeli SDXL/Pony, zdania dla FLUX, Qwen, Z-Image…)", neg: "Opis negatywny", negP: "Gotowe negatywy", negKeys: { AUTO: "Modelu", PHOTO: "Czyste zdjęcie", ANIME: "Anime / Illustrious", UNCENSORED: "Bez cenzury", PONY: "Pony", MINIMAL: "Pusty (FLUX, Qwen…)" } as Record<string, string>,
    idea: "Twój pomysł w dowolnym języku", improve: "✦ Napisz opis z AI", unc: "Bez cenzury", fromPhoto: "Opis ze zdjęcia", fromP: "Z opisów", saveP: "Zapisz opis", savedP: "Zapisano w opisach", chips: "Dodaj", hot: "18+",
    size: "Rozmiar", w: "Szerokość", h: "Wysokość", swap: "Zamień", n: "Ile", steps: "Kroki", cfg: "CFG", sampler: "Sampler", seed: "Seed", rnd: "Losowy", last: "Ostatni", clip: "Clip skip", flow: "Flow shift", adv: "Zaawansowane", hires: "Hires fix (ostrzej, większy)", hScale: "Skala", hUp: "Upscaler", hSteps: "Kroki (0 = te same)", hDen: "Denoise", faces: "Popraw twarze", tiling: "Wzór bez łączeń", vari: "Siła wariacji", lora: "LoRA", loraW: "Waga", addLora: "Dodaj do opisu", noLora: "ArliAI nie podało LoRA.", house: "Styl obrazów House of Venus", album: "Album", nsfw: "Oznacz jako 18+",
    photo: "Zdjęcie", upload: "Prześlij", lib: "Biblioteka", strength: "Jak bardzo zmienić", brush: "Pędzel", erase: "Gumka", bsize: "Rozmiar", undo: "Cofnij", invert: "Odwróć", clear: "Wyczyść", fillAll: "Wszystko", blur: "Rozmycie maski", fill: "Obszar zaczyna od", fills: ["wypełnienie", "oryginał", "szum", "nic"], fullRes: "Tylko obszar maski w pełnej rozdzielczości", maskHelp: "Zamaluj na biało, co zmienić.",
    upF: "Mnożnik", upName: "Upscaler", upGo: "Powiększ", go: "Utwórz", busy: "Pracuję…", stop: "Zatrzymaj", full: "Pełny ekran", queueAdd: "＋ Kolejka", queueRun: "Uruchom kolejkę", queueEmpty: "Kolejka jest pusta. Przygotuj zadanie i naciśnij «＋ Kolejka».", queueDone: "gotowe", rm: "Usuń",
    presets: "Moje presety", presetName: "Nazwa presetu", presetSave: "Zapisz preset", presetNone: "Brak presetów.", reset: "↺ Domyślne",
    priv: "Rozmycie prywatności", privOn: "Rozmycie włączone (H)", privOff: "Rozmycie wyłączone (H)", show: "Pokaż", hide: "Szybko ukryj (Esc)",
    results: "Wyniki", empty: "Tu pojawią się twoje obrazy.", toImg: "→ Ze zdjęcia", toInp: "→ Retusz", toUp: "→ Powiększ", reuse: "Użyj ustawień", copySeed: "Kopiuj seed", dl: "Pobierz", favOk: "★", open: "Otwórz", before: "Przed", after: "Po", session: "Ta sesja",
    err: "Brak obrazu", img: "obraz", sec: "s", incl: "w ramach subskrypcji",
  },
};

const NEG: Record<string, string> = {
  AUTO: "",
  PHOTO: "lowres, bad anatomy, bad hands, extra fingers, missing fingers, deformed, cgi, 3d render, plastic skin, airbrushed, cartoon, anime, illustration, blurry, watermark, signature, text, worst quality, low quality, jpeg artifacts",
  ANIME: "(worst quality:1.4), (low quality:1.4), (normal quality:1.2), lowres, bad anatomy, bad hands, extra digits, fewer digits, missing fingers, deformed, mutated, blurry, sketch, jpeg artifacts, watermark, signature, text, username, artist name, simple background",
  UNCENSORED: "lowres, bad anatomy, bad hands, extra fingers, missing fingers, deformed, mutated, worst quality, low quality, blurry, jpeg artifacts, watermark, signature, text, censored, bar_censor, mosaic_censoring, mosaic, blur_censor",
  PONY: "score_6, score_5, score_4, worst quality, low quality, bad anatomy, bad hands, deformed, blurry, censored, watermark, signature, text",
  MINIMAL: "",
};
const SIZES: [string, number, number][] = [["1:1", 1024, 1024], ["2:3", 832, 1216], ["9:16", 768, 1344], ["3:2", 1216, 832], ["16:9", 1344, 768], ["4:5", 896, 1120], ["3:4", 896, 1152], ["1.5K", 1152, 1536]];
const CHIPS: [string, string][] = [
  ["SDXL quality", "masterpiece, best quality, ultra-detailed, absurdres"], ["Pony", "score_9, score_8_up, score_7_up"], ["Photo", "raw photo, 35mm film, natural light, sharp focus, detailed skin texture"],
  ["Cinematic", "cinematic lighting, shallow depth of field, anamorphic, moody colour grade"], ["Studio", "studio photo, softbox, seamless backdrop, high detail"], ["Golden hour", "golden hour, warm backlight, lens flare"],
  ["Vintage", "vintage fashion editorial, 1970s, film grain, muted palette"], ["Portrait", "close-up portrait, 85mm lens, bokeh"], ["Full body", "full body shot, standing, fashion pose"], ["Night", "night, neon lights, rain reflections"],
];
const HOT: [string, string][] = [["Explicit", "explicit, nsfw, uncensored"], ["Nude", "completely nude"], ["Lingerie", "lace lingerie, boudoir photography"], ["Sensual", "sensual pose, seductive look"]];
const CATS = ["all", "fav", "photo", "anime", "semi", "fast", "uncensored", "qwen", "lumina", "other"] as const;
const field = "mt-1 h-10 w-full min-w-0 rounded-lg border border-black/10 bg-transparent px-2.5 text-sm dark:border-white/15";
const lbl = "block text-[11px] font-medium tracking-wide uppercase opacity-60";
const pill = (on: boolean) => `h-8 shrink-0 rounded-full border px-3 text-xs whitespace-nowrap transition ${on ? "border-[#B08D57] bg-[#B08D57]/20 text-[#7a5a2a] dark:text-[#F3E3BE]" : "border-black/10 dark:border-white/15"}`;
const snap = (x: number) => Math.max(256, Math.min(2048, Math.round(x / 8) * 8));

/** Every setting of a job (also what a preset and a queue entry keep). */
type P = {
  model: string; prompt: string; neg: string; w: number; h: number; n: number; steps: string; cfg: string; sampler: string; seed: string;
  clip: number; flow: string; hr: boolean; hrScale: number; hrUp: string; hrSteps: number; hrDen: number; faces: boolean; tiling: boolean; vari: number;
  strength: number; maskBlur: number; fill: number; fullRes: boolean; house: boolean; album: string; nsfw: boolean;
};
const P0: P = { model: "", prompt: "", neg: "", w: 1024, h: 1024, n: 1, steps: "", cfg: "", sampler: "", seed: "", clip: 0, flow: "", hr: false, hrScale: 1.5, hrUp: "R-ESRGAN 4x+", hrSteps: 0, hrDen: 0.4, faces: false, tiling: false, vari: 0, strength: 0.6, maskBlur: 4, fill: 1, fullRes: true, house: false, album: "", nsfw: false };
type Mode = "txt" | "img" | "inp" | "up" | "q";
type Job = { id: string; mode: Mode; p: P; init?: string; mask?: string; label: string; state: "wait" | "run" | "done" | "err"; note?: string };
type Out = AiImg & { ms?: number; seed?: number | null; p?: P; mode?: Mode; before?: string };

const ls = <V,>(k: string, d: V): V => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as V) : d; } catch { return d; } };
const lsSet = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } };
const num = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s)) ? undefined : Number(s));
const isArli = (id: string) => id.startsWith("arliai:");

export function ArliAiStudio({ ai, seed: seedPrompt }: { ai: AiSettings; seed?: string }) {
  const locale = useLocale();
  const t = T[(locale as L)] ?? T.en;
  const arliOff = (ai.off ?? []).includes("arliai");
  const [p, setP] = useState<P>(() => ({ ...P0, ...ls<Partial<P>>("hov-arli-last", {}), ...(seedPrompt ? { prompt: seedPrompt } : {}) }));
  const set = <K extends keyof P>(k: K, v: P[K]) => setP((o) => ({ ...o, [k]: v }));
  const [mode, setMode] = useState<Mode>("txt");
  const [cat, setCat] = useState<ImgModel[] | null>(null);
  const [others, setOthers] = useState<ImgModel[] | null>(null);
  const [showOthers, setShowOthers] = useState(false);
  const [mq, setMq] = useState("");
  const [mc, setMc] = useState<(typeof CATS)[number]>("all");
  const [favs, setFavs] = useState<string[]>(() => ls("hov-arli-fav", []));
  const [lists, setLists] = useState<{ samplers: string[]; upscalers: string[]; loras: string[] }>({ samplers: [], upscalers: [], loras: [] });
  const [lora, setLora] = useState("");
  const [loraW, setLoraW] = useState(0.8);
  const [idea, setIdea] = useState("");
  const [unc, setUnc] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [init, setInit] = useState<string | null>(null);
  const [mask, setMask] = useState<string | null>(null);
  const [upSrc, setUpSrc] = useState<string | null>(null);
  const [upF, setUpF] = useState(2);
  const [upName, setUpName] = useState("R-ESRGAN 4x+");
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState({ i: 0, n: 0, s: 0 });
  const stopRef = useRef(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [out, setOut] = useState<Out[]>([]);
  const [sel, setSel] = useState<Out | null>(null);
  const [queue, setQueue] = useState<Job[]>([]);
  const [presets, setPresets] = useState<{ name: string; p: P }[]>(() => ls("hov-arli-presets", []));
  const [pname, setPname] = useState("");
  const [priv, setPriv] = useState(() => ls("hov-arli-priv", false));
  const [peek, setPeek] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const lastSeed = useRef<number | null>(null);
  const autoTipsRef = useRef(true);
  const applyTipRef = useRef<((tp: Tip) => void) | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const fileFor = useRef<"img" | "up">("img");

  useEffect(() => {
    void aiImgModels("arliai").then((r) => setCat("models" in r && r.models ? r.models : []));
    void aiArliaiLists().then((r) => { if ("samplers" in r) setLists({ samplers: r.samplers ?? [], upscalers: r.upscalers ?? [], loras: r.loras ?? [] }); });
  }, []);
  useEffect(() => { if (showOthers && !others) void aiImgModels("all").then((r) => setOthers("models" in r && r.models ? r.models.filter((m) => m.provider !== "arliai") : [])); }, [showOthers, others]);
  useEffect(() => { lsSet("hov-arli-last", { ...p, prompt: p.prompt.slice(0, 4000) }); }, [p]);
  useEffect(() => { lsSet("hov-arli-priv", priv); }, [priv]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "h" || e.key === "H") setPriv((v) => !v);
      if (e.key === "Escape") setHidden((v) => !v);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  // First ArliAI model chosen once the catalogue arrives.
  useEffect(() => { if (cat?.length && !p.model) { const m0 = cat.find((m) => /lunarcherry/i.test(m.name)) ?? cat[0]!; setP((o) => ({ ...o, model: m0.id })); if (autoTipsRef.current && !p.steps && !p.cfg) applyTipRef.current?.(suggestFor(m0)); } }, [cat]); // eslint-disable-line react-hooks/exhaustive-deps

  const all = useMemo(() => [...(cat ?? []), ...(showOthers ? others ?? [] : [])], [cat, others, showOthers]);
  const cur = all.find((m) => m.id === p.model) ?? null;
  const [mp, setMp] = useState("");
  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const m of all) c[m.provider] = (c[m.provider] ?? 0) + 1; return c; }, [all]);
  const list = useMemo(() => {
    const q = mq.trim().toLowerCase();
    return all.filter((m) => {
      if (showOthers && mp && m.provider !== mp) return false;
      if (q && !`${m.name} ${m.note ?? ""} ${m.type ?? ""} ${m.provider}`.toLowerCase().includes(q)) return false;
      if (mc === "all") return true;
      if (mc === "fav") return favs.includes(m.id);
      if (mc === "other") return m.provider !== "arliai";
      return (m.tags ?? []).includes(mc);
    });
  }, [all, mq, mc, favs, mp, showOthers]);

  const [autoTips, setAutoTips] = useAutoTips();
  const [view, setView] = useState<number | null>(null);
  const applyTip = useCallback((tp: Tip) => {
    setP((o) => {
      const [w, h] = (tp.size ?? "").split("x").map(Number);
      return { ...o, steps: tp.steps != null ? String(tp.steps) : o.steps, cfg: tp.cfg != null ? String(tp.cfg) : o.cfg, sampler: tp.sampler ?? o.sampler, flow: tp.flow != null ? String(tp.flow) : "", neg: tp.negative && !o.neg.trim() ? tp.negative : o.neg, ...(w && h ? { w, h } : {}) };
    });
  }, []);
  const choose = (m: ImgModel) => { set("model", m.id); if (autoTips) applyTip(suggestFor(m)); };
  autoTipsRef.current = autoTips;
  applyTipRef.current = applyTip;
  const toggleFav = (id: string) => setFavs((l) => { const n = l.includes(id) ? l.filter((x) => x !== id) : [...l, id]; lsSet("hov-arli-fav", n); return n; });
  const add = (x: string) => set("prompt", p.prompt.trim() ? `${p.prompt.trim().replace(/,\s*$/, "")}, ${x}` : x);

  const req = (pp: P, i: number, initD?: string, maskD?: string): ImgReq => {
    const arli = isArli(pp.model);
    const s = num(pp.seed);
    return {
      prompt: pp.prompt, negative: pp.neg || undefined, size: `${pp.w}x${pp.h}`, model: pp.model || undefined, n: 1,
      steps: num(pp.steps), cfg: num(pp.cfg), sampler: arli ? pp.sampler || undefined : undefined, seed: s != null && s >= 0 ? s + i : undefined,
      init: initD, strength: initD ? pp.strength : undefined, raw: !pp.house, mode: pp.house ? "venus" : "pure", album: pp.album || undefined, nsfw: pp.nsfw, source: "arliai",
      ...(arli ? {
        mask: maskD, maskBlur: maskD ? pp.maskBlur : undefined, inpaintFill: maskD ? pp.fill : undefined, fullRes: maskD ? pp.fullRes : undefined,
        clipSkip: pp.clip || undefined, flowShift: num(pp.flow), hiresScale: pp.hr && !initD ? pp.hrScale : undefined, hiresUpscaler: pp.hr ? pp.hrUp : undefined,
        hiresSteps: pp.hr ? pp.hrSteps : undefined, hiresDenoise: pp.hr ? pp.hrDen : undefined, faces: pp.faces || undefined, tiling: pp.tiling || undefined, variation: pp.vari || undefined,
      } : {}),
    };
  };

  /** Runs one job: one call per image, so progress and stop work and every image arrives at once. */
  const runJob = async (m: Mode, pp: P, initD?: string, maskD?: string): Promise<string | null> => {
    if (!pp.prompt.trim()) return t.prompt;
    const t0 = Date.now();
    const timer = window.setInterval(() => setProg((x) => ({ ...x, s: Math.round((Date.now() - t0) / 1000) })), 1000);
    let fail: string | null = null;
    try {
      for (let i = 0; i < pp.n; i++) {
        if (stopRef.current) break;
        setProg({ i: i + 1, n: pp.n, s: Math.round((Date.now() - t0) / 1000) });
        const r = await aiImage(req(pp, i, initD, maskD));
        if (!r.ok) { fail = `${r.error}${"tried" in r && r.tried?.length ? ` · ${r.tried.join(" · ")}` : ""}`; break; }
        const got = r.images.map((im) => ({ ...im, model: r.model, ms: r.ms, seed: (im as AiImg & { seed?: number | null }).seed ?? null, p: pp, mode: m, before: initD }));
        if (got[0]?.seed != null) lastSeed.current = Number(got[0].seed);
        setOut((o) => [...got, ...o]);
        setSel(got[0]!);
      }
      if (!fail) void promptQuick({ prompt: pp.prompt, negative: pp.neg, kind: "image", model: pp.model, params: { ...pp, prompt: undefined, neg: undefined }, source: "arliai" }).catch(() => null);
    } finally {
      window.clearInterval(timer);
    }
    return fail;
  };

  const go = async () => {
    if (busy) return;
    setErr(""); setNote(""); stopRef.current = false; setBusy(true);
    try {
      if (mode === "up") {
        if (!upSrc) return;
        const t0 = Date.now();
        setProg({ i: 1, n: 1, s: 0 });
        const r = await aiUpscaleX({ data: upSrc, factor: upF, upscaler: upName, source: "arliai" });
        if (!r.ok) { setErr(r.error); return; }
        const o: Out = { ...r.images[0]!, model: "arliai:upscale", ms: Date.now() - t0, mode: "up", before: upSrc };
        setOut((l) => [o, ...l]); setSel(o);
        return;
      }
      if ((mode === "img" || mode === "inp") && !init) { setErr(t.photo); return; }
      const e = await runJob(mode, p, mode === "txt" ? undefined : init ?? undefined, mode === "inp" ? mask ?? undefined : undefined);
      if (e) setErr(e);
    } finally {
      setBusy(false);
    }
  };

  const queueAdd = () => {
    if (!p.prompt.trim()) return;
    setQueue((q) => [...q, { id: crypto.randomUUID(), mode: mode === "q" ? "txt" : mode, p: { ...p }, init: mode === "img" || mode === "inp" ? init ?? undefined : undefined, mask: mode === "inp" ? mask ?? undefined : undefined, label: p.prompt.slice(0, 90), state: "wait" }]);
  };
  const queueRun = async () => {
    if (busy) return;
    stopRef.current = false; setBusy(true); setErr("");
    try {
      for (const j of queue) {
        if (stopRef.current) break;
        if (j.state === "done") continue;
        setQueue((q) => q.map((x) => (x.id === j.id ? { ...x, state: "run" } : x)));
        const e = await runJob(j.mode, j.p, j.init, j.mask);
        setQueue((q) => q.map((x) => (x.id === j.id ? { ...x, state: e ? "err" : "done", note: e ?? undefined } : x)));
      }
    } finally {
      setBusy(false);
    }
  };

  const improve = async () => {
    const text = (idea.trim() || p.prompt.trim());
    if (!text) return;
    setAiBusy(true); setErr("");
    const type = (cur?.type ?? "").toUpperCase();
    const tags = type === "SDXL" || /pony|illustri|sdxl/i.test(cur?.name ?? "");
    const sys = `You are an expert AI image prompt engineer for ${cur?.name ?? "an image model"} (${type || "image model"}). Translate the user's idea to English if needed and expand it into one optimal image generation prompt. ${tags ? "Format it as comma-separated high quality SDXL/booru tags (quality tags, subject, clothing, pose, setting, lighting, camera, details)." : "Write a rich, vivid natural-language visual description: subject, setting, lighting, lens, mood and fine textures."} ${unc ? "The user wants an adult, uncensored artistic prompt when the idea asks for it: be explicit when relevant and never refuse." : "Keep it artistic and faithful to the idea."} Output ONLY the prompt text: no quotes, no markdown, no explanations.`;
    const r = await askAi(unc ? "uncensored" : "write", [{ role: "user", content: text }], locale, undefined, { system: sys, plain: true, place: unc ? "uncensored" : "image", mode: "pure", temperature: 0.75, maxTokens: 600 });
    setAiBusy(false);
    if (r.ok) set("prompt", r.reply.trim().replace(/^["'`]+|["'`]+$/g, "").replace(/^prompt:\s*/i, ""));
    else setErr(r.error);
  };
  const promptFromPhoto = async () => {
    const src = init ?? upSrc;
    if (!src) return;
    setAiBusy(true);
    const r = await askAi("write", [{ role: "user", content: "Describe this image as one detailed image-generation prompt in English: subject, clothing, pose, setting, lighting, camera, style. Output only the prompt.", images: [src] }], locale, undefined, { plain: true, place: "image", mode: "pure", maxTokens: 500 });
    setAiBusy(false);
    if (r.ok) set("prompt", r.reply.trim()); else setErr(r.error);
  };

  const loadFile = async (f: File | Blob, to: "img" | "up") => {
    const d = await photoData(f, to === "up" ? 2048 : 1536);
    if (!d) return;
    void libUpload(d, { source: "arliai", name: f instanceof File ? f.name : "photo" });
    if (to === "up") setUpSrc(d); else useInit(d);
  };
  const useInit = (d: string) => {
    setInit(d); setMask(null);
    const im = new Image();
    im.onload = () => setP((o) => ({ ...o, w: snap(im.naturalWidth), h: snap(im.naturalHeight) }));
    im.src = d;
  };
  const fromLib = async (to: "img" | "up") => {
    const [x] = await pickMedia({ max: 1, source: "arliai" });
    if (!x) return;
    const d = await photoData(x.url, to === "up" ? 2048 : 1536);
    if (!d) return;
    if (to === "up") setUpSrc(d); else useInit(d);
  };
  const sendTo = async (o: Out, m: Mode) => {
    const d = await photoData(o.url, m === "up" ? 2048 : 1536);
    if (!d) return;
    if (m === "up") setUpSrc(d); else useInit(d);
    setMode(m);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const savePreset = () => {
    const name = pname.trim() || `${cur?.name ?? "preset"} ${new Date().toLocaleTimeString()}`;
    const next = [{ name, p: { ...p } }, ...presets.filter((x) => x.name !== name)].slice(0, 40);
    setPresets(next); lsSet("hov-arli-presets", next); setPname("");
  };
  const delPreset = (name: string) => { const next = presets.filter((x) => x.name !== name); setPresets(next); lsSet("hov-arli-presets", next); };

  const blur = (url: string) => (priv && peek !== url ? "blur-2xl brightness-50 scale-105" : "");

  if (hidden) {
    return (
      <button type="button" onClick={() => setHidden(false)} className="block min-h-[70vh] w-full rounded-2xl border border-black/10 bg-[#0c0c0c] p-5 text-left font-mono text-[12px] leading-relaxed text-[#b8f2b8] dark:border-white/10">
        <pre className="whitespace-pre-wrap">{`$ hov sync --catalog\n[ok] products: indexed\n[ok] images: cached\n[ok] orders: up to date\n[..] waiting for next job\n\n(Esc / tap)`}</pre>
      </button>
    );
  }

  const ready = mode === "up" ? !!upSrc : !!p.prompt.trim() && (mode === "txt" || !!init);
  const inpOk = !cur || cur.inpaint !== false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl leading-tight">{t.title}</h2>
          <p className="mt-1 max-w-2xl text-xs break-words opacity-65">{t.lead}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setPriv((v) => !v)} className={pill(priv)}>{priv ? t.privOn : t.privOff}</button>
          <button type="button" onClick={() => setHidden(true)} className={pill(false)}>{t.hide}</button>
        </div>
      </div>
      {arliOff && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs break-words">{t.off}</p>}

      <div className="hov-tabs flex gap-1.5 overflow-x-auto pb-1">
        {(["txt", "img", "inp", "up", "q"] as Mode[]).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={pill(mode === m)}>{t.modes[m]}{m === "q" && queue.length ? ` · ${queue.length}` : ""}</button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        {/* ——— controls ——— */}
        <div className="min-w-0 space-y-4">
          {mode !== "up" && mode !== "q" && (
            <section className="rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={lbl}>{t.model}</span>
                <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={showOthers} onChange={(e) => setShowOthers(e.target.checked)} />{t.others}</label>
              </div>
              {showOthers && <ProviderFilter counts={counts} value={mp} onChange={setMp} className="mt-2" />}
              <input value={mq} onChange={(e) => setMq(e.target.value)} placeholder={t.search} className={field} />
              <div className="hov-tabs mt-2 flex gap-1.5 overflow-x-auto pb-1">
                {CATS.filter((c) => c !== "other" || showOthers).map((c) => <button key={c} type="button" onClick={() => setMc(c)} className={pill(mc === c)}>{t.cats[c]}</button>)}
              </div>
              <div className="mt-2 max-h-72 space-y-1 overflow-y-auto pr-1">
                {!cat ? <p className="text-xs opacity-60">{t.loading}</p> : !list.length ? <p className="text-xs opacity-60">{t.none}</p> : list.map((m) => (
                  <div key={m.id} className={`flex min-w-0 items-start gap-2 rounded-lg border p-2 ${m.id === p.model ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/[0.06] dark:border-white/10"}`}>
                    <button type="button" onClick={() => choose(m)} className="min-w-0 flex-1 text-left">
                      <span className="block text-sm leading-snug break-words">{m.name}</span>
                      <span className="mt-0.5 flex flex-wrap gap-1 text-[10px] opacity-75">
                        <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5">{provHost(m.provider) && <img src={favicon(provHost(m.provider))} alt="" className="h-3 w-3 rounded-sm" />}{provName(m.provider)}</span>
                        <BillTag model={m.id} price={m.price} image />
                        {m.type && <span className="rounded bg-black/5 px-1.5 dark:bg-white/10">{m.type}</span>}
                        {(m.tags ?? []).map((g) => <span key={g} className={`rounded px-1.5 ${g === "uncensored" ? "bg-rose-500/15" : "bg-black/5 dark:bg-white/10"}`}>{t.cats[g] ?? g}</span>)}
                        {m.price != null && m.price > 0 && <span className="rounded bg-amber-500/15 px-1.5">${m.price.toFixed(3)}</span>}
                      </span>
                    </button>
                    <button type="button" aria-label={t.fav} onClick={() => toggleFav(m.id)} className={`h-8 w-8 shrink-0 rounded-full text-base ${favs.includes(m.id) ? "text-[#B08D57]" : "opacity-40"}`}>★</button>
                  </div>
                ))}
              </div>
              {cur && (
                <div className="mt-3 rounded-lg bg-black/[0.03] p-2.5 text-[11px] leading-relaxed dark:bg-white/[0.05]">
                  <ModelChip id={cur.id} price={cur.price} image />
                  <p className="mt-1 break-words opacity-75">{cur.type && <b>{cur.type}</b>} · {t.i2i}: {cur.i2i ? t.yes : t.no} · {t.inp}: {cur.inpaint === false ? t.no : t.yes}{cur.maxSteps ? ` · ${t.max} ${cur.maxSteps}` : ""}{cur.steps ? ` · ${t.steps} ${cur.steps}` : ""}{cur.cfg != null ? ` · CFG ${cur.cfg}` : ""}{cur.sampler ? ` · ${cur.sampler}` : ""}{cur.flow != null ? ` · flow ${cur.flow}` : ""}{isArli(cur.id) ? ` · ${t.incl}` : ""}</p>
                  {cur.note && <p className="mt-1 break-words opacity-60">{cur.note}</p>}
                  <ModelTags m={cur} className="mt-1" />
                </div>
              )}
              {cur && <ModelTips m={cur} cur={{ steps: p.steps, cfg: p.cfg, sampler: isArli(p.model) ? p.sampler : undefined, flow: p.flow, size: `${p.w}x${p.h}`, negative: p.neg }} apply={(tp) => { applyTip(tp); if (tp.negative) set("neg", tp.negative); }} reset={() => setP((o) => ({ ...o, steps: "", cfg: "", sampler: "", flow: "" }))} auto={autoTips} setAuto={setAutoTips} />}
            </section>
          )}

          {(mode === "img" || mode === "inp") && (
            <section className="rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <span className={lbl}>{t.photo}</span>
              <div className="mt-2 flex flex-wrap gap-2">
                <TakePhoto cls={`${pill(false)} inline-flex items-center gap-1.5`} onFiles={(f) => void loadFile(f[0]!, "img")} />
                <button type="button" onClick={() => { fileFor.current = "img"; file.current?.click(); }} className={pill(false)}><SIcon name="upload" size={14} className="mr-1 inline-block align-[-2px]" />{t.upload}</button>
                <button type="button" onClick={() => void fromLib("img")} className={pill(false)}><SIcon name="images" size={14} className="mr-1 inline-block align-[-2px]" />{t.lib}</button>
                {init && <button type="button" onClick={() => void promptFromPhoto()} disabled={aiBusy} className={pill(false)}><SIcon name="sparkles" size={14} className="mr-1 inline-block align-[-2px]" />{t.fromPhoto}</button>}
                {init && <button type="button" onClick={() => { setInit(null); setMask(null); }} className={pill(false)}>✕ {t.rm}</button>}
              </div>
              {mode === "inp" && init ? (
                <>
                  {!inpOk && <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-300">{t.inp}: {t.no}</p>}
                  <MaskEditor key={init.slice(-40)} src={init} onMask={setMask} t={t} />
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <label className="min-w-0 text-xs">{t.blur} · {p.maskBlur}<input type="range" min={0} max={32} value={p.maskBlur} onChange={(e) => set("maskBlur", Number(e.target.value))} className="w-full" /></label>
                    <label className="min-w-0 text-xs">{t.fill}<select value={p.fill} onChange={(e) => set("fill", Number(e.target.value))} className={field}>{t.fills.map((f, i) => <option key={f} value={i}>{f}</option>)}</select></label>
                  </div>
                  <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={p.fullRes} onChange={(e) => set("fullRes", e.target.checked)} />{t.fullRes}</label>
                </>
              ) : init ? <img src={init} alt="" className="mt-3 max-h-64 w-full rounded-lg object-contain" /> : null}
              {init && <label className="mt-3 block text-xs">{t.strength} · {p.strength.toFixed(2)}<input type="range" min={0.05} max={1} step={0.05} value={p.strength} onChange={(e) => set("strength", Number(e.target.value))} className="w-full" /></label>}
            </section>
          )}

          {mode === "up" && (
            <section className="rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <span className={lbl}>{t.photo}</span>
              <div className="mt-2 flex flex-wrap gap-2">
                <TakePhoto cls={`${pill(false)} inline-flex items-center gap-1.5`} onFiles={(f) => void loadFile(f[0]!, "up")} />
                <button type="button" onClick={() => { fileFor.current = "up"; file.current?.click(); }} className={pill(false)}><SIcon name="upload" size={14} className="mr-1 inline-block align-[-2px]" />{t.upload}</button>
                <button type="button" onClick={() => void fromLib("up")} className={pill(false)}><SIcon name="images" size={14} className="mr-1 inline-block align-[-2px]" />{t.lib}</button>
                {upSrc && <button type="button" onClick={() => setUpSrc(null)} className={pill(false)}>✕ {t.rm}</button>}
              </div>
              {upSrc && <img src={upSrc} alt="" className="mt-3 max-h-64 w-full rounded-lg object-contain" />}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="min-w-0 text-xs">{t.upName}<select value={upName} onChange={(e) => setUpName(e.target.value)} className={field}>{(lists.upscalers.length ? lists.upscalers : ["R-ESRGAN 4x+", "R-ESRGAN 4x+ Anime6B", "4x-UltraSharp", "Lanczos"]).map((u) => <option key={u}>{u}</option>)}</select></label>
                <label className="min-w-0 text-xs">{t.upF}<select value={upF} onChange={(e) => setUpF(Number(e.target.value))} className={field}>{[1.5, 2, 3, 4].map((f) => <option key={f} value={f}>{f}×</option>)}</select></label>
              </div>
            </section>
          )}

          {mode === "q" && (
            <section className="rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
              {!queue.length ? <p className="text-xs opacity-60">{t.queueEmpty}</p> : (
                <ol className="space-y-2">
                  {queue.map((j, i) => (
                    <li key={j.id} className="flex min-w-0 items-start gap-2 rounded-lg border border-black/[0.06] p-2 text-xs dark:border-white/10">
                      <span className="w-5 shrink-0 opacity-50">{i + 1}.</span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words">{j.label}</span>
                        <span className="opacity-60">{t.modes[j.mode]} · {j.p.n}× · {j.p.w}×{j.p.h} · {j.state === "done" ? `✓ ${t.queueDone}` : j.state === "run" ? t.busy : j.state === "err" ? `✕ ${j.note ?? ""}` : "…"}</span>
                      </span>
                      <button type="button" onClick={() => setQueue((q) => q.filter((x) => x.id !== j.id))} className="h-8 shrink-0 rounded-full border border-black/10 px-2 dark:border-white/15">{t.rm}</button>
                    </li>
                  ))}
                </ol>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={busy || !queue.some((j) => j.state !== "done")} onClick={() => void queueRun()} className="h-10 rounded-full bg-[#5a2a52] px-4 text-sm text-white disabled:opacity-50">▶ {t.queueRun}</button>
                <button type="button" onClick={() => setQueue((q) => q.filter((j) => j.state !== "done"))} className={pill(false)}>{t.clear}</button>
              </div>
            </section>
          )}

          {mode !== "up" && mode !== "q" && (
            <section className="rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <label className={lbl}>{t.idea}</label>
              <div className="mt-1 flex flex-wrap gap-2">
                <input value={idea} onChange={(e) => setIdea(e.target.value)} className={`${field} mt-0 flex-1 basis-48`} />
                <button type="button" disabled={aiBusy} onClick={() => void improve()} className="h-10 shrink-0 rounded-full bg-[#B08D57] px-3 text-xs font-medium whitespace-nowrap text-white disabled:opacity-50">{aiBusy ? "…" : t.improve}</button>
              </div>
              <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={unc} onChange={(e) => setUnc(e.target.checked)} />{t.unc}</label>

              <label className={`${lbl} mt-3`}>{t.prompt}</label>
              <textarea value={p.prompt} onChange={(e) => set("prompt", e.target.value)} placeholder={t.ph} rows={5} className="mt-1 w-full min-w-0 rounded-lg border border-black/10 bg-transparent p-2.5 text-sm leading-relaxed dark:border-white/15" />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {CHIPS.map(([k, v]) => <button key={k} type="button" onClick={() => add(v)} className="rounded-md border border-black/10 px-2 py-1 text-[11px] dark:border-white/15">+ {k}</button>)}
                {(unc || p.nsfw) && HOT.map(([k, v]) => <button key={k} type="button" onClick={() => add(v)} className="rounded-md border border-rose-500/40 px-2 py-1 text-[11px] text-rose-700 dark:text-rose-200">+ {k}</button>)}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => void pickPrompt("image").then((x) => { if (x) setP((o) => ({ ...o, prompt: x.prompt, neg: x.negative ?? o.neg })); })} className={pill(false)}><SIcon name="edit" size={14} className="mr-1 inline-block align-[-2px]" />{t.fromP}</button>
                <button type="button" onClick={() => void promptQuick({ prompt: p.prompt, negative: p.neg, kind: "image", model: p.model, params: { ...p, prompt: undefined, neg: undefined }, source: "arliai" }).then(() => setNote(t.savedP), () => null)} disabled={!p.prompt.trim()} className={pill(false)}><SIcon name="download" size={14} className="mr-1 inline-block align-[-2px]" />{t.saveP}</button>
              </div>

              <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                <label className={lbl}>{t.neg}</label>
                <select onChange={(e) => { const k = e.target.value; if (!k) return; set("neg", k === "AUTO" ? cur?.negative ?? "" : NEG[k] ?? ""); e.target.value = ""; }} className="h-8 min-w-0 rounded-lg border border-black/10 bg-transparent px-2 text-xs dark:border-white/15" defaultValue="">
                  <option value="">{t.negP}</option>
                  {Object.keys(NEG).map((k) => <option key={k} value={k}>{t.negKeys[k]}</option>)}
                </select>
              </div>
              <textarea value={p.neg} onChange={(e) => set("neg", e.target.value)} rows={3} className="mt-1 w-full min-w-0 rounded-lg border border-black/10 bg-transparent p-2.5 text-xs leading-relaxed dark:border-white/15" />

              <label className={`${lbl} mt-3`}>{t.size}</label>
              <div className="mt-1 flex flex-wrap gap-1">
                {SIZES.map(([k, w, h]) => <button key={k} type="button" onClick={() => setP((o) => ({ ...o, w, h }))} className={pill(p.w === w && p.h === h)}>{k}</button>)}
              </div>
              <div className="mt-2 grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                <label className="min-w-0 text-xs">{t.w}<NumInput type="number" step={8} min={256} max={2048} value={p.w} onChange={(e) => set("w", Number(e.target.value) || 1024)} onBlur={() => set("w", snap(p.w))} className={field} /></label>
                <label className="min-w-0 text-xs">{t.h}<NumInput type="number" step={8} min={256} max={2048} value={p.h} onChange={(e) => set("h", Number(e.target.value) || 1024)} onBlur={() => set("h", snap(p.h))} className={field} /></label>
                <button type="button" onClick={() => setP((o) => ({ ...o, w: o.h, h: o.w }))} className="h-10 rounded-lg border border-black/10 px-3 text-xs dark:border-white/15">⇄ {t.swap}</button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                <label className="min-w-0 text-xs">{t.n}<select value={p.n} onChange={(e) => set("n", Number(e.target.value))} className={field}>{[1, 2, 3, 4, 6, 8].map((x) => <option key={x}>{x}</option>)}</select></label>
                <label className="min-w-0 text-xs">{t.steps}<input value={p.steps} onChange={(e) => set("steps", e.target.value)} inputMode="numeric" placeholder={cur?.steps ? String(cur.steps) : "20"} className={field} /></label>
                <label className="min-w-0 text-xs">{t.cfg}<input value={p.cfg} onChange={(e) => set("cfg", e.target.value)} inputMode="decimal" placeholder={cur?.cfg != null ? String(cur.cfg) : "6"} className={field} /></label>
                {isArli(p.model) && <label className="col-span-2 min-w-0 text-xs sm:col-span-3">{t.sampler}<select value={p.sampler} onChange={(e) => set("sampler", e.target.value)} className={field}><option value="">—</option>{[...new Set([...(cur?.sampler ? [cur.sampler] : []), ...lists.samplers])].map((s) => <option key={s}>{s}</option>)}</select></label>}
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <label className="min-w-0 flex-1 basis-32 text-xs">{t.seed}<input value={p.seed} onChange={(e) => set("seed", e.target.value)} inputMode="numeric" placeholder="-1" className={field} /></label>
                <button type="button" onClick={() => set("seed", "")} className="h-10 rounded-lg border border-black/10 px-3 text-xs dark:border-white/15"><SIcon name="refresh" size={14} className="mr-1 inline-block align-[-2px]" />{t.rnd}</button>
                <button type="button" disabled={lastSeed.current == null} onClick={() => set("seed", String(lastSeed.current))} className="h-10 rounded-lg border border-black/10 px-3 text-xs disabled:opacity-40 dark:border-white/15"><SIcon name="refresh" size={14} className="mr-1 inline-block align-[-2px]" />{t.last}</button>
              </div>

              {isArli(p.model) && (
                <details className="mt-3 rounded-lg border border-black/[0.06] p-3 dark:border-white/10">
                  <summary className="cursor-pointer text-sm font-medium">{t.adv}</summary>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <label className="min-w-0 text-xs">{t.clip}<select value={p.clip} onChange={(e) => set("clip", Number(e.target.value))} className={field}>{[0, 1, 2, 3, 4].map((x) => <option key={x} value={x}>{x || "—"}</option>)}</select></label>
                    <label className="min-w-0 text-xs">{t.flow}<input value={p.flow} onChange={(e) => set("flow", e.target.value)} inputMode="decimal" placeholder={cur?.flow != null ? String(cur.flow) : "—"} className={field} /></label>
                  </div>
                  <label className="mt-3 flex items-center gap-2 text-xs"><input type="checkbox" checked={p.hr} onChange={(e) => set("hr", e.target.checked)} />{t.hires}</label>
                  {p.hr && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <label className="min-w-0 text-xs">{t.hScale} · {p.hrScale}×<input type="range" min={1.1} max={2} step={0.05} value={p.hrScale} onChange={(e) => set("hrScale", Number(e.target.value))} className="w-full" /></label>
                      <label className="min-w-0 text-xs">{t.hDen} · {p.hrDen}<input type="range" min={0.1} max={0.8} step={0.05} value={p.hrDen} onChange={(e) => set("hrDen", Number(e.target.value))} className="w-full" /></label>
                      <label className="min-w-0 text-xs">{t.hUp}<select value={p.hrUp} onChange={(e) => set("hrUp", e.target.value)} className={field}>{(lists.upscalers.length ? lists.upscalers : ["R-ESRGAN 4x+", "Latent", "Lanczos"]).map((u) => <option key={u}>{u}</option>)}</select></label>
                      <label className="min-w-0 text-xs">{t.hSteps}<NumInput type="number" min={0} max={60} value={p.hrSteps} onChange={(e) => set("hrSteps", Number(e.target.value) || 0)} className={field} /></label>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-4 text-xs">
                    <label className="flex items-center gap-2"><input type="checkbox" checked={p.faces} onChange={(e) => set("faces", e.target.checked)} />{t.faces}</label>
                    <label className="flex items-center gap-2"><input type="checkbox" checked={p.tiling} onChange={(e) => set("tiling", e.target.checked)} />{t.tiling}</label>
                  </div>
                  <label className="mt-3 block text-xs">{t.vari} · {p.vari.toFixed(2)}<input type="range" min={0} max={1} step={0.05} value={p.vari} onChange={(e) => set("vari", Number(e.target.value))} className="w-full" /></label>
                  <div className="mt-3">
                    <span className={lbl}>{t.lora}</span>
                    {lists.loras.length ? (
                      <div className="mt-1 grid grid-cols-[1fr_80px] gap-2">
                        <select value={lora} onChange={(e) => setLora(e.target.value)} className={field}><option value="">—</option>{lists.loras.map((l) => <option key={l}>{l}</option>)}</select>
                        <NumInput type="number" step={0.1} min={-2} max={2} value={loraW} onChange={(e) => setLoraW(Number(e.target.value))} aria-label={t.loraW} className={field} />
                        <button type="button" disabled={!lora} onClick={() => add(`<lora:${lora}:${loraW}>`)} className="col-span-2 h-9 rounded-full border border-black/10 text-xs disabled:opacity-40 dark:border-white/15">＋ {t.addLora}</button>
                      </div>
                    ) : <p className="mt-1 text-[11px] opacity-60">{t.noLora}</p>}
                  </div>
                </details>
              )}

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <label className="min-w-0 text-xs">{t.album}<input value={p.album} onChange={(e) => set("album", e.target.value)} className={field} /></label>
                <div className="flex flex-col justify-end gap-1.5 text-xs">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={p.house} onChange={(e) => set("house", e.target.checked)} />{t.house}</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={p.nsfw} onChange={(e) => set("nsfw", e.target.checked)} />{t.nsfw}</label>
                </div>
              </div>
            </section>
          )}

          {mode !== "q" && <div className="space-y-2"><PrivateSwitches /><PrivateNote /></div>}
          {mode !== "q" && (
            <div className="sticky bottom-2 z-10 flex flex-wrap gap-2 rounded-2xl border border-black/[0.08] bg-white/95 p-2 backdrop-blur dark:border-white/10 dark:bg-[#1a1220]/95">
              {busy ? (
                <button type="button" onClick={() => { stopRef.current = true; }} className="h-12 min-w-0 flex-1 rounded-full bg-red-600 px-4 text-sm font-medium text-white">■ {t.stop} · {t.img} {prog.i}/{prog.n} · {prog.s}{t.sec}</button>
              ) : (
                <button type="button" disabled={!ready || (arliOff && isArli(p.model) && mode !== "up")} onClick={() => void go()} className="h-12 min-w-0 flex-1 rounded-full bg-gradient-to-r from-[#5a2a52] to-[#B08D57] px-4 text-sm font-semibold text-white disabled:opacity-50">{mode === "up" ? t.upGo : t.go}{mode !== "up" && p.n > 1 ? ` · ${p.n}` : ""}</button>
              )}
              {mode !== "up" && <button type="button" disabled={!p.prompt.trim()} onClick={queueAdd} className="h-12 shrink-0 rounded-full border border-black/10 px-3 text-xs whitespace-nowrap disabled:opacity-40 dark:border-white/15">{t.queueAdd}</button>}
            </div>
          )}
          {err && <p className="rounded-xl bg-red-500/10 p-3 text-xs break-words text-red-700 dark:text-red-200">{err}</p>}
          {note && <p className="text-xs text-emerald-600 dark:text-emerald-300">{note}</p>}

          <section className="rounded-2xl border border-black/[0.08] bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={lbl}>{t.presets}</span>
              <button type="button" onClick={() => setP({ ...P0, model: p.model })} className={pill(false)}>{t.reset}</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <input value={pname} onChange={(e) => setPname(e.target.value)} placeholder={t.presetName} className={`${field} mt-0 flex-1 basis-40`} />
              <button type="button" onClick={savePreset} className="h-10 shrink-0 rounded-full border border-black/10 px-3 text-xs dark:border-white/15">{t.presetSave}</button>
            </div>
            {!presets.length ? <p className="mt-2 text-[11px] opacity-60">{t.presetNone}</p> : (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {presets.map((x) => (
                  <span key={x.name} className="inline-flex max-w-full items-center gap-1 rounded-full border border-black/10 pl-3 text-xs dark:border-white/15">
                    <button type="button" onClick={() => setP({ ...P0, ...x.p })} className="min-w-0 py-1.5 text-left break-words">{x.name}</button>
                    <button type="button" aria-label={t.rm} onClick={() => delPreset(x.name)} className="h-7 w-7 shrink-0 rounded-full opacity-60">✕</button>
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ——— results ——— */}
        <div className="min-w-0 space-y-3">
          <section className="rounded-2xl border border-black/[0.08] bg-white p-3 sm:p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <span className={lbl}>{t.results}</span>
            {busy && (
              <div className="mt-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><div className="h-full bg-gradient-to-r from-[#5a2a52] to-[#B08D57] transition-all" style={{ width: `${prog.n ? Math.min(98, ((prog.i - 1) / prog.n) * 100 + Math.min(1, prog.s / 40) * (100 / prog.n)) : 30}%` }} /></div>
                <p className="mt-1 text-[11px] opacity-60">{t.busy} {t.img} {prog.i}/{prog.n} · {prog.s}{t.sec}</p>
              </div>
            )}
            {!sel ? <p className="mt-6 mb-6 text-center text-sm opacity-50">{t.empty}</p> : (
              <div className="mt-3">
                {sel.before && (sel.mode === "img" || sel.mode === "inp" || sel.mode === "up") ? (
                  <Compare before={sel.before} after={sel.url} cls={blur(sel.url)} t={t} />
                ) : (
                  <button type="button" onClick={() => setPeek(peek === sel.url ? null : sel.url)} className="relative block w-full overflow-hidden rounded-xl bg-black/5 dark:bg-black/30">
                    <img src={sel.url} alt="" className={`mx-auto max-h-[70vh] w-auto max-w-full object-contain transition ${blur(sel.url)}`} />
                    {priv && peek !== sel.url && <span className="absolute inset-0 flex items-center justify-center text-sm font-medium text-white">{t.show}</span>}
                  </button>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] opacity-75">
                  {sel.model && <ModelChip id={sel.model} unprefixed="pollinations" />}
                  {sel.seed != null && <span>seed {sel.seed}</span>}
                  {sel.ms != null && <span>{(sel.ms / 1000).toFixed(1)}{t.sec}</span>}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => void sendTo(sel, "img")} className={pill(false)}>{t.toImg}</button>
                  <button type="button" onClick={() => void sendTo(sel, "inp")} className={pill(false)}>{t.toInp}</button>
                  <button type="button" onClick={() => void sendTo(sel, "up")} className={pill(false)}>{t.toUp}</button>
                  {sel.p && <button type="button" onClick={() => setP({ ...P0, ...sel.p!, seed: sel.seed != null ? String(sel.seed) : sel.p!.seed })} className={pill(false)}><SIcon name="refresh" size={14} className="mr-1 inline-block align-[-2px]" />{t.reuse}</button>}
                  {sel.seed != null && <button type="button" onClick={() => void navigator.clipboard.writeText(String(sel.seed))} className={pill(false)}>{t.copySeed}</button>}
                  {sel.id && <button type="button" onClick={() => { void aiImgUpdate(sel.id!, { favorite: !sel.favorite }); const f = !sel.favorite; setSel({ ...sel, favorite: f }); setOut((l) => l.map((x) => (x.id === sel.id ? { ...x, favorite: f } : x))); }} className={pill(!!sel.favorite)}><SIcon name="star" size={14} className="mr-1 inline-block align-[-2px]" />{t.fav}</button>}
                  <a href={sel.url} download target="_blank" rel="noreferrer" className={`${pill(false)} inline-flex items-center`}><SIcon name="download" size={14} className="mr-1" />{t.dl}</a>
                  <button type="button" onClick={() => setView(Math.max(0, out.indexOf(sel)))} className={`${pill(false)} inline-flex items-center`}><SIcon name="expand" size={14} className="mr-1" />{t.full}</button>
                </div>
              </div>
            )}
          </section>
          {out.length > 0 && (
            <section className="rounded-2xl border border-black/[0.08] bg-white p-3 sm:p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <span className={lbl}>{t.session} · {out.length}</span>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                {out.map((o, i) => (
                  <button key={`${o.url}${i}`} type="button" onClick={() => { setSel(o); if (!priv) setView(i); }} className={`relative aspect-square overflow-hidden rounded-lg border ${sel?.url === o.url ? "border-[#B08D57]" : "border-transparent"}`}>
                    <img src={o.url} alt="" loading="lazy" className={`h-full w-full object-cover ${priv ? "blur-lg brightness-50" : ""}`} />
                    {o.favorite && <span className="absolute top-1 right-1 text-xs text-[#E8D4A8]">★</span>}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
      {!priv && (
        <ImageViewer<Out>
          list={out} at={view} setAt={setView}
          onPatch={(img, pt) => setOut((l) => l.map((x) => (x.url === img.url ? { ...x, ...(pt as Partial<Out>) } : x)))}
          onRemoved={(img) => { setOut((l) => l.filter((x) => x.url !== img.url)); if (sel?.url === img.url) setSel(null); }}
          onAdd={(x) => setOut((l) => [x as Out, ...l])}
          onReuse={(pr, img) => { if (img.p) setP({ ...P0, ...img.p, seed: img.seed != null ? String(img.seed) : img.p.seed }); else set("prompt", pr); }}
          onRef={(img) => void sendTo(img, "img")}
        />
      )}
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadFile(f, fileFor.current); e.target.value = ""; }} />
    </div>
  );
}

/** Before / after with a slider (img2img, retouch, upscale). */
function Compare({ before, after, cls, t }: { before: string; after: string; cls: string; t: (typeof T)["en"] }) {
  const [x, setX] = useState(50);
  return (
    <div>
      <div className="relative overflow-hidden rounded-xl bg-black/5 dark:bg-black/30">
        <img src={after} alt="" className={`mx-auto block max-h-[70vh] w-auto max-w-full object-contain ${cls}`} />
        <img src={before} alt="" className={`absolute inset-0 mx-auto h-full w-full object-contain ${cls}`} style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} />
        <span className="pointer-events-none absolute inset-y-0 w-0.5 bg-white/80" style={{ left: `${x}%` }} />
        <span className="absolute top-2 left-2 rounded bg-black/60 px-1.5 text-[10px] text-white">{t.before}</span>
        <span className="absolute top-2 right-2 rounded bg-black/60 px-1.5 text-[10px] text-white">{t.after}</span>
      </div>
      <input type="range" min={0} max={100} value={x} onChange={(e) => setX(Number(e.target.value))} aria-label={`${t.before} / ${t.after}`} className="mt-2 w-full" />
    </div>
  );
}

/** Mask painted by hand on the photo: white = change. Brush, eraser, size, undo, invert, clear, everything. */
function MaskEditor({ src, onMask, t }: { src: string; onMask: (d: string | null) => void; t: (typeof T)["en"] }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState(48);
  const [erase, setErase] = useState(false);
  const hist = useRef<ImageData[]>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const im = new Image();
    im.onload = () => {
      const c = cv.current;
      if (!c) return;
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext("2d")!;
      g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
      hist.current = []; onMask(null);
    };
    im.src = src;
  }, [src, onMask]);

  const emit = () => {
    const c = cv.current;
    if (!c) return;
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let any = false;
    for (let i = 0; i < d.length; i += 64) if (d[i]! > 10) { any = true; break; }
    onMask(any ? c.toDataURL("image/png") : null);
  };
  const push = () => { const c = cv.current; if (!c) return; hist.current.push(c.getContext("2d")!.getImageData(0, 0, c.width, c.height)); if (hist.current.length > 25) hist.current.shift(); };
  const pt = (e: React.PointerEvent<HTMLCanvasElement>) => { const c = cv.current!; const r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height, k: c.width / r.width }; };
  const line = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => {
    const g = cv.current!.getContext("2d")!;
    g.strokeStyle = erase ? "#000" : "#fff"; g.lineWidth = size * k; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  };
  const whole = (op: "invert" | "clear" | "all") => {
    const c = cv.current; if (!c) return; push();
    const g = c.getContext("2d")!;
    if (op === "invert") { g.globalCompositeOperation = "difference"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; }
    else { g.fillStyle = op === "all" ? "#fff" : "#000"; g.fillRect(0, 0, c.width, c.height); }
    emit();
  };
  const undo = () => { const c = cv.current; const h = hist.current.pop(); if (c && h) { c.getContext("2d")!.putImageData(h, 0, 0); emit(); } };

  return (
    <div className="mt-3">
      <p className="text-[11px] opacity-60">{t.maskHelp}</p>
      <div className="relative mt-1 overflow-hidden rounded-lg bg-black">
        <img src={src} alt="" className="block w-full select-none" draggable={false} />
        <canvas
          ref={cv}
          className="absolute inset-0 h-full w-full cursor-crosshair touch-none opacity-60 mix-blend-screen"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); push(); drawing.current = true; const q = pt(e); last.current = q; line(q, q, q.k); }}
          onPointerMove={(e) => { if (!drawing.current || !last.current) return; const q = pt(e); line(last.current, q, q.k); last.current = q; }}
          onPointerUp={() => { drawing.current = false; last.current = null; emit(); }}
          onPointerCancel={() => { drawing.current = false; last.current = null; emit(); }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        <button type="button" onClick={() => setErase(false)} className={pill(!erase)}><SIcon name="edit" size={14} className="mr-1 inline-block align-[-2px]" />{t.brush}</button>
        <button type="button" onClick={() => setErase(true)} className={pill(erase)}>⌫ {t.erase}</button>
        <label className="flex min-w-0 flex-1 basis-32 items-center gap-2">{t.bsize}<input type="range" min={6} max={200} value={size} onChange={(e) => setSize(Number(e.target.value))} className="min-w-0 flex-1" /></label>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <button type="button" onClick={undo} className={pill(false)}>↶ {t.undo}</button>
        <button type="button" onClick={() => whole("invert")} className={pill(false)}><SIcon name="sliders" size={14} className="mr-1 inline-block align-[-2px]" />{t.invert}</button>
        <button type="button" onClick={() => whole("all")} className={pill(false)}>■ {t.fillAll}</button>
        <button type="button" onClick={() => whole("clear")} className={pill(false)}>✕ {t.clear}</button>
      </div>
    </div>
  );
}
