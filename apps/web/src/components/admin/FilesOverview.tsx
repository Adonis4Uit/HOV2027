"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Admin › File manager › «Overview» (the super dashboard): how the space is used in the Supabase buckets (by folder and
 * by type), the biggest files, duplicates (same content twice: keep the first, trash the others), and uploads that no
 * setting or table points to (candidates: check them, then move them to «trash/», from where they can come back).
 * The built-in house pictures (gen/…) are used by the code and never listed as unused.
 */
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, Card } from "./ui";

type Lang = "pl" | "en" | "it";
type Rep = { total: { count: number; size: number }; folders: { folder: string; count: number; size: number }[]; types: { type: string; count: number; size: number }[]; biggest: { name: string; size: number; mime: string }[]; dups: { size: number; names: string[] }[]; unused: { name: string; size: number; mime: string; at: string }[]; unusedCount: number };
const TX = {
  it: { title: "Panoramica dello spazio", lead: "Come è usato lo spazio, i file più grandi, i doppioni e le immagini caricate che non risultano usate da nessuna parte.", bucket: "Contenitore", load: "Analizza", busy: "Analizzo…", files: "file", folders: "Per cartella", types: "Per tipo", biggest: "I più grandi", dups: "Doppioni (stesso contenuto)", keep: "tengo il primo", trashDups: "Sposta i doppioni nel cestino", unused: "Caricate ma non usate (da controllare)", unusedL: "Non trovate in impostazioni, prodotti, articoli, look, social, report e letture. Le immagini di House of Venus (gen/…) non sono mai qui.", sel: "Seleziona tutte", trash: "Sposta nel cestino", untrash: "Riporta indietro", trashed: "Spostati nel cestino", restored: "Riportati", none: "Niente da segnalare.", sure: "Spostare nel cestino {n} file? Puoi riportarli indietro dalla cartella trash/.", open: "Apri" },
  en: { title: "Space overview", lead: "How the space is used, the biggest files, duplicates and uploaded pictures that nothing seems to use.", bucket: "Bucket", load: "Analyse", busy: "Analysing…", files: "files", folders: "By folder", types: "By type", biggest: "The biggest", dups: "Duplicates (same content)", keep: "the first is kept", trashDups: "Move the duplicates to the trash", unused: "Uploaded but not used (to check)", unusedL: "Not found in settings, products, articles, looks, social, reports and readings. The House of Venus pictures (gen/…) are never here.", sel: "Select all", trash: "Move to the trash", untrash: "Bring back", trashed: "Moved to the trash", restored: "Brought back", none: "Nothing to report.", sure: "Move {n} files to the trash? You can bring them back from the trash/ folder.", open: "Open" },
  pl: { title: "Przegląd miejsca", lead: "Jak wykorzystane jest miejsce, największe pliki, duplikaty i przesłane obrazy, których nic nie używa.", bucket: "Kontener", load: "Analizuj", busy: "Analizuję…", files: "plików", folders: "Według folderu", types: "Według typu", biggest: "Największe", dups: "Duplikaty (ta sama treść)", keep: "pierwszy zostaje", trashDups: "Przenieś duplikaty do kosza", unused: "Przesłane, ale nieużywane (do sprawdzenia)", unusedL: "Nie znalezione w ustawieniach, produktach, artykułach, lookach, social, raportach i odczytach. Obrazy House of Venus (gen/…) nigdy tu nie trafiają.", sel: "Zaznacz wszystkie", trash: "Przenieś do kosza", untrash: "Przywróć", trashed: "Przeniesiono do kosza", restored: "Przywrócono", none: "Nic do zgłoszenia.", sure: "Przenieść {n} plików do kosza? Możesz je przywrócić z folderu trash/.", open: "Otwórz" },
} as const;
const fmt = (n: number) => (n > 1e9 ? `${(n / 1e9).toFixed(2)} GB` : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : n > 1e3 ? `${Math.round(n / 1e3)} KB` : `${n} B`);
const SUPA = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public";

