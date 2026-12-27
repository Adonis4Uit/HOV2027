"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Info sheet of a picture in Admin › Images (and anywhere a dashboard picture shows an «i» button): full-screen zoom,
 * where it is used, its address, where it really sits (Supabase, the site server, or /gen = the copy chosen in File
 * manager), size and dimensions, and the duplicate check: when the same picture exists in both places, one tap uses
 * the other copy. Three languages, light and dark.
 */
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ZoomViewer } from "@/components/aistudio/ZoomViewer";
import { cn } from "@/lib/cn";
import { ImageUses } from "./ImageUses";
import { EFFECTS_TITLE, PhotoEffects } from "./PhotoEffects";

type Loc = "pl" | "en" | "it";
type Where = {
  ok: boolean; kind: "supabase" | "server" | "gen" | "site" | "other"; path: string | null; serves: "server" | "supabase" | null;
  server: { exists: boolean; size: number | null; url: string | null }; supabase: { exists: boolean; size: number | null; url: string | null };
};
const T = {
  info: { pl: "Informacje", en: "Info", it: "Info" },
  used: { pl: "Gdzie jest użyte", en: "Where it is used", it: "Dove è usata" },
  addr: { pl: "Adres", en: "Address", it: "Indirizzo" },
  sits: { pl: "Gdzie leży plik", en: "Where the file sits", it: "Dove sta il file" },
  size: { pl: "Rozmiar", en: "Size", it: "Peso" },
  dims: { pl: "Wymiary", en: "Dimensions", it: "Dimensioni" },
  kind: {
    supabase: { pl: "Supabase Storage", en: "Supabase Storage", it: "Supabase Storage" },
    server: { pl: "Serwer strony (/files)", en: "Site server (/files)", it: "Server del sito (/files)" },
    gen: { pl: "Obraz House of Venus (/gen): kopia wybrana w Menedżerze plików", en: "House picture (/gen): the copy chosen in File manager", it: "Immagine di House of Venus (/gen): la copia scelta in Gestione file" },
    site: { pl: "Pliki strony (kod)", en: "Site files (code)", it: "File del sito (codice)" },
    other: { pl: "Inna strona", en: "Another website", it: "Altro sito" },
  },
  serves: { pl: "Teraz podawana z", en: "Served now from", it: "Ora servita da" },
  copies: { pl: "Kopie", en: "Copies", it: "Copie" },
  none: { pl: "brak", en: "none", it: "nessuna" },
  dup: { pl: "Ten sam obraz jest w Supabase i na serwerze.", en: "The same picture is in Supabase and on the server.", it: "La stessa immagine è su Supabase e sul server." },
  useSrv: { pl: "Używaj kopii z serwera", en: "Use the server copy", it: "Usa la copia del server" },
  useSup: { pl: "Używaj kopii z Supabase", en: "Use the Supabase copy", it: "Usa la copia di Supabase" },
  copy: { pl: "Kopiuj adres", en: "Copy address", it: "Copia indirizzo" },
  copied: { pl: "Skopiowano", en: "Copied", it: "Copiato" },
  open: { pl: "Otwórz w pełnym rozmiarze", en: "Open full size", it: "Apri a grandezza piena" },
  zoom: { pl: "Powiększ", en: "Zoom", it: "Ingrandisci" },
  close: { pl: "Zamknij", en: "Close", it: "Chiudi" },
  files: { pl: "Menedżer plików", en: "File manager", it: "Gestione file" },
  loading: { pl: "Sprawdzam…", en: "Checking…", it: "Controllo…" },
};
const fmt = (n: number | null) => (n == null ? "—" : n > 1e6 ? `${(n / 1e6).toFixed(2)} MB` : n > 1e3 ? `${Math.round(n / 1e3)} KB` : `${n} B`);
const abs = (u: string) => (u.startsWith("/") && typeof location !== "undefined" ? `${location.origin}${u}` : u);

