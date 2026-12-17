"use client";
/* eslint-disable @next/next/no-img-element */
/** Gallery of every image made in the studios (table ai_images + older files): search, favourites, albums, details,
 * upscale (ArliAI), reuse of the prompt, delete. */
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { aiGallery, aiImgDelete, aiImgUpdate, aiUpscale, type AiImg } from "@/lib/ai-client";
import { ModelChip } from "./ModelChip";

const T = {
  en: { search: "Search in the prompts", fav: "Favourites", all: "All", none: "No images yet.", loading: "Loading…", prompt: "Prompt", reuse: "Use this prompt", up: "Upscale ×2", del: "Delete", delAsk: "Delete this image for good?", album: "Album", open: "Open full size", close: "Close", copy: "Copy link", done: "Done", made: "Made" },
  it: { search: "Cerca nei prompt", fav: "Preferite", all: "Tutte", none: "Ancora nessuna immagine.", loading: "Carico…", prompt: "Prompt", reuse: "Usa questo prompt", up: "Ingrandisci ×2", del: "Elimina", delAsk: "Eliminare definitivamente questa immagine?", album: "Album", open: "Apri a grandezza piena", close: "Chiudi", copy: "Copia il link", done: "Fatto", made: "Creata" },
  pl: { search: "Szukaj w opisach", fav: "Ulubione", all: "Wszystkie", none: "Brak obrazów.", loading: "Ładowanie…", prompt: "Opis", reuse: "Użyj tego opisu", up: "Powiększ ×2", del: "Usuń", delAsk: "Usunąć ten obraz na zawsze?", album: "Album", open: "Otwórz w pełnym rozmiarze", close: "Zamknij", copy: "Kopiuj link", done: "Gotowe", made: "Utworzono" },
};

export function StudioGallery({ onReuse }: { onReuse?: (prompt: string) => void }) {
  const locale = useLocale();
  const t = T[(locale as keyof typeof T)] ?? T.en;
  const [q, setQ] = useState("");
  const [fav, setFav] = useState(false);
  const [list, setList] = useState<AiImg[] | null>(null);
  const [cur, setCur] = useState<AiImg | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => { setList(null); void aiGallery({ q: q.trim() || undefined, fav: fav || undefined, limit: 300 }).then((r) => setList("images" in r && r.images ? r.images : [])); };
  useEffect(load, [fav]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (img: AiImg, p: Partial<AiImg>) => { setList((l) => l?.map((x) => (x.path === img.path ? { ...x, ...p } : x)) ?? null); setCur((c) => (c && c.path === img.path ? { ...c, ...p } : c)); };
  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-10 min-w-0 flex-1 basis-56 rounded-lg border border-black/15 dark:border-white/15 bg-black/[0.04] dark:bg-white/5 px-3 text-sm" />
        <button type="button" onClick={() => setFav(false)} className={`h-10 rounded-full px-4 text-xs ${!fav ? "bg-[#17151A] text-white dark:bg-white dark:text-[#1c1424]" : "border border-black/15 dark:border-white/15"}`}>{t.all}</button>
        <button type="button" onClick={() => setFav(true)} className={`h-10 rounded-full px-4 text-xs ${fav ? "bg-[#17151A] text-white dark:bg-white dark:text-[#1c1424]" : "border border-black/15 dark:border-white/15"}`}>♥ {t.fav}</button>
      </form>
      {!list && <p className="text-sm text-black/60 dark:text-white/60">{t.loading}</p>}
      {list && !list.length && <p className="text-sm text-black/60 dark:text-white/60">{t.none}</p>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {list?.map((img) => (
          <button key={img.path} type="button" onClick={() => setCur(img)} className="group relative aspect-square overflow-hidden rounded-lg bg-black/[0.04] dark:bg-white/5">
            <img src={img.url} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
            {img.favorite && <span className="absolute top-1.5 right-1.5 rounded-full bg-black/60 px-1.5 text-xs text-rose-300">♥</span>}
            {img.nsfw && <span className="absolute top-1.5 left-1.5 rounded bg-rose-600/80 px-1 text-[9px] font-semibold text-white">18+</span>}
          </button>
        ))}
      </div>
      {cur && (
        <div className="fixed inset-0 z-[150] flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={() => setCur(null)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-white p-4 text-[#17151A] dark:bg-[#17131c] dark:text-white sm:rounded-2xl">
            <img src={cur.url} alt="" className="mx-auto max-h-[60dvh] w-auto rounded-lg object-contain" />
            <div className="mt-3 space-y-2 text-sm">
              {cur.model && <ModelChip id={cur.model} />}
              {cur.prompt && <p className="text-xs leading-relaxed break-words text-black/75 dark:text-white/75"><b>{t.prompt}:</b> {cur.prompt}</p>}
              {cur.at && <p className="text-[11px] text-black/45 dark:text-white/45">{t.made}: {new Date(cur.at).toLocaleString(locale)}{cur.width ? ` · ${cur.width}×${cur.height}` : ""}</p>}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {cur.id && <button type="button" onClick={() => { const v = !cur.favorite; patch(cur, { favorite: v }); void aiImgUpdate(cur.id!, { favorite: v }); }} className="h-10 rounded-full border border-black/15 dark:border-white/15 px-3 text-xs">{cur.favorite ? "♥" : "♡"} {t.fav}</button>}
              {onReuse && cur.prompt && <button type="button" onClick={() => { onReuse(cur.prompt!); setCur(null); }} className="h-10 rounded-full border border-black/15 dark:border-white/15 px-3 text-xs">{t.reuse}</button>}
              <button type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await aiUpscale(cur.id, cur.url, 2); setBusy(false); if (r.ok) { setCur(null); load(); } else window.alert(r.error); }} className="h-10 rounded-full border border-black/15 dark:border-white/15 px-3 text-xs disabled:opacity-40">{busy ? "…" : t.up}</button>
              <a href={cur.url} target="_blank" rel="noreferrer" className="flex h-10 items-center justify-center rounded-full border border-black/15 dark:border-white/15 px-3 text-xs">{t.open} ↗</a>
              <button type="button" onClick={() => void navigator.clipboard?.writeText(cur.url)} className="h-10 rounded-full border border-black/15 dark:border-white/15 px-3 text-xs">{t.copy}</button>
              <button type="button" onClick={async () => { if (!window.confirm(t.delAsk)) return; await aiImgDelete(cur.id, cur.path); setList((l) => l?.filter((x) => x.path !== cur.path) ?? null); setCur(null); }} className="h-10 rounded-full border border-red-400/40 px-3 text-xs text-red-300">{t.del}</button>
            </div>
            <button type="button" onClick={() => setCur(null)} className="mt-3 h-10 w-full rounded-full bg-black/[0.06] dark:bg-white/10 text-sm">{t.close}</button>
          </div>
        </div>
      )}
    </div>
  );
}