async function api<R>(body: Record<string, unknown>): Promise<R & { ok: boolean; error?: string }> {
  const r = await fetch("/api/files/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await r.json().catch(() => ({ ok: false, error: `http${r.status}` }))) as R & { ok: boolean; error?: string };
}

function Bars({ rows, total }: { rows: { label: string; count: number; size: number }[]; total: number }) {
  return (
    <ul className="space-y-1.5">
      {rows.slice(0, 14).map((r) => (
        <li key={r.label} className="text-xs">
          <div className="flex justify-between gap-2"><span className="truncate font-mono">{r.label}</span><span className="shrink-0 text-black/55 dark:text-white/55">{r.count} · {fmt(r.size)}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10"><div className="h-full rounded-full bg-[#B08D57]" style={{ width: `${Math.max(1.5, (r.size / Math.max(1, total)) * 100)}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function FilesOverview() {
  const lc = useLocale();
  const t = TX[(["pl", "en", "it"].includes(lc) ? lc : "en") as Lang];
  const toast = useToast();
  const [bucket, setBucket] = useState<"media" | "social">("media");
  const [rep, setRep] = useState<Rep | null>(null);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);
  const run = async () => { setBusy(true); const r = await api<{ report: Rep }>({ op: "report", bucket }); setBusy(false); if (r.ok) { setRep(r.report); setSel(new Set()); } else toast(r.error ?? "error"); };
  useEffect(() => { if (open) void run(); }, [bucket, open]); // eslint-disable-line react-hooks/exhaustive-deps
  const move = async (paths: string[], op: "trash" | "untrash") => {
    if (!paths.length) return;
    if (op === "trash" && !confirm(t.sure.replace("{n}", String(paths.length)))) return;
    const r = await api<{ n: number }>({ op, store: bucket, paths });
    toast(r.ok ? `${op === "trash" ? t.trashed : t.restored}: ${r.n}` : r.error ?? "error");
    void run();
  };
  const url = (n: string) => `${SUPA}/${bucket}/${n.split("/").map(encodeURIComponent).join("/")}`;
  const thumb = (n: string, mime: string) => (/^image\//.test(mime) || /\.(jpe?g|png|webp|avif|gif)$/i.test(n) ? <img src={url(n)} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded object-cover" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-black/5 text-[9px] uppercase dark:bg-white/10">{n.split(".").pop()}</span>);

  return (
    <Card>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-3 text-left">
        <span><b className="block font-display text-xl">{t.title}</b><span className="text-sm text-black/60 dark:text-white/60">{t.lead}</span></span>
        <span aria-hidden className="text-[#B08D57]">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="mt-5 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-black/55 dark:text-white/55">{t.bucket}</span>
            {(["media", "social"] as const).map((b) => <button key={b} type="button" onClick={() => setBucket(b)} className={cn("h-9 rounded-full border px-4 text-xs", bucket === b ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{b}</button>)}
            <button type="button" disabled={busy} onClick={() => void run()} className={btnGhost}>{busy ? t.busy : t.load}</button>
            {rep && <span className="text-sm"><b>{rep.total.count.toLocaleString()}</b> {t.files} · <b>{fmt(rep.total.size)}</b></span>}
          </div>
          {rep && (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <div><p className="mb-2 text-[11px] font-semibold tracking-[0.14em] uppercase">{t.folders}</p><Bars rows={rep.folders.map((f) => ({ label: f.folder, count: f.count, size: f.size }))} total={rep.total.size} /></div>
                <div><p className="mb-2 text-[11px] font-semibold tracking-[0.14em] uppercase">{t.types}</p><Bars rows={rep.types.map((f) => ({ label: f.type, count: f.count, size: f.size }))} total={rep.total.size} /></div>
              </div>
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] uppercase">{t.biggest}</p>
                <ul className="grid gap-1.5 sm:grid-cols-2">{rep.biggest.slice(0, 20).map((f) => <li key={f.name} className="flex items-center gap-2 text-xs">{thumb(f.name, f.mime)}<a href={url(f.name)} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-mono hover:underline">{f.name}</a><span className="shrink-0">{fmt(f.size)}</span></li>)}</ul>
              </div>
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] font-semibold tracking-[0.14em] uppercase">{t.dups} · {rep.dups.length}</p>{rep.dups.length > 0 && <button type="button" className={btnDanger} onClick={() => void move(rep.dups.flatMap((d) => d.names.slice(1)), "trash")}>{t.trashDups}</button>}</div>
                {!rep.dups.length ? <p className="text-xs text-black/55 dark:text-white/55">{t.none}</p> : (
                  <ul className="space-y-2">{rep.dups.slice(0, 40).map((d, i) => <li key={i} className="rounded-lg border border-black/10 p-2 text-xs dark:border-white/10"><span className="text-black/55 dark:text-white/55">{fmt(d.size)} × {d.names.length} · {t.keep}</span>{d.names.map((n, k) => <span key={n} className={cn("mt-1 flex items-center gap-2", k === 0 && "font-semibold")}>{thumb(n, "")}<span className="min-w-0 truncate font-mono">{n}</span></span>)}</li>)}</ul>
                )}
              </div>
              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase">{t.unused} · {rep.unusedCount}</p>
                  {rep.unused.length > 0 && (
                    <span className="flex gap-2">
                      <button type="button" className={btnGhost} onClick={() => setSel(sel.size === rep.unused.length ? new Set() : new Set(rep.unused.map((u) => u.name)))}>{t.sel}</button>
                      <button type="button" disabled={!sel.size} className={btnDanger} onClick={() => void move([...sel], "trash")}>{t.trash} ({sel.size})</button>
                    </span>
                  )}
                </div>
                <p className="mb-2 text-[11px] text-black/55 dark:text-white/55">{t.unusedL}</p>
                {!rep.unused.length ? <p className="text-xs text-black/55 dark:text-white/55">{t.none}</p> : (
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
                    {rep.unused.map((u) => (
                      <li key={u.name}>
                        <button type="button" onClick={() => setSel((s) => { const n = new Set(s); if (n.has(u.name)) n.delete(u.name); else n.add(u.name); return n; })} className={cn("relative block aspect-square w-full overflow-hidden rounded-lg border-2", sel.has(u.name) ? "border-[#B08D57]" : "border-transparent")} title={`${u.name} · ${fmt(u.size)}`}>
                          <img src={url(u.name)} alt="" loading="lazy" className="h-full w-full object-cover" />
                          {sel.has(u.name) && <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#B08D57] text-[11px] text-white">✓</span>}
                        </button>
                        <p className="mt-0.5 truncate text-[10px] text-black/55 dark:text-white/55">{fmt(u.size)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
