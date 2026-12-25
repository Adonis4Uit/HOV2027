"use client";
import { NumInput } from "@/components/ui/NumInput";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { ZinePageView } from "@/components/zine/ZineReader";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { blankPage, newId, normalizeZine, slugify, ZINE_KINDS, type L3, type ZineIssue, type ZineKind, type ZinePage, type ZineSettings } from "@/lib/zine";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";
import { SourceBadge } from "./SourceBadge";

type Lang = "pl" | "en" | "it";
const W = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  on: W("Zin włączony", "Zine switched on", "Zine accesa"), onHelp: W("Wyłączony: strony /zine nie istnieją.", "Off: the /zine pages do not exist.", "Spenta: le pagine /zine non esistono."),
  promo: W("Pasek z najnowszym numerem (strona główna i Journal)", "Band to the latest issue (home and Journal)", "Banda con l'ultimo numero (home e Journal)"),
  issues: W("Numery", "Issues", "Numeri"), newIssue: W("Nowy numer", "New issue", "Nuovo numero"), dup: W("Duplikuj", "Duplicate", "Duplica"), del: W("Usuń", "Delete", "Elimina"), sure: W("Kliknij ponownie, aby usunąć", "Click again to delete", "Clicca di nuovo per eliminare"),
  edit: W("Edytuj", "Edit", "Modifica"), published: W("Opublikowany", "Published", "Pubblicato"), draft: W("Szkic", "Draft", "Bozza"), save: W("Zapisz zin", "Save the zine", "Salva la zine"), saved: W("Zapisano", "Saved", "Salvato"),
  lang: W("Język edycji", "Editing language", "Lingua di modifica"), no: W("Numer", "Number", "Numero"), date: W("Data", "Date", "Data"), slug: W("Adres", "Address", "Indirizzo"), accent: W("Kolor numeru", "Issue colour", "Colore del numero"),
  cover: W("Okładka (archiwum i udostępnianie)", "Cover (archive and sharing)", "Copertina (archivio e condivisione)"), title: W("Tytuł", "Title", "Titolo"), subtitle: W("Podtytuł", "Subtitle", "Sottotitolo"),
  pages: W("Strony", "Pages", "Pagine"), addPage: W("Dodaj stronę", "Add a page", "Aggiungi pagina"), up: W("W górę", "Up", "Su"), down: W("W dół", "Down", "Giù"), shown: W("Widoczna", "Shown", "Visibile"), hidden: W("Ukryta", "Hidden", "Nascosta"),
  kind: W("Rodzaj", "Kind", "Tipo"), tone: W("Papier", "Paper", "Carta"), image: W("Zdjęcie", "Picture", "Immagine"), pTitle: W("Tytuł / cytat", "Title / quote", "Titolo / citazione"), text: W("Tekst (pusta linia = nowy akapit)", "Text (empty line = new paragraph)", "Testo (riga vuota = nuovo paragrafo)"),
  note: W("Nadtytuł, podpis, autor", "Kicker, caption, author", "Occhiello, didascalia, autore"), items: W("Lista (jedna pozycja w linii: „Tytuł — tekst”)", "List (one per line: “Title — text”)", "Elenco (uno per riga: «Titolo — testo»)"),
  link: W("Link (np. /shop lub /venus/leo)", "Link (e.g. /shop or /venus/leo)", "Link (es. /shop o /venus/leo)"), linkLabel: W("Tekst linku", "Link text", "Testo del link"),
  preview: W("Podgląd", "Preview", "Anteprima"), open: W("Otwórz na stronie", "Open on the site", "Apri sul sito"), fill: W("Uzupełnij puste pola z angielskiego", "Fill empty fields from English", "Completa i campi vuoti dall'inglese"),
  missing: W("brak tłumaczenia", "missing translation", "traduzione mancante"), back: W("← Wszystkie numery", "← All issues", "← Tutti i numeri"), dupPage: W("Duplikuj stronę", "Duplicate page", "Duplica pagina"),
};
const KIND: Record<ZineKind, L3> = {
  cover: W("Okładka", "Cover", "Copertina"), letter: W("List od House of Venus", "Letter from House of Venus", "Lettera di House of Venus"), feature: W("Artykuł ze zdjęciem", "Feature with picture", "Articolo con foto"),
  quote: W("Cytat", "Quote", "Citazione"), look: W("Look", "Look", "Look"), list: W("Lista numerowana", "Numbered list", "Elenco numerato"), signs: W("Dwanaście znaków", "Twelve signs", "Dodici segni"),
  picture: W("Zdjęcie na całą stronę", "Full-page picture", "Foto a tutta pagina"), back: W("Ostatnia strona", "Back page", "Ultima pagina"),
};
const TONES: Record<ZinePage["tone"], L3> = { ivory: W("Kość słoniowa", "Ivory", "Avorio"), noir: W("Czerń", "Noir", "Nero"), plum: W("Śliwka", "Plum", "Prugna"), gold: W("Złoto", "Gold", "Oro"), accent: W("Kolor numeru", "Issue colour", "Colore del numero") };
/** Which fields each kind of page uses. */
const FIELDS: Record<ZineKind, ("image" | "title" | "text" | "note" | "items" | "link")[]> = {
  cover: ["image", "note", "title", "items"], letter: ["note", "title", "text", "items", "link"], feature: ["image", "note", "title", "text", "link"], quote: ["title", "note", "text", "link"],
  look: ["image", "note", "title", "text", "link"], list: ["image", "note", "title", "items", "link"], signs: ["note", "title", "items", "link"], picture: ["image", "title", "note"], back: ["image", "title", "text", "link"],
};

