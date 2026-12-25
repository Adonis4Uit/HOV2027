"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Private vault of the AI studios (see lib/ai-vault.ts).
 * VaultHost: the password dialog (mount once per page). PrivateToggle: the lock switch next to a Create button.
 * MakePrivate: moves one image of the library into the vault. VaultSection: the vault itself (owners only).
 * StudioGate: the password asked when entering AI Venus Studio (switch in the studio settings).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { usePrivAllowed } from "@/lib/ai-vault";
import { gatePassed, gateTry, useVault, VAULT_EVENT, vaultEnsure, vaultAdd, vaultDelete, vaultInfo, vaultList, vaultLock, vaultImgMode, vaultMode, vaultOwners, vaultPromptMode, vaultPass, vaultPublic, vaultUnlock, vaultUpdate, type VaultImg } from "@/lib/ai-vault";
import { Icon } from "./Icon";
import { ImageViewer } from "./ImageInfo";
import { AlbumChips, BulkBar, each, ImageGrid, useGridT, useSelection, ViewSwitch, type View } from "./ImageGrid";

const T = {
  en: {
    title: "Private vault", ask: "Vault password", lead: "Private images are kept in a protected folder: nobody else sees them, they never appear in the library, on the site or in the app.", open: "Unlock", cancel: "Cancel", wrong: "Wrong password", locked: "Too many tries: wait 10 minutes", net: "No connection",
    pImg: "Image", pPrm: "Prompt", pAll: "Private", pHelp: "«Private» hides both the image and the prompt. Or hide only the image (it goes to the vault) or only the prompt (prompt vault).", onImg: "Only the image is private: it goes to your vault, the prompt stays in the shared prompts.", onPrm: "Only the prompt is private: it goes to your prompt vault, the image stays in the shared library.", priv: "Private", privOn: "Private mode is on: what you create now goes only to your vault.", privOff: "Create as private (vault)", make: "Make private", made: "Moved to the vault", lock: "Lock the vault", empty: "The vault is empty. Switch on «Private» next to a Create button, or use «Make private» on an image of the library.",
    search: "Search the prompts", fav: "Favourites", all: "All", pub: "Make public", pubQ: "Move this image back to the shared library?", del: "Delete", delQ: "Delete this private image for ever?", dl: "Download", copyP: "Copy the prompt", count: "private images", reload: "Reload",
    sett: "Vault settings", chV: "New vault password", chG: "New password of the Studio entrance", save: "Save", saved: "Saved", short: "At least 6 characters", owners: "Who can open the vault (e-mails, one per line). You always stay in the list.",
    gate: "AI Venus Studio", gateLead: "Enter the Studio password.", enter: "Enter", onlyOwner: "Only the owner of the vault can see this section.",
  },
  it: {
    title: "Cartella privata", ask: "Password della cartella privata", lead: "Le immagini private stanno in una cartella protetta: nessun altro le vede, non compaiono in libreria, sul sito o nell'app.", open: "Sblocca", cancel: "Annulla", wrong: "Password sbagliata", locked: "Troppi tentativi: aspetta 10 minuti", net: "Nessuna connessione",
    pImg: "Immagine", pPrm: "Prompt", pAll: "Privato", pHelp: "«Privato» nasconde sia l'immagine sia il prompt. Oppure nascondi solo l'immagine (va nella cartella privata) o solo il prompt (cartella privata dei prompt).", onImg: "Solo l'immagine è privata: va nella tua cartella privata, il prompt resta tra quelli condivisi.", onPrm: "Solo il prompt è privato: va nella cartella privata dei prompt, l'immagine resta nella libreria condivisa.", priv: "Privata", privOn: "Modalità privata accesa: quello che crei adesso va solo nella tua cartella privata.", privOff: "Crea come privata (cartella protetta)", make: "Rendi privata", made: "Spostata nella cartella privata", lock: "Blocca la cartella", empty: "La cartella è vuota. Accendi «Privata» accanto a un pulsante Crea, oppure usa «Rendi privata» su un'immagine della libreria.",
    search: "Cerca nei prompt", fav: "Preferite", all: "Tutte", pub: "Rendi pubblica", pubQ: "Riportare questa immagine nella libreria condivisa?", del: "Elimina", delQ: "Eliminare per sempre questa immagine privata?", dl: "Scarica", copyP: "Copia il prompt", count: "immagini private", reload: "Ricarica",
    sett: "Impostazioni della cartella", chV: "Nuova password della cartella", chG: "Nuova password d'ingresso dello Studio", save: "Salva", saved: "Salvato", short: "Almeno 6 caratteri", owners: "Chi può aprire la cartella (e-mail, una per riga). Tu resti sempre nell'elenco.",
    gate: "AI Venus Studio", gateLead: "Inserisci la password dello Studio.", enter: "Entra", onlyOwner: "Solo il proprietario della cartella può vedere questa sezione.",
  },
  pl: {
    title: "Prywatny sejf", ask: "Hasło sejfu", lead: "Prywatne obrazy są w chronionym folderze: nikt inny ich nie widzi, nie pojawiają się w bibliotece, na stronie ani w aplikacji.", open: "Odblokuj", cancel: "Anuluj", wrong: "Złe hasło", locked: "Za dużo prób: poczekaj 10 minut", net: "Brak połączenia",
    pImg: "Obraz", pPrm: "Prompt", pAll: "Prywatne", pHelp: "«Prywatne» ukrywa obraz i prompt. Albo ukryj tylko obraz (trafia do sejfu) lub tylko prompt (sejf promptów).", onImg: "Prywatny jest tylko obraz: trafia do Twojego sejfu, prompt zostaje we wspólnych promptach.", onPrm: "Prywatny jest tylko prompt: trafia do sejfu promptów, obraz zostaje we wspólnej bibliotece.", priv: "Prywatne", privOn: "Tryb prywatny włączony: to, co teraz tworzysz, trafia tylko do Twojego sejfu.", privOff: "Twórz jako prywatne (sejf)", make: "Ustaw jako prywatne", made: "Przeniesiono do sejfu", lock: "Zablokuj sejf", empty: "Sejf jest pusty. Włącz «Prywatne» obok przycisku Utwórz albo użyj «Ustaw jako prywatne» na obrazie z biblioteki.",
    search: "Szukaj w opisach", fav: "Ulubione", all: "Wszystkie", pub: "Upublicznij", pubQ: "Przenieść ten obraz z powrotem do wspólnej biblioteki?", del: "Usuń", delQ: "Usunąć ten prywatny obraz na zawsze?", dl: "Pobierz", copyP: "Kopiuj opis", count: "prywatnych obrazów", reload: "Odśwież",
    sett: "Ustawienia sejfu", chV: "Nowe hasło sejfu", chG: "Nowe hasło wejścia do Studia", save: "Zapisz", saved: "Zapisano", short: "Co najmniej 6 znaków", owners: "Kto może otworzyć sejf (e-maile, po jednym w wierszu). Ty zawsze zostajesz na liście.",
    gate: "AI Venus Studio", gateLead: "Wpisz hasło Studia.", enter: "Wejdź", onlyOwner: "Tylko właściciel sejfu widzi tę sekcję.",
  },
};
const useT = () => { const l = useLocale(); return T[(l in T ? l : "en") as keyof typeof T]; };
const errOf = (t: (typeof T)["en"], e?: string) => (e === "locked" ? t.locked : e === "net" ? t.net : t.wrong);
const box = "w-full max-w-sm rounded-2xl border border-black/10 bg-white p-5 text-[#17151A] shadow-2xl dark:border-white/15 dark:bg-[#231a2b] dark:text-white";
const inp = "mt-3 h-11 w-full rounded-lg border border-black/15 bg-transparent px-3 text-base outline-none focus:border-[#B08D57] dark:border-white/20";
const btnGold = "h-10 rounded-full bg-[#B08D57] px-5 text-sm font-medium text-white disabled:opacity-50";
const btnLine = "h-10 rounded-full border border-black/15 px-4 text-sm dark:border-white/20";

