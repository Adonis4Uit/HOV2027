"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Prompt archive (table ai_prompts): every prompt saved from chat, image studio, gallery, lab or written by hand,
 * with title, kind, model, settings, tags, collection, rating, notes, reference images, result images,
 * earlier versions and use count. Search, filters, sort, edit, duplicate, restore a version, export/import JSON.
 * `PromptPickerHost` opens it as a picker (pickPrompt()). Light and dark.
 */
import { Icon } from "./Icon";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { pickMedia, promptDelete, promptEdit, promptList, promptSave, PROMPT_EVENT, titleOf, type Prompt, type PromptKind, type PromptRef } from "@/lib/ai-library";
import { ModelChip } from "./ModelChip";
import { usePrivAllowed } from "@/lib/ai-vault";

const KINDS: PromptKind[] = ["image", "text", "video", "chat", "vision"];
const T = {
  en: {
    kinds: { image: "Image", text: "Text", video: "Video", chat: "Chat", vision: "Photo reading" },
    all: "All", priv: "Private vault", privOn: "Private", privMake: "Make private", privPub: "Make shared", privLead: "Private prompts: only you (and the super admin) see them. They never appear in «All».", fav: "Favourites", search: "Search title, text, tags, notes", add: "New prompt", none: "No prompts yet. Save them from the chat, the image studio, the gallery, or write one here.", loading: "Loading…",
    sort: { recent: "Latest", used: "Most used", rating: "Best rated", az: "A–Z" }, collections: "Collections", tags: "Tags", uses: "uses",
    title: "Title", prompt: "Prompt", negative: "Negative prompt", kind: "Type", model: "Model (optional)", tagsF: "Tags (comma)", coll: "Collection", rating: "Rating", notes: "Notes", refs: "Reference images", results: "Results", versions: "Earlier versions", restore: "Restore", params: "Settings",
    addRef: "Add from library", save: "Save", cancel: "Cancel", use: "Use", copy: "Copy", copied: "Copied", dup: "Duplicate", del: "Delete", delAsk: "Delete this prompt?", edit: "Edit", exp: "Export", imp: "Import", impOk: "imported", made: "Created", upd: "Updated", src: "From", choose: "Choose a prompt", close: "Close",
  },
  it: {
    kinds: { image: "Immagine", text: "Testo", video: "Video", chat: "Chat", vision: "Lettura foto" },
    all: "Tutti", priv: "Cartella privata", privOn: "Privato", privMake: "Rendi privato", privPub: "Rendi condiviso", privLead: "Prompt privati: li vedi solo tu (e il super amministratore). Non compaiono mai in «Tutti».", fav: "Preferiti", search: "Cerca titolo, testo, etichette, note", add: "Nuovo prompt", none: "Ancora nessun prompt. Salvali dalla chat, dallo studio immagini, dalla galleria o scrivine uno qui.", loading: "Carico…",
    sort: { recent: "Più recenti", used: "Più usati", rating: "Voto migliore", az: "A–Z" }, collections: "Raccolte", tags: "Etichette", uses: "usi",
    title: "Titolo", prompt: "Prompt", negative: "Prompt negativo", kind: "Tipo", model: "Modello (facoltativo)", tagsF: "Etichette (virgola)", coll: "Raccolta", rating: "Voto", notes: "Note", refs: "Immagini di riferimento", results: "Risultati", versions: "Versioni precedenti", restore: "Ripristina", params: "Impostazioni",
    addRef: "Aggiungi dalla libreria", save: "Salva", cancel: "Annulla", use: "Usa", copy: "Copia", copied: "Copiato", dup: "Duplica", del: "Elimina", delAsk: "Eliminare questo prompt?", edit: "Modifica", exp: "Esporta", imp: "Importa", impOk: "importati", made: "Creato", upd: "Aggiornato", src: "Da", choose: "Scegli un prompt", close: "Chiudi",
  },
  pl: {
    kinds: { image: "Obraz", text: "Tekst", video: "Wideo", chat: "Czat", vision: "Odczyt zdjęć" },
    all: "Wszystkie", priv: "Prywatny sejf", privOn: "Prywatny", privMake: "Ustaw jako prywatny", privPub: "Udostępnij", privLead: "Prywatne opisy: widzisz je tylko ty (i super administrator). Nigdy nie pojawiają się w «Wszystkie».", fav: "Ulubione", search: "Szukaj w tytule, tekście, tagach, notatkach", add: "Nowy opis", none: "Brak zapisanych opisów. Zapisuj je z czatu, studia obrazów, galerii lub napisz tutaj.", loading: "Ładowanie…",
    sort: { recent: "Najnowsze", used: "Najczęściej używane", rating: "Najlepiej ocenione", az: "A–Z" }, collections: "Kolekcje", tags: "Tagi", uses: "użyć",
    title: "Tytuł", prompt: "Opis (prompt)", negative: "Opis negatywny", kind: "Typ", model: "Model (opcjonalnie)", tagsF: "Tagi (przecinek)", coll: "Kolekcja", rating: "Ocena", notes: "Notatki", refs: "Obrazy odniesienia", results: "Wyniki", versions: "Poprzednie wersje", restore: "Przywróć", params: "Ustawienia",
    addRef: "Dodaj z biblioteki", save: "Zapisz", cancel: "Anuluj", use: "Użyj", copy: "Kopiuj", copied: "Skopiowano", dup: "Duplikuj", del: "Usuń", delAsk: "Usunąć ten opis?", edit: "Edytuj", exp: "Eksportuj", imp: "Importuj", impOk: "zaimportowano", made: "Utworzono", upd: "Zmieniono", src: "Z", choose: "Wybierz opis", close: "Zamknij",
  },
};
type Sort = "recent" | "used" | "rating" | "az";
const chip = (on: boolean) => `h-9 shrink-0 rounded-full px-3.5 text-xs whitespace-nowrap transition ${on ? "bg-[#17151A] text-white dark:bg-[#E8D4A8] dark:text-[#1c1424]" : "border border-black/10 hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/5"}`;
const field = "mt-1 w-full rounded-md border border-black/10 bg-transparent px-2.5 text-sm dark:border-white/15";
function useT() {
  const locale = useLocale();
  return { t: T[(locale as keyof typeof T)] ?? T.en, locale };
}
const blank = (): Partial<Prompt> => ({ title: "", prompt: "", negative: "", kind: "image", model: "", tags: [], collection: "", rating: null, notes: "", refs: [], results: [], versions: [], params: {}, favorite: false, source: "manual" });

