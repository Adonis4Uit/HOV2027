"use client";
/**
 * Admin › File manager › Advanced (full screen, its own browser tab). Sources: the site server (/files), Supabase
 * media and social, and the site's code folder (read only, secrets hidden). A lazy folder tree, grid or list, search,
 * type filter, sort, multi-select (rename, delete, trash, ZIP, copy links), upload and new folders, an info bar for the
 * chosen file (type, size, picture size, path, link, section of the site, where it is used) and a viewer for
 * everything: pictures with zoom, video, audio, PDF, text and code in an editor (save with Ctrl+S; code is read only).
 * Settings (start folder, remember the last view) are kept in this browser, with «back to default».
 */
import { Icon } from "@/components/icons/Icon";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useToast } from "./Toaster";

type Source = "server" | "media" | "social" | "code";
type Entry = { name: string; path: string; dir: boolean; size: number; at: string; url?: string; mime?: string; count?: number };
type Kind = "image" | "video" | "audio" | "pdf" | "text" | "other";
type View = { source: Source; dir: string; mode: "grid" | "list"; sort: "name" | "size" | "date"; desc: boolean; kind: Kind | "all" };
type Prefs = { start: { source: Source; dir: string }; remember: boolean; last?: View };
type Loc = "pl" | "en" | "it";
const KEY = "hov-explorer";
const DEF: Prefs = { start: { source: "server", dir: "" }, remember: true };
const SOURCES: Source[] = ["server", "media", "social", "code"];

const T = {
  title: { pl: "Menedżer plików", en: "File manager", it: "File manager" },
  sources: { server: { pl: "Serwer strony", en: "Site server", it: "Server del sito" }, media: { pl: "Supabase · media", en: "Supabase · media", it: "Supabase · media" }, social: { pl: "Supabase · social", en: "Supabase · social", it: "Supabase · social" }, code: { pl: "Kod strony (tylko odczyt)", en: "Site code (read only)", it: "Codice del sito (sola lettura)" } },
  root: { pl: "Początek", en: "Start", it: "Inizio" },
  up: { pl: "W górę", en: "Up", it: "Su" },
  search: { pl: "Szukaj w folderze…", en: "Search in the folder…", it: "Cerca nella cartella…" },
  kinds: { all: { pl: "Wszystko", en: "All", it: "Tutto" }, image: { pl: "Zdjęcia", en: "Pictures", it: "Immagini" }, video: { pl: "Wideo", en: "Video", it: "Video" }, audio: { pl: "Audio", en: "Audio", it: "Audio" }, pdf: { pl: "PDF", en: "PDF", it: "PDF" }, text: { pl: "Tekst i kod", en: "Text and code", it: "Testo e codice" }, other: { pl: "Inne", en: "Other", it: "Altro" } },
  sort: { name: { pl: "Nazwa", en: "Name", it: "Nome" }, size: { pl: "Rozmiar", en: "Size", it: "Peso" }, date: { pl: "Data", en: "Date", it: "Data" } },
  grid: { pl: "Siatka", en: "Grid", it: "Griglia" }, list: { pl: "Lista", en: "List", it: "Lista" },
  newFolder: { pl: "Nowy folder", en: "New folder", it: "Nuova cartella" }, upload: { pl: "Prześlij", en: "Upload", it: "Carica" },
  rename: { pl: "Zmień nazwę", en: "Rename", it: "Rinomina" }, del: { pl: "Usuń", en: "Delete", it: "Elimina" }, trash: { pl: "Do kosza", en: "To the trash", it: "Nel cestino" },
  zip: { pl: "ZIP", en: "ZIP", it: "ZIP" }, links: { pl: "Kopiuj linki", en: "Copy links", it: "Copia i link" }, open: { pl: "Otwórz", en: "Open", it: "Apri" }, newTab: { pl: "W nowej karcie", en: "In a new tab", it: "In una nuova scheda" },
  selected: { pl: "zaznaczone", en: "selected", it: "selezionati" }, clear: { pl: "Odznacz", en: "Clear", it: "Deseleziona" }, all: { pl: "Zaznacz wszystko", en: "Select all", it: "Seleziona tutto" },
  empty: { pl: "Pusty folder.", en: "Empty folder.", it: "Cartella vuota." }, loading: { pl: "Wczytuję…", en: "Loading…", it: "Carico…" },
  info: { pl: "Informacje", en: "Info", it: "Informazioni" }, none: { pl: "Wybierz plik, aby zobaczyć informacje.", en: "Choose a file to see its info.", it: "Scegli un file per vederne le informazioni." },
  type: { pl: "Typ", en: "Type", it: "Tipo" }, size: { pl: "Rozmiar", en: "Size", it: "Peso" }, dims: { pl: "Wymiary", en: "Dimensions", it: "Misure" }, date: { pl: "Zmieniony", en: "Changed", it: "Modificato" }, where: { pl: "Gdzie leży", en: "Where it is", it: "Dove si trova" }, link: { pl: "Link", en: "Link", it: "Link" }, section: { pl: "Sekcja", en: "Section", it: "Sezione" },
  used: { pl: "Używany w", en: "Used in", it: "Usato in" }, unused: { pl: "Nigdzie nie znaleziony", en: "Not found anywhere", it: "Non trovato da nessuna parte" }, check: { pl: "Sprawdź użycie", en: "Check where it is used", it: "Controlla dove è usato" },
  copy: { pl: "Kopiuj", en: "Copy", it: "Copia" }, copied: { pl: "Skopiowano", en: "Copied", it: "Copiato" },
  save: { pl: "Zapisz", en: "Save", it: "Salva" }, saved: { pl: "Zapisano", en: "Saved", it: "Salvato" }, readOnly: { pl: "Tylko odczyt: kod zmienia się przez GitHub.", en: "Read only: the code changes through GitHub.", it: "Sola lettura: il codice si cambia da GitHub." },
  close: { pl: "Zamknij", en: "Close", it: "Chiudi" }, unsaved: { pl: "Niezapisane zmiany. Zamknąć?", en: "Unsaved changes. Close?", it: "Modifiche non salvate. Chiudere?" },
  noPreview: { pl: "Brak podglądu dla tego typu pliku.", en: "No preview for this kind of file.", it: "Nessuna anteprima per questo tipo di file." }, download: { pl: "Pobierz", en: "Download", it: "Scarica" },
  refresh: { pl: "Odśwież", en: "Refresh", it: "Aggiorna" }, copyPath: { pl: "Kopiuj ścieżkę", en: "Copy path", it: "Copia percorso" },
  settings: { pl: "Ustawienia", en: "Settings", it: "Impostazioni" }, startHere: { pl: "Zaczynaj w tym folderze", en: "Start in this folder", it: "Parti da questa cartella" }, start: { pl: "Folder startowy", en: "Start folder", it: "Cartella di partenza" },
  remember: { pl: "Pamiętaj ostatni widok (źródło, folder, siatka/lista, sortowanie)", en: "Remember the last view (source, folder, grid/list, sort)", it: "Ricorda l’ultima vista (sorgente, cartella, griglia/lista, ordinamento)" },
  reset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
  askName: { pl: "Nowa nazwa", en: "New name", it: "Nuovo nome" }, askFolder: { pl: "Nazwa folderu", en: "Folder name", it: "Nome della cartella" }, sure: { pl: "Usunąć na zawsze {n} plików?", en: "Delete {n} files for good?", it: "Eliminare per sempre {n} file?" },
  tree: { pl: "Foldery", en: "Folders", it: "Cartelle" }, files: { pl: "plików", en: "files", it: "file" }, folders: { pl: "folderów", en: "folders", it: "cartelle" },
  err: { pl: "Błąd", en: "Error", it: "Errore" }, back: { pl: "Panel", en: "Dashboard", it: "Pannello" },
} as const;

