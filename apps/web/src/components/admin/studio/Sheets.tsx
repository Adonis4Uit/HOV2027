"use client";
// E17: the brain as a file. Take the texts out in the format you like, correct them at home, bring them back and see every change before it is saved. Copies to go back to, and a shelf for your own documents.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Change } from "@/lib/brain-files";
import type { LibGroup } from "@/lib/library";
import { downloadPdf } from "@/lib/pdf/download";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Lang } from "@/lib/tarot";
import { useToast } from "../Toaster";
import { btnDanger, btnGhost, btnPrimary, Card } from "../ui";
import { field, l, LANG_NAME, LANGS, pill, soft, studio, useL } from "./kit";

const T = {
  out: l("Pobierz teksty", "Take the texts out", "Scarica i testi"), outLead: l("Excel i CSV to tabela, Word, Markdown i TXT to dokument, JSON dla programów. Wszystkie można poprawić i wgrać z powrotem. PDF jest do czytania.", "Excel and CSV are a table, Word, Markdown and TXT a document, JSON is for programs. All of them can be corrected and brought back. PDF is for reading.", "Excel e CSV sono una tabella, Word, Markdown e TXT un documento, JSON è per i programmi. Tutti si possono correggere e riportare qui. Il PDF è da leggere."),
  what: l("Które teksty", "Which texts", "Quali testi"), all: l("Wszystkie", "All", "Tutti"), only: l("Tylko zmienione", "Only the changed ones", "Solo quelli modificati"), langs: l("Języki", "Languages", "Lingue"), get: l("Pobierz", "Download", "Scarica"), making: l("Przygotowuję…", "Preparing…", "Preparo…"), pdfOne: l("PDF robi się z jednej grupy naraz.", "A PDF is made of one group at a time.", "Il PDF si fa di un gruppo alla volta."), none: l("Nie ma takich tekstów.", "There are no such texts.", "Non ci sono testi così."),
  in: l("Wgraj poprawiony plik", "Bring back the corrected file", "Riporta il file corretto"), inLead: l("Nic nie zapisuje się od razu: najpierw zobaczysz, co się zmienia.", "Nothing is saved at once: first you see what changes.", "Non si salva niente subito: prima vedi che cosa cambia."), pick: l("Wybierz plik", "Choose a file", "Scegli un file"), reading: l("Czytam plik…", "Reading the file…", "Leggo il file…"),
  zero: l("Plik jest taki sam jak teksty na stronie.", "The file is the same as the texts on the site.", "Il file è uguale ai testi del sito."), ch: l("Zmiany", "Changes", "Modifiche"), before: l("Teraz", "Now", "Adesso"), after: l("Po zapisaniu", "After saving", "Dopo il salvataggio"), sel: l("Zaznacz wszystkie", "Select all", "Seleziona tutte"), unsel: l("Odznacz wszystkie", "Select none", "Deseleziona tutte"), save: l("Zapisz zaznaczone", "Save the selected ones", "Salva quelle selezionate"), done: l("Zapisane. Kopia sprzed zmiany czeka niżej.", "Saved. The copy from before is waiting below.", "Salvato. La copia di prima è qui sotto."), cancel: l("Anuluj", "Cancel", "Annulla"),
  gap: l("Zniknęło pole w nawiasach {…}: bez niego czytanie byłoby niepełne.", "A gap in curly brackets {…} has gone: without it the reading would be incomplete.", "È sparito uno spazio tra graffe {…}: senza, la lettura resterebbe incompleta."), long: l("Bardzo długi tekst.", "A very long text.", "Testo molto lungo."), unk: l("Nieznane znaczniki, pominięte:", "Unknown marks, skipped:", "Segni sconosciuti, saltati:"), more: l("Pokaż więcej", "Show more", "Mostra altre"),
  bk: l("Kopie bezpieczeństwa", "Safety copies", "Copie di sicurezza"), bkLead: l("Jedna powstaje sama przed każdym wgraniem i każdym powrotem. Zostaje ostatnich 60.", "One is made by itself before every import and every return. The last 60 stay.", "Una si crea da sola prima di ogni file riportato e di ogni ripristino. Restano le ultime 60."), bkNow: l("Zrób kopię teraz", "Make a copy now", "Fai una copia adesso"), bkNone: l("Nie ma jeszcze kopii.", "No copies yet.", "Non ci sono ancora copie."), back: l("Przywróć", "Go back to it", "Ripristina"), sure: l("Na pewno?", "Are you sure?", "Sei sicuro?"), backOk: l("Przywrócone", "Back as it was", "Ripristinato"), nothing: l("Teksty są już takie same.", "The texts are the same already.", "I testi sono già uguali."), del: l("Usuń", "Delete", "Elimina"), sheets: l("poprawionych kart", "corrected sheets", "schede corrette"),
  hand: l("zrobiona ręcznie", "made by hand", "fatta a mano"), file: l("przed wgraniem pliku", "before a file", "prima di un file"), restore: l("przed przywróceniem", "before a return", "prima di un ripristino"), five: l("przed propozycjami AI", "before the AI proposals", "prima delle proposte dell'IA"),
  doc: l("Twoje dokumenty", "Your documents", "I tuoi documenti"), docLead: l("Notatki, książki, wykłady o tarocie, liczbach i niebie: PDF, Word, TXT, Markdown, Excel, zdjęcia. Widzą je tylko administratorzy. Do 20 MB.", "Notes, books, lessons about tarot, numbers and the sky: PDF, Word, TXT, Markdown, Excel, pictures. Only administrators see them. Up to 20 MB.", "Appunti, libri, lezioni su tarocchi, numeri e cielo: PDF, Word, TXT, Markdown, Excel, immagini. Li vedono solo gli amministratori. Fino a 20 MB."), add: l("Dodaj dokument", "Add a document", "Aggiungi un documento"), view: l("Otwórz tutaj", "Open here", "Apri qui"), shut: l("Zamknij", "Close", "Chiudi"), docNone: l("Nie ma jeszcze dokumentów.", "No documents yet.", "Non ci sono ancora documenti."), big: l("Plik jest większy niż 20 MB.", "The file is larger than 20 MB.", "Il file è più grande di 20 MB."), noView: l("Tego pliku nie da się pokazać tutaj: pobierz go.", "This file cannot be shown here: download it.", "Questo file non si può mostrare qui: scaricalo."),
} as const;
const KINDS = ["xlsx", "csv", "docx", "md", "txt", "json", "pdf"] as const, KN: Record<(typeof KINDS)[number], string> = { xlsx: "Excel", csv: "CSV", docx: "Word", md: "Markdown", txt: "TXT", json: "JSON", pdf: "PDF" };
const give = (b: Blob, name: string) => { const u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60_000); };
const kb = (n: number) => (n > 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function Sheets({ groups }: { groups: Record<LibGroup, string> }) {
  const L = useL(), t = (k: keyof typeof T) => T[k][L], toast = useToast(), router = useRouter(), [kind, setKind] = useState<(typeof KINDS)[number]>("xlsx"), [pick, setPick] = useState<LibGroup[]>([]), [only, setOnly] = useState(false), [langs, setLangs] = useState<Lang[]>(LANGS), [busy, setBusy] = useState("");
  const [plan, setPlan] = useState<{ name: string; changes: Change[]; unknown: string[] } | null>(null), [off, setOff] = useState<Set<number>>(new Set()), [n, setN] = useState(20), file = useRef<HTMLInputElement>(null), [tick, setTick] = useState(0);
  const err = (e: string) => toast(`✗ ${e}`, "error");
  const take = async () => {
    if (kind === "pdf" && pick.length !== 1) return toast(t("pdfOne"), "error");
    setBusy("out");
    const q = new URLSearchParams({ f: kind === "pdf" ? "md" : kind, g: pick.join(), l: langs.join(), only: only ? "1" : "", ui: L, names: JSON.stringify(groups) }), r = await fetch(`/api/admin/workshop?${q}`).catch(() => null);
    if (!r?.ok) { setBusy(""); return err(String(r?.status ?? "net")); }
    if (r.headers.get("X-Texts") === "0") { setBusy(""); return toast(t("none"), "error"); }
    const name = /filename="([^"]+)"/.exec(r.headers.get("Content-Disposition") ?? "")?.[1] ?? `texts.${kind}`;
    if (kind === "pdf") await downloadPdf({ title: groups[pick[0]!], body: (await r.text()).replace(/^> .*\n+/, "").replace(/^# .*\n+/m, "").replace(/ \[[a-z]+\.[^\]]+\]$/gm, "").replace(/^(PL|EN|IT): /gm, "\n**$1** "), lang: L, file: name.replace(/\.md$/, ".pdf") });
    else give(await r.blob(), name);
    setBusy("");
  };
  const bring = async (f: File) => {
    setBusy("in"); setPlan(null); setOff(new Set()); setN(20);
    const d = new FormData(); d.set("file", f); d.set("ui", L); const r = await studio<{ changes: Change[]; unknown: string[] }>(d); setBusy("");
    if (r.ok) { setPlan({ name: f.name, changes: r.changes, unknown: r.unknown }); setOff(new Set(r.changes.flatMap((c, i) => (c.bad === "gap" ? [i] : [])))); } else err(r.error);
  };
  const store = async () => { const list = plan!.changes.filter((_, i) => !off.has(i)); setBusy("in"); const r = await studio<{ sheets: number }>({ op: "apply", ui: L, changes: list, why: "file" }); setBusy(""); if (!r.ok) return err(r.error); toast(t("done"), "ok"); setPlan(null); setTick((x) => x + 1); router.refresh(); };
  const on = plan ? plan.changes.length - off.size : 0;
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-display text-[1.7rem] leading-tight">{t("out")}</h2><p className={cn(soft, "mt-2 max-w-3xl")}>{t("outLead")}</p>
        <div className="mt-5 flex flex-wrap gap-2">{KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pill(kind === k)}>{KN[k]}</button>)}</div>
        <p className={cn(field, "mt-6")}>{t("what")}</p><div className="flex flex-wrap gap-2"><button type="button" aria-pressed={!pick.length} onClick={() => setPick([])} className={pill(!pick.length)}>{t("all")}</button>{(Object.keys(groups) as LibGroup[]).map((g) => <button key={g} type="button" aria-pressed={pick.includes(g)} onClick={() => setPick((v) => (v.includes(g) ? v.filter((x) => x !== g) : [...v, g]))} className={pill(pick.includes(g))}>{groups[g]}</button>)}</div>
        <p className={cn(field, "mt-6")}>{t("langs")}</p><div className="flex flex-wrap gap-2">{LANGS.map((g) => <button key={g} type="button" aria-pressed={langs.includes(g)} onClick={() => setLangs((v) => { const x = v.includes(g) ? v.filter((y) => y !== g) : LANGS.filter((y) => y === g || v.includes(y)); return x.length ? x : v; })} className={pill(langs.includes(g))}>{LANG_NAME[g][L]}</button>)}<button type="button" role="switch" aria-checked={only} onClick={() => setOnly((v) => !v)} className={cn(pill(only), "sm:ml-3")}>{t("only")}</button></div>
        <button type="button" disabled={!!busy} onClick={() => void take()} className={cn(btnPrimary, "mt-6 w-full sm:w-auto")}>{busy === "out" ? t("making") : `${t("get")} ${KN[kind]}`}</button>
      </Card>

      <Card>
        <h2 className="font-display text-[1.7rem] leading-tight">{t("in")}</h2><p className={cn(soft, "mt-2 max-w-3xl")}>{t("inLead")}</p>
        <input ref={file} type="file" hidden accept=".xlsx,.csv,.docx,.md,.markdown,.txt,.json" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void bring(f); }} />
        <button type="button" disabled={!!busy} onClick={() => file.current?.click()} className={cn(btnPrimary, "mt-5 w-full sm:w-auto")}>{t(busy === "in" ? "reading" : "pick")}</button>
        {plan && (
          <div className="mt-6" role="status">
            {!plan.changes.length ? <p className="text-[16px]">{t("zero")}</p> : <>
              <div className="flex flex-wrap items-center gap-3"><p className="text-[17px] font-medium">{t("ch")}: {plan.changes.length}</p><button type="button" onClick={() => setOff(off.size ? new Set() : new Set(plan.changes.keys()))} className={btnGhost}>{t(off.size ? "sel" : "unsel")}</button></div>
              <ul className="mt-3 divide-y divide-black/[0.07] dark:divide-white/10">{plan.changes.slice(0, n).map((c, i) => (
                <li key={`${c.key}|${c.lang}`} className="py-4"><label className="flex cursor-pointer gap-3"><input type="checkbox" checked={!off.has(i)} onChange={() => setOff((s) => { const x = new Set(s); if (x.has(i)) x.delete(i); else x.add(i); return x; })} className="mt-1 h-5 w-5 shrink-0 accent-[#B08D57]" />
                  <span className="min-w-0 flex-1"><span className="block text-[15px] text-black/60 dark:text-white/60">{c.sheet} · {c.label} · {LANG_NAME[c.lang][L]}</span>
                    <span className="mt-2 grid gap-3 md:grid-cols-2"><span lang={c.lang} className="block text-[16px] leading-relaxed text-black/60 dark:text-white/60"><span className="block text-[14px]">{t("before")}</span>{c.from}</span><span lang={c.lang} className="block text-[16px] leading-relaxed whitespace-pre-line"><span className="block text-[14px] text-[#8A6A33] dark:text-[#C6A15B]">{t("after")}</span>{c.to}</span></span>
                    {c.bad && <span className="mt-2 block text-[15px] text-red-700 dark:text-red-300">{t(c.bad)}</span>}</span></label></li>
              ))}</ul>
              {plan.changes.length > n && <button type="button" onClick={() => setN((x) => x + 40)} className={btnGhost}>{t("more")} ({plan.changes.length - n})</button>}
              <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={!on || !!busy} onClick={() => void store()} className={btnPrimary}>{t("save")} ({on})</button><button type="button" onClick={() => setPlan(null)} className={btnGhost}>{t("cancel")}</button></div>
            </>}
            {plan.unknown.length > 0 && <p className="mt-4 text-[15px] break-words text-black/60 dark:text-white/60">{t("unk")} {plan.unknown.slice(0, 8).join(", ")}{plan.unknown.length > 8 ? "…" : ""}</p>}
          </div>
        )}
      </Card>
      <Copies key={tick} />
      <Shelf />
    </div>
  );
}

