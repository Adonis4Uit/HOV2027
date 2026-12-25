"use client";
/**
 * Admin › File manager: every file of the house in one place — the site server (public folder /files and the
 * private vault folder) and Supabase Storage (media, social). Folders, grid or list, multi-select, ZIP download,
 * share / e-mail, copy between server and Supabase without duplicates (optionally using the new place everywhere),
 * move, new folder, upload, delete; «Where to save» switches; links to the other media pages of the dashboard.
 * `root="app"` (HOV APP admin) shows only the app's folders.
 */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import { FILE_AREAS, USE_AREAS, USE_DEFAULT, type FileArea, type FilesSettings, type FilesUse, type FileStore, type UseArea, type UseStore } from "@/lib/files-settings";
import { cn } from "@/lib/cn";
import { ZoomViewer } from "@/components/aistudio/ZoomViewer";
import { useVault, vaultInfo, vaultStoreOp, type VaultStore } from "@/lib/ai-vault";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

type Store = "server" | "private" | "media" | "social";
type Entry = { name: string; path: string; dir: boolean; size: number; at: string; url?: string; mime?: string; count?: number };
type Loc = "pl" | "en" | "it";
const T = {
  title: { pl: "Menedżer plików", en: "File manager", it: "Gestione file" },
  stores: { server: { pl: "Serwer strony", en: "Site server", it: "Server del sito" }, private: { pl: "Serwer · prywatne", en: "Server · private", it: "Server · private" }, media: { pl: "Supabase · media", en: "Supabase · media", it: "Supabase · media" }, social: { pl: "Supabase · social", en: "Supabase · social", it: "Supabase · social" } },
  storeLead: { server: { pl: "Pliki na serwerze Hostinger, podawane bezpośrednio pod /files.", en: "Files on the Hostinger server, served directly at /files.", it: "File sul server Hostinger, serviti direttamente da /files." }, private: { pl: "Prywatny sejf na serwerze: tylko podpisane linki.", en: "Private vault on the server: signed links only.", it: "Cartella privata sul server: solo link firmati." }, media: { pl: "Supabase Storage (jak dotąd).", en: "Supabase Storage (as before).", it: "Supabase Storage (come finora)." }, social: { pl: "Obrazy postów social.", en: "Social post images.", it: "Immagini dei post social." } },
  pics: { pl: "Nowe zdjęcia", en: "New pictures", it: "Nuove immagini" },
  picsLead: { pl: "Przy każdym przesłaniu zapisujemy dwie wersje: główną i lekką kopię «nazwa.light.webp» (maks. 1600 px) do PDF-ów, e-maili i szybkiego ładowania. Strona i tak wysyła na telefon mniejszy rozmiar zdjęcia.", en: "Every upload saves two versions: the main file and a light copy «name.light.webp» (max 1600 px) for PDFs, e-mails and fast loading. The site already sends phones a smaller size of the picture.", it: "A ogni caricamento salviamo due versioni: il file principale e una copia leggera «nome.light.webp» (max 1600 px) per PDF, e-mail e caricamento veloce. Il sito manda comunque ai telefoni una misura più piccola della foto." },
  picsOpt: { original: { pl: "Oryginał jako główny (domyślnie)", en: "Original as main (default)", it: "Originale come principale (predefinito)" }, light: { pl: "Lekka wersja jako główna", en: "Light version as main", it: "Versione leggera come principale" } },
  where: { pl: "Gdzie zapisywać nowe pliki", en: "Where to save new files", it: "Dove salvare i nuovi file" },
  whereLead: { pl: "Dotyczy tylko nowych plików. Stare zostają tam, gdzie są: przenieś je narzędziem kopiowania poniżej.", en: "Only new files. Old ones stay where they are: move them with the copy tool below.", it: "Vale solo per i nuovi file. Quelli vecchi restano dove sono: spostali con lo strumento di copia qui sotto." },
  areas: {
    ai: { pl: "Obrazy AI (studia, czat, biblioteka)", en: "AI images (studios, chat, library)", it: "Immagini IA (studi, chat, libreria)" },
    vault: { pl: "Prywatny sejf AI", en: "AI private vault", it: "Cartella privata IA" },
    site: { pl: "Strona (wgrywanie w panelu)", en: "Site (uploads in the dashboard)", it: "Sito (caricamenti nel pannello)" },
    app: { pl: "Aplikacja HOV APP (wgrywanie)", en: "HOV APP (uploads)", it: "HOV APP (caricamenti)" },
  } as Record<FileArea, Record<Loc, string>>,
  allServer: { pl: "Wszystko na serwer", en: "Everything to the server", it: "Tutto sul server" },
  allSupa: { pl: "Wszystko w Supabase", en: "Everything in Supabase", it: "Tutto su Supabase" },
  fallback: { pl: "Gdy serwer nie odpowiada, plik zapisuje się w Supabase (nic nie ginie).", en: "If the server does not answer, the file is saved in Supabase (nothing is lost).", it: "Se il server non risponde, il file si salva su Supabase (non si perde niente)." },
  moveTitle: { pl: "Przeprowadzka na serwer", en: "Move to the server", it: "Trasloco sul server" },
  moveLead: { pl: "Kopiuje wszystkie pliki Supabase (media, social) na serwer, bez duplikatów, i używa nowego adresu wszędzie (strona, aplikacja, biblioteka AI). Nic nie jest usuwane z Supabase, dopóki nie naciśniesz «Opróżnij z Supabase».", en: "Copies every Supabase file (media, social) to the server, without duplicates, and uses the new address everywhere (site, app, AI library). Nothing is removed from Supabase until you press «Empty from Supabase».", it: "Copia tutti i file di Supabase (media, social) sul server, senza doppioni, e usa il nuovo indirizzo ovunque (sito, app, libreria IA). Niente viene tolto da Supabase finché non premi «Svuota da Supabase»." },
  moveGo: { pl: "Przenieś wszystko na serwer", en: "Move everything to the server", it: "Sposta tutto sul server" },
  moving: { pl: "Przenoszę", en: "Moving", it: "Sposto" },
  moved: { pl: "przeniesione", en: "moved", it: "spostati" },
  left: { pl: "do przeniesienia", en: "to move", it: "da spostare" },
  clean: { pl: "Opróżnij z Supabase", en: "Empty from Supabase", it: "Svuota da Supabase" },
  cleanQ: { pl: "Usunąć z Supabase stare kopie plików już przeniesionych (tylko te, których nowa kopia odpowiada)?", en: "Remove from Supabase the old copies of files already moved (only those whose new copy answers)?", it: "Togliere da Supabase le vecchie copie dei file già spostati (solo quelli la cui nuova copia risponde)?" },
  cleaned: { pl: "Usunięte z Supabase", en: "Removed from Supabase", it: "Tolti da Supabase" },
  stop: { pl: "Zatrzymaj", en: "Stop", it: "Ferma" },
  useTitle: { pl: "Skąd strona i aplikacja biorą pliki", en: "Where the site and the app take the files from", it: "Da dove sito e app prendono i file" },
  useLead: { pl: "Dla każdej kategorii: kopia w Supabase albo kopia na serwerze (najpierw skopiuj pliki na serwer). Przełączenie zmienia adresy wszędzie i można je cofnąć w każdej chwili. Obrazy House of Venus zapisane w kodzie (folder gen) przełączam w kodzie po sprawdzeniu, że wszystkie są na serwerze.", en: "For each category: the copy in Supabase or the copy on the server (copy the files to the server first). Switching changes the addresses everywhere and can be undone at any time. The House of Venus images written in the code (gen folder) are switched in the code once they are all on the server.", it: "Per ogni categoria: la copia su Supabase o quella sul server (prima copia i file sul server). Il cambio aggiorna gli indirizzi ovunque e si può annullare quando vuoi. Le immagini di House of Venus scritte nel codice (cartella gen) le passo nel codice dopo aver controllato che siano tutte sul server." },
  useAreas: { site: { pl: "Strona", en: "Site", it: "Sito" }, app: { pl: "Aplikacja HOV APP", en: "HOV APP", it: "HOV APP" }, ai: { pl: "Biblioteka AI", en: "AI library", it: "Libreria IA" }, social: { pl: "Social", en: "Social", it: "Social" } } as Record<UseArea, Record<Loc, string>>,
  useBusy: { pl: "Przełączam", en: "Switching", it: "Cambio" },
  useMix: { pl: "Mix", en: "Mix", it: "Mix" },
  useMixHelp: { pl: "Mix = najpierw kopia z serwera, a gdy jej brak — Supabase. Włącza się sam, gdy pliki naprawdę są w obu miejscach.", en: "Mix = the server copy first, Supabase when it is missing. It switches on by itself when files really are in both places.", it: "Mix = prima la copia del server, Supabase quando manca. Si accende da solo quando i file sono davvero in tutti e due i posti." },
  useCount: { pl: "tylko Supabase", en: "only Supabase", it: "solo Supabase" },
  useCountSrv: { pl: "tylko serwer", en: "only server", it: "solo server" },
  useCountBoth: { pl: "w obu", en: "in both", it: "in entrambi" },
  useAuto: { pl: "Część plików jest tylko w Supabase: ustawiono Mix.", en: "Some files are only in Supabase: set to Mix.", it: "Alcuni file sono solo in Supabase: impostato Mix." },
  locked: { pl: "Folder prywatny jest zamknięty", en: "The private folder is locked", it: "La cartella privata è chiusa" },
  vsTitle: { pl: "Gdzie jest sejf", en: "Where the vault lives", it: "Dove sta la cartella privata" },
  vsLead: { pl: "Kopiuje prywatne obrazy z Supabase na serwer (folder vault). Kopia w Supabase zostaje jako zapasowa; sejf pokazuje odtąd kopię z serwera. Możesz w każdej chwili wrócić.", en: "Copies the private images from Supabase to the server (vault folder). The Supabase copy stays as a backup; from now on the vault shows the server copy. You can switch back at any time.", it: "Copia le immagini private da Supabase al server (cartella vault). La copia su Supabase resta come riserva; da ora la cartella privata mostra la copia del server. Puoi tornare indietro quando vuoi." },
  vsOnServer: { pl: "na serwerze", en: "on the server", it: "sul server" },
  vsOnSupa: { pl: "w Supabase", en: "on Supabase", it: "su Supabase" },
  vsBackups: { pl: "z kopią zapasową", en: "with a backup", it: "con copia di riserva" },
  vsToServer: { pl: "Skopiuj wszystko na serwer", en: "Copy everything to the server", it: "Copia tutto sul server" },
  vsToSupa: { pl: "Wróć do Supabase", en: "Back to Supabase", it: "Torna a Supabase" },
  vsDone: { pl: "Gotowe", en: "Done", it: "Fatto" },
  lockedLead: { pl: "Otwiera go tylko właścicielka sejfu z hasłem sejfu. Hasło nie jest nigdzie zapisywane; pliki otwierają się tylko przez linki podpisane na 1 godzinę.", en: "Only the owner of the vault opens it, with the vault password. The password is not saved anywhere; files open only through links signed for 1 hour.", it: "La apre solo la proprietaria della cartella, con la password della cartella. La password non viene salvata da nessuna parte; i file si aprono solo con link firmati per 1 ora." },
  pw: { pl: "Hasło sejfu", en: "Vault password", it: "Password della cartella" },
  unlock: { pl: "Otwórz", en: "Unlock", it: "Sblocca" },
  wrong: { pl: "Złe hasło albo brak uprawnień", en: "Wrong password or not allowed", it: "Password sbagliata o non autorizzata" },
  lock: { pl: "Zamknij", en: "Lock", it: "Blocca" },
  opt: { supabase: { pl: "Supabase", en: "Supabase", it: "Supabase" }, server: { pl: "Serwer (foldery)", en: "Server (folders)", it: "Server (cartelle)" } },
  siteSoon: { pl: "Wgrywanie strony na serwer: włączone dla Menedżera plików; inne pola wgrywania korzystają z niego krok po kroku.", en: "Site uploads to the server: active in the File manager; the other upload fields join step by step.", it: "Caricamenti del sito sul server: attivi nella Gestione file; gli altri campi di caricamento si aggiungono passo passo." },
  files: { pl: "plików", en: "files", it: "file" },
  root: { pl: "Początek", en: "Start", it: "Inizio" },
  select: { pl: "Zaznacz", en: "Select", it: "Seleziona" }, done: { pl: "Gotowe", en: "Done", it: "Fine" },
  all: { pl: "Wszystkie", en: "All", it: "Tutti" }, none: { pl: "Żadne", en: "None", it: "Nessuno" },
  zip: { pl: "Pobierz ZIP", en: "Download ZIP", it: "Scarica ZIP" },
  share: { pl: "Udostępnij", en: "Share", it: "Condividi" }, mail: { pl: "E-mail", en: "E-mail", it: "E-mail" },
  toServer: { pl: "Kopiuj na serwer", en: "Copy to the server", it: "Copia sul server" },
  toSupabase: { pl: "Kopiuj do Supabase", en: "Copy to Supabase", it: "Copia su Supabase" },
  relink: { pl: "Używaj nowego miejsca wszędzie (aktualizuje adresy)", en: "Use the new place everywhere (updates the addresses)", it: "Usa il nuovo posto ovunque (aggiorna gli indirizzi)" },
  move: { pl: "Przenieś / zmień nazwę", en: "Move / rename", it: "Sposta / rinomina" },
  moveTo: { pl: "Nowa ścieżka", en: "New path", it: "Nuovo percorso" },
  del: { pl: "Usuń", en: "Delete", it: "Elimina" }, delQ: { pl: "Usunąć na zawsze zaznaczone pliki?", en: "Delete the selected files for good?", it: "Eliminare per sempre i file selezionati?" },
  newDir: { pl: "Nowy folder", en: "New folder", it: "Nuova cartella" }, dirName: { pl: "Nazwa folderu", en: "Folder name", it: "Nome della cartella" },
  upload: { pl: "Wgraj", en: "Upload", it: "Carica" }, uploading: { pl: "Wgrywam…", en: "Uploading…", it: "Carico…" },
  empty: { pl: "Pusto.", en: "Empty.", it: "Vuoto." }, loading: { pl: "Ładuję…", en: "Loading…", it: "Carico…" },
  copied: { pl: "Skopiowano", en: "Copied", it: "Copiati" }, dup: { pl: "już były (bez duplikatów)", en: "already there (no duplicates)", it: "già presenti (niente doppioni)" }, rel: { pl: "adresów zaktualizowanych", en: "addresses updated", it: "indirizzi aggiornati" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" }, err: { pl: "Błąd", en: "Error", it: "Errore" },
  grid: { pl: "Siatka", en: "Grid", it: "Griglia" }, list: { pl: "Lista", en: "List", it: "Elenco" },
  search: { pl: "Szukaj w folderze", en: "Search in the folder", it: "Cerca nella cartella" },
  elsewhere: { pl: "Pliki w innych miejscach panelu", en: "Files in other parts of the dashboard", it: "File in altre parti del pannello" },
  links: {
    media: { pl: "Obrazy strony (sloty)", en: "Site images (slots)", it: "Immagini del sito (spazi)" },
    library: { pl: "Biblioteka AI", en: "AI library", it: "Libreria IA" },
    vault: { pl: "Prywatny sejf AI", en: "AI private vault", it: "Cartella privata IA" },
    pieces: { pl: "Rzeczy przymierzalni", en: "Fitting-room pieces", it: "Capi del camerino" },
    oracle: { pl: "Talie i karty", en: "Decks and cards", it: "Mazzi e carte" },
    social: { pl: "Social", en: "Social", it: "Social" },
  },
} as const;

const fmt = (n: number) => (n > 1e9 ? `${(n / 1e9).toFixed(2)} GB` : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : n > 1e3 ? `${Math.round(n / 1e3)} KB` : `${n} B`);
const isImg = (e: Entry) => /^image\//.test(e.mime ?? "") || /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(e.name);
/** The vault password, kept only in memory while this page is open (never saved). */
let VPW = "";
async function api<R>(body: Record<string, unknown>): Promise<R & { ok: boolean; error?: string }> {
  const r = await fetch("/api/files/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, vaultPw: VPW || undefined }) });
  return (await r.json().catch(() => ({ ok: false, error: `http${r.status}` }))) as R & { ok: boolean; error?: string };
}

export function FileManager({ initial, admin, root = "", use: use0 = USE_DEFAULT }: { initial: FilesSettings; admin: boolean; root?: string; use?: FilesUse }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const toast = useToast();
  const [pending, start] = useTransition();
  const [cfg, setCfg] = useState(initial);
  const [store, setStore] = useState<Store>("server");
  const [dir, setDir] = useState(root);
  const [data, setData] = useState<{ dirs: Entry[]; files: Entry[] } | null>(null);
  const [tot, setTot] = useState<Record<string, { count: number; size: number }>>({});
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [selecting, setSelecting] = useState(false);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [relink, setRelink] = useState(false);
  const [mv, setMv] = useState<string | null>(null);
  const [nd, setNd] = useState<string | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const [signed, setSigned] = useState<Record<string, string>>({});
  const [unlocked, setUnlocked] = useState(false);
  const [pw, setPw] = useState("");
  const [pwErr, setPwErr] = useState(false);
  useEffect(() => () => { VPW = ""; }, []);
  const file = useRef<HTMLInputElement>(null);
  // The private folder exists only for the owner of the vault (and the accounts she allowed).
  const vault = useVault();
  useEffect(() => { void vaultInfo(); }, []);
  const stores: Store[] = admin && vault.owner ? ["server", "private", "media", "social"] : ["server", "media", "social"];

  const load = useCallback(async () => {
    if (store === "private" && !unlocked) return setData({ dirs: [], files: [] });
    setData(null);
    const r = await api<{ dirs: Entry[]; files: Entry[] }>({ op: "list", store, path: dir });
    setData(r.ok ? { dirs: r.dirs, files: r.files } : { dirs: [], files: [] });
    if (!r.ok) toast(`${T.err[L]}: ${r.error}`, "error");
  }, [store, dir, unlocked]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); setSel(new Set()); }, [load]);
  useEffect(() => {
    if (store !== "private" || !unlocked || !data?.files.length) return;
    const need = data.files.filter((f) => isImg(f) && !signed[f.path]).slice(0, 200);
    if (!need.length) return;
    void api<{ urls: string[] }>({ op: "sign", paths: need.map((f) => f.path) }).then((r) => r.ok && setSigned((s) => ({ ...s, ...Object.fromEntries(need.map((f, k) => [f.path, r.urls[k] ?? ""])) })));
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void api<Record<string, { count: number; size: number }>>({ op: "totals" }).then((r) => r.ok && setTot(r as never)); }, []);

  const files = useMemo(() => (data?.files ?? []).filter((f) => !q.trim() || f.name.toLowerCase().includes(q.trim().toLowerCase())), [data, q]);
  const chosen = files.filter((f) => sel.has(f.path));
  const toggle = (p: string) => setSel((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n; });
  const crumbs = dir ? dir.split("/") : [];
  const go = (p: string) => { if (root && !`${p}/`.startsWith(`${root}/`) && p !== root) return; setDir(p); setQ(""); };
  const urlOf = (f: Entry) => (store === "private" ? signed[f.path] ?? "" : f.url ? (f.url.startsWith("/") ? `${location.origin}${f.url}` : f.url) : "");

  const [use, setUse] = useState<FilesUse>(use0);
  const [useBusy, setUseBusy] = useState<{ area: UseArea; done: number; total: number } | null>(null);
  const [useState0, setUseState0] = useState<Record<string, { sup: number; srv: number; both: number }> | null>(null);
  useEffect(() => { if (admin && !root) void api<{ areas: Record<string, { sup: number; srv: number; both: number }> }>({ op: "usestate" }).then((r) => { if (r.ok && r.areas) setUseState0(r.areas); }); }, [admin, root]); // eslint-disable-line react-hooks/exhaustive-deps
  const switchUse = async (area: UseArea, to: UseStore) => {
    if (useBusy || use[area] === to) return;
    let offset = 0;
    setUseBusy({ area, done: 0, total: 0 });
    for (let k = 0; k < 400; k++) {
      const r = await api<{ total: number; done: number; finished: boolean; now?: UseStore }>({ op: "use", area, to, offset });
      if (!r.ok) { toast(`${T.err[L]}: ${r.error}`, "error"); break; }
      setUseBusy({ area, done: r.done, total: r.total });
      offset = r.done;
      if (r.finished) { const now = r.now ?? to; setUse((u) => ({ ...u, [area]: now })); toast(now === "mix" && to !== "mix" ? T.useAuto[L] : T.saved[L], "ok"); break; }
    }
    setUseBusy(null);
  };
  const [mig, setMig] = useState({ on: false, total: 0, done: 0, dup: 0, err: 0, rel: 0 });
  const migStop = useRef(false);
  const moveAll = async () => {
    migStop.current = false;
    const all: { store: Store; path: string }[] = [];
    for (const b of ["media", "social"] as const) {
      const r = await api<{ items: { name: string }[] }>({ op: "all", store: b });
      if (r.ok) all.push(...r.items.map((x) => ({ store: b as Store, path: x.name })));
    }
    const m = { on: true, total: all.length, done: 0, dup: 0, err: 0, rel: 0 };
    setMig({ ...m });
    for (let i = 0; i < all.length && !migStop.current; i += 6) {
      const r = await api<{ files: { dup?: boolean; error?: string; relinked?: number }[] }>({ op: "copy", to: "server", relink: true, items: all.slice(i, i + 6) });
      const fl: { dup?: boolean; error?: string; relinked?: number }[] = r.ok ? r.files : all.slice(i, i + 6).map(() => ({ error: "x" }));
      m.done += fl.length; m.dup += fl.filter((x) => x.dup).length; m.err += fl.filter((x) => x.error).length; m.rel += fl.reduce((a, x) => a + (x.relinked ?? 0), 0);
      setMig({ ...m });
    }
    setMig({ ...m, on: false });
    void api<Record<string, { count: number; size: number }>>({ op: "totals" }).then((r) => r.ok && setTot(r as never));
  };
  const cleanup = async () => {
    if (!window.confirm(T.cleanQ[L])) return;
    setBusy(true);
    let removed = 0;
    for (let k = 0; k < 20; k++) {
      const r = await api<{ removed: number; skipped: number }>({ op: "cleanup" });
      if (!r.ok) { toast(`${T.err[L]}: ${r.error}`, "error"); break; }
      removed += r.removed;
      if (r.removed === 0) break;
    }
    setBusy(false);
    toast(`${T.cleaned[L]}: ${removed}`, "ok");
    void api<Record<string, { count: number; size: number }>>({ op: "totals" }).then((r) => r.ok && setTot(r as never));
  };
  const saveAll = (v: FileStore) => {
    const next = { ...cfg, ...(Object.fromEntries(FILE_AREAS.map((k) => [k, v])) as Record<FileArea, FileStore>) } as FilesSettings;
    setCfg(next);
    start(async () => { const r = await setSetting("files", next); toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error"); });
  };
  const saveCfg = (k: keyof FilesSettings, v: FileStore) => {
    const next = { ...cfg, [k]: v };
    setCfg(next);
    start(async () => { const r = await setSetting("files", next); toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error"); });
  };
  const savePics = (v: "original" | "light") => {
    const next = { ...cfg, images: v };
    setCfg(next);
    start(async () => { const r = await setSetting("files", next); toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error"); });
  };
  const zip = () => {
    const f = document.createElement("form");
    f.method = "POST"; f.action = "/api/files/admin?op=zip"; f.style.display = "none";
    const i = document.createElement("input"); i.name = "items"; i.value = JSON.stringify(chosen.map((x) => ({ store, path: x.path })));
    f.appendChild(i);
    if (store === "private") { const v = document.createElement("input"); v.name = "vaultPw"; v.value = VPW; f.appendChild(v); }
    document.body.appendChild(f); f.submit(); f.remove();
  };
  const links = async () => {
    const out: string[] = [];
    if (store === "private") { const r = await api<{ urls: string[] }>({ op: "sign", paths: chosen.map((f) => f.path) }); if (r.ok) out.push(...r.urls); }
    else for (const f of chosen) out.push(urlOf(f));
    return out.filter(Boolean);
  };
  const share = async () => {
    const l = await links();
    const text = l.join("\n");
    try { if (navigator.share) { await navigator.share({ title: "House of Venus", text }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(text); toast("✓", "ok"); } catch { /* blocked */ }
  };
  const mail = async () => {
    const l = await links();
    location.href = `mailto:?subject=${encodeURIComponent("House of Venus")}&body=${encodeURIComponent(l.join("\n"))}`;
  };
  const copy = async (to: "server" | "media") => {
    setBusy(true);
    const r = await api<{ files: { dup?: boolean; error?: string; relinked?: number }[] }>({ op: "copy", to, relink, items: chosen.map((x) => ({ store, path: x.path })) });
    setBusy(false);
    if (!r.ok) return toast(`${T.err[L]}: ${r.error}`, "error");
    const ok = r.files.filter((x) => !x.error);
    const dup = ok.filter((x) => x.dup).length;
    const rel = ok.reduce((a, x) => a + (x.relinked ?? 0), 0);
    toast(`${T.copied[L]}: ${ok.length}${dup ? ` · ${dup} ${T.dup[L]}` : ""}${relink ? ` · ${rel} ${T.rel[L]}` : ""}${r.files.length > ok.length ? ` · ${T.err[L]} ${r.files.length - ok.length}` : ""}`, ok.length ? "ok" : "error");
    setSel(new Set());
  };
  const del = async () => {
    if (!window.confirm(T.delQ[L])) return;
    setBusy(true);
    const r = await api({ op: "delete", store, paths: [...sel] });
    setBusy(false);
    if (!r.ok) toast(`${T.err[L]}: ${r.error}`, "error");
    setSel(new Set());
    void load();
  };
  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    const fd = new FormData();
    fd.set("store", store);
    fd.set("dir", dir);
    if (store === "private") fd.set("vaultPw", VPW);
    for (const f of Array.from(list).slice(0, 50)) fd.append("file", f);
    const r = await fetch("/api/files/admin?op=upload", { method: "POST", body: fd }).then((x) => x.json()).catch(() => ({ ok: false })) as { ok: boolean; files?: { dup: boolean }[] };
    setBusy(false);
    if (r.ok) toast(`${T.copied[L]}: ${r.files?.length ?? 0}${r.files?.some((x) => x.dup) ? ` · ${r.files.filter((x) => x.dup).length} ${T.dup[L]}` : ""}`, "ok");
    void load();
  };
  const open = async (i: number) => {
    if (store === "private") {
      const need = files.filter((f) => isImg(f) && !signed[f.path]).slice(0, 200);
      if (need.length) {
        const r = await api<{ urls: string[] }>({ op: "sign", paths: need.map((f) => f.path) });
        if (r.ok) setSigned((s) => ({ ...s, ...Object.fromEntries(need.map((f, k) => [f.path, r.urls[k] ?? ""])) }));
      }
    }
    setAt(i);
  };
  const imgs = files.filter(isImg);
  const pill = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-black/10 px-3 text-xs whitespace-nowrap disabled:opacity-40 dark:border-white/15";

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stores.map((s) => (
          <button key={s} type="button" onClick={() => { setStore(s); setDir(root); }} className={cn("rounded-xl border p-4 text-left transition", store === s ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 hover:border-[#B08D57]/50 dark:border-white/10")}>
            <p className="text-sm font-medium">{T.stores[s][L]}</p>
            <p className="mt-1 text-xs text-black/50 dark:text-white/50">{T.storeLead[s][L]}</p>
            {tot[s] && <p className="mt-2 font-display text-xl">{tot[s].count} {T.files[L]} · {fmt(tot[s].size)}</p>}
          </button>
        ))}
      </div>

      {admin && !root && (
        <Card title={T.where[L]}>
          <p className="mb-3 text-sm text-black/55 dark:text-white/55">{T.whereLead[L]}</p>
          <div className="mb-2 flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={() => saveAll("server")} className={btnGhost}>{T.allServer[L]}</button>
            <button type="button" disabled={pending} onClick={() => saveAll("supabase")} className={btnGhost}>{T.allSupa[L]}</button>
          </div>
          {FILE_AREAS.map((k) => (
            <div key={k} className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 py-3 last:border-0 dark:border-white/10">
              <span className="text-sm">{T.areas[k][L]}</span>
              <span className="inline-flex overflow-hidden rounded-full border border-black/10 dark:border-white/15">
                {(["supabase", "server"] as const).map((v) => <button key={v} type="button" disabled={pending} onClick={() => saveCfg(k, v)} className={cn("h-9 px-4 text-xs", cfg[k] === v ? "bg-[#B08D57] text-white" : "")}>{T.opt[v][L]}</button>)}
              </span>
            </div>
          ))}
          <p className="mt-2 text-xs text-black/45 dark:text-white/45">{T.fallback[L]} {T.siteSoon[L]}</p>
        </Card>
      )}

      {admin && !root && (
        <Card title={T.pics[L]}>
          <p className="mb-3 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.picsLead[L]}</p>
          <div className="flex flex-wrap gap-2">
            {(["original", "light"] as const).map((v) => (
              <button key={v} type="button" disabled={pending} onClick={() => savePics(v)} className={cn("min-h-10 rounded-full border px-4 text-left text-xs leading-snug", (cfg.images ?? "original") === v ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{T.picsOpt[v][L]}</button>
            ))}
          </div>
        </Card>
      )}

      {admin && !root && (
        <Card title={T.useTitle[L]}>
          <p className="mb-1 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.useLead[L]}</p>
          <p className="mb-3 text-xs leading-relaxed text-black/50 dark:text-white/50">{T.useMixHelp[L]}</p>
          {USE_AREAS.map((k) => (
            <div key={k} className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 py-3 last:border-0 dark:border-white/10">
              <span className="min-w-0 text-sm">{T.useAreas[k][L]}{useBusy?.area === k ? ` · ${T.useBusy[L]} ${useBusy.done}/${useBusy.total || "…"}` : ""}
                {useState0?.[k] && <span className="block text-[11px] text-black/45 dark:text-white/45">{useState0[k].sup} {T.useCount[L]} · {useState0[k].srv} {T.useCountSrv[L]} · {useState0[k].both} {T.useCountBoth[L]}</span>}
              </span>
              <span className="grid grid-cols-3 overflow-hidden rounded-full border border-black/10 dark:border-white/15">
                {(["supabase", "mix", "server"] as const).map((v) => <button key={v} type="button" disabled={!!useBusy} onClick={() => void switchUse(k, v)} className={cn("h-9 whitespace-nowrap px-3 text-xs disabled:opacity-60 sm:px-4", use[k] === v ? "bg-[#B08D57] text-white" : "")}>{v === "mix" ? T.useMix[L] : T.opt[v][L]}</button>)}
              </span>
            </div>
          ))}
        </Card>
      )}

      {admin && !root && (
        <Card title={T.moveTitle[L]}>
          <p className="mb-3 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.moveLead[L]}</p>
          <div className="flex flex-wrap items-center gap-2">
            {!mig.on ? <button type="button" onClick={() => void moveAll()} className={btnPrimary}>{T.moveGo[L]}</button> : <button type="button" onClick={() => { migStop.current = true; }} className={btnGhost}>{T.stop[L]}</button>}
            <button type="button" disabled={mig.on} onClick={() => void cleanup()} className={cn(btnGhost, "text-red-700 dark:text-red-300")}>{T.clean[L]}</button>
          </div>
          {(mig.on || mig.done > 0) && (
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><div className="h-full bg-[#B08D57] transition-all" style={{ width: `${mig.total ? Math.round((mig.done / mig.total) * 100) : 0}%` }} /></div>
              <p className="mt-1 text-xs text-black/55 dark:text-white/55">{mig.on ? `${T.moving[L]}… ` : ""}{mig.done} / {mig.total} {T.moved[L]}{mig.dup ? ` · ${mig.dup} ${T.dup[L]}` : ""}{mig.err ? ` · ${T.err[L]} ${mig.err}` : ""}{mig.rel ? ` · ${mig.rel} ${T.rel[L]}` : ""}</p>
            </div>
          )}
        </Card>
      )}

      {admin && !root && vault.owner && store === "private" && unlocked && <VaultStoreCard L={L} />}

      {store === "private" && !unlocked ? (
        <Card title={T.locked[L]}>
          <p className="mb-3 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.lockedLead[L]}</p>
          <form onSubmit={async (e) => { e.preventDefault(); VPW = pw; setPwErr(false); const r = await api({ op: "list", store: "private", path: "" }); if (r.ok) { setUnlocked(true); setPw(""); } else { VPW = ""; setPwErr(true); } }} className="flex flex-wrap gap-2">
            <input type="password" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} placeholder={T.pw[L]} className="h-10 min-w-0 flex-1 basis-48 rounded-lg border border-black/10 bg-transparent px-3 text-sm dark:border-white/15" />
            <button type="submit" disabled={pw.length < 6} className={btnPrimary}>{T.unlock[L]}</button>
          </form>
          {pwErr && <p className="mt-2 text-sm text-red-600 dark:text-red-300">{T.wrong[L]}</p>}
        </Card>
      ) : (
      <Card title={`${T.title[L]} · ${T.stores[store][L]}`} action={store === "private" ? <button type="button" onClick={() => { VPW = ""; setUnlocked(false); setSigned({}); setData(null); }} className={btnGhost}>{T.lock[L]}</button> : undefined}>
        <div className="flex flex-wrap items-center gap-1 text-sm">
          <button type="button" onClick={() => go(root)} className="rounded px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10">{root || T.root[L]}</button>
          {crumbs.slice(root ? root.split("/").length : 0).map((c, i, arr) => {
            const p = [...(root ? root.split("/") : []), ...arr.slice(0, i + 1)].join("/");
            return <span key={p} className="flex items-center gap-1"><span className="opacity-40">/</span><button type="button" onClick={() => go(p)} className="rounded px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10">{c}</button></span>;
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search[L]} className="h-10 min-w-0 flex-1 basis-48 rounded-lg border border-black/10 bg-transparent px-3 text-sm dark:border-white/15" />
          <span className="inline-flex overflow-hidden rounded-full border border-black/10 dark:border-white/15">
            {(["grid", "list"] as const).map((v) => <button key={v} type="button" onClick={() => setView(v)} className={cn("h-9 px-3 text-xs", view === v ? "bg-[#B08D57] text-white" : "")}>{T[v][L]}</button>)}
          </span>
          <button type="button" onClick={() => { setSelecting(!selecting); setSel(new Set()); }} className={cn(pill, selecting && "border-[#B08D57] bg-[#B08D57]/15")}>{selecting ? T.done[L] : T.select[L]}</button>
          {(store === "server" || store === "private") && <button type="button" onClick={() => setNd(nd == null ? "" : null)} className={pill}>{T.newDir[L]}</button>}
          <input ref={file} type="file" multiple hidden onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
          <button type="button" disabled={busy} onClick={() => file.current?.click()} className={btnPrimary}>{busy ? T.uploading[L] : T.upload[L]}</button>
        </div>
        {nd != null && (
          <form onSubmit={async (e) => { e.preventDefault(); if (!nd.trim()) return; const r = await api({ op: "mkdir", store, path: `${dir}/${nd.trim()}` }); if (r.ok) { setNd(null); void load(); } else toast(`${T.err[L]}: ${r.error}`, "error"); }} className="mt-3 flex gap-2">
            <input autoFocus value={nd} onChange={(e) => setNd(e.target.value)} placeholder={T.dirName[L]} className="h-10 min-w-0 flex-1 rounded-lg border border-black/10 bg-transparent px-3 text-sm dark:border-white/15" />
            <button type="submit" className={btnPrimary}>{T.newDir[L]}</button>
          </form>
        )}
        {selecting && (
          <div className="sticky top-[calc(var(--admin-top,0px)+0.5rem)] z-20 mt-3 space-y-2 rounded-xl border border-[#B08D57]/40 bg-white/95 p-2 shadow-lg backdrop-blur dark:bg-[#1c1424]/95">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-1 text-xs font-medium">{chosen.length} / {files.length}</span>
              <button type="button" onClick={() => setSel(new Set(files.map((f) => f.path)))} className={pill}>{T.all[L]}</button>
              <button type="button" onClick={() => setSel(new Set())} className={pill}>{T.none[L]}</button>
              <span className="mx-1 h-5 w-px bg-black/10 dark:bg-white/15" />
              <button type="button" disabled={!chosen.length} onClick={zip} className={pill}>{T.zip[L]}</button>
              <button type="button" disabled={!chosen.length} onClick={() => void share()} className={pill}>{T.share[L]}</button>
              <button type="button" disabled={!chosen.length} onClick={() => void mail()} className={pill}>{T.mail[L]}</button>
              {store !== "private" && store !== "server" && <button type="button" disabled={!chosen.length || busy} onClick={() => void copy("server")} className={pill}>{T.toServer[L]}</button>}
              {store === "server" && <button type="button" disabled={!chosen.length || busy} onClick={() => void copy("media")} className={pill}>{T.toSupabase[L]}</button>}
              {(store === "server" || store === "private") && <button type="button" disabled={chosen.length !== 1} onClick={() => setMv(chosen[0]?.path ?? "")} className={pill}>{T.move[L]}</button>}
              {admin && <button type="button" disabled={!chosen.length || busy} onClick={() => void del()} className={cn(pill, "border-red-500/40 text-red-600 dark:text-red-300")}>{T.del[L]}</button>}
            </div>
            {admin && store !== "private" && <label className="flex items-center gap-2 px-1 text-xs"><input type="checkbox" checked={relink} onChange={(e) => setRelink(e.target.checked)} className="accent-[#B08D57]" />{T.relink[L]}</label>}
            {mv != null && (
              <form onSubmit={async (e) => { e.preventDefault(); const from = chosen[0]?.path; if (!from) return; const r = await api({ op: "move", store, from, to: mv }); if (r.ok) { setMv(null); setSel(new Set()); void load(); } else toast(`${T.err[L]}: ${r.error}`, "error"); }} className="flex gap-2">
                <input autoFocus value={mv} onChange={(e) => setMv(e.target.value)} placeholder={T.moveTo[L]} className="h-9 min-w-0 flex-1 rounded-lg border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" />
                <button type="submit" className={btnPrimary}>{T.move[L]}</button>
              </form>
            )}
          </div>
        )}

        {!data && <p className="mt-4 text-sm opacity-60">{T.loading[L]}</p>}
        {data && !data.dirs.length && !files.length && <p className="mt-4 text-sm opacity-60">{T.empty[L]}</p>}
        {data && data.dirs.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {data.dirs.map((d) => (
              <button key={d.path} type="button" onClick={() => go(d.path)} className="flex min-w-0 items-center gap-2 rounded-lg border border-black/10 p-3 text-left hover:border-[#B08D57]/60 dark:border-white/10">
                <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 shrink-0 text-[#B08D57]"><path fill="currentColor" d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
                <span className="min-w-0"><span className="block truncate text-sm">{d.name}</span><span className="block text-[10px] opacity-55">{d.count ?? 0}{d.size ? ` · ${fmt(d.size)}` : ""}</span></span>
              </button>
            ))}
          </div>
        )}
        {files.length > 0 && view === "grid" && (
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {files.map((f) => {
              const on = sel.has(f.path);
              const u = urlOf(f);
              return (
                <button key={f.path} type="button" onClick={() => (selecting ? toggle(f.path) : isImg(f) ? void open(imgs.indexOf(f)) : u && window.open(u, "_blank"))} className={cn("group relative aspect-square overflow-hidden rounded-lg bg-black/5 text-left dark:bg-white/5", on && "ring-2 ring-[#B08D57]")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {isImg(f) && u ? <img src={u} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center p-2 text-center text-[10px] break-all opacity-70">{f.name}</span>}
                  <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pt-4 pb-1 text-[9px] text-white">{f.name} · {fmt(f.size)}</span>
                  {selecting && <span className={cn("absolute top-1.5 left-1.5 h-5 w-5 rounded border-2", on ? "border-[#B08D57] bg-[#B08D57]" : "border-white bg-black/30")} />}
                </button>
              );
            })}
          </div>
        )}
        {files.length > 0 && view === "list" && (
          <ul className="mt-4 divide-y divide-black/5 rounded-lg border border-black/10 dark:divide-white/10 dark:border-white/10">
            {files.map((f) => (
              <li key={f.path}>
                <button type="button" onClick={() => (selecting ? toggle(f.path) : isImg(f) ? void open(imgs.indexOf(f)) : urlOf(f) && window.open(urlOf(f), "_blank"))} className={cn("flex w-full items-center gap-3 p-2 text-left text-sm", sel.has(f.path) && "bg-[#B08D57]/10")}>
                  {selecting && <span className={cn("h-4 w-4 shrink-0 rounded border-2", sel.has(f.path) ? "border-[#B08D57] bg-[#B08D57]" : "border-black/30 dark:border-white/30")} />}
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="shrink-0 text-xs opacity-55">{fmt(f.size)}</span>
                  <span className="hidden shrink-0 text-xs opacity-55 sm:inline">{f.at ? new Date(f.at).toLocaleDateString(loc) : ""}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      )}

      {!root && (
        <Card title={T.elsewhere[L]}>
          <div className="flex flex-wrap gap-2">
            {([["media", "/admin/media"], ["library", "/aistudio?s=library"], ["vault", "/aistudio?s=vault"], ["pieces", "/admin/hovapp?tab=pieces"], ["oracle", "/admin/oracle"], ["social", "/admin/social"]] as const).map(([k, href]) => (
              <Link key={k} href={href} className={btnGhost}>{T.links[k][L]}</Link>
            ))}
          </div>
        </Card>
      )}

      {at != null && imgs.length > 0 && (
        <ZoomViewer items={imgs.map((f) => ({ url: urlOf(f), key: f.path }))} index={Math.min(at, imgs.length - 1)} onIndex={setAt} onClose={() => setAt(null)} />
      )}
    </div>
  );
}

/** Owner only, vault open: copies the private images between Supabase and the site server (hov-ai vaultTo*). */
function VaultStoreCard({ L }: { L: Loc }) {
  const [st, setSt] = useState<VaultStore | null>(null);
  const [busy, setBusy] = useState<"" | "srv" | "sup">("");
  const [err, setErr] = useState<string[]>([]);
  const load = () => void vaultStoreOp("vaultStore", VPW).then(setSt);
  useEffect(load, []);
  const run = async (op: "vaultToServer" | "vaultToSupabase") => {
    setBusy(op === "vaultToServer" ? "srv" : "sup");
    setErr([]);
    for (let i = 0; i < 100; i++) {
      const r = await vaultStoreOp(op, VPW);
      if (!r.ok) { setErr([r.error ?? "error"]); break; }
      if (r.errors?.length) setErr(r.errors);
      if (!r.left || !r.moved) break;
    }
    setBusy("");
    load();
  };
  return (
    <Card title={T.vsTitle[L]}>
      <p className="mb-3 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.vsLead[L]}</p>
      {st?.ok && (
        <p className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span><b className="font-display text-lg">{st.server ?? 0}</b> {T.vsOnServer[L]}</span>
          <span><b className="font-display text-lg">{st.supabase ?? 0}</b> {T.vsOnSupa[L]}</span>
          <span><b className="font-display text-lg">{st.backups ?? 0}</b> {T.vsBackups[L]}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!!busy || !st?.supabase} onClick={() => void run("vaultToServer")} className={btnPrimary}>{busy === "srv" ? "…" : T.vsToServer[L]}</button>
        <button type="button" disabled={!!busy || !st?.server} onClick={() => void run("vaultToSupabase")} className={btnGhost}>{busy === "sup" ? "…" : T.vsToSupa[L]}</button>
      </div>
      {err.length > 0 && <p className="mt-2 break-words text-xs text-red-600 dark:text-red-300">{err.join(" · ")}</p>}
    </Card>
  );
}