/** Password dialog: opened by vaultEnsure() from anywhere. */
export function VaultHost() {
  const t = useT();
  const [ask, setAsk] = useState<{ resolve: (ok: boolean) => void } | null>(null);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void vaultInfo();
    const on = (e: Event) => { setPw(""); setErr(""); setAsk((e as CustomEvent<{ resolve: (ok: boolean) => void }>).detail); };
    window.addEventListener(VAULT_EVENT, on);
    return () => window.removeEventListener(VAULT_EVENT, on);
  }, []);
  if (!ask) return null;
  const close = (ok: boolean) => { ask.resolve(ok); setAsk(null); setPw(""); };
  const go = async () => {
    if (!pw || busy) return;
    setBusy(true);
    const r = await vaultUnlock(pw);
    setBusy(false);
    if (r.ok) close(true); else setErr(errOf(t, r.error));
  };
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4" onClick={() => close(false)}>
      <form className={box} onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); void go(); }}>
        <p className="flex items-center gap-2 font-display text-xl"><Icon name="lock" className="text-[#B08D57]" />{t.title}</p>
        <p className="mt-1 text-xs leading-relaxed opacity-70">{t.lead}</p>
        <input type="password" autoFocus autoComplete="off" value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} placeholder={t.ask} className={inp} />
        {err && <p className="mt-2 text-xs text-red-600 dark:text-red-300">{err}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={() => close(false)} className={btnLine}>{t.cancel}</button>
          <button type="submit" disabled={busy || !pw} className={btnGold}>{t.open}</button>
        </div>
      </form>
    </div>
  );
}

