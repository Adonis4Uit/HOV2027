"use client";
/**
 * The same image sheet everywhere (library, private vault, Image Studio and ArliAI results): type, origin, date,
 * model, prompt, cost, parameters, album, tags and every action. Shown inside the full-screen ZoomViewer.
 */
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { aiImgDelete, aiUpscale } from "@/lib/ai-client";
import { libUpdate, promptQuick } from "@/lib/ai-library";
import { useVault, vaultAdd, vaultDelete, vaultPublic, vaultUpdate } from "@/lib/ai-vault";
import { ModelChip } from "./ModelChip";
import { Icon } from "./Icon";
import { usd } from "./ModelCard";
import { ZoomViewer } from "./ZoomViewer";

export type InfoImg = {
  id?: string | null; url: string; path?: string; prompt?: string; model?: string; kind?: string; source?: string | null; at?: string;
  cost_usd?: number | null; est_usd?: number | null; cost?: number | null; est?: number | null; ms?: number; seed?: number | null;
  params?: Record<string, unknown>; album?: string; tags?: string[]; favorite?: boolean; width?: number | null; height?: number | null; private?: boolean;
};

const T = {
  en: {
    kind: "Type", from: "From", made: "Added", cost: "Cost", free: "free", hypo: "would be", album: "Album", tags: "Tags (comma)", seed: "Seed", time: "Time",
    kinds: { upload: "Uploaded", gen: "Created", edit: "Edited" } as Record<string, string>,
    froms: { chat: "Chat", images: "Image studio", studio: "Studio", mini: "AI Venus Mini", lab: "Test lab", app: "App", arliai: "ArliAI Studio", gallery: "Gallery" } as Record<string, string>,
    fav: "Favourite", reuse: "Use the prompt", asRef: "Use as reference", save: "Save prompt", saved: "Prompt saved", up: "Upscale ×2", upOk: "Upscaled copy added", copy: "Copy link", copied: "Link copied",
    open: "Open full size", priv: "Make private", pub: "Make public", pubQ: "Move this image back to the shared library?", privOk: "Moved to the private vault", pubOk: "Moved to the library",
    del: "Delete", delQ: "Delete this image for good?", close: "Close", copyP: "Copy prompt", private: "Private", dl: "Download",
  },
  it: {
    kind: "Tipo", from: "Da", made: "Aggiunta", cost: "Costo", free: "gratis", hypo: "sarebbe", album: "Album", tags: "Tag (virgola)", seed: "Seed", time: "Tempo",
    kinds: { upload: "Caricata", gen: "Creata", edit: "Modificata" } as Record<string, string>,
    froms: { chat: "Chat", images: "Studio immagini", studio: "Studio", mini: "AI Venus Mini", lab: "Laboratorio", app: "App", arliai: "ArliAI Studio", gallery: "Galleria" } as Record<string, string>,
    fav: "Preferita", reuse: "Usa il prompt", asRef: "Usa come riferimento", save: "Salva prompt", saved: "Prompt salvato", up: "Ingrandisci ×2", upOk: "Copia ingrandita aggiunta", copy: "Copia link", copied: "Link copiato",
    open: "Apri a grandezza piena", priv: "Rendi privata", pub: "Rendi pubblica", pubQ: "Riportare questa immagine nella libreria condivisa?", privOk: "Spostata nella cartella privata", pubOk: "Spostata nella libreria",
    del: "Elimina", delQ: "Eliminare per sempre questa immagine?", close: "Chiudi", copyP: "Copia il prompt", private: "Privata", dl: "Scarica",
  },
  pl: {
    kind: "Typ", from: "Skąd", made: "Dodano", cost: "Koszt", free: "za darmo", hypo: "byłoby", album: "Album", tags: "Tagi (przecinek)", seed: "Seed", time: "Czas",
    kinds: { upload: "Przesłany", gen: "Utworzony", edit: "Edytowany" } as Record<string, string>,
    froms: { chat: "Czat", images: "Studio obrazów", studio: "Studio", mini: "AI Venus Mini", lab: "Laboratorium", app: "Aplikacja", arliai: "ArliAI Studio", gallery: "Galeria" } as Record<string, string>,
    fav: "Ulubiony", reuse: "Użyj opisu", asRef: "Użyj jako odniesienia", save: "Zapisz opis", saved: "Opis zapisany", up: "Powiększ ×2", upOk: "Dodano powiększoną kopię", copy: "Kopiuj link", copied: "Link skopiowany",
    open: "Otwórz w pełnym rozmiarze", priv: "Ustaw jako prywatny", pub: "Upublicznij", pubQ: "Przenieść ten obraz z powrotem do wspólnej biblioteki?", privOk: "Przeniesiono do prywatnego sejfu", pubOk: "Przeniesiono do biblioteki",
    del: "Usuń", delQ: "Usunąć ten obraz na zawsze?", close: "Zamknij", copyP: "Kopiuj opis", private: "Prywatny", dl: "Pobierz",
  },
};
export function useInfoT() {
  const l = useLocale();
  return T[(l in T ? l : "en") as keyof typeof T];
}

