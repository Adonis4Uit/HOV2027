"use client";
/**
 * Shared pieces of the two libraries (public library and private vault): views (grid, large, list), multi-select
 * with a bulk bar (move to album, favourite, private / public, delete) and album chips. Light and dark.
 */
import { useState } from "react";
import { useLocale } from "next-intl";
import { Icon } from "./Icon";
import type { InfoImg } from "./ImageInfo";

export type View = "grid" | "large" | "list";

const T = {
  en: { grid: "Grid", large: "Large", list: "List", select: "Select", done: "Done", all: "All", none: "None", sel: "selected", move: "Move to album", moveTo: "Album name", go: "Move", fav: "Favourite", unfav: "Not favourite", priv: "Make private", pub: "Make public", del: "Delete", delQ: "Delete the selected images for good?", pubQ: "Move the selected images back to the shared library?", albums: "Albums", noAlbum: "No album", allAlbums: "All albums", kinds: { upload: "Uploaded", gen: "Created", edit: "Edited" } as Record<string, string> },
  it: { grid: "Griglia", large: "Grandi", list: "Elenco", select: "Seleziona", done: "Fine", all: "Tutte", none: "Nessuna", sel: "selezionate", move: "Sposta in album", moveTo: "Nome album", go: "Sposta", fav: "Preferite", unfav: "Togli preferite", priv: "Rendi private", pub: "Rendi pubbliche", del: "Elimina", delQ: "Eliminare per sempre le immagini selezionate?", pubQ: "Riportare le immagini selezionate nella libreria condivisa?", albums: "Album", noAlbum: "Senza album", allAlbums: "Tutti gli album", kinds: { upload: "Caricata", gen: "Creata", edit: "Modificata" } as Record<string, string> },
  pl: { grid: "Siatka", large: "Duże", list: "Lista", select: "Zaznacz", done: "Gotowe", all: "Wszystkie", none: "Żadne", sel: "zaznaczone", move: "Przenieś do albumu", moveTo: "Nazwa albumu", go: "Przenieś", fav: "Ulubione", unfav: "Usuń z ulubionych", priv: "Ustaw jako prywatne", pub: "Upublicznij", del: "Usuń", delQ: "Usunąć na zawsze zaznaczone obrazy?", pubQ: "Przenieść zaznaczone obrazy z powrotem do wspólnej biblioteki?", albums: "Albumy", noAlbum: "Bez albumu", allAlbums: "Wszystkie albumy", kinds: { upload: "Przesłany", gen: "Utworzony", edit: "Edytowany" } as Record<string, string> },
};
export function useGridT() {
  const l = useLocale();
  return T[(l in T ? l : "en") as keyof typeof T];
}

const chip = (on: boolean) => `inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs whitespace-nowrap ${on ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15"}`;

export function ViewSwitch({ view, setView }: { view: View; setView: (v: View) => void }) {
  const t = useGridT();
  return (
    <span className="inline-flex overflow-hidden rounded-full border border-black/10 dark:border-white/15">
      {(["grid", "large", "list"] as const).map((v) => (
        <button key={v} type="button" onClick={() => setView(v)} title={t[v]} aria-label={t[v]} className={`inline-flex h-10 w-10 items-center justify-center ${view === v ? "bg-[#B08D57] text-white" : ""}`}>
          <Icon name={v === "grid" ? "grid" : v === "large" ? "image" : "list"} size={16} />
        </button>
      ))}
    </span>
  );
}

export function AlbumChips({ albums, value, set }: { albums: string[]; value: string; set: (a: string) => void }) {
  const t = useGridT();
  if (!albums.length && !value) return null;
  return (
    <div className="hov-tabs -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" data-lenis-prevent>
      <span className="inline-flex h-9 shrink-0 items-center gap-1 px-1 text-[11px] opacity-60"><Icon name="folder" size={14} />{t.albums}</span>
      <button type="button" onClick={() => set("")} className={chip(!value)}>{t.allAlbums}</button>
      {[...new Set([value, ...albums].filter(Boolean))].map((a) => <button key={a} type="button" onClick={() => set(a)} className={chip(value === a)}>{a}</button>)}
    </div>
  );
}