export function PromptVault({ onUse, pickKind }: { onUse?: (p: Prompt) => void; pickKind?: PromptKind }) {
  const { t, locale } = useT();
  const [list, setList] = useState<Prompt[] | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<PromptKind | "">(pickKind ?? "");
  const [fav, setFav] = useState(false);
  const [priv, setPriv] = useState(false);
  const privOk = usePrivAllowed();
  const [coll, setColl] = useState("");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [ed, setEd] = useState<Partial<Prompt> | null>(null);
  const [copied, setCopied] = useState("");
  const imp = useRef<HTMLInputElement>(null);
  const load = () => void promptList().then(setList).catch((e: Error) => { setErr(e.message); setList([]); });
  useEffect(load, []);

  const colls = useMemo(() => [...new Set((list ?? []).map((p) => p.collection).filter(Boolean))].sort(), [list]);
  const tags = useMemo(() => [...new Set((list ?? []).flatMap((p) => p.tags ?? []))].sort(), [list]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const l = (list ?? []).filter((p) => !!p.private === priv && (!kind || p.kind === kind) && (!fav || p.favorite) && (!coll || p.collection === coll) && (!tag || p.tags?.includes(tag)) && (!s || `${p.title} ${p.prompt} ${p.negative} ${p.notes} ${p.tags?.join(" ")} ${p.model}`.toLowerCase().includes(s)));
    return [...l].sort((a, b) => (sort === "used" ? b.uses - a.uses : sort === "rating" ? (b.rating ?? 0) - (a.rating ?? 0) : sort === "az" ? a.title.localeCompare(b.title) : b.updated_at.localeCompare(a.updated_at)));
  }, [list, q, kind, fav, coll, tag, sort, priv]);

  const put = (p: Prompt) => setList((l) => [p, ...(l ?? []).filter((x) => x.id !== p.id)]);
  const quickPatch = async (p: Prompt, patch: Partial<Prompt>) => { put({ ...p, ...patch }); await promptSave({ ...p, ...patch, id: p.id }).catch((e: Error) => setErr(e.message)); };
  const copy = (p: Prompt) => { void navigator.clipboard?.writeText(p.negative ? `${p.prompt}\n\nNegative: ${p.negative}` : p.prompt); setCopied(p.id); setTimeout(() => setCopied(""), 1500); };
  const exportAll = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(shown, null, 2)], { type: "application/json" }));
    a.download = `hov-prompts-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const importFile = async (f?: File) => {
    if (!f) return;
    try {
      const arr = JSON.parse(await f.text()) as Partial<Prompt>[];
      let n = 0;
      for (const p of Array.isArray(arr) ? arr : []) if (p?.prompt) { { const { id: _i, created_at: _c, updated_at: _u, ...rest } = p; void _i; void _c; void _u; put(await promptSave({ ...rest, prompt: p.prompt, source: "import" })); }; n++; }
      setErr(`${n} ${t.impOk}`);
    } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div className="space-y-3">
      <div className="hov-tabs -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <button type="button" onClick={() => { setKind(""); setFav(false); setPriv(false); }} className={chip(!kind && !fav && !priv)}>{t.all}</button>
        {(privOk || (list ?? []).some((p) => p.private)) && <button type="button" onClick={() => setPriv(!priv)} className={chip(priv)}><Icon name="lock" size={14} className="mr-1 inline-block align-[-2px]" />{t.priv} · {(list ?? []).filter((p) => p.private).length}</button>}
        <button type="button" onClick={() => setFav(!fav)} className={chip(fav)}><Icon name="heart" size={14} className="mr-1 inline-block align-[-2px]" />{t.fav}</button>
        {KINDS.map((k) => <button key={k} type="button" onClick={() => setKind(kind === k ? "" : k)} className={chip(kind === k)}>{t.kinds[k]}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-10 min-w-0 flex-1 basis-56 rounded-lg border border-black/10 bg-transparent px-3 text-sm dark:border-white/15" />
        {colls.length > 0 && <select value={coll} onChange={(e) => setColl(e.target.value)} aria-label={t.collections} className="h-10 max-w-[11rem] min-w-0 rounded-lg border border-black/10 bg-transparent px-2 text-sm dark:border-white/15"><option value="">{t.collections}</option>{colls.map((c) => <option key={c}>{c}</option>)}</select>}
        {tags.length > 0 && <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label={t.tags} className="h-10 max-w-[10rem] min-w-0 rounded-lg border border-black/10 bg-transparent px-2 text-sm dark:border-white/15"><option value="">{t.tags}</option>{tags.map((c) => <option key={c}>{c}</option>)}</select>}
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-10 min-w-0 rounded-lg border border-black/10 bg-transparent px-2 text-sm dark:border-white/15">{(Object.keys(t.sort) as Sort[]).map((k) => <option key={k} value={k}>{t.sort[k]}</option>)}</select>
        <button type="button" onClick={() => setEd({ ...blank(), kind: pickKind ?? (kind || "image") })} className="h-10 rounded-lg bg-[#B08D57] px-4 text-sm whitespace-nowrap text-white">＋ {t.add}</button>
        <button type="button" onClick={exportAll} className="h-10 rounded-lg border border-black/10 px-3 text-xs whitespace-nowrap dark:border-white/15">⤓ {t.exp}</button>
        <input ref={imp} type="file" accept="application/json" hidden onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" onClick={() => imp.current?.click()} className="h-10 rounded-lg border border-black/10 px-3 text-xs whitespace-nowrap dark:border-white/15"><Icon name="upload" size={14} className="mr-1 inline-block align-[-2px]" />{t.imp}</button>
      </div>
      {err && <p className="text-xs break-words text-amber-700 dark:text-amber-300">{err}</p>}
      {!list && <p className="text-sm opacity-60">{t.loading}</p>}
      {priv && <p className="rounded-xl border border-[#C6A15B]/40 bg-[#C6A15B]/10 px-3 py-2 text-xs">{t.privLead}</p>}
      {list && !shown.length && <p className="text-sm opacity-60">{t.none}</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((p) => {
          const thumbs = [...(p.results ?? []), ...(p.refs ?? [])].slice(0, 4);
          return (
            <article key={p.id} className="flex min-w-0 flex-col rounded-xl border border-black/[0.08] bg-white p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium break-words">{p.title || titleOf(p.prompt)}</p>
                  <p className="mt-0.5 text-[10px] opacity-60">{t.kinds[p.kind] ?? p.kind}{p.collection ? ` · ${p.collection}` : ""} · {p.uses} {t.uses} · {new Date(p.updated_at).toLocaleDateString(locale)}</p>
                </div>
                {(privOk || p.private) && <button type="button" onClick={() => void quickPatch(p, { private: !p.private })} aria-label={p.private ? t.privPub : t.privMake} title={p.private ? t.privPub : t.privMake} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${p.private ? "text-[#C6A15B]" : "opacity-50"}`}><Icon name="lock" size={15} /></button>}
                <button type="button" onClick={() => void quickPatch(p, { favorite: !p.favorite })} aria-label={t.fav} className={`h-8 w-8 shrink-0 rounded-full text-sm ${p.favorite ? "text-rose-500" : "opacity-50"}`}>{p.favorite ? "♥" : "♡"}</button>
              </div>
              {thumbs.length > 0 && <div className="mt-2 flex gap-1.5">{thumbs.map((r) => <img key={r.url} src={r.url} alt="" loading="lazy" className="h-14 w-14 rounded-md object-cover" />)}</div>}
              <p className="mt-2 line-clamp-4 text-xs leading-relaxed break-words opacity-80">{p.prompt}</p>
              {p.model && <div className="mt-2"><ModelChip id={p.model} /></div>}
              {p.tags?.length ? <div className="mt-2 flex flex-wrap gap-1">{p.tags.map((x) => <button key={x} type="button" onClick={() => setTag(x)} className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[10px] dark:bg-white/10">#{x}</button>)}</div> : null}
              <div className="mt-1 flex gap-0.5 text-sm text-[#B08D57]">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => void quickPatch(p, { rating: p.rating === n ? null : n })} aria-label={`${n}`}>{(p.rating ?? 0) >= n ? "★" : "☆"}</button>)}</div>
              <div className="mt-auto flex flex-wrap gap-1.5 pt-3 text-xs">
                {onUse && <button type="button" onClick={() => onUse(p)} className="h-8 rounded-full bg-[#B08D57] px-3 text-white">{t.use}</button>}
                <button type="button" onClick={() => copy(p)} className="h-8 rounded-full border border-black/10 px-3 dark:border-white/15">{copied === p.id ? t.copied : t.copy}</button>
                <button type="button" onClick={() => setEd(p)} className="h-8 rounded-full border border-black/10 px-3 dark:border-white/15">{t.edit}</button>
                <button type="button" onClick={async () => { const { id: _i, created_at: _c, updated_at: _u, ...rest } = p; void _i; void _c; void _u; put(await promptSave({ ...rest, title: `${p.title} (2)`, uses: 0, versions: [] })); }} className="h-8 rounded-full border border-black/10 px-3 dark:border-white/15">{t.dup}</button>
                <button type="button" onClick={async () => { if (!window.confirm(t.delAsk)) return; await promptDelete(p.id).catch(() => null); setList((l) => l?.filter((x) => x.id !== p.id) ?? null); }} className="h-8 rounded-full border border-red-500/40 px-3 text-red-600 dark:text-red-300">{t.del}</button>
              </div>
            </article>
          );
        })}
      </div>
      {ed && <Editor p={ed} onClose={() => setEd(null)} onSaved={(p) => { put(p); setEd(null); }} />}
    </div>
  );
}