function L3Field({ label, value, onChange, area, lang, missing }: { label: string; value: L3; onChange: (v: L3) => void; area?: boolean; lang: Lang; missing: string }) {
  return (
    <div>
      <p className={labelClass}>{label} <span className="normal-case tracking-normal text-black/40">({lang.toUpperCase()}){!value[lang] && (value.en || value.pl || value.it) ? ` · ${missing}` : ""}</span></p>
      {area ? <textarea value={value[lang]} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} rows={6} className={textareaClass} /> : <input value={value[lang]} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} className={inputClass} />}
    </div>
  );
}

export function ZineManager({ initial }: { initial: ZineSettings }) {
  const loc = useLocale();
  const ui = (["pl", "en", "it"] as const).find((x) => x === loc) ?? "en";
  const t = (k: keyof typeof T) => T[k][ui];
  const [z, setZ] = useState<ZineSettings>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [page, setPage] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>(ui);
  const [confirm, setConfirm] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const issue = useMemo(() => z.issues.find((i) => i.id === open) ?? null, [z.issues, open]);

  const setIssue = (id: string, f: (i: ZineIssue) => ZineIssue) => setZ((s) => ({ ...s, issues: s.issues.map((i) => (i.id === id ? f(i) : i)) }));
  const setPg = (pid: string, f: (p: ZinePage) => ZinePage) => issue && setIssue(issue.id, (i) => ({ ...i, pages: i.pages.map((p) => (p.id === pid ? f(p) : p)) }));
  const save = () => start(async () => {
    const r = await setSetting("zine", normalizeZine(z));
    toast(r.ok ? t("saved") : r.error ?? "error", r.ok ? "ok" : "error");
  });
  const twice = (key: string, run: () => void) => { if (confirm === key) { run(); setConfirm(""); } else { setConfirm(key); setTimeout(() => setConfirm((c) => (c === key ? "" : c)), 3000); } };
  const newIssue = () => {
    const no = Math.max(0, ...z.issues.map((i) => i.no)) + 1;
    const it: ZineIssue = { id: newId(), slug: `no-${no}`, no, date: new Date().toISOString().slice(0, 10), published: false, accent: "#7A1E4E", cover: "", title: W("", "", ""), subtitle: W("", "", ""), pages: [{ ...blankPage("cover"), tone: "noir" }, blankPage("letter"), blankPage("feature"), { ...blankPage("back"), tone: "noir" }] };
    setZ((s) => ({ ...s, issues: [it, ...s.issues] }));
    setOpen(it.id);
  };
  const dupIssue = (i: ZineIssue) => {
    const no = Math.max(0, ...z.issues.map((x) => x.no)) + 1;
    setZ((s) => ({ ...s, issues: [{ ...structuredClone(i), id: newId(), no, slug: `${i.slug}-copy-${no}`.slice(0, 60), published: false, pages: i.pages.map((p) => ({ ...structuredClone(p), id: newId() })) }, ...s.issues] }));
  };

  if (!issue) {
    return (
      <div className="space-y-6">
        <Card>
          <label className="flex items-start gap-3"><input type="checkbox" checked={z.enabled} onChange={(e) => setZ({ ...z, enabled: e.target.checked })} className="mt-1 h-4 w-4 accent-[#B08D57]" /><span><span className="block text-sm font-medium">{t("on")}</span><span className="text-xs text-black/55 dark:text-white/55">{t("onHelp")}</span></span></label>
          <label className="mt-3 flex items-center gap-3"><input type="checkbox" checked={z.promo} onChange={(e) => setZ({ ...z, promo: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" /><span className="text-sm">{t("promo")}</span></label>
        </Card>
        <Card title={`${t("issues")} · ${z.issues.length}`} action={<button type="button" onClick={newIssue} className={btnGhost}>+ {t("newIssue")}</button>}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {[...z.issues].sort((a, b) => b.no - a.no).map((i) => (
              <div key={i.id} className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
                <button type="button" onClick={() => setOpen(i.id)} className="relative block aspect-[3/4] w-full bg-black/5">
                  {i.cover && <><Image src={i.cover} alt="" fill sizes="240px" className="object-cover" /><SourceBadge src={i.cover} /></>}
                  <span className={cn("absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-medium", i.published ? "bg-emerald-600 text-white" : "bg-black/60 text-white")}>{i.published ? t("published") : t("draft")}</span>
                  <span className="absolute top-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] text-black">N° {i.no}</span>
                </button>
                <div className="p-3">
                  <p className="truncate text-sm font-medium">{i.title[ui] || i.title.en || "—"}</p>
                  <p className="text-xs text-black/50 dark:text-white/50">{i.date} · {i.pages.filter((p) => p.on).length} {t("pages").toLowerCase()}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <button type="button" onClick={() => setOpen(i.id)} className="rounded-md px-2 py-1 text-xs hover:bg-black/5 dark:hover:bg-white/10">{t("edit")}</button>
                    <button type="button" onClick={() => dupIssue(i)} className="rounded-md px-2 py-1 text-xs hover:bg-black/5 dark:hover:bg-white/10">{t("dup")}</button>
                    <button type="button" onClick={() => twice(`i${i.id}`, () => setZ((s) => ({ ...s, issues: s.issues.filter((x) => x.id !== i.id) })))} className="rounded-md px-2 py-1 text-xs text-red-700 hover:bg-red-50 dark:text-red-300">{confirm === `i${i.id}` ? t("sure") : t("del")}</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <div className="sticky bottom-3 flex justify-end"><button type="button" onClick={save} disabled={pending} className={btnPrimary}>{pending ? "…" : t("save")}</button></div>
      </div>
    );
  }

  const cur = issue.pages.find((p) => p.id === page) ?? issue.pages[0] ?? null;
  const pIndex = cur ? issue.pages.indexOf(cur) : -1;
  const move = (d: number) => {
    if (!cur) return;
    const a = [...issue.pages], j = pIndex + d;
    if (j < 0 || j >= a.length) return;
    [a[pIndex], a[j]] = [a[j]!, a[pIndex]!];
    setIssue(issue.id, (i) => ({ ...i, pages: a }));
  };
  const fillPage = () => cur && setPg(cur.id, (p) => {
    const f = (v: L3): L3 => ({ pl: v.pl || v.en, en: v.en, it: v.it || v.en });
    return { ...p, title: f(p.title), text: f(p.text), note: f(p.note), items: f(p.items), linkLabel: f(p.linkLabel) };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => { setOpen(null); setPage(null); }} className={btnGhost}>{t("back")}</button>
        <div className="flex items-center gap-2">
          <span className={labelClass + " mb-0"}>{t("lang")}</span>
          {(["pl", "en", "it"] as const).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} className={cn("h-9 rounded-full px-3 text-xs uppercase", lang === l ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "border border-black/15 dark:border-white/15")}>{l}</button>
          ))}
        </div>
      </div>

      <Card title={`N° ${issue.no} · ${issue.title[ui] || issue.title.en || ""}`} action={issue.published ? <a href={`/${loc}/zine/${issue.slug}`} target="_blank" rel="noreferrer" className={btnGhost}>{t("open")} ↗</a> : undefined}>
        <div className="grid gap-4 md:grid-cols-4">
          <label className="flex items-center gap-3 md:col-span-4"><input type="checkbox" checked={issue.published} onChange={(e) => setIssue(issue.id, (i) => ({ ...i, published: e.target.checked }))} className="h-4 w-4 accent-[#B08D57]" /><span className="text-sm font-medium">{t("published")}</span></label>
          <div><p className={labelClass}>{t("no")}</p><NumInput type="number" min={1} value={issue.no} onChange={(e) => setIssue(issue.id, (i) => ({ ...i, no: Math.max(1, Number(e.target.value) || 1) }))} className={inputClass} /></div>
          <div><p className={labelClass}>{t("date")}</p><input type="date" value={issue.date} onChange={(e) => setIssue(issue.id, (i) => ({ ...i, date: e.target.value }))} className={inputClass} /></div>
          <div><p className={labelClass}>{t("slug")}</p><input value={issue.slug} onChange={(e) => setIssue(issue.id, (i) => ({ ...i, slug: slugify(e.target.value) }))} className={inputClass} /></div>
          <div><p className={labelClass}>{t("accent")}</p><input type="color" value={issue.accent} onChange={(e) => setIssue(issue.id, (i) => ({ ...i, accent: e.target.value }))} className="h-10 w-full rounded-md border border-black/15" /></div>
          <div className="md:col-span-2"><L3Field lang={lang} missing={t("missing")} label={t("title")} value={issue.title} onChange={(v) => setIssue(issue.id, (i) => ({ ...i, title: v }))} /></div>
          <div className="md:col-span-2"><L3Field lang={lang} missing={t("missing")} label={t("subtitle")} value={issue.subtitle} onChange={(v) => setIssue(issue.id, (i) => ({ ...i, subtitle: v }))} /></div>
          <div className="md:col-span-4">
            <p className={labelClass}>{t("cover")}</p>
            <ImageUploader value={issue.cover ? [issue.cover] : []} onChange={(v) => setIssue(issue.id, (i) => ({ ...i, cover: v[v.length - 1] ?? "" }))} folder="zine" max={1} labels={{ upload: "Upload", uploading: "…", help: "JPG / PNG / WebP · 3:4" }} />
          </div>
        </div>
      </Card>

      <Card title={`${t("pages")} · ${issue.pages.length}`}>
        <div className="flex gap-2 overflow-x-auto pb-3">
          {issue.pages.map((p, i) => (
            <button key={p.id} type="button" onClick={() => setPage(p.id)} className={cn("relative h-28 w-21 shrink-0 overflow-hidden rounded border text-left", cur?.id === p.id ? "border-[#7A1E4E] ring-2 ring-[#7A1E4E]" : "border-black/15", !p.on && "opacity-40")}>
              <div className="pointer-events-none h-[400%] w-[400%] origin-top-left scale-25"><ZinePageView page={p} issue={issue} locale={lang} index={i} total={issue.pages.length} /></div>
              <span className="absolute bottom-0 left-0 bg-black/60 px-1 text-[9px] text-white">{i + 1} · {KIND[p.kind][ui]}</span>
            </button>
          ))}
          <div className="flex shrink-0 flex-col gap-1">
            <select value="" onChange={(e) => { if (!e.target.value) return; const np = blankPage(e.target.value as ZineKind); setIssue(issue.id, (i) => ({ ...i, pages: [...i.pages.slice(0, pIndex + 1), np, ...i.pages.slice(pIndex + 1)] })); setPage(np.id); }} className={inputClass + " w-44"}>
              <option value="">+ {t("addPage")}</option>
              {ZINE_KINDS.map((k) => <option key={k} value={k}>{KIND[k][ui]}</option>)}
            </select>
          </div>
        </div>

        {cur && (
          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_300px]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div><p className={labelClass}>{t("kind")}</p><select value={cur.kind} onChange={(e) => setPg(cur.id, (p) => ({ ...p, kind: e.target.value as ZineKind }))} className={inputClass}>{ZINE_KINDS.map((k) => <option key={k} value={k}>{KIND[k][ui]}</option>)}</select></div>
                <div><p className={labelClass}>{t("tone")}</p><select value={cur.tone} onChange={(e) => setPg(cur.id, (p) => ({ ...p, tone: e.target.value as ZinePage["tone"] }))} className={inputClass}>{(Object.keys(TONES) as ZinePage["tone"][]).map((k) => <option key={k} value={k}>{TONES[k][ui]}</option>)}</select></div>
                <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" checked={cur.on} onChange={(e) => setPg(cur.id, (p) => ({ ...p, on: e.target.checked }))} className="h-4 w-4 accent-[#B08D57]" />{cur.on ? t("shown") : t("hidden")}</label>
                <div className="ml-auto flex flex-wrap gap-1">
                  <button type="button" onClick={() => move(-1)} className={btnGhost}>↑ {t("up")}</button>
                  <button type="button" onClick={() => move(1)} className={btnGhost}>↓ {t("down")}</button>
                  <button type="button" onClick={() => { const np = { ...structuredClone(cur), id: newId() }; setIssue(issue.id, (i) => ({ ...i, pages: [...i.pages.slice(0, pIndex + 1), np, ...i.pages.slice(pIndex + 1)] })); setPage(np.id); }} className={btnGhost}>{t("dupPage")}</button>
                  <button type="button" onClick={() => twice(`p${cur.id}`, () => { setIssue(issue.id, (i) => ({ ...i, pages: i.pages.filter((p) => p.id !== cur.id) })); setPage(null); })} className={btnDanger}>{confirm === `p${cur.id}` ? t("sure") : t("del")}</button>
                </div>
              </div>
              {FIELDS[cur.kind].includes("image") && (
                <div><p className={labelClass}>{t("image")}</p><ImageUploader value={cur.image ? [cur.image] : []} onChange={(v) => setPg(cur.id, (p) => ({ ...p, image: v[v.length - 1] ?? "" }))} folder="zine" max={1} labels={{ upload: "Upload", uploading: "…", help: "JPG / PNG / WebP" }} /></div>
              )}
              {FIELDS[cur.kind].includes("note") && <L3Field lang={lang} missing={t("missing")} label={t("note")} value={cur.note} onChange={(v) => setPg(cur.id, (p) => ({ ...p, note: v }))} />}
              {FIELDS[cur.kind].includes("title") && <L3Field lang={lang} missing={t("missing")} label={t("pTitle")} value={cur.title} onChange={(v) => setPg(cur.id, (p) => ({ ...p, title: v }))} />}
              {FIELDS[cur.kind].includes("text") && <L3Field lang={lang} missing={t("missing")} label={t("text")} value={cur.text} onChange={(v) => setPg(cur.id, (p) => ({ ...p, text: v }))} area />}
              {FIELDS[cur.kind].includes("items") && <L3Field lang={lang} missing={t("missing")} label={t("items")} value={cur.items} onChange={(v) => setPg(cur.id, (p) => ({ ...p, items: v }))} area />}
              {FIELDS[cur.kind].includes("link") && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><p className={labelClass}>{t("link")}</p><input value={cur.link} onChange={(e) => setPg(cur.id, (p) => ({ ...p, link: e.target.value.trim() }))} className={inputClass} placeholder="/shop" /></div>
                  <L3Field lang={lang} missing={t("missing")} label={t("linkLabel")} value={cur.linkLabel} onChange={(v) => setPg(cur.id, (p) => ({ ...p, linkLabel: v }))} />
                </div>
              )}
              <button type="button" onClick={fillPage} className={btnGhost}>{t("fill")}</button>
            </div>
            <div>
              <p className={labelClass}>{t("preview")} · {lang.toUpperCase()}</p>
              <div className="aspect-[3/4] w-full overflow-hidden rounded-md shadow-lg"><ZinePageView page={cur} issue={issue} locale={lang} index={pIndex} total={issue.pages.length} /></div>
            </div>
          </div>
        )}
      </Card>
      <div className="sticky bottom-3 flex justify-end"><button type="button" onClick={save} disabled={pending} className={btnPrimary}>{pending ? "…" : t("save")}</button></div>
    </div>
  );
}