function Copies() {
  const L = useL(), t = (k: keyof typeof T) => T[k][L], toast = useToast(), router = useRouter(), [list, setList] = useState<{ name: string; size: number }[] | null>(null), [busy, setBusy] = useState(false), [sure, setSure] = useState("");
  const look = useCallback(async () => { const r = await studio<{ list: { name: string; size: number }[] }>({ op: "backups" }); setList(r.ok ? r.list : []); }, []);
  useEffect(() => { void look(); }, [look]);
  const act = async (op: "backup" | "restore" | "drop", name?: string) => { setBusy(true); const r = await studio({ op, name, ui: L }); setBusy(false); setSure(""); if (r.ok) { toast(op === "restore" ? t("backOk") : "✓", "ok"); if (op === "restore") router.refresh(); } else toast(r.error === "nothing" ? t("nothing") : `✗ ${r.error}`, r.error === "nothing" ? "ok" : "error"); void look(); };
  return (
    <Card>
      <h2 className="font-display text-[1.7rem] leading-tight">{t("bk")}</h2><p className={cn(soft, "mt-2 max-w-3xl")}>{t("bkLead")}</p>
      <button type="button" disabled={busy} onClick={() => void act("backup")} className={cn(btnGhost, "mt-4")}>{t("bkNow")}</button>
      {list && (!list.length ? <p className="mt-4 text-[16px]">{t("bkNone")}</p> : <ul className="mt-4 max-h-[28rem] divide-y divide-black/[0.07] overflow-y-auto dark:divide-white/10">{list.map((f) => { const m = /^(\d{4}-\d\d-\d\d)-(\d\d)-(\d\d)-(\d\d)_([a-z]+)_(\d+)/.exec(f.name), d = m ? new Date(`${m[1]}T${m[2]}:${m[3]}:${m[4]}Z`) : null, why = m?.[5]; return (
        <li key={f.name} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"><div className="min-w-0 flex-1 basis-56"><p className="text-[16px]">{d ? d.toLocaleString(L, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : f.name}</p><p className="text-[15px] text-black/60 dark:text-white/60">{m?.[6]} {t("sheets")} · {why && why in T ? t(why as "hand") : why} · {kb(f.size)}</p></div>
          <span className="flex flex-wrap gap-2"><a href={`/api/admin/workshop?backup=${f.name}`} className={btnGhost}>{t("get")}</a><button type="button" disabled={busy} onClick={() => (sure === `r${f.name}` ? void act("restore", f.name) : setSure(`r${f.name}`))} className={btnGhost}>{t(sure === `r${f.name}` ? "sure" : "back")}</button><button type="button" disabled={busy} onClick={() => (sure === `d${f.name}` ? void act("drop", f.name) : setSure(`d${f.name}`))} className={btnDanger}>{t(sure === `d${f.name}` ? "sure" : "del")}</button></span></li>
      ); })}</ul>)}
    </Card>
  );
}