/** The lock switch «Private» (shown to the owners of the vault only). */
export function PrivateToggle({ className }: { className?: string }) {
  const t = useT();
  const v = useVault();
  const privOk = usePrivAllowed();
  useEffect(() => { void vaultInfo(); }, []);
  if (!v.owner || !privOk) return null;
  return (
    <button type="button" role="switch" aria-checked={v.on} title={v.on ? t.privOn : t.privOff} onClick={() => void vaultMode(!v.on)}
      className={`inline-flex h-10 max-w-full items-center gap-2 rounded-full border px-3 text-xs font-medium transition ${v.on ? "border-[#8a2b4b] bg-[#8a2b4b] text-white" : "border-black/15 dark:border-white/20"} ${className ?? ""}`}>
      <Icon name={v.on ? "lock" : "unlock"} size={16} />
      <span className="truncate">{t.priv}</span>
      <span className={`relative h-4 w-7 shrink-0 rounded-full ${v.on ? "bg-white/40" : "bg-black/20 dark:bg-white/25"}`}><span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${v.on ? "left-3.5" : "left-0.5"}`} /></span>
    </button>
  );
}
/** The three switches next to «Create»: «Private» (image + prompt), «Image» only, «Prompt» only.
 *  Both halves on = «Private» on; «Private» on/off switches both. One row, never wrapping, also at 360 px. */
export function PrivateSwitches({ className }: { className?: string }) {
  const t = useT();
  const v = useVault();
  const privOk = usePrivAllowed();
  useEffect(() => { void vaultInfo(); }, []);
  if (!v.owner || !privOk) return null;
  const img = !!v.img, prm = !!v.prm, all = img && prm;
  const pill = (on: boolean, icon: "lock" | "unlock" | "image" | "edit", label: string, title: string, click: () => void) => (
    <button type="button" role="switch" aria-checked={on} title={title} onClick={click}
      className={`flex h-10 min-w-0 items-center justify-between gap-1 rounded-full border px-2 text-[11px] min-[420px]:px-2.5 font-medium transition ${on ? "border-[#8a2b4b] bg-[#8a2b4b] text-white" : "border-black/15 dark:border-white/20"}`}>
      <span className="flex min-w-0 items-center gap-1"><Icon name={icon} size={14} className="hidden shrink-0 min-[420px]:block" /><span className="truncate">{label}</span></span>
      <span className={`relative h-3.5 w-6 shrink-0 rounded-full ${on ? "bg-white/40" : "bg-black/20 dark:bg-white/25"}`}><span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white transition-all ${on ? "left-3" : "left-0.5"}`} /></span>
    </button>
  );
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <p className="text-[11px] leading-snug opacity-65">{t.pHelp}</p>
      <div className="grid grid-cols-3 gap-1.5 sm:max-w-md">
        {pill(all, all ? "lock" : "unlock", t.pAll, all ? t.privOn : t.privOff, () => void vaultMode(!all))}
        {pill(img, "image", t.pImg, t.onImg, () => void vaultImgMode(!img))}
        {pill(prm, "edit", t.pPrm, t.onPrm, () => vaultPromptMode(!prm))}
      </div>
    </div>
  );
}