/** The images, in one of three views; in select mode a tap toggles the check instead of opening. */
export function ImageGrid<I extends InfoImg & { key?: string }>({ list, view, selecting, sel, toggle, open, blur, marked }: {
  list: I[]; view: View; selecting: boolean; sel: Set<string>; toggle: (k: string) => void; open: (i: number) => void; blur?: boolean; marked?: (img: I) => boolean;
}) {
  const t = useGridT();
  const locale = useLocale();
  const keyOf = (x: I) => x.id ?? x.path ?? x.url;
  const tap = (x: I, i: number) => (selecting ? toggle(keyOf(x)) : open(i));
  const check = (on: boolean) => <span className={`absolute top-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-md ${on ? "bg-[#B08D57] text-white" : "bg-black/45 text-white/90"}`}><Icon name={on ? "checkSquare" : "square"} size={16} /></span>;
  const img = (x: I) => <img src={x.url} alt="" loading="lazy" className={`h-full w-full object-cover transition group-hover:scale-105 ${blur ? "blur-lg brightness-50" : ""}`} />;
  if (view === "list") {
    return (
      <div className="divide-y divide-black/[0.06] overflow-hidden rounded-xl border border-black/[0.08] dark:divide-white/10 dark:border-white/10">
        {list.map((x, i) => {
          const on = sel.has(keyOf(x));
          return (
            <button key={keyOf(x)} type="button" onClick={() => tap(x, i)} className={`group flex w-full min-w-0 items-center gap-3 p-2 text-left ${on || marked?.(x) ? "bg-[#B08D57]/10" : ""}`}>
              {selecting && <Icon name={on ? "checkSquare" : "square"} size={18} className={on ? "text-[#B08D57]" : "opacity-50"} />}
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-black/5 dark:bg-white/5">{img(x)}</span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-xs break-words">{x.prompt || x.path?.split("/").pop() || "—"}</span>
                <span className="mt-0.5 flex flex-wrap gap-1.5 text-[10px] opacity-60">
                  <span>{t.kinds[x.kind ?? "gen"] ?? x.kind}</span>
                  {x.album && <span className="inline-flex items-center gap-0.5"><Icon name="folder" size={10} />{x.album}</span>}
                  {x.model && <span className="max-w-[14rem] truncate">{x.model}</span>}
                  {x.at && <span>{new Date(x.at).toLocaleDateString(locale)}</span>}
                </span>
              </span>
              {x.favorite && <Icon name="heart" size={14} className="shrink-0 text-rose-400" />}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className={view === "large" ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" : "grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6"}>
      {list.map((x, i) => {
        const on = sel.has(keyOf(x));
        return (
          <button key={keyOf(x)} type="button" onClick={() => tap(x, i)} className={`group relative overflow-hidden rounded-lg bg-black/5 dark:bg-white/5 ${view === "large" ? "aspect-[4/5]" : "aspect-square"} ${on || marked?.(x) ? "ring-2 ring-[#B08D57] ring-offset-2 ring-offset-transparent" : ""}`}>
            {img(x)}
            {selecting ? check(on) : <span className="absolute top-1 left-1 rounded bg-black/55 p-0.5 text-white"><Icon name={x.kind === "upload" ? "upload" : x.kind === "edit" ? "edit" : "sparkles"} size={11} /></span>}
            {x.favorite && <span className="absolute top-1 right-1 text-rose-400"><Icon name="heart" size={13} /></span>}
            {view === "large" && x.prompt && <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-black/75 to-transparent p-2 pt-6 text-left text-[10px] text-white">{x.prompt}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Bulk actions for the selected images. */
export function BulkBar({ count, total, albums, onAll, onNone, onAlbum, onFav, onPrivate, onPublic, onDelete, busy }: {
  count: number; total: number; albums: string[]; onAll: () => void; onNone: () => void; onAlbum: (a: string) => void; onFav: (on: boolean) => void;
  onPrivate?: () => void; onPublic?: () => void; onDelete: () => void; busy?: boolean;
}) {
  const t = useGridT();
  const [mv, setMv] = useState<string | null>(null);
  const b = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-black/10 px-3 text-xs whitespace-nowrap disabled:opacity-40 dark:border-white/15";
  const dis = busy || !count;
  return (
    <div className="sticky top-[calc(var(--admin-top,0px)+0.5rem)] z-20 space-y-2 rounded-xl border border-[#B08D57]/40 bg-white/95 p-2 shadow-lg backdrop-blur dark:bg-[#1c1424]/95">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="px-1 text-xs font-medium">{count} / {total} {t.sel}</span>
        <button type="button" onClick={onAll} className={b}>{t.all}</button>
        <button type="button" onClick={onNone} className={b}>{t.none}</button>
        <span className="mx-1 h-5 w-px bg-black/10 dark:bg-white/15" />
        <button type="button" disabled={dis} onClick={() => setMv(mv == null ? "" : null)} className={b}><Icon name="move" size={14} />{t.move}</button>
        <button type="button" disabled={dis} onClick={() => onFav(true)} className={b}><Icon name="heart" size={14} />{t.fav}</button>
        <button type="button" disabled={dis} onClick={() => onFav(false)} className={b}>{t.unfav}</button>
        {onPrivate && <button type="button" disabled={dis} onClick={onPrivate} className={`${b} border-[#8a2b4b]/40 text-[#8a2b4b] dark:text-[#f0b6c8]`}><Icon name="lock" size={14} />{t.priv}</button>}
        {onPublic && <button type="button" disabled={dis} onClick={() => window.confirm(t.pubQ) && onPublic()} className={b}><Icon name="unlock" size={14} />{t.pub}</button>}
        <button type="button" disabled={dis} onClick={() => window.confirm(t.delQ) && onDelete()} className={`${b} border-red-500/40 text-red-600 dark:text-red-300`}><Icon name="trash" size={14} />{t.del}</button>
        {busy && <span className="text-xs opacity-60">…</span>}
      </div>
      {mv != null && (
        <form onSubmit={(e) => { e.preventDefault(); onAlbum(mv.trim()); setMv(null); }} className="flex flex-wrap items-center gap-2">
          <input list="hov-albums" autoFocus value={mv} onChange={(e) => setMv(e.target.value)} placeholder={t.moveTo} className="h-9 min-w-0 flex-1 basis-40 rounded-lg border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" />
          <datalist id="hov-albums">{albums.map((a) => <option key={a} value={a} />)}</datalist>
          <button type="submit" className="h-9 rounded-lg bg-[#B08D57] px-4 text-xs text-white">{t.go}</button>
          <button type="button" onClick={() => { onAlbum(""); setMv(null); }} className={b}>{t.noAlbum}</button>
        </form>
      )}
    </div>
  );
}

/** A Set-of-keys selection helper. */
export function useSelection() {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [on, setOn] = useState(false);
  return {
    sel, on, setOn: (v: boolean) => { setOn(v); if (!v) setSel(new Set()); },
    toggle: (k: string) => setSel((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; }),
    all: (keys: string[]) => setSel(new Set(keys)),
    none: () => setSel(new Set()),
  };
}

/** Runs an async action on many items, a few at a time. */
export async function each<I>(items: I[], fn: (x: I) => Promise<unknown>, par = 4) {
  const q = [...items];
  await Promise.all(Array.from({ length: Math.min(par, q.length) }, async () => { while (q.length) { const x = q.shift()!; await fn(x).catch(() => null); } }));
}