type Hooks<I extends InfoImg> = {
  onPatch?: (img: I, p: Partial<InfoImg>) => void;
  onRemoved?: (img: I) => void;
  onAdd?: (img: InfoImg) => void;
  onReuse?: (prompt: string, img: I) => void;
  onRef?: (img: I) => void;
  onClose?: () => void;
};

const pill = "inline-flex h-9 items-center gap-1.5 rounded-full border border-black/10 px-3 text-xs disabled:opacity-50 dark:border-white/15";

/** The info and actions of one image. */
export function ImageInfo<I extends InfoImg>({ img, onPatch, onRemoved, onAdd, onReuse, onRef, onClose }: { img: I } & Hooks<I>) {
  const t = useInfoT();
  const locale = useLocale();
  const v = useVault();
  const priv = !!img.private;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [album, setAlbum] = useState(img.album ?? "");
  const [tags, setTags] = useState((img.tags ?? []).join(", "));
  useEffect(() => { setAlbum(img.album ?? ""); setTags((img.tags ?? []).join(", ")); setMsg(""); }, [img.id, img.url]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = (p: { favorite?: boolean; album?: string; tags?: string[] }) => {
    onPatch?.(img, p);
    if (!img.id) return;
    void (priv ? vaultUpdate(img.id, p) : libUpdate(img.id, p));
  };
  const params = img.params && typeof img.params === "object" ? Object.entries(img.params).filter(([k, x]) => x !== null && x !== "" && x !== undefined && x !== false && k !== "prompt" && k !== "neg") : [];
  const cost = img.cost_usd ?? img.cost;
  const est = img.est_usd ?? img.est;
  const upload = img.kind === "upload";

  return (
    <div className="min-w-0 space-y-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] opacity-75">
        {priv && <span className="inline-flex items-center gap-1 rounded-full bg-[#8a2b4b]/15 px-2 py-0.5 text-[#8a2b4b] dark:text-[#f0b6c8]"><Icon name="lock" size={12} />{t.private}</span>}
        <span className="rounded-full border border-current/20 px-2 py-0.5">{t.kind}: {t.kinds[img.kind ?? "gen"] ?? img.kind}</span>
        {img.source && <span className="rounded-full border border-current/20 px-2 py-0.5">{t.from}: {t.froms[img.source] ?? img.source}</span>}
        {img.at && <span>{t.made} {new Date(img.at).toLocaleString(locale)}</span>}
        {img.width ? <span>{img.width}×{img.height}</span> : null}
      </div>
      {img.model ? <ModelChip id={img.model} /> : null}
      {img.prompt ? <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{img.prompt}</p> : null}
      {(cost != null || est != null || img.ms || img.seed != null) && (
        <p className="text-xs opacity-75">
          {(cost != null || est != null) && <>{t.cost}: {cost ? usd(cost) : t.free}{est != null ? ` · ${t.hypo} ${usd(est)}` : ""}</>}
          {img.ms ? ` · ${t.time} ${(img.ms / 1000).toFixed(1)} s` : ""}
          {img.seed != null ? ` · ${t.seed} ${img.seed}` : ""}
        </p>
      )}
      {params.length > 0 && <div className="flex flex-wrap gap-1.5">{params.map(([k, x]) => <span key={k} className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[10px] break-all dark:bg-white/10">{k}: {String(typeof x === "object" ? JSON.stringify(x) : x).slice(0, 60)}</span>)}</div>}
      {img.id && (
        <div className="grid grid-cols-2 gap-2">
          <label className="min-w-0 text-[11px]">{t.album}<input value={album} onChange={(e) => setAlbum(e.target.value)} onBlur={() => album !== (img.album ?? "") && save({ album })} className="mt-1 h-9 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" /></label>
          <label className="min-w-0 text-[11px]">{t.tags}<input value={tags} onChange={(e) => setTags(e.target.value)} onBlur={() => save({ tags: tags.split(",").map((x) => x.trim()).filter(Boolean) })} className="mt-1 h-9 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" /></label>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {img.id && <button type="button" onClick={() => save({ favorite: !img.favorite })} className={`${pill} ${img.favorite ? "border-rose-400/60 text-rose-500" : ""}`} aria-label={t.fav}><Icon name="heart" size={14} />{t.fav}</button>}
        {onReuse && img.prompt && !upload && <button type="button" onClick={() => { onReuse(img.prompt!, img); onClose?.(); }} className={pill}><Icon name="refresh" size={14} />{t.reuse}</button>}
        {onRef && <button type="button" onClick={() => { onRef(img); onClose?.(); }} className={pill}><Icon name="target" size={14} />{t.asRef}</button>}
        {img.prompt && !upload && !priv && <button type="button" onClick={async () => { await promptQuick({ prompt: img.prompt!, kind: "image", model: img.model ?? "", params: img.params ?? {}, results: [{ id: img.id ?? null, url: img.url }], source: "gallery" }).catch(() => null); setMsg(t.saved); }} className={pill}><Icon name="bookmark" size={14} />{t.save}</button>}
        {img.prompt && priv && <button type="button" onClick={() => { void navigator.clipboard?.writeText(img.prompt ?? ""); setMsg("✓"); }} className={pill}><Icon name="copy" size={14} />{t.copyP}</button>}
        {!priv && (
          <button type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await aiUpscale(img.id ?? null, img.url, 2); setBusy(false); const u = r.ok ? r.images[0] : undefined; if (u) { onAdd?.({ ...u, kind: "edit", model: "arliai:upscale", prompt: img.prompt, at: new Date().toISOString() }); setMsg(t.upOk); } else if (!r.ok) setMsg(r.error); }} className={pill}><Icon name="expand" size={14} />{busy ? "…" : t.up}</button>
        )}
        {!priv && <button type="button" onClick={() => { void navigator.clipboard?.writeText(img.url); setMsg(t.copied); }} className={pill}><Icon name="link" size={14} />{t.copy}</button>}
        <a href={img.url} target="_blank" rel="noreferrer" className={pill}><Icon name="external" size={14} />{t.open}</a>
        <a href={img.url} download target="_blank" rel="noreferrer" className={pill}><Icon name="download" size={14} />{t.dl}</a>
        {img.id && !priv && v.owner && (
          <button type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await vaultAdd(img.id!); setBusy(false); if (r.ok) { setMsg(t.privOk); onRemoved?.(img); } else setMsg(r.error ?? "error"); }} className={`${pill} border-[#8a2b4b]/40 text-[#8a2b4b] dark:text-[#f0b6c8]`}><Icon name="lock" size={14} />{t.priv}</button>
        )}
        {img.id && priv && (
          <button type="button" disabled={busy} onClick={async () => { if (!window.confirm(t.pubQ)) return; setBusy(true); const r = await vaultPublic(img.id!); setBusy(false); if (r.ok) { setMsg(t.pubOk); onRemoved?.(img); } else setMsg(r.error ?? "error"); }} className={pill}><Icon name="unlock" size={14} />{t.pub}</button>
        )}
        {(img.id || img.path) && (
          <button type="button" disabled={busy} onClick={async () => { if (!window.confirm(t.delQ)) return; setBusy(true); const r = priv && img.id ? await vaultDelete(img.id) : await aiImgDelete(img.id ?? null, img.path ?? ""); setBusy(false); if (r.ok) onRemoved?.(img); }} className={`${pill} border-red-500/40 text-red-600 dark:text-red-300`}><Icon name="trash" size={14} />{t.del}</button>
        )}
      </div>
      {msg && <p className="text-xs break-words opacity-75">{msg}</p>}
      {onClose && <button type="button" onClick={onClose} className="h-10 w-full rounded-lg bg-[#17151A] text-sm text-white dark:bg-[#E8D4A8] dark:text-[#1c1424]">{t.close}</button>}
    </div>
  );
}

/**
 * Full-screen viewer + info for a list of images. `list` is the gallery to page through; `at` the open index (or null).
 * The info panel opens by itself on desktop so every detail is visible at once.
 */
export function ImageViewer<I extends InfoImg>({ list, at, setAt, ...hooks }: { list: I[]; at: number | null; setAt: (i: number | null) => void } & Hooks<I>) {
  if (at == null || !list[at]) return null;
  const close = () => setAt(null);
  return (
    <ZoomViewer
      items={list}
      index={at}
      onIndex={setAt}
      onClose={close}
      infoOpen
      info={(img) => (
        <ImageInfo
          img={img}
          {...hooks}
          onRemoved={(x) => { hooks.onRemoved?.(x); if (list.length <= 1) close(); else if (at >= list.length - 1) setAt(at - 1); }}
          onClose={close}
        />
      )}
    />
  );
}