/** One line that says what is private right now. */
export function PrivateNote() {
  const t = useT();
  const v = useVault();
  const msg = !v.owner ? "" : v.img && v.prm ? t.privOn : v.img ? t.onImg : v.prm ? t.onPrm : "";
  return msg ? <p className="flex items-start gap-1.5 rounded-lg bg-[#8a2b4b]/10 p-2 text-[11px] leading-snug text-[#8a2b4b] dark:text-[#f0b6c8]"><Icon name="lock" size={14} className="mt-px shrink-0" />{msg}</p> : null;
}

/** Button «Make private» for a public image (owners only). `onDone` removes it from the list it was in. */
export function MakePrivate({ id, onDone, className, label = true }: { id: string | null | undefined; onDone?: () => void; className?: string; label?: boolean }) {
  const t = useT();
  const v = useVault();
  const [busy, setBusy] = useState(false);
  if (!v.owner || !id) return null;
  return (
    <button type="button" disabled={busy} title={t.make} onClick={async (e) => { e.stopPropagation(); setBusy(true); const r = await vaultAdd(id); setBusy(false); if (r.ok) onDone?.(); }}
      className={className ?? "inline-flex h-8 items-center gap-1 rounded-full border border-black/10 px-2.5 text-xs disabled:opacity-50 dark:border-white/15"}>
      <Icon name="lock" size={14} />{label && <span>{busy ? "…" : t.make}</span>}
    </button>
  );
}

