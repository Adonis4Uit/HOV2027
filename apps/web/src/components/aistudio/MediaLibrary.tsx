"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * AI library: every image of the AI dashboards in one place, by category like the references of Higgsfield:
 * uploaded photos (chat, studios, lab), created images, edited/upscaled images, favourites, albums, where they come from.
 * `MediaLibrary` is the page (AI Venus Studio › Library, AI Venus Mini › Library); `MediaPickerHost` opens the same
 * library as a picker from anywhere (pickMedia()). Light and dark.
 */
import { TakePhoto } from "@/components/ui/PhotoButtons";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { aiImgDelete, photoData } from "@/lib/ai-client";
import { libList, libUpdate, libUpload, PICK_EVENT, type LibImg, type PickOpts } from "@/lib/ai-library";
import { useVault, vaultAdd, vaultOn } from "@/lib/ai-vault";
import { PrivateToggle } from "./Vault";
import { Icon } from "./Icon";
import { ImageViewer, type InfoImg } from "./ImageInfo";
import { AlbumChips, BulkBar, each, ImageGrid, useGridT, useSelection, ViewSwitch, type View } from "./ImageGrid";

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

function useT() {
  const locale = useLocale();
  return T[(locale as keyof typeof T)] ?? T.en;
}

/** Grid + filters, shared by the page and the picker. */
function Library({ pick, onPick, onReuse, onRef, source = "studio" }: { pick?: { max: number; sel: LibImg[]; set: (l: LibImg[]) => void }; onPick?: () => void; onReuse?: (prompt: string) => void; onRef?: (img: LibImg) => void; source?: string }) {
  const t = useT();
  const gt = useGridT();
  const v = useVault();
  const [cat, setCat] = useState<Cat>("all");
  const [from, setFrom] = useState<string>("");
  const [album, setAlbum] = useState<string>("");
  const [q, setQ] = useState("");
  const [view, setViewS] = useState<View>(() => { try { return (localStorage.getItem("hov-lib-view") as View) || "grid"; } catch { return "grid"; } });
  const setView = (x: View) => { setViewS(x); try { localStorage.setItem("hov-lib-view", x); } catch { /* private mode */ } };
  const [list, setList] = useState<LibImg[] | null>(null);
  const [allAlbums, setAllAlbums] = useState<string[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [upBusy, setUpBusy] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const s = useSelection();
  const file = useRef<HTMLInputElement>(null);
  const load = () => {
    setList(null);
    void libList({ q: q.trim() || undefined, fav: cat === "fav" || undefined, kind: cat === "upload" || cat === "gen" || cat === "edit" ? cat : "", source: from || undefined, album: album || undefined, limit: 400 }).then((l) => {
      setList(l);
      if (!album) setAllAlbums((a) => [...new Set([...a, ...(l.map((x) => x.album).filter(Boolean) as string[])])].sort());
    });
  };
  useEffect(load, [cat, from, album]); // eslint-disable-line react-hooks/exhaustive-deps
  const keyOf = (x: LibImg) => x.id ?? x.path ?? x.url;
  const upload = async (files: FileList | File[] | null) => {
    if (!files?.length) return;
    setUpBusy(true);
    const priv = vaultOn();
    const out: LibImg[] = [];
    for (const f of Array.from(files).slice(0, 20)) {
      if (!f.type.startsWith("image/")) continue;
      const d = await photoData(f, 1600);
      if (!d) continue;
      const img = await libUpload(d, { source, album: album || undefined, name: f.name });
      if (img) out.push({ ...img, prompt: f.name, kind: "upload", at: new Date().toISOString() });
    }
    setUpBusy(false);
    if (priv && !pick) return;
    setList((l) => [...out, ...(l ?? [])]);
    if (pick) pick.set([...pick.sel, ...out].slice(-pick.max));
  };
  const patch = (img: InfoImg, p: Partial<InfoImg>) => setList((l) => l?.map((x) => (keyOf(x) === keyOf(img as LibImg) ? ({ ...x, ...p } as LibImg) : x)) ?? null);
  const drop = (img: InfoImg) => setList((l) => l?.filter((x) => keyOf(x) !== keyOf(img as LibImg)) ?? null);
  const isSel = (img: LibImg) => !!pick?.sel.some((x) => x.path === img.path);
  const pickToggle = (img: LibImg) => {
    if (!pick) return;
    if (isSel(img)) pick.set(pick.sel.filter((x) => x.path !== img.path));
    else if (pick.max === 1) { pick.set([img]); onPick?.(); }
    else pick.set([...pick.sel, img].slice(-pick.max));
  };
  const chosen = (list ?? []).filter((x) => s.sel.has(keyOf(x)));
  const bulk = async (fn: (x: LibImg) => Promise<unknown>, after: (x: LibImg[]) => void) => { setBulkBusy(true); await each(chosen, fn); after(chosen); setBulkBusy(false); s.none(); };
  const gone = (xs: LibImg[]) => { const k = new Set(xs.map(keyOf)); setList((l) => l?.filter((x) => !k.has(keyOf(x))) ?? null); };

  return (
    <div className="space-y-3">
      <div className="hov-tabs -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" data-lenis-prevent>
        {CATS.map((c) => <button key={c} type="button" onClick={() => setCat(c)} className={chip(cat === c)}>{c === "fav" && <Icon name="heart" size={12} className="mr-1 inline-block align-[-2px]" />}{t.cats[c]}</button>)}
        <span className="mx-1 w-px shrink-0 bg-black/10 dark:bg-white/15" />
        {FROM.map((f) => <button key={f} type="button" onClick={() => setFrom(f)} className={chip(from === f)}>{t.from[f]}</button>)}
      </div>
      <AlbumChips albums={allAlbums} value={album} set={setAlbum} />
      <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex flex-wrap items-center gap-2">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-10 min-w-0 flex-1 basis-56 rounded-lg border border-black/10 bg-transparent px-3 text-sm dark:border-white/15" />
        <ViewSwitch view={view} setView={setView} />
        {!pick && <button type="button" onClick={() => s.setOn(!s.on)} className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs whitespace-nowrap ${s.on ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15"}`}><Icon name="checkSquare" size={15} />{s.on ? gt.done : gt.select}</button>}
        {!pick && <PrivateToggle />}
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
        <TakePhoto disabled={upBusy} cls="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#B08D57] px-4 text-sm whitespace-nowrap disabled:opacity-60" onFiles={(f) => void upload(f)} />
        <button type="button" onClick={() => file.current?.click()} disabled={upBusy} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#B08D57] px-4 text-sm whitespace-nowrap text-white disabled:opacity-60"><Icon name="upload" size={15} />{upBusy ? t.uploading : t.upload}</button>
      </form>
      {s.on && list && (
        <BulkBar
          count={chosen.length} total={list.length} albums={allAlbums} busy={bulkBusy}
          onAll={() => s.all(list.map(keyOf))} onNone={s.none}
          onAlbum={(a) => void bulk((x) => (x.id ? libUpdate(x.id, { album: a }) : Promise.resolve()), (xs) => { const k = new Set(xs.map(keyOf)); setList((l) => l?.map((x) => (k.has(keyOf(x)) ? { ...x, album: a } : x)) ?? null); if (a) setAllAlbums((o) => [...new Set([...o, a])].sort()); })}
          onFav={(f) => void bulk((x) => (x.id ? libUpdate(x.id, { favorite: f }) : Promise.resolve()), (xs) => { const k = new Set(xs.map(keyOf)); setList((l) => l?.map((x) => (k.has(keyOf(x)) ? { ...x, favorite: f } : x)) ?? null); })}
          onPrivate={v.owner ? () => void bulk(async (x) => { if (x.id) { const r = await vaultAdd(x.id); if (!r.ok) throw new Error(r.error); } }, gone) : undefined}
          onDelete={() => void bulk((x) => aiImgDelete(x.id ?? null, x.path), gone)}
        />
      )}
      {!list && <p className="text-sm opacity-60">{t.loading}</p>}
      {list && !list.length && <p className="text-sm opacity-60">{t.none}</p>}
      <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void upload(e.dataTransfer.files); }}>
        {list && (
          <ImageGrid
            list={list} view={view}
            selecting={!!pick || s.on}
            sel={pick ? new Set(pick.sel.map(keyOf)) : s.sel}
            toggle={(k) => { if (pick) { const x = list.find((y) => keyOf(y) === k); if (x) pickToggle(x); } else s.toggle(k); }}
            open={setAt}
          />
        )}
      </div>
      {!pick && list && (
        <ImageViewer<LibImg>
          list={list} at={at} setAt={setAt}
          onPatch={patch} onRemoved={drop} onAdd={(x) => setList((l) => [x as LibImg, ...(l ?? [])])}
          onReuse={onReuse ? (p) => onReuse(p) : undefined} onRef={onRef ? (x) => onRef(x) : undefined}
        />
      )}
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