type DocFile = { name: string; size: number; at: string };
const DOCS = "brain/docs", nameOf = (f: string) => { try { return decodeURIComponent(escape(atob(f.split("@")[1]!.split(".")[0]!.replace(/-/g, "+").replace(/_/g, "/")))); } catch { return f; } };
const code = (n: string) => btoa(unescape(encodeURIComponent(n))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function Shelf() {
  const L = useL(), t = (k: keyof typeof T) => T[k][L], toast = useToast(), [list, setList] = useState<DocFile[] | null>(null), [busy, setBusy] = useState(false), [sure, setSure] = useState(""), [open, setOpen] = useState<{ name: string; url?: string; kind: "pdf" | "img" | "text" | "no"; text?: string } | null>(null), pick = useRef<HTMLInputElement>(null);
  const box = () => supabaseBrowser().storage.from("house-docs"), look = useCallback(async () => { const { data } = await supabaseBrowser().storage.from("house-docs").list(DOCS, { limit: 500, sortBy: { column: "created_at", order: "desc" } }); setList((data ?? []).filter((f) => f.name.includes("@")).map((f) => ({ name: f.name, size: Number((f.metadata as { size?: number } | null)?.size ?? 0), at: f.created_at ?? "" }))); }, []);
  useEffect(() => { void look(); }, [look]);
  const add = async (files: File[]) => { setBusy(true); for (const f of files.slice(0, 20)) { if (f.size > 20_971_520) { toast(`${f.name}: ${t("big")}`, "error"); continue; } const ext = (f.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin", { error } = await box().upload(`${DOCS}/${Date.now().toString(36)}@${code(f.name.slice(0, 90))}.${ext}`, f, { contentType: f.type || undefined }); if (error) toast(`✗ ${f.name}: ${error.message}`, "error"); } setBusy(false); void look(); };
  const view = async (f: DocFile, get = false) => {
    const { data } = await box().download(`${DOCS}/${f.name}`), n = nameOf(f.name), ext = f.name.split(".").pop() ?? ""; if (!data) return toast("✗", "error");
    if (get) return give(data, n);
    if (open?.url) URL.revokeObjectURL(open.url);
    if (ext === "pdf") return setOpen({ name: f.name, kind: "pdf", url: URL.createObjectURL(new Blob([data], { type: "application/pdf" })) });
    if (/^(jpe?g|png|webp|gif|avif)$/.test(ext)) return setOpen({ name: f.name, kind: "img", url: URL.createObjectURL(data) });
    if (/^(txt|md|csv|json|html?|markd)$/.test(ext)) return setOpen({ name: f.name, kind: "text", text: (await data.text()).slice(0, 400_000) });
    if (ext === "docx") { const d = new FormData(); d.set("op", "text"); d.set("file", new File([data], "x.docx")); const r = await studio<{ text: string }>(d); if (r.ok) return setOpen({ name: f.name, kind: "text", text: r.text }); }
    setOpen({ name: f.name, kind: "no" });
  };
  const del = async (f: DocFile) => { if (sure !== f.name) return setSure(f.name); setSure(""); await box().remove([`${DOCS}/${f.name}`]); void look(); };
  return (
    <Card>
      <h2 className="font-display text-[1.7rem] leading-tight">{t("doc")}</h2><p className={cn(soft, "mt-2 max-w-3xl")}>{t("docLead")}</p>
      <input ref={pick} type="file" multiple hidden accept=".pdf,.docx,.doc,.txt,.md,.csv,.xlsx,.json,.html,.odt,.epub,image/*" onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) void add(f); }} />
      <button type="button" disabled={busy} onClick={() => pick.current?.click()} className={cn(btnGhost, "mt-4")}>{t(busy ? "making" : "add")}</button>
      {list && (!list.length ? <p className="mt-4 text-[16px]">{t("docNone")}</p> : <ul className="mt-4 divide-y divide-black/[0.07] dark:divide-white/10">{list.map((f) => (
        <li key={f.name} className="py-3"><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><div className="min-w-0 flex-1 basis-56"><p className="text-[16px] break-words">{nameOf(f.name)}</p><p className="text-[15px] text-black/60 dark:text-white/60">{f.at && new Date(f.at).toLocaleDateString(L, { day: "numeric", month: "long", year: "numeric" })} · {kb(f.size)}</p></div>
          <span className="flex flex-wrap gap-2"><button type="button" aria-expanded={open?.name === f.name} onClick={() => (open?.name === f.name ? setOpen(null) : void view(f))} className={btnGhost}>{t(open?.name === f.name ? "shut" : "view")}</button><button type="button" onClick={() => void view(f, true)} className={btnGhost}>{t("get")}</button><button type="button" onClick={() => void del(f)} className={btnDanger}>{t(sure === f.name ? "sure" : "del")}</button></span></div>
          {open?.name === f.name && <div className="mt-4">{open.kind === "pdf" ? <iframe src={open.url} title={nameOf(f.name)} className="h-[75vh] w-full rounded-lg border border-black/10 dark:border-white/15" /> : open.kind === "img" ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={open.url} alt={nameOf(f.name)} className="max-h-[80vh] rounded-lg" /> : open.kind === "text" ? <pre className="max-h-[70vh] overflow-y-auto rounded-lg bg-black/[0.04] p-5 font-sans text-[16px] leading-relaxed whitespace-pre-wrap dark:bg-white/[0.06]">{open.text}</pre> : <p className="text-[16px]">{t("noView")}</p>}</div>}
        </li>
      ))}</ul>)}
    </Card>
  );
}