function Editor({ p, onClose, onSaved }: { p: Partial<Prompt>; onClose: () => void; onSaved: (p: Prompt) => void }) {
  const { t, locale } = useT();
  const [f, setF] = useState<Partial<Prompt>>(p);
  const [tags, setTags] = useState((p.tags ?? []).join(", "));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (x: Partial<Prompt>) => setF((o) => ({ ...o, ...x }));
  const save = async () => {
    if (!f.prompt?.trim()) return;
    setBusy(true);
    try {
      const data = { ...f, prompt: f.prompt.trim(), tags: tags.split(",").map((x) => x.trim()).filter(Boolean) };
      onSaved(p.id ? await promptEdit(p as Prompt, data) : await promptSave(data as Prompt));
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const addRefs = async () => { const l = await pickMedia({ max: 8, source: "prompts" }); if (l.length) set({ refs: [...(f.refs ?? []), ...l.map((x) => ({ id: x.id, url: x.url }))].filter((r, i, a) => a.findIndex((y) => y.url === r.url) === i).slice(0, 12) }); };
  const Imgs = ({ k }: { k: "refs" | "results" }) => (
    <div className="flex flex-wrap gap-2">
      {(f[k] ?? []).map((r: PromptRef) => (
        <span key={r.url} className="relative">
          <img src={r.url} alt="" className="h-16 w-16 rounded-md object-cover" />
          <button type="button" onClick={() => set({ [k]: (f[k] ?? []).filter((x) => x.url !== r.url) })} aria-label="×" className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black text-[11px] text-white">×</button>
        </span>
      ))}
    </div>
  );
  const params = Object.entries(f.params ?? {}).filter(([, v]) => v !== null && v !== "" && v !== undefined);
  return (
    <div className="fixed inset-0 z-[85] flex items-end justify-center bg-black/70 sm:items-center sm:p-6" onClick={onClose}>
      <div className="max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-white p-4 text-[#1c1424] sm:rounded-2xl sm:p-6 dark:bg-[#1c1424] dark:text-white" onClick={(e) => e.stopPropagation()}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-[11px] sm:col-span-2">{t.title}<input value={f.title ?? ""} onChange={(e) => set({ title: e.target.value })} placeholder={titleOf(f.prompt ?? "")} className={`${field} h-10`} /></label>
          <label className="text-[11px] sm:col-span-2">{t.prompt}<textarea rows={6} value={f.prompt ?? ""} onChange={(e) => set({ prompt: e.target.value })} className={`${field} py-2`} /></label>
          <label className="text-[11px] sm:col-span-2">{t.negative}<textarea rows={2} value={f.negative ?? ""} onChange={(e) => set({ negative: e.target.value })} className={`${field} py-2`} /></label>
          <label className="text-[11px]">{t.kind}<select value={f.kind} onChange={(e) => set({ kind: e.target.value as PromptKind })} className={`${field} h-10`}>{KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}</select></label>
          <label className="text-[11px]">{t.model}<input value={f.model ?? ""} onChange={(e) => set({ model: e.target.value })} placeholder="nano:flux-schnell · arliai:…" className={`${field} h-10`} /></label>
          <label className="text-[11px]">{t.tagsF}<input value={tags} onChange={(e) => setTags(e.target.value)} className={`${field} h-10`} /></label>
          <label className="text-[11px]">{t.coll}<input value={f.collection ?? ""} onChange={(e) => set({ collection: e.target.value })} className={`${field} h-10`} /></label>
          <div className="text-[11px]">{t.rating}<div className="mt-1 flex gap-1 text-xl text-[#B08D57]">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => set({ rating: f.rating === n ? null : n })}>{(f.rating ?? 0) >= n ? "★" : "☆"}</button>)}</div></div>
          <label className="text-[11px] sm:col-span-2">{t.notes}<textarea rows={2} value={f.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} className={`${field} py-2`} /></label>
        </div>
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-medium">{t.refs}</p><button type="button" onClick={() => void addRefs()} className="h-8 rounded-full border border-black/10 px-3 text-xs dark:border-white/15">＋ {t.addRef}</button></div>
          <Imgs k="refs" />
          {(f.results?.length ?? 0) > 0 && <><p className="pt-2 text-xs font-medium">{t.results}</p><Imgs k="results" /></>}
          {params.length > 0 && <><p className="pt-2 text-xs font-medium">{t.params}</p><div className="flex flex-wrap gap-1.5">{params.map(([k, v]) => <span key={k} className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[10px] break-all dark:bg-white/10">{k}: {String(typeof v === "object" ? JSON.stringify(v) : v).slice(0, 80)}</span>)}</div></>}
          {(f.versions?.length ?? 0) > 0 && (
            <details className="pt-2"><summary className="cursor-pointer text-xs font-medium">{t.versions} · {f.versions!.length}</summary>
              <ul className="mt-2 space-y-2">{f.versions!.map((v, i) => <li key={i} className="rounded-md border border-black/10 p-2 text-xs dark:border-white/15"><p className="opacity-60">{new Date(v.at).toLocaleString(locale)}</p><p className="mt-1 break-words whitespace-pre-wrap">{v.prompt}</p><button type="button" onClick={() => set({ prompt: v.prompt, negative: v.negative ?? "" })} className="mt-1 underline">{t.restore}</button></li>)}</ul>
            </details>
          )}
          {p.id && <p className="pt-1 text-[10px] opacity-55">{t.made} {new Date(p.created_at!).toLocaleString(locale)} · {t.upd} {new Date(p.updated_at!).toLocaleString(locale)}{p.source ? ` · ${t.src}: ${p.source}` : ""}</p>}
        </div>
        {err && <p className="mt-2 text-xs break-words text-red-600">{err}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 rounded-lg border border-black/10 px-4 text-sm dark:border-white/15">{t.cancel}</button>
          <button type="button" disabled={busy || !f.prompt?.trim()} onClick={() => void save()} className="h-10 rounded-lg bg-[#B08D57] px-5 text-sm text-white disabled:opacity-50">{busy ? "…" : t.save}</button>
        </div>
      </div>
    </div>
  );
}

/** Prompt picker opened with pickPrompt(): mount once. */
export function PromptPickerHost() {
  const { t } = useT();
  const [req, setReq] = useState<{ kind?: PromptKind; resolve: (p: Prompt | null) => void } | null>(null);
  useEffect(() => {
    const on = (e: Event) => setReq((e as CustomEvent).detail);
    window.addEventListener(PROMPT_EVENT, on);
    return () => window.removeEventListener(PROMPT_EVENT, on);
  }, []);
  if (!req) return null;
  const done = (p: Prompt | null) => { req.resolve(p); setReq(null); };
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 sm:items-center sm:p-6" onClick={() => done(null)}>
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col rounded-t-2xl bg-white text-[#1c1424] sm:rounded-2xl dark:bg-[#1c1424] dark:text-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-black/10 px-4 py-3 dark:border-white/10">
          <p className="font-display text-xl">{t.choose}</p>
          <button type="button" onClick={() => done(null)} aria-label={t.close} className="h-9 w-9 shrink-0 rounded-full border border-black/10 dark:border-white/15">×</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4"><PromptVault onUse={(p) => done(p)} pickKind={req.kind} /></div>
      </div>
    </div>
  );
}
