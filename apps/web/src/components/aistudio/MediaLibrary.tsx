"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * AI library: every image of the AI dashboards in one place, by category like the references of Higgsfield:
 * uploaded photos (chat, studios, lab), created images, edited/upscaled images, favourites, albums, where they come from.
 * `MediaLibrary` is the page (AI Venus Studio › Library, AI Venus Mini › Library); `MediaPickerHost` opens the same
 * library as a picker from anywhere (pickMedia()). Light and dark.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { aiImgDelete, aiUpscale, photoData } from "@/lib/ai-client";
import { MakePrivate } from "./Vault";
import { libList, libUpdate, libUpload, PICK_EVENT, promptQuick, type LibImg, type PickOpts } from "@/lib/ai-library";
import { ModelChip } from "./ModelChip";

const T = {
  en: {
    cats: { all: "All", upload: "Uploaded", gen: "Created", edit: "Edited", fav: "Favourites" },
    from: { "": "Everywhere", chat: "Chat", images: "Image studio", studio: "Studio", mini: "AI Venus Mini", lab: "Test lab", app: "App", arliai: "ArliAI Studio" },
    search: "Search prompts and names", upload: "Upload photos", uploading: "Uploading…", none: "Nothing here yet.", loading: "Loading…", albums: "Albums", noAlbum: "No album",
    pick: "Choose", picked: "chosen", cancel: "Cancel", max: "max", title: "Your library",
    reuse: "Use the prompt", asRef: "Use as reference", up: "Upscale ×2", del: "Delete", delAsk: "Delete this image for good?", album: "Album", tags: "Tags (comma)", open: "Open full size", copy: "Copy link", close: "Close", save: "Save prompt", saved: "Saved in the prompts", cost: "Cost", hypo: "hypothetical", free: "free", made: "Added", from2: "From", kind: "Type", grid: "Grid", large: "Large",
  },
  it: {
    cats: { all: "Tutte", upload: "Caricate", gen: "Create", edit: "Modificate", fav: "Preferite" },
    from: { "": "Ovunque", chat: "Chat", images: "Studio immagini", studio: "Studio", mini: "AI Venus Mini", lab: "Laboratorio", app: "App", arliai: "ArliAI Studio" },
    search: "Cerca nei prompt e nei nomi", upload: "Carica foto", uploading: "Carico…", none: "Ancora niente qui.", loading: "Carico…", albums: "Album", noAlbum: "Senza album",
    pick: "Scegli", picked: "scelte", cancel: "Annulla", max: "max", title: "La tua libreria",
    reuse: "Usa il prompt", asRef: "Usa come riferimento", up: "Ingrandisci ×2", del: "Elimina", delAsk: "Eliminare definitivamente questa immagine?", album: "Album", tags: "Etichette (virgola)", open: "Apri a grandezza piena", copy: "Copia il link", close: "Chiudi", save: "Salva il prompt", saved: "Salvato nei prompt", cost: "Costo", hypo: "ipotetico", free: "gratis", made: "Aggiunta", from2: "Da", kind: "Tipo", grid: "Griglia", large: "Grandi",
  },
  pl: {
    cats: { all: "Wszystkie", upload: "Przesłane", gen: "Utworzone", edit: "Edytowane", fav: "Ulubione" },
    from: { "": "Wszędzie", chat: "Czat", images: "Studio obrazów", studio: "Studio", mini: "AI Venus Mini", lab: "Laboratorium", app: "Aplikacja", arliai: "ArliAI Studio" },
    search: "Szukaj w opisach i nazwach", upload: "Prześlij zdjęcia", uploading: "Przesyłam…", none: "Jeszcze nic tu nie ma.", loading: "Ładowanie…", albums: "Albumy", noAlbum: "Bez albumu",
    pick: "Wybierz", picked: "wybrane", cancel: "Anuluj", max: "maks.", title: "Twoja biblioteka",
    reuse: "Użyj opisu", asRef: "Użyj jako odniesienia", up: "Powiększ ×2", del: "Usuń", delAsk: "Usunąć ten obraz na zawsze?", album: "Album", tags: "Tagi (przecinek)", open: "Otwórz w pełnym rozmiarze", copy: "Kopiuj link", close: "Zamknij", save: "Zapisz opis", saved: "Zapisano w opisach", cost: "Koszt", hypo: "hipotetyczny", free: "darmowe", made: "Dodano", from2: "Z", kind: "Typ", grid: "Siatka", large: "Duże",
  },
};
type Cat = "all" | "upload" | "gen" | "edit" | "fav";
const CATS: Cat[] = ["all", "upload", "gen", "edit", "fav"];
const FROM = ["", "chat", "images", "arliai", "studio", "mini", "lab"] as const;
const chip = (on: boolean) => `h-9 shrink-0 rounded-full px-3.5 text-xs whitespace-nowrap transition ${on ? "bg-[#17151A] text-white dark:bg-[#E8D4A8] dark:text-[#1c1424]" : "border border-black/10 hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/5"}`;
const usd = (n: number) => `$${n < 0.01 ? n.toFixed(4) : n.toFixed(3)}`;