const fmt = (n: number) => (n > 1e9 ? `${(n / 1e9).toFixed(2)} GB` : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : n > 1e3 ? `${Math.round(n / 1e3)} KB` : `${n} B`);
const ext = (n: string) => n.split(".").pop()?.toLowerCase() ?? "";
function kindOf(e: Entry): Kind {
  const x = ext(e.name), m = e.mime ?? "";
  if (/^(jpe?g|png|webp|gif|avif|svg|bmp|ico)$/.test(x) || m.startsWith("image/")) return "image";
  if (/^(mp4|webm|mov|m4v)$/.test(x) || m.startsWith("video/")) return "video";
  if (/^(mp3|m4a|wav|ogg|aac|flac)$/.test(x) || m.startsWith("audio/")) return "audio";
  if (x === "pdf") return "pdf";
  if (/^(txt|md|mdx|json|jsonc|js|mjs|cjs|ts|tsx|jsx|css|scss|html|htm|xml|yml|yaml|toml|ini|csv|tsv|sql|sh|log|ics|vtt|srt|htaccess|gitignore)$/.test(x) || /^(Dockerfile|Makefile|LICENSE|README|CHANGELOG)$/i.test(e.name)) return "text";
  return "other";
}
const ICON: Record<Kind, string> = { image: "▣", video: "▶", audio: "♪", pdf: "PDF", text: "</>", other: "◇" };
/** What part of the site a path belongs to (by folder). */
function sectionOf(source: Source, p: string, L: Loc): string {
  const m: [RegExp, Record<Loc, string>][] = [
    [/^(media\/)?gen\/(hero|v1|v2|v3)/, { pl: "Okładki i zdjęcia stron", en: "Page covers and pictures", it: "Copertine e immagini delle pagine" }],
    [/^(media\/)?gen\/tryon|fitting/, { pl: "Przymierzalnia", en: "Fitting room", it: "Camerino" }],
    [/^(media\/)?gen\/(planets|moon|numbers|charms|decor|elements|emblems)/, { pl: "Astrologia i wyrocznia", en: "Astrology and oracle", it: "Astrologia e oracolo" }],
    [/^(media\/)?gen\/(readings|report)/, { pl: "Odczyty i raporty", en: "Readings and reports", it: "Letture e report" }],
    [/^(media\/)?gen\/(lab|extra)/, { pl: "Laboratorium i Extra", en: "Lab and Extra", it: "Laboratorio ed Extra" }],
    [/^(media\/)?gen\/(drops|hero-video)/, { pl: "Dropy i wideo", en: "Drops and video", it: "Drop e video" }],
    [/^(media\/)?(products|shop)/, { pl: "Sklep", en: "Shop", it: "Shop" }],
    [/^(media\/)?(site|slots)/, { pl: "Zdjęcia strony (sloty)", en: "Site pictures (slots)", it: "Immagini del sito (slot)" }],
    [/^(media\/)?(journal|articles|zine)/, { pl: "Dziennik i zin", en: "Journal and zine", it: "Diario e zine" }],
    [/^(media\/)?(ai|aistudio)/, { pl: "Studio AI", en: "AI studio", it: "Studio IA" }],
    [/^(media\/)?(app|hovapp)/, { pl: "HOV APP", en: "HOV APP", it: "HOV APP" }],
    [/^(media\/)?(decks|tarot)/, { pl: "Talie tarota", en: "Tarot decks", it: "Mazzi dei tarocchi" }],
    [/^(media\/)?trash\//, { pl: "Kosz", en: "Trash", it: "Cestino" }],
  ];
  if (source === "social") return { pl: "Społeczność", en: "Community", it: "Community" }[L];
  if (source === "code") return /^apps\/web\/(public|src\/app)/.test(p) ? { pl: "Kod · strony i pliki publiczne", en: "Code · pages and public files", it: "Codice · pagine e file pubblici" }[L] : { pl: "Kod strony", en: "Site code", it: "Codice del sito" }[L];
  return m.find(([r]) => r.test(p))?.[1][L] ?? { pl: "Pozostałe", en: "Other", it: "Altro" }[L];
}

async function adminApi<R>(body: Record<string, unknown>): Promise<R & { ok: boolean; error?: string }> {
  const r = await fetch("/api/files/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await r.json().catch(() => ({ ok: false, error: `http${r.status}` }))) as R & { ok: boolean; error?: string };
}
async function xApi<R>(body: Record<string, unknown>): Promise<R & { ok: boolean; error?: string }> {
  const r = await fetch("/api/files/explorer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await r.json().catch(() => ({ ok: false, error: `http${r.status}` }))) as R & { ok: boolean; error?: string };
}
async function listOf(source: Source, dir: string): Promise<{ dirs: Entry[]; files: Entry[] } | null> {
  const r = source === "code" ? await xApi<{ dirs: Entry[]; files: Entry[] }>({ op: "code", path: dir }) : await adminApi<{ dirs: Entry[]; files: Entry[] }>({ op: "list", store: source, path: dir });
  return r.ok ? { dirs: r.dirs ?? [], files: r.files ?? [] } : null;
}
const urlOf = (source: Source, f: Entry) => (source === "code" ? `/api/files/explorer?path=${encodeURIComponent(f.path)}` : f.url ?? "");
const absUrl = (u: string) => (u.startsWith("/") && typeof location !== "undefined" ? `${location.origin}${u}` : u);

function loadPrefs(): Prefs {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Prefs | null; if (v && SOURCES.includes(v.start?.source)) return { ...DEF, ...v }; } catch { /* storage blocked */ }
  return DEF;
}
function savePrefs(p: Prefs) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage blocked */ } }