/** The vault: locked screen, then the private images with views, categories, multi-select and the settings. */
export function VaultSection() {
  const t = useT();
  const gt = useGridT();
  const v = useVault();
  const [list, setList] = useState<VaultImg[] | null>(null);
  const [q, setQ] = useState("");
  const [fav, setFav] = useState(false);
  const [kind, setKind] = useState("");
  const [album, setAlbum] = useState("");
  const [albums, setAlbums] = useState<string[]>([]);
  const [view, setViewS] = useState<View>(() => { try { return (localStorage.getItem("hov-vault-view") as View) || "grid"; } catch { return "grid"; } });
  const setView = (x: View) => { setViewS(x); try { localStorage.setItem("hov-vault-view", x); } catch { /* private mode */ } };
  const [at, setAt] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const s = useSelection();
  const load = useCallback(async () => {
    const r = await vaultList({ q: q.trim() || undefined, fav: fav || undefined, kind: kind || undefined, album: album || undefined });
    if (r.ok && "images" in r) {
      const l = r.images ?? [];
      setList(l);
      if (!album) setAlbums((a) => [...new Set([...a, ...(l.map((x) => x.album).filter(Boolean) as string[])])].sort());
    }
  }, [q, fav, kind, album]);
  useEffect(() => { void vaultInfo(); }, []);
  useEffect(() => { if (v.unlocked) void load(); else setList(null); }, [v.unlocked, load]);
  if (v.owner === false) return <p className="rounded-xl border border-black/10 p-4 text-sm opacity-70 dark:border-white/15">{t.onlyOwner}</p>;
  if (!v.unlocked) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-black/10 bg-white p-6 text-center dark:border-white/10 dark:bg-white/[0.04]">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#8a2b4b]/10 text-[#8a2b4b] dark:text-[#f0b6c8]"><Icon name="lock" size={26} /></span>
        <p className="mt-3 font-display text-2xl">{t.title}</p>
        <p className="mt-1 text-xs leading-relaxed opacity-70">{t.lead}</p>
        <button type="button" onClick={() => void vaultEnsure()} className={`${btnGold} mt-4`}>{t.open}</button>
      </div>
    );
  }
  const chosen = (list ?? []).filter((x) => s.sel.has(x.id));
  const bulk = async (fn: (x: VaultImg) => Promise<unknown>, after: (xs: VaultImg[]) => void) => { setBusy(true); await each(chosen, fn); after(chosen); setBusy(false); s.none(); };
  const gone = (xs: VaultImg[]) => { const k = new Set(xs.map((x) => x.id)); setList((l) => (l ?? []).filter((x) => !k.has(x.id))); };
  const mark = (xs: VaultImg[], p: Partial<VaultImg>) => { const k = new Set(xs.map((x) => x.id)); setList((l) => (l ?? []).map((x) => (k.has(x.id) ? { ...x, ...p } : x))); };
  const chip = (on: boolean) => `inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs whitespace-nowrap ${on ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15"}`;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-48"><Icon name="search" size={16} className="absolute top-1/2 left-3 -translate-y-1/2 opacity-50" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-10 w-full rounded-full border border-black/10 bg-transparent pr-3 pl-9 text-sm dark:border-white/15" /></label>
        <ViewSwitch view={view} setView={setView} />
        <button type="button" onClick={() => s.setOn(!s.on)} className={chip(s.on)}><Icon name="checkSquare" size={14} />{s.on ? gt.done : gt.select}</button>
        <button type="button" onClick={() => void load()} className={chip(false)}><Icon name="refresh" size={14} />{t.reload}</button>
        <button type="button" onClick={vaultLock} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#8a2b4b]/40 px-3 text-xs text-[#8a2b4b] dark:text-[#f0b6c8]"><Icon name="lock" size={14} />{t.lock}</button>
      </div>
      <div className="hov-tabs -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" data-lenis-prevent>
        <button type="button" onClick={() => { setKind(""); setFav(false); }} className={chip(!kind && !fav)}>{t.all}</button>
        <button type="button" onClick={() => setFav(!fav)} className={chip(fav)}><Icon name="heart" size={13} />{t.fav}</button>
        {(["gen", "edit", "upload"] as const).map((k) => <button key={k} type="button" onClick={() => setKind(kind === k ? "" : k)} className={chip(kind === k)}>{gt.kinds[k]}</button>)}
      </div>
      <AlbumChips albums={albums} value={album} set={setAlbum} />
      <p className="text-xs opacity-60">{list ? `${list.length} ${t.count}` : "…"}</p>
      {s.on && list && (
        <BulkBar
          count={chosen.length} total={list.length} albums={albums} busy={busy}
          onAll={() => s.all(list.map((x) => x.id))} onNone={s.none}
          onAlbum={(a) => void bulk((x) => vaultUpdate(x.id, { album: a }), (xs) => { mark(xs, { album: a }); if (a) setAlbums((o) => [...new Set([...o, a])].sort()); })}
          onFav={(f) => void bulk((x) => vaultUpdate(x.id, { favorite: f }), (xs) => mark(xs, { favorite: f }))}
          onPublic={() => void bulk(async (x) => { const r = await vaultPublic(x.id); if (!r.ok) throw new Error(r.error); }, gone)}
          onDelete={() => void bulk((x) => vaultDelete(x.id), gone)}
        />
      )}
      {list && !list.length && <p className="rounded-xl border border-dashed border-black/15 p-6 text-center text-sm opacity-70 dark:border-white/15">{t.empty}</p>}
      {list && <ImageGrid list={list} view={view} selecting={s.on} sel={s.sel} toggle={s.toggle} open={setAt} />}
      {list && (
        <ImageViewer<VaultImg>
          list={list} at={at} setAt={setAt}
          onPatch={(img, p) => setList((l) => (l ?? []).map((x) => (x.id === img.id ? { ...x, ...(p as Partial<VaultImg>) } : x)))}
          onRemoved={(img) => setList((l) => (l ?? []).filter((x) => x.id !== img.id))}
        />
      )}
      {v.primary && <VaultSettings onMsg={setMsg} />}
      {msg && <p className="text-xs text-emerald-600 dark:text-emerald-300">{msg}</p>}
    </div>
  );
}