function useT() {
  const locale = useLocale();
  return T[(locale as keyof typeof T)] ?? T.en;
}

/** Grid + filters, shared by the page and the picker. */
function Library({ pick, onPick, onReuse, onRef, source = "studio" }: { pick?: { max: number; sel: LibImg[]; set: (l: LibImg[]) => void }; onPick?: () => void; onReuse?: (prompt: string) => void; onRef?: (img: LibImg) => void; source?: string }) {
  const t = useT();
  const [cat, setCat] = useState<Cat>("all");
  const [from, setFrom] = useState<string>("");
  const [album, setAlbum] = useState<string>("");
  const [q, setQ] = useState("");
  const [big, setBig] = useState(false);
  const [list, setList] = useState<LibImg[] | null>(null);
  const [cur, setCur] = useState<LibImg | null>(null);
  const [upBusy, setUpBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const load = () => {
    setList(null);
    void libList({ q: q.trim() || undefined, fav: cat === "fav" || undefined, kind: cat === "upload" || cat === "gen" || cat === "edit" ? cat : "", source: from || undefined, album: album || undefined, limit: 400 }).then(setList);
  };
  useEffect(load, [cat, from, album]); // eslint-disable-line react-hooks/exhaustive-deps
  const albums = useMemo(() => [...new Set((list ?? []).map((x) => x.album).filter(Boolean) as string[])].sort(), [list]);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUpBusy(true);
    const out: LibImg[] = [];
    for (const f of Array.from(files).slice(0, 20)) {
      if (!f.type.startsWith("image/")) continue;
      const d = await photoData(f, 1600);
      if (!d) continue;
      const img = await libUpload(d, { source, album: album || undefined, name: f.name });
      if (img) out.push({ ...img, prompt: f.name, at: new Date().toISOString() });
    }
    setUpBusy(false);
    setList((l) => [...out, ...(l ?? [])]);
    if (pick) pick.set([...pick.sel, ...out].slice(-pick.max));
  };
  const patch = (img: LibImg, p: Partial<LibImg>) => { setList((l) => l?.map((x) => (x.path === img.path ? { ...x, ...p } : x)) ?? null); setCur((c) => (c && c.path === img.path ? { ...c, ...p } : c)); };
  const isSel = (img: LibImg) => !!pick?.sel.some((x) => x.path === img.path);
  const toggle = (img: LibImg) => {
    if (!pick) return setCur(img);
    if (isSel(img)) pick.set(pick.sel.filter((x) => x.path !== img.path));
    else if (pick.max === 1) { pick.set([img]); onPick?.(); }
    else pick.set([...pick.sel, img].slice(-pick.max));
  };

  return (
    <div className="space-y-3">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {CATS.map((c) => <button key={c} type="button" onClick={() => setCat(c)} className={chip(cat === c)}>{c === "fav" ? "♥ " : ""}{t.cats[c]}</button>)}
        <span className="mx-1 w-px shrink-0 bg-black/10 dark:bg-white/15" />
        {FROM.map((f) => <button key={f} type="button" onClick={() => setFrom(f)} className={chip(from === f)}>{t.from[f]}</button>)}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex flex-wrap items-center gap-2">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-10 min-w-0 flex-1 basis-56 rounded-lg border border-black/10 bg-transparent px-3 text-sm dark:border-white/15" />
        {albums.length > 0 || album ? (
          <select value={album} onChange={(e) => setAlbum(e.target.value)} aria-label={t.albums} className="h-10 max-w-[12rem] min-w-0 rounded-lg border border-black/10 bg-transparent px-2 text-sm dark:border-white/15">
            <option value="">{t.albums}</option>
            {[...new Set([album, ...albums].filter(Boolean))].map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        ) : null}
        <button type="button" onClick={() => setBig(!big)} className="h-10 rounded-lg border border-black/10 px-3 text-xs whitespace-nowrap dark:border-white/15">{big ? t.grid : t.large}</button>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
        <button type="button" onClick={() => file.current?.click()} disabled={upBusy} className="h-10 rounded-lg bg-[#B08D57] px-4 text-sm whitespace-nowrap text-white disabled:opacity-60">⤒ {upBusy ? t.uploading : t.upload}</button>
      </form>
      {!list && <p className="text-sm opacity-60">{t.loading}</p>}
      {list && !list.length && <p className="text-sm opacity-60">{t.none}</p>}
      <div className={big ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" : "grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6"} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void upload(e.dataTransfer.files); }}>
        {list?.map((img) => (
          <button key={img.path} type="button" onClick={() => toggle(img)} className={`group relative overflow-hidden rounded-lg bg-black/5 dark:bg-white/5 ${big ? "aspect-[4/5]" : "aspect-square"} ${isSel(img) ? "ring-2 ring-[#B08D57] ring-offset-2 ring-offset-transparent" : ""}`}>
            <img src={img.url} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
            <span className="absolute top-1 left-1 rounded bg-black/55 px-1.5 py-0.5 text-[9px] text-white uppercase">{img.kind === "upload" ? "⤒" : img.kind === "edit" ? "✎" : "✦"}</span>
            {img.favorite && <span className="absolute top-1 right-1 text-xs text-rose-400">♥</span>}
            {isSel(img) && <span className="absolute inset-0 flex items-center justify-center bg-[#B08D57]/30 text-2xl text-white">✓</span>}
          </button>
        ))}
      </div>
      {cur && <Detail img={cur} onClose={() => setCur(null)} onPatch={(p) => patch(cur, p)} onDelete={() => { setList((l) => l?.filter((x) => x.path !== cur.path) ?? null); setCur(null); }} onAdd={(x) => setList((l) => [x, ...(l ?? [])])} onReuse={onReuse} onRef={onRef} />}
    </div>
  );
}

function Detail({ img, onClose, onPatch, onDelete, onAdd, onReuse, onRef }: { img: LibImg; onClose: () => void; onPatch: (p: Partial<LibImg>) => void; onDelete: () => void; onAdd: (x: LibImg) => void; onReuse?: (p: string) => void; onRef?: (img: LibImg) => void }) {
  const t = useT();
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [album, setAlbum] = useState(img.album ?? "");
  const [tags, setTags] = useState((img.tags ?? []).join(", "));
  const save = (p: { favorite?: boolean; album?: string; tags?: string[] }) => { onPatch(p); if (img.id) void libUpdate(img.id, p); };
  const params = img.params && typeof img.params === "object" ? Object.entries(img.params).filter(([, v]) => v !== null && v !== "" && v !== undefined) : [];
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div className="max-h-[94dvh] w-full max-w-4xl overflow-y-auto rounded-t-2xl bg-white text-[#1c1424] sm:rounded-2xl dark:bg-[#1c1424] dark:text-white" onClick={(e) => e.stopPropagation()}>
        <div className="grid gap-0 md:grid-cols-[1.2fr_1fr]">
          <div className="flex items-center justify-center bg-black/90 p-2"><img src={img.url} alt="" className="max-h-[60dvh] w-auto max-w-full object-contain" /></div>
          <div className="min-w-0 space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] opacity-70">
              <span className="rounded-full border border-current/20 px-2 py-0.5">{t.kind}: {t.cats[(img.kind ?? "gen") as Cat]}</span>
              {img.source && <span className="rounded-full border border-current/20 px-2 py-0.5">{t.from2}: {t.from[img.source as keyof typeof t.from] ?? img.source}</span>}
              {img.at && <span>{t.made} {new Date(img.at).toLocaleString(locale)}</span>}
            </div>
            {img.model ? <ModelChip id={img.model} /> : null}
            {img.prompt ? <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{img.prompt}</p> : null}
            {(img.cost_usd != null || img.est_usd != null) && <p className="text-xs opacity-75">{t.cost}: {img.cost_usd ? usd(img.cost_usd) : t.free}{img.est_usd != null ? ` · ${t.hypo} ${usd(img.est_usd)}` : ""}</p>}
            {params.length > 0 && <div className="flex flex-wrap gap-1.5">{params.map(([k, v]) => <span key={k} className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[10px] break-all dark:bg-white/10">{k}: {String(typeof v === "object" ? JSON.stringify(v) : v).slice(0, 60)}</span>)}</div>}
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0 text-[11px]">{t.album}<input value={album} onChange={(e) => setAlbum(e.target.value)} onBlur={() => album !== (img.album ?? "") && save({ album })} className="mt-1 h-9 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" /></label>
              <label className="min-w-0 text-[11px]">{t.tags}<input value={tags} onChange={(e) => setTags(e.target.value)} onBlur={() => save({ tags: tags.split(",").map((x) => x.trim()).filter(Boolean) })} className="mt-1 h-9 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" /></label>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button type="button" onClick={() => save({ favorite: !img.favorite })} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">{img.favorite ? "♥" : "♡"}</button>
              {onReuse && img.prompt && img.kind !== "upload" && <button type="button" onClick={() => { onReuse(img.prompt!); onClose(); }} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">↺ {t.reuse}</button>}
              {onRef && <button type="button" onClick={() => { onRef(img); onClose(); }} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">◎ {t.asRef}</button>}
              {img.prompt && img.kind !== "upload" && <button type="button" onClick={async () => { await promptQuick({ prompt: img.prompt!, kind: "image", model: img.model ?? "", params: img.params ?? {}, results: [{ id: img.id, url: img.url }], source: "gallery" }).catch(() => null); setMsg(t.saved); }} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">✎ {t.save}</button>}
              <button type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await aiUpscale(img.id, img.url, 2); setBusy(false); if (r.ok) onAdd({ ...r.images[0]!, kind: "edit", at: new Date().toISOString() }); else setMsg(r.error); }} className="h-9 rounded-full border border-black/10 px-3 disabled:opacity-50 dark:border-white/15">{busy ? "…" : `⤢ ${t.up}`}</button>
              <button type="button" onClick={() => { void navigator.clipboard?.writeText(img.url); setMsg("✓"); }} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">⧉ {t.copy}</button>
              <a href={img.url} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-full border border-black/10 px-3 dark:border-white/15">↗ {t.open}</a>
              <MakePrivate id={img.id} onDone={onDelete} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#8a2b4b]/40 px-3 text-[#8a2b4b] disabled:opacity-50 dark:text-[#f0b6c8]" />
              <button type="button" onClick={async () => { if (!window.confirm(t.delAsk)) return; await aiImgDelete(img.id, img.path); onDelete(); }} className="h-9 rounded-full border border-red-500/40 px-3 text-red-600 dark:text-red-300">{t.del}</button>
            </div>
            {msg && <p className="text-xs break-words opacity-75">{msg}</p>}
            <button type="button" onClick={onClose} className="h-10 w-full rounded-lg bg-[#17151A] text-sm text-white dark:bg-[#E8D4A8] dark:text-[#1c1424]">{t.close}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The library page. */
export function MediaLibrary({ onReuse, onRef, source }: { onReuse?: (p: string) => void; onRef?: (img: LibImg) => void; source?: string }) {
  return <Library onReuse={onReuse} onRef={onRef} source={source} />;
}

/** Picker opened with pickMedia(): mount once (AdminShell, AI Venus Studio). */
export function MediaPickerHost() {
  const t = useT();
  const [req, setReq] = useState<(PickOpts & { resolve: (l: LibImg[]) => void }) | null>(null);
  const [sel, setSel] = useState<LibImg[]>([]);
  useEffect(() => {
    const on = (e: Event) => { const d = (e as CustomEvent).detail; setSel([]); setReq(d); };
    window.addEventListener(PICK_EVENT, on);
    return () => window.removeEventListener(PICK_EVENT, on);
  }, []);
  if (!req) return null;
  const max = Math.max(1, req.max ?? 4);
  const done = (l: LibImg[]) => { req.resolve(l); setReq(null); };
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 sm:items-center sm:p-6" onClick={() => done([])}>
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col rounded-t-2xl bg-white text-[#1c1424] sm:rounded-2xl dark:bg-[#1c1424] dark:text-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-3 dark:border-white/10">
          <p className="min-w-0 font-display text-xl break-words">{req.title ?? t.title}</p>
          <button type="button" onClick={() => done([])} aria-label={t.cancel} className="h-9 w-9 shrink-0 rounded-full border border-black/10 dark:border-white/15">×</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4"><Library pick={{ max, sel, set: setSel }} onPick={() => undefined} source={req.source} /></div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 px-4 py-3 dark:border-white/10">
          <span className="text-xs opacity-70">{sel.length} {t.picked} · {t.max} {max}</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => done([])} className="h-10 rounded-lg border border-black/10 px-4 text-sm dark:border-white/15">{t.cancel}</button>
            <button type="button" disabled={!sel.length} onClick={() => done(sel)} className="h-10 rounded-lg bg-[#B08D57] px-5 text-sm text-white disabled:opacity-50">{t.pick}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