export function SlotInfo({ src, title, used, open, onClose, onUse }: { src: string; title: string; used: string; open: boolean; onClose: () => void; onUse?: (url: string) => void }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const [w, setW] = useState<Where | null>(null);
  const [dim, setDim] = useState<string>("");
  const [zoom, setZoom] = useState(false);
  const [msg, setMsg] = useState("");
  const [fx, setFx] = useState(false);
  useEffect(() => {
    if (!open) return;
    setW(null);
    setDim("");
    setFx(false);
    void fetch("/api/files/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "where", url: abs(src) }) })
      .then((r) => r.json()).then((j: Where) => setW(j.ok ? j : null)).catch(() => null);
  }, [open, src]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !zoom) onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, zoom, onClose]);
  if (!open) return null;
  const both = !!(w?.server.exists && w.supabase.exists);
  const row = (k: string, v: React.ReactNode) => (
    <div className="grid gap-1 border-b border-black/5 py-2 text-sm last:border-0 sm:grid-cols-[9rem_minmax(0,1fr)] dark:border-white/10">
      <span className="text-xs text-black/50 dark:text-white/50">{k}</span>
      <span className="min-w-0 break-words">{v}</span>
    </div>
  );
  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white p-5 text-[#1c1424] shadow-2xl sm:rounded-3xl dark:bg-[#17151A] dark:text-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-2xl leading-tight">{title}</p>
          <button type="button" onClick={onClose} className="h-10 shrink-0 rounded-full border border-black/10 px-4 text-xs dark:border-white/15">{T.close[L]}</button>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <button type="button" onClick={() => setZoom(true)} className="group relative block overflow-hidden rounded-2xl bg-[#0C0B0D]" title={T.zoom[L]}>
            <img src={src} alt="" onLoad={(e) => setDim(`${e.currentTarget.naturalWidth} × ${e.currentTarget.naturalHeight} px`)} className="mx-auto max-h-[50vh] w-auto max-w-full object-contain" />
            <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-3 py-1 text-[11px] text-white">{T.zoom[L]}</span>
          </button>
          <div className="min-w-0">
            {row(T.used[L], used)}
            {row(T.addr[L], <code className="text-xs">{src}</code>)}
            {row(T.sits[L], w ? T.kind[w.kind][L] : T.loading[L])}
            {w?.kind === "gen" && w.serves && row(T.serves[L], w.serves === "server" ? T.kind.server[L] : T.kind.supabase[L])}
            {row(T.dims[L], dim || "…")}
            {w?.path && row(T.copies[L], (
              <span className="flex flex-col gap-1">
                <span>Supabase: {w.supabase.exists ? fmt(w.supabase.size) : T.none[L]}</span>
                <span>Server: {w.server.exists ? fmt(w.server.size) : T.none[L]}</span>
              </span>
            ))}
            {both && (
              <div className="mt-3 rounded-xl border border-[#B08D57]/50 bg-[#B08D57]/10 p-3 text-sm">
                <p>{T.dup[L]}</p>
                {onUse && w && w.kind !== "gen" && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {w.kind !== "server" && w.server.url && <button type="button" onClick={() => { onUse(w.server.url!); onClose(); }} className="h-9 rounded-full bg-[#B08D57] px-4 text-xs text-white">{T.useSrv[L]}</button>}
                    {w.kind !== "supabase" && w.supabase.url && <button type="button" onClick={() => { onUse(w.supabase.url!); onClose(); }} className="h-9 rounded-full border border-black/15 px-4 text-xs dark:border-white/20">{T.useSup[L]}</button>}
                  </div>
                )}
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => { void navigator.clipboard?.writeText(abs(src)); setMsg(T.copied[L]); }} className={cn("h-10 rounded-full border border-black/10 px-4 text-xs dark:border-white/15")}>{T.copy[L]}</button>
              <a href={src} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-full border border-black/10 px-4 text-xs dark:border-white/15">{T.open[L]} ↗</a>
              <a href={`/${loc}/admin/files`} className="inline-flex h-10 items-center rounded-full border border-black/10 px-4 text-xs dark:border-white/15">{T.files[L]}</a>
              <button type="button" aria-expanded={fx} onClick={() => setFx((v) => !v)} className={cn("h-10 rounded-full border border-[#B08D57] px-4 text-xs font-medium", fx && "bg-[#B08D57] text-black")}>✦ {EFFECTS_TITLE[L]}</button>
              {msg && <span className="self-center text-xs text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
            </div>
          </div>
        </div>
        <ImageUses src={src} />
        {fx && <div className="mt-6 border-t border-black/10 pt-5 dark:border-white/10"><PhotoEffects key={src} src={src} onUse={onUse && ((u) => { onUse(u); onClose(); })} /></div>}
      </div>
      {zoom && <ZoomViewer items={[{ url: src }]} index={0} onIndex={() => {}} onClose={() => setZoom(false)} />}
    </div>,
    document.body,
  );
}