export function FileExplorer() {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const toast = useToast();
  const [prefs, setPrefs] = useState<Prefs>(DEF);
  const [v, setV] = useState<View>({ source: "server", dir: "", mode: "grid", sort: "name", desc: false, kind: "all" });
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<{ dirs: Entry[]; files: Entry[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState<Entry | null>(null);
  const [viewer, setViewer] = useState<Entry | null>(null);
  const [showSet, setShowSet] = useState(false);
  const [showTree, setShowTree] = useState(true);
  const upRef = useRef<HTMLInputElement>(null);

  // First open: the remembered view or the start folder.
  useEffect(() => {
    const p = loadPrefs();
    setPrefs(p);
    setV((cur) => (p.remember && p.last ? { ...cur, ...p.last } : { ...cur, source: p.start.source, dir: p.start.dir }));
    setShowTree(typeof window !== "undefined" && window.innerWidth >= 1024);
    setReady(true);
  }, []);
  useEffect(() => { if (ready && prefs.remember) savePrefs({ ...prefs, last: v }); }, [v, prefs, ready]);

  const load = useCallback(async () => {
    setBusy(true);
    const r = await listOf(v.source, v.dir);
    setData(r ?? { dirs: [], files: [] });
    if (!r) toast(T.err[L], "error");
    setBusy(false);
  }, [v.source, v.dir, L, toast]);
  useEffect(() => { if (ready) { void load(); setSel(new Set()); setFocus(null); } }, [ready, load]);

  const go = (source: Source, dir: string) => { setQ(""); setV((x) => ({ ...x, source, dir })); };
  const crumbs = v.dir ? v.dir.split("/") : [];
  const files = useMemo(() => {
    const s = q.trim().toLowerCase();
    const f = (data?.files ?? []).filter((x) => (!s || x.name.toLowerCase().includes(s)) && (v.kind === "all" || kindOf(x) === v.kind));
    const by = (a: Entry, b: Entry) => (v.sort === "size" ? a.size - b.size : v.sort === "date" ? (a.at || "").localeCompare(b.at || "") : a.name.localeCompare(b.name));
    return f.sort((a, b) => (v.desc ? -by(a, b) : by(a, b)));
  }, [data, q, v.kind, v.sort, v.desc]);
  const dirs = useMemo(() => (data?.dirs ?? []).filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name)), [data, q]);
  const canWrite = v.source !== "code";
  const chosen = files.filter((f) => sel.has(f.path));
  const toggle = (p: string) => setSel((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; });

  const upload = async (list: FileList | null) => {
    if (!list?.length || !canWrite) return;
    const fd = new FormData();
    fd.set("store", v.source);
    fd.set("dir", v.dir);
    for (const f of Array.from(list)) fd.append("file", f);
    setBusy(true);
    const r = await fetch("/api/files/admin?op=upload", { method: "POST", body: fd }).then((x) => x.json()).catch(() => ({ ok: false }));
    setBusy(false);
    toast(r.ok ? `${T.upload[L]} · ${(r.files ?? []).length}` : T.err[L], r.ok ? "ok" : "error");
    void load();
  };
  const mkdir = async () => {
    const n = window.prompt(T.askFolder[L]);
    if (!n) return;
    const r = await adminApi({ op: "mkdir", store: "server", path: `${v.dir ? `${v.dir}/` : ""}${n}` });
    toast(r.ok ? T.saved[L] : `${T.err[L]}: ${r.error}`, r.ok ? "ok" : "error");
    void load();
  };
  const rename = async (f: Entry) => {
    const n = window.prompt(T.askName[L], f.name);
    if (!n || n === f.name) return;
    const to = `${f.path.split("/").slice(0, -1).join("/")}${f.path.includes("/") ? "/" : ""}${n}`;
    const r = await xApi({ op: "rename", source: v.source, from: f.path, to });
    toast(r.ok ? T.saved[L] : `${T.err[L]}: ${r.error}`, r.ok ? "ok" : "error");
    void load();
  };
  const remove = async (paths: string[]) => {
    if (!paths.length || !window.confirm(T.sure[L].replace("{n}", String(paths.length)))) return;
    const r = await adminApi({ op: "delete", store: v.source, paths });
    toast(r.ok ? T.saved[L] : `${T.err[L]}: ${r.error}`, r.ok ? "ok" : "error");
    void load();
  };
  const trash = async (paths: string[]) => {
    const r = await adminApi({ op: "trash", store: v.source, paths });
    toast(r.ok ? T.saved[L] : `${T.err[L]}: ${r.error}`, r.ok ? "ok" : "error");
    void load();
  };
  const zip = () => {
    const f = document.createElement("form");
    f.method = "POST"; f.action = "/api/files/admin?op=zip"; f.target = "_blank"; f.style.display = "none";
    const i = document.createElement("input"); i.name = "items"; i.value = JSON.stringify(chosen.map((x) => ({ store: v.source, path: x.path })));
    f.appendChild(i); document.body.appendChild(f); f.submit(); f.remove();
  };
  const copyLinks = async (list: Entry[]) => {
    try { await navigator.clipboard.writeText(list.map((f) => absUrl(urlOf(v.source, f))).join("\n")); toast(T.copied[L], "ok"); } catch { toast(T.err[L], "error"); }
  };

  const btn = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 text-[12px] whitespace-nowrap transition hover:border-[#C6A15B] disabled:opacity-40";
  const pill = (on: boolean) => cn("h-9 shrink-0 rounded-full px-3 text-[12px] whitespace-nowrap transition", on ? "bg-[#C6A15B] text-[#0C0B0D]" : "text-white/70 hover:text-white");

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#0C0B0D] text-[#EDE6DA]" onDragOver={(e) => { if (canWrite && e.dataTransfer.types.includes("Files")) e.preventDefault(); }} onDrop={(e) => { if (canWrite && e.dataTransfer.files.length) { e.preventDefault(); void upload(e.dataTransfer.files); } }}>
      {/* Top bar */}
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
        <a href={`/${loc}/admin/files`} className="text-[10px] tracking-[0.24em] text-[#C6A15B] uppercase">← {T.back[L]}</a>
        <h1 className="mr-2 font-display text-xl">{T.title[L]}</h1>
        <button type="button" onClick={() => setShowTree((s) => !s)} className={btn} aria-pressed={showTree}><Icon name="menu" className="h-4 w-4" /> {T.tree[L]}</button>
        <div className="hov-noscrollbar order-last flex w-full min-w-0 basis-full touch-pan-x gap-1 overflow-x-auto overscroll-x-contain rounded-full border border-white/10 p-0.5 lg:order-none lg:w-auto lg:flex-1 lg:basis-auto">
          {SOURCES.map((s) => <button key={s} type="button" onClick={() => go(s, "")} className={pill(v.source === s)}>{T.sources[s][L]}</button>)}
        </div>
        <button type="button" onClick={() => setShowSet((s) => !s)} className={btn} aria-expanded={showSet}><Icon name="settings" className="h-4 w-4" /> {T.settings[L]}</button>
      </header>

      {showSet && (
        <div className="shrink-0 border-b border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
          <p className="text-white/60">{T.start[L]}: <span className="font-mono text-white">{T.sources[prefs.start.source][L]} / {prefs.start.dir || "—"}</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => { const p = { ...prefs, start: { source: v.source, dir: v.dir } }; setPrefs(p); savePrefs(p); toast(T.saved[L], "ok"); }}>⌂ {T.startHere[L]}</button>
            <label className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/15 px-3 text-[12px]"><input type="checkbox" checked={prefs.remember} onChange={(e) => { const p = { ...prefs, remember: e.target.checked }; setPrefs(p); savePrefs(p); }} /> {T.remember[L]}</label>
            <button type="button" className={btn} onClick={() => { setPrefs(DEF); savePrefs(DEF); go(DEF.start.source, DEF.start.dir); setV((x) => ({ ...x, mode: "grid", sort: "name", desc: false, kind: "all" })); toast(T.saved[L], "ok"); }}>↺ {T.reset[L]}</button>
          </div>
        </div>
      )}

      {/* Tools */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
        <button type="button" disabled={!v.dir} onClick={() => go(v.source, crumbs.slice(0, -1).join("/"))} className={btn}>↑ {T.up[L]}</button>
        <nav className="hov-noscrollbar flex min-w-0 max-w-full items-center gap-1 overflow-x-auto font-mono text-[12px]">
          <button type="button" onClick={() => go(v.source, "")} className="shrink-0 rounded px-1.5 py-1 hover:bg-white/10">{T.root[L]}</button>
          {crumbs.map((c, i) => <span key={i} className="flex shrink-0 items-center gap-1"><span className="text-white/30">/</span><button type="button" onClick={() => go(v.source, crumbs.slice(0, i + 1).join("/"))} className="rounded px-1.5 py-1 hover:bg-white/10">{c}</button></span>)}
        </nav>
        <button type="button" disabled={busy} onClick={() => void load()} className={btn} title={T.refresh[L]}>⟳ <span className="hidden sm:inline">{T.refresh[L]}</span></button>
        <button type="button" onClick={() => { void navigator.clipboard?.writeText(`${v.source}:/${v.dir}`); toast(T.copied[L], "ok"); }} className={btn} title={T.copyPath[L]}>⧉ <span className="hidden sm:inline">{T.copyPath[L]}</span></button>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search[L]} className="h-9 min-w-[140px] flex-1 rounded-full border border-white/15 bg-transparent px-3 text-[13px] focus:border-[#C6A15B] focus:outline-none" />
        <select value={v.kind} onChange={(e) => setV((x) => ({ ...x, kind: e.target.value as View["kind"] }))} className="h-9 rounded-full border border-white/15 bg-[#0C0B0D] px-3 text-[12px]">
          {(["all", "image", "video", "audio", "pdf", "text", "other"] as const).map((k) => <option key={k} value={k}>{T.kinds[k][L]}</option>)}
        </select>
        <select value={v.sort} onChange={(e) => setV((x) => ({ ...x, sort: e.target.value as View["sort"] }))} className="h-9 rounded-full border border-white/15 bg-[#0C0B0D] px-3 text-[12px]">
          {(["name", "size", "date"] as const).map((k) => <option key={k} value={k}>{T.sort[k][L]}</option>)}
        </select>
        <button type="button" onClick={() => setV((x) => ({ ...x, desc: !x.desc }))} className={btn} aria-label="↕">{v.desc ? "↓" : "↑"}</button>
        <span className="inline-flex rounded-full border border-white/15 p-0.5">
          <button type="button" onClick={() => setV((x) => ({ ...x, mode: "grid" }))} className={pill(v.mode === "grid")}>{T.grid[L]}</button>
          <button type="button" onClick={() => setV((x) => ({ ...x, mode: "list" }))} className={pill(v.mode === "list")}>{T.list[L]}</button>
        </span>
        {v.source === "server" && <button type="button" onClick={mkdir} className={btn}>+ {T.newFolder[L]}</button>}
        {canWrite && <button type="button" onClick={() => upRef.current?.click()} className={cn(btn, "border-[#C6A15B] text-[#C6A15B]")}>⇪ {T.upload[L]}</button>}
        <input ref={upRef} type="file" multiple hidden onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
      </div>

      {sel.size > 0 && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[#C6A15B]/30 bg-[#C6A15B]/10 px-3 py-2 text-[12px]">
          <span className="font-mono">{sel.size} {T.selected[L]}</span>
          <button type="button" className={btn} onClick={() => setSel(new Set())}>{T.clear[L]}</button>
          <button type="button" className={btn} onClick={() => setSel(new Set(files.map((f) => f.path)))}>{T.all[L]}</button>
          <button type="button" className={btn} onClick={() => void copyLinks(chosen)}>⧉ {T.links[L]}</button>
          {v.source !== "code" && <button type="button" className={btn} onClick={zip}>⇩ {T.zip[L]}</button>}
          {(v.source === "media" || v.source === "social") && <button type="button" className={btn} onClick={() => void trash([...sel])}><Icon name="trash" className="h-4 w-4" /> {T.trash[L]}</button>}
          {canWrite && <button type="button" className={cn(btn, "border-red-400/50 text-red-300")} onClick={() => void remove([...sel])}>✕ {T.del[L]}</button>}
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {showTree && (
          <aside className="w-64 shrink-0 overflow-y-auto border-r border-white/10 p-2 text-[13px] max-lg:absolute max-lg:inset-y-0 max-lg:left-0 max-lg:z-10 max-lg:w-[80vw] max-lg:max-w-xs max-lg:bg-[#0C0B0D] max-lg:shadow-2xl">
            {SOURCES.map((s) => (
              <div key={s} className="mb-2">
                <button type="button" onClick={() => { go(s, ""); if (window.innerWidth < 1024) setShowTree(false); }} className={cn("w-full rounded-lg px-2 py-1.5 text-left text-[11px] tracking-[0.16em] uppercase", v.source === s && !v.dir ? "bg-[#C6A15B]/20 text-[#C6A15B]" : "text-white/60 hover:bg-white/5")}>{T.sources[s][L]}</button>
                {v.source === s && <Tree source={s} dir="" current={v.dir} onGo={(d) => { go(s, d); if (window.innerWidth < 1024) setShowTree(false); }} />}
              </div>
            ))}
          </aside>
        )}

        {/* Items */}
        <main className="min-w-0 flex-1 overflow-y-auto p-3">
          {v.source === "code" && <p className="mb-3 rounded-xl border border-white/10 px-3 py-2 text-[12px] text-white/60"><Icon name="lock" className="inline-block h-3.5 w-3.5 align-[-2px]" /> {T.readOnly[L]}</p>}
          {busy && !data ? <p className="p-6 text-white/50">{T.loading[L]}</p> : !dirs.length && !files.length ? <p className="p-6 text-white/50">{T.empty[L]}</p> : v.mode === "grid" ? (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2">
              {dirs.map((d) => (
                <li key={d.path}><button type="button" onDoubleClick={() => go(v.source, d.path)} onClick={() => go(v.source, d.path)} className="flex w-full items-center gap-2 rounded-xl border border-white/10 p-3 text-left hover:border-[#C6A15B]"><span className="text-xl text-[#C6A15B]">▰</span><span className="min-w-0"><span className="block truncate text-[13px]">{d.name}</span>{(d.count || d.size) ? <span className="block text-[10px] text-white/45">{d.count ?? ""}{d.size ? ` · ${fmt(d.size)}` : ""}</span> : null}</span></button></li>
              ))}
              {files.map((f) => {
                const k = kindOf(f), on = sel.has(f.path), u = urlOf(v.source, f);
                return (
                  <li key={f.path} className="relative">
                    <button type="button" onClick={() => setFocus(f)} onDoubleClick={() => setViewer(f)} className={cn("group block w-full overflow-hidden rounded-xl border text-left transition", focus?.path === f.path ? "border-[#C6A15B]" : "border-white/10 hover:border-white/30")}>
                      <span className="relative flex aspect-square items-center justify-center bg-white/[0.03]">
                        {k === "image" && u ? <img src={u} alt="" loading="lazy" className="h-full w-full object-cover" /> : k === "video" && u ? <video src={u} muted preload="metadata" className="h-full w-full object-cover" /> : <span className="font-mono text-lg text-white/40">{ICON[k]}</span>}
                        <span className="absolute right-1.5 bottom-1.5 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] uppercase">{ext(f.name)}</span>
                      </span>
                      <span className="block truncate px-2 pt-1.5 text-[12px]">{f.name}</span>
                      <span className="block px-2 pb-2 text-[10px] text-white/45">{fmt(f.size)}</span>
                    </button>
                    <input type="checkbox" checked={on} onChange={() => toggle(f.path)} aria-label={f.name} className="absolute top-2 left-2 h-5 w-5 accent-[#C6A15B]" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <table className="w-full text-[13px]">
              <thead className="text-left text-[10px] tracking-[0.16em] text-white/45 uppercase"><tr><th className="w-8" /><th className="py-2">{T.sort.name[L]}</th><th className="hidden sm:table-cell">{T.type[L]}</th><th className="text-right">{T.size[L]}</th><th className="hidden text-right md:table-cell">{T.date[L]}</th></tr></thead>
              <tbody>
                {dirs.map((d) => <tr key={d.path} className="cursor-pointer border-t border-white/5 hover:bg-white/5" onClick={() => go(v.source, d.path)}><td className="text-[#C6A15B]">▰</td><td className="py-2">{d.name}</td><td className="hidden sm:table-cell" /><td className="text-right text-white/45">{d.size ? fmt(d.size) : ""}</td><td className="hidden md:table-cell" /></tr>)}
                {files.map((f) => (
                  <tr key={f.path} className={cn("cursor-pointer border-t border-white/5 hover:bg-white/5", focus?.path === f.path && "bg-[#C6A15B]/10")} onClick={() => setFocus(f)} onDoubleClick={() => setViewer(f)}>
                    <td onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={sel.has(f.path)} onChange={() => toggle(f.path)} aria-label={f.name} className="accent-[#C6A15B]" /></td>
                    <td className="max-w-0 truncate py-2"><span className="mr-2 font-mono text-[10px] text-white/40">{ICON[kindOf(f)]}</span>{f.name}</td>
                    <td className="hidden font-mono text-[11px] text-white/50 uppercase sm:table-cell">{ext(f.name)}</td>
                    <td className="text-right font-mono text-[11px] text-white/60">{fmt(f.size)}</td>
                    <td className="hidden text-right font-mono text-[11px] text-white/45 md:table-cell">{f.at ? new Date(f.at).toLocaleString(loc) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mt-4 text-[11px] text-white/40">{dirs.length} {T.folders[L]} · {files.length} {T.files[L]} · {fmt(files.reduce((s, f) => s + f.size, 0))}</p>
        </main>
      </div>

      {/* Info bar */}
      <InfoBar L={L} source={v.source} f={focus} onOpen={() => focus && setViewer(focus)} onRename={() => focus && rename(focus)} onDelete={() => focus && remove([focus.path])} onCopy={() => focus && copyLinks([focus])} canWrite={canWrite} />

      {viewer && <Viewer L={L} source={v.source} f={viewer} onClose={() => setViewer(null)} list={files} onPick={setViewer} />}
    </div>
  );
}

/** One level of the folder tree (lazy: children load when opened). */
function Tree({ source, dir, current, onGo }: { source: Source; dir: string; current: string; onGo: (d: string) => void }) {
  const [kids, setKids] = useState<Entry[] | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  useEffect(() => { void listOf(source, dir).then((r) => setKids(r?.dirs.sort((a, b) => a.name.localeCompare(b.name)) ?? [])); }, [source, dir]);
  // Folders on the way to the current one open by themselves.
  useEffect(() => { if (kids) setOpen((o) => ({ ...o, ...Object.fromEntries(kids.filter((k) => current === k.path || current.startsWith(`${k.path}/`)).map((k) => [k.path, true])) })); }, [kids, current]);
  if (!kids) return <p className="px-4 py-1 text-[11px] text-white/30">…</p>;
  return (
    <ul className="ml-2 border-l border-white/10 pl-1">
      {kids.map((k) => (
        <li key={k.path}>
          <span className="flex items-center">
            <button type="button" onClick={() => setOpen((o) => ({ ...o, [k.path]: !o[k.path] }))} className="w-5 shrink-0 text-[10px] text-white/40" aria-label={k.name}>{open[k.path] ? "▾" : "▸"}</button>
            <button type="button" onClick={() => onGo(k.path)} className={cn("min-w-0 flex-1 truncate rounded px-1.5 py-1 text-left", current === k.path ? "bg-[#C6A15B]/20 text-[#C6A15B]" : "hover:bg-white/5")}>{k.name}</button>
          </span>
          {open[k.path] && <Tree source={source} dir={k.path} current={current} onGo={onGo} />}
        </li>
      ))}
    </ul>
  );
}

/** The info bar under the files: everything about the chosen one. */
function InfoBar({ L, source, f, onOpen, onRename, onDelete, onCopy, canWrite }: { L: Loc; source: Source; f: Entry | null; onOpen: () => void; onRename: () => void; onDelete: () => void; onCopy: () => void; canWrite: boolean }) {
  const [dims, setDims] = useState<string>("");
  const [used, setUsed] = useState<{ kind: string; key: string; title?: string }[] | null>(null);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    setDims(""); setUsed(null);
    if (!f) return;
    const k = kindOf(f), u = urlOf(source, f);
    if (k === "image" && u) { const i = new Image(); i.onload = () => setDims(`${i.naturalWidth} × ${i.naturalHeight} px`); i.src = u; }
    if (k === "video" && u) { const vd = document.createElement("video"); vd.preload = "metadata"; vd.onloadedmetadata = () => setDims(`${vd.videoWidth} × ${vd.videoHeight} px · ${Math.round(vd.duration)} s`); vd.src = u; }
  }, [f, source]);
  const check = async () => {
    if (!f) return;
    const needle = source === "server" ? f.path.replace(/^media\//, "") : f.path;
    const r = await xApi<{ places: { kind: string; key: string; title?: string }[] }>({ op: "usage", needle });
    setUsed(r.ok ? r.places : []);
  };
  const u = f ? urlOf(source, f) : "";
  const row = (k: string, val: React.ReactNode) => <div className="min-w-0"><dt className="text-[9px] tracking-[0.2em] text-white/40 uppercase">{k}</dt><dd className="mt-0.5 truncate text-[12px]">{val}</dd></div>;
  return (
    <section className="shrink-0 border-t border-white/10 bg-[#120F16]">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between px-3 py-1.5 text-[10px] tracking-[0.24em] text-[#C6A15B] uppercase">{T.info[L]} {f ? `· ${f.name}` : ""}<span>{open ? "▾" : "▴"}</span></button>
      {open && (
        <div className="max-h-[32vh] overflow-y-auto px-3 pb-3">
          {!f ? <p className="text-[12px] text-white/45">{T.none[L]}</p> : (
            <div className="flex flex-col gap-3 md:flex-row">
              {kindOf(f) === "image" && u && <img src={u} alt="" className="h-24 w-24 shrink-0 rounded-lg object-cover" />}
              <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
                {row(T.type[L], `${T.kinds[kindOf(f)][L]} · ${ext(f.name).toUpperCase()}${f.mime ? ` · ${f.mime}` : ""}`)}
                {row(T.size[L], fmt(f.size))}
                {dims && row(T.dims[L], dims)}
                {f.at && row(T.date[L], new Date(f.at).toLocaleString())}
                {row(T.where[L], <span className="font-mono">{T.sources[source][L]} / {f.path}</span>)}
                {row(T.section[L], sectionOf(source, f.path, L))}
                {u && row(T.link[L], <a href={u} target="_blank" rel="noreferrer" className="font-mono underline">{absUrl(u)}</a>)}
                <div className="col-span-2 min-w-0 sm:col-span-3 lg:col-span-4">
                  <dt className="text-[9px] tracking-[0.2em] text-white/40 uppercase">{T.used[L]}</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {used === null ? (source === "code" ? <span className="text-[12px] text-white/40">—</span> : <button type="button" onClick={check} className="rounded-full border border-white/15 px-3 py-1 text-[11px] hover:border-[#C6A15B]">{T.check[L]}</button>) : used.length === 0 ? <span className="text-[12px] text-white/50">{T.unused[L]}</span> : used.map((p, i) => <span key={i} className="rounded-full bg-white/10 px-2.5 py-1 font-mono text-[10px]">{p.kind} · {p.title ?? p.key}</span>)}
                  </dd>
                </div>
              </dl>
              <div className="flex shrink-0 flex-wrap gap-1.5 md:flex-col">
                <button type="button" onClick={onOpen} className="h-9 rounded-full bg-[#C6A15B] px-4 text-[12px] text-[#0C0B0D]">{T.open[L]}</button>
                {u && <a href={u} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded-full border border-white/15 px-4 text-[12px]">{T.newTab[L]}</a>}
                <button type="button" onClick={onCopy} className="h-9 rounded-full border border-white/15 px-4 text-[12px]">⧉ {T.copy[L]}</button>
                {canWrite && <button type="button" onClick={onRename} className="h-9 rounded-full border border-white/15 px-4 text-[12px]">{T.rename[L]}</button>}
                {canWrite && <button type="button" onClick={onDelete} className="h-9 rounded-full border border-red-400/40 px-4 text-[12px] text-red-300">{T.del[L]}</button>}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Full-screen viewer: pictures (zoom), video, audio, PDF, text and code (editor), arrows for the next file. */
function Viewer({ L, source, f, onClose, list, onPick }: { L: Loc; source: Source; f: Entry; onClose: () => void; list: Entry[]; onPick: (e: Entry) => void }) {
  const toast = useToast();
  const k = kindOf(f), u = urlOf(source, f);
  const [text, setText] = useState<string | null>(null);
  const [orig, setOrig] = useState("");
  const [ro, setRo] = useState(true);
  const [err, setErr] = useState("");
  const [zoom, setZoom] = useState(1);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const gutRef = useRef<HTMLDivElement>(null);
  const i = list.findIndex((x) => x.path === f.path);
  const dirty = text !== null && text !== orig;
  useEffect(() => {
    setText(null); setErr(""); setZoom(1);
    if (k !== "text") return;
    void xApi<{ text: string; readOnly: boolean }>({ op: "read", source, path: f.path }).then((r) => {
      if (r.ok) { setText(r.text); setOrig(r.text); setRo(!!r.readOnly); } else setErr(r.error ?? "error");
    });
  }, [f, k, source]);
  const save = useCallback(async () => {
    if (ro || text === null) return;
    const r = await xApi({ op: "write", source, path: f.path, text });
    if (r.ok) { setOrig(text); toast(T.saved[L], "ok"); } else toast(`${T.err[L]}: ${r.error}`, "error");
  }, [ro, text, source, f.path, L, toast]);
  const close = useCallback(() => { if (!dirty || window.confirm(T.unsaved[L])) onClose(); }, [dirty, L, onClose]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void save(); }
      else if (e.key === "Escape") close();
      else if (k !== "text" && e.key === "ArrowRight" && list[i + 1]) onPick(list[i + 1]!);
      else if (k !== "text" && e.key === "ArrowLeft" && i > 0) onPick(list[i - 1]!);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [save, close, k, list, i, onPick]);
  const lines = text === null ? 0 : text.split("\n").length;
  return (
    <div role="dialog" aria-modal="true" aria-label={f.name} className="fixed inset-0 z-[80] flex flex-col bg-black/95 text-[#EDE6DA]">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
        <p className="min-w-0 flex-1 truncate font-mono text-[12px]">{f.path}{dirty ? " •" : ""}</p>
        {k === "image" && <><button type="button" onClick={() => setZoom((z) => Math.max(0.25, z / 1.25))} className="h-9 w-9 rounded-full border border-white/15">−</button><span className="w-12 text-center font-mono text-[11px]">{Math.round(zoom * 100)}%</span><button type="button" onClick={() => setZoom((z) => Math.min(8, z * 1.25))} className="h-9 w-9 rounded-full border border-white/15">+</button></>}
        {k === "text" && !ro && <button type="button" onClick={() => void save()} disabled={!dirty} className="h-9 rounded-full bg-[#C6A15B] px-4 text-[12px] text-[#0C0B0D] disabled:opacity-40">{T.save[L]} (Ctrl+S)</button>}
        {u && <a href={u} download={f.name} className="inline-flex h-9 items-center rounded-full border border-white/15 px-3 text-[12px]">⇩ {T.download[L]}</a>}
        <button type="button" disabled={i <= 0} onClick={() => onPick(list[i - 1]!)} className="h-9 w-9 rounded-full border border-white/15 disabled:opacity-30">‹</button>
        <button type="button" disabled={i < 0 || i >= list.length - 1} onClick={() => onPick(list[i + 1]!)} className="h-9 w-9 rounded-full border border-white/15 disabled:opacity-30">›</button>
        <button type="button" onClick={close} className="h-9 rounded-full bg-[#EDE6DA] px-4 text-[12px] text-[#0C0B0D]">✕ {T.close[L]}</button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-auto" onWheel={(e) => { if (k === "image" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setZoom((z) => Math.min(8, Math.max(0.25, z * (e.deltaY < 0 ? 1.1 : 0.9)))); } }}>
        {k === "image" && <div className="flex min-h-full min-w-full items-center justify-center p-4"><img src={u} alt={f.name} style={{ width: zoom === 1 ? undefined : `${zoom * 100}%`, maxWidth: zoom === 1 ? "100%" : "none", maxHeight: zoom === 1 ? "100%" : "none" }} className="object-contain" onDoubleClick={() => setZoom((z) => (z === 1 ? 2 : 1))} /></div>}
        {k === "video" && <div className="flex h-full items-center justify-center p-4"><video src={u} controls autoPlay className="max-h-full max-w-full" /></div>}
        {k === "audio" && <div className="flex h-full items-center justify-center p-4"><audio src={u} controls autoPlay className="w-full max-w-xl" /></div>}
        {k === "pdf" && <iframe src={u} title={f.name} className="h-full w-full bg-white" />}
        {k === "text" && (err ? <p className="p-6 text-red-300">{T.err[L]}: {err}</p> : text === null ? <p className="p-6 text-white/50">{T.loading[L]}</p> : (
          <div className="flex h-full font-mono text-[12.5px] leading-[1.6]">
            <div ref={gutRef} aria-hidden className="shrink-0 overflow-hidden border-r border-white/10 bg-white/[0.03] px-2 py-3 text-right text-white/30 select-none">
              {Array.from({ length: lines }, (_, n) => <div key={n}>{n + 1}</div>)}
            </div>
            <textarea ref={taRef} value={text} readOnly={ro} spellCheck={false} onChange={(e) => setText(e.target.value)} onScroll={(e) => { if (gutRef.current) gutRef.current.scrollTop = e.currentTarget.scrollTop; }} onKeyDown={(e) => { if (e.key === "Tab" && !ro) { e.preventDefault(); const t = e.currentTarget, s = t.selectionStart; setText(t.value.slice(0, s) + "  " + t.value.slice(t.selectionEnd)); requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; }); } }} className="h-full min-w-0 flex-1 resize-none bg-transparent px-3 py-3 whitespace-pre text-[#EDE6DA] outline-none" />
          </div>
        ))}
        {k === "other" && <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-white/60"><span className="font-mono text-4xl">{ICON.other}</span><p>{T.noPreview[L]}</p>{u && <a href={u} download={f.name} className="rounded-full bg-[#C6A15B] px-5 py-2 text-[13px] text-[#0C0B0D]">{T.download[L]}</a>}</div>}
      </div>
      {k === "text" && ro && <p className="shrink-0 border-t border-white/10 px-3 py-1.5 text-[11px] text-white/50"><Icon name="lock" className="inline-block h-3.5 w-3.5 align-[-2px]" /> {T.readOnly[L]}</p>}
    </div>
  );
}