function VaultSettings({ onMsg }: { onMsg: (m: string) => void }) {
  const t = useT();
  const [a, setA] = useState("");
  const [g, setG] = useState("");
  const [own, setOwn] = useState<string | null>(null);
  const loaded = useRef(false);
  const open = async () => { if (loaded.current) return; loaded.current = true; const r = await vaultOwners(); if (r.ok && "owners" in r) setOwn((r.owners ?? []).join("\n")); };
  const pass = async (which: "vault" | "gate", val: string, clear: () => void) => {
    if (val.length < 6) { onMsg(t.short); return; }
    const r = await vaultPass(which, val);
    onMsg(r.ok ? t.saved : t.short);
    if (r.ok) clear();
  };
  const row = "flex flex-wrap items-end gap-2";
  const field = "h-10 min-w-0 flex-1 rounded-lg border border-black/15 bg-transparent px-3 text-sm dark:border-white/20";
  return (
    <details className="rounded-xl border border-black/10 p-3 text-sm dark:border-white/10" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) void open(); }}>
      <summary className="flex cursor-pointer items-center gap-2"><Icon name="settings" size={16} />{t.sett}</summary>
      <div className="mt-3 space-y-3">
        <label className="block text-xs">{t.chV}<span className={row}><input type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} className={field} /><button type="button" onClick={() => void pass("vault", a, () => setA(""))} className={btnLine}>{t.save}</button></span></label>
        <label className="block text-xs">{t.chG}<span className={row}><input type="password" autoComplete="new-password" value={g} onChange={(e) => setG(e.target.value)} className={field} /><button type="button" onClick={() => void pass("gate", g, () => setG(""))} className={btnLine}>{t.save}</button></span></label>
        {own !== null && <label className="block text-xs">{t.owners}<textarea value={own} onChange={(e) => setOwn(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-black/15 bg-transparent p-2 text-sm dark:border-white/20" /><button type="button" onClick={async () => { const r = await vaultOwners(own.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean)); if (r.ok && "owners" in r) { setOwn((r.owners ?? []).join("\n")); onMsg(t.saved); } }} className={`${btnLine} mt-2`}>{t.save}</button></label>}
      </div>
    </details>
  );
}

/** Entrance of AI Venus Studio: asks the Studio password once per browser session when `on`. */
export function StudioGate({ on, children }: { on: boolean; children: React.ReactNode }) {
  const t = useT();
  const [ok, setOk] = useState(!on);
  const [ready, setReady] = useState(!on);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (on) { setOk(gatePassed()); setReady(true); } }, [on]);
  if (ok) return <>{children}</>;
  if (!ready) return <div className="min-h-dvh bg-[#F6F1E9]" />;
  const go = async () => { if (!pw || busy) return; setBusy(true); const r = await gateTry(pw); setBusy(false); if (r.ok) setOk(true); else setErr(errOf(t, r.error)); };
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F6F1E9] p-4 text-[#17151A]">
      <form className={box} onSubmit={(e) => { e.preventDefault(); void go(); }}>
        <p className="text-[10px] tracking-[0.22em] text-[#B08D57] uppercase">House of Venus</p>
        <p className="mt-1 flex items-center gap-2 font-display text-2xl"><Icon name="shield" className="text-[#B08D57]" />{t.gate}</p>
        <p className="mt-1 text-xs opacity-70">{t.gateLead}</p>
        <input type="password" autoFocus autoComplete="off" value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} className={inp} />
        {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
        <div className="mt-4 flex justify-end"><button type="submit" disabled={busy || !pw} className={btnGold}>{t.enter}</button></div>
      </form>
    </div>
  );
}
