"use client";
import { SIGNS } from "@hov/astro/zodiac";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { saveContent } from "@/lib/actions/admin";
import type { MoreSheet } from "@/lib/brain-more";
import { cn } from "@/lib/cn";
import { findParts } from "@/lib/find";
import type { LibHit, LibPatch } from "@/lib/library";
import { setSetting } from "@/lib/save-setting";
import { ARCANA, type Lang } from "@/lib/tarot";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, textareaClass } from "./ui";

/** Admin › Astro › Library of the readings (D47): one sheet to correct, the sheets added by hand, and what the AI receives. */
type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it }), LANGS: Lang[] = ["pl", "en", "it"];
const T = {
  tri: l("Trzy języki obok siebie", "Three languages side by side", "Tre lingue affiancate"), save: l("Zapisz", "Save", "Salva"), saved: l("Zapisane", "Saved", "Salvato"), orig: l("Oryginał", "Original", "Originale"), all: l("Wszystkie teksty tej karty", "All the texts of this sheet", "Tutti i testi di questa scheda"), less: l("Tylko znalezione", "Only what was found", "Solo quello trovato"),
  changed: l("zmienione", "changed", "modificati"), reset: l("Wróć do oryginału", "Back to the original", "Torna all'originale"),
  add: l("Dodaj kartę", "Add a sheet", "Aggiungi una scheda"), moreLead: l("Własny tekst o znaku, liczbie, arkanie albo karcie. Pojawia się na końcu bezpłatnych czytań tej osoby («Jeszcze o Tobie») i dostają go raporty oraz AI.", "Your own text about a sign, a number, an arcanum or a card. It appears at the end of the free readings of that person («More about you»), and the reports and the AI receive it.", "Un tuo testo su un segno, un numero, un arcano o una carta. Appare alla fine delle letture gratuite di quella persona («Ancora su di te») e lo ricevono i report e l'IA."),
  none: l("Nie ma jeszcze własnych kart.", "No sheets of your own yet.", "Non ci sono ancora schede tue."), name: l("Tytuł", "Title", "Titolo"), text: l("Tekst", "Text", "Testo"), about: l("O czym jest", "What it is about", "Di che cosa parla"), needKey: l("Dodaj co najmniej jedną rzecz, o której jest tekst.", "Add at least one thing the text is about.", "Aggiungi almeno una cosa di cui parla il testo."), needText: l("Napisz tekst w trzech językach.", "Write the text in all three languages.", "Scrivi il testo in tutte e tre le lingue."),
  where: l("Gdzie mówi", "Where it speaks", "Dove parla"), both: l("Wszędzie", "Everywhere", "Ovunque"), life: l("Czytania o życiu", "Readings of life", "Letture sulla vita"), style: l("Czytania o stylu", "Readings of style", "Letture di stile"), on: l("Włączona", "On", "Accesa"), off: l("Wyłączona", "Off", "Spenta"), del: l("Usuń", "Delete", "Elimina"), sure: l("Na pewno usunąć?", "Really delete?", "Elimino davvero?"), edit: l("Popraw", "Edit", "Modifica"), close: l("Zamknij", "Close", "Chiudi"), everyone: l("Wszyscy", "Everyone", "Tutti"),
  aiLead: l("Wpisz datę i zobacz notatki, które raport albo czytanie pogłębione dostaje o tej osobie. Data nie jest zapisywana.", "Enter a date and see the notes a report or an in-depth reading receives about that person. The date is not saved.", "Scrivi una data e vedi le note che un report o una lettura approfondita riceve su quella persona. La data non viene salvata."), date: l("Data urodzenia", "Date of birth", "Data di nascita"), person: l("Imię i nazwisko (nieobowiązkowo)", "Name (optional)", "Nome (facoltativo)"), show: l("Pokaż notatki", "Show the notes", "Mostra le note"), wait: l("Szukam…", "Looking…", "Cerco…"), empty: l("Nic do pokazania: biblioteka w tekstach AI jest wyłączona albo data jest niepełna.", "Nothing to show: the library in the AI texts is off, or the date is not complete.", "Niente da mostrare: la biblioteca nei testi dell'IA è spenta oppure la data non è completa."), chars: l("znaków", "characters", "caratteri"),
} as const;
const useT = () => { const x = useLocale(), L = (["pl", "en", "it"].includes(x) ? x : "en") as Lang; return { L, t: (k: keyof typeof T) => T[k][L] }; };
const pill = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-[15px]", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15");
function Langs({ lang, set, missing = [] }: { lang: Lang; set: (g: Lang) => void; missing?: Lang[] }) {
  return <span className="flex gap-1">{LANGS.map((g) => <button key={g} type="button" aria-pressed={lang === g} onClick={() => set(g)} className={cn("relative h-11 w-12 rounded-full border text-[14px] uppercase", lang === g ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{g}{missing.includes(g) && <span aria-hidden className="absolute top-1 right-1.5 h-2 w-2 rounded-full bg-[#B4472F]" />}</button>)}</span>;
}

export function LibrarySheet({ hit, q, group, open = false, onSaved }: { hit: LibHit; q: string; group: string; open?: boolean; /** After a save (the studio looks at the reading again). */ onSaved?: () => void }) {
  const { L, t } = useT(), { sheet, patch } = hit, [lang, setLang] = useState<Lang>(L), [edits, setEdits] = useState<Record<string, Partial<L3>>>({}), [whole, setWhole] = useState(open || !hit.in.length), toast = useToast(), router = useRouter(), [pending, start] = useTransition(), [tri, setTri] = useState(false);
  useEffect(() => { try { setTri(localStorage.getItem("hov-lib-tri") === "1"); } catch { /* storage closed */ } }, []);
  const flip = () => setTri((v) => { try { localStorage.setItem("hov-lib-tri", v ? "0" : "1"); } catch { /* storage closed */ } return !v; });
  const shown = whole ? sheet.fields : sheet.fields.filter((f) => hit.in.includes(f.k)), own = (k: string, g: Lang) => { const x = (patch[k] as Partial<L3> | undefined)?.[g]; return typeof x === "string" ? x : undefined; };
  const now = (k: string, base: L3, g: Lang) => edits[k]?.[g] ?? (own(k, g)?.trim() || base[g]);
  const save = (reset = false) => start(async () => {
    // Everything else kept in the same drawer (pictures, key words, the name of a card) stays as it is.
    const value: LibPatch = { ...patch };
    for (const f of sheet.fields) {
      const v = reset ? {} : Object.fromEntries(LANGS.flatMap((g) => { const x = now(f.k, f.base, g).trim(); return x && x !== f.base[g] ? [[g, x.slice(0, 900)]] : []; }));
      if (Object.keys(v).length) value[f.k] = v; else delete value[f.k];
    }
    const r = await saveContent(sheet.id, Object.keys(value).length ? value : null);
    toast(r.ok ? t("saved") : `✗ ${r.error}`, r.ok ? "ok" : "error");
    if (r.ok) { setEdits({}); router.refresh(); onSaved?.(); }
  });
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-52"><p className="text-[15px] text-black/60 dark:text-white/60">{group}</p><h2 className="font-display text-[1.6rem] leading-tight text-balance">{sheet.name}</h2>{hit.changed > 0 && <p className="mt-1 text-[15px] text-[#8A6A33] dark:text-[#C6A15B]">{hit.changed} {t("changed")}</p>}</div>
        <span className="flex flex-wrap items-center gap-2"><button type="button" aria-pressed={tri} onClick={flip} className={pill(tri)}>{t("tri")}</button>{!tri && <Langs lang={lang} set={setLang} />}</span>
      </div>
      {tri ? <div className="mt-5 space-y-6">{shown.map((f) => (
        <fieldset key={f.k} className="min-w-0"><legend className="mb-2 text-[16px] font-medium">{f.label}</legend>
          <div className="grid gap-3 lg:grid-cols-3">{LANGS.map((g) => { const v = now(f.k, f.base, g), diff = v.trim() !== f.base[g]; return (
            <div key={g} className="min-w-0"><span className="mb-1 flex min-h-8 items-center gap-2 text-[15px]"><span className="uppercase">{g}</span>{diff && <button type="button" onClick={() => setEdits((e) => ({ ...e, [f.k]: { ...e[f.k], [g]: f.base[g] } }))} className="ml-auto min-h-8 text-[14px] text-[#8A6A33] underline underline-offset-4 dark:text-[#C6A15B]">{t("orig")}</button>}</span>
              <textarea lang={g} aria-label={`${f.label}, ${g}`} rows={3} value={v} onChange={(e) => setEdits((x) => ({ ...x, [f.k]: { ...x[f.k], [g]: e.target.value } }))} className={cn(textareaClass, "w-full text-[16px] leading-relaxed [field-sizing:content]", diff && "border-[#B08D57]")} /></div>
          ); })}</div>
        </fieldset>
      ))}</div> : <div className={cn("mt-5 grid gap-5", shown.length > 1 && "md:grid-cols-2")}>{shown.map((f) => {
        const v = now(f.k, f.base, lang), diff = v.trim() !== f.base[lang], id = `${sheet.id}-${f.k}`;
        return (
          <div key={f.k} className="min-w-0">
            <span className="mb-1.5 flex min-h-8 items-center gap-2 text-[15px] font-medium"><label htmlFor={id}>{f.label}</label>{diff && <button type="button" onClick={() => setEdits((e) => ({ ...e, [f.k]: { ...e[f.k], [lang]: f.base[lang] } }))} className="ml-auto min-h-8 text-[14px] text-[#8A6A33] underline underline-offset-4 dark:text-[#C6A15B]">{t("orig")}</button>}</span>
            <textarea id={id} lang={lang} rows={3} value={v} onChange={(e) => setEdits((x) => ({ ...x, [f.k]: { ...x[f.k], [lang]: e.target.value } }))} className={cn(textareaClass, "w-full text-[16px] leading-relaxed [field-sizing:content]", diff && "border-[#B08D57]")} />
            {q && hit.in.includes(f.k) && !edits[f.k] && LANGS.filter((g) => g !== lang).every((g) => !findParts(now(f.k, f.base, g), q).some((x) => x[1])) && <p className="mt-1.5 line-clamp-2 text-[15px] leading-snug text-black/60 dark:text-white/60">{findParts(v, q).map(([x, on], i) => (on ? <mark key={i} className="rounded bg-[#C6A15B]/35 px-0.5 text-inherit">{x}</mark> : <span key={i}>{x}</span>))}</p>}
          </div>
        );
      })}</div>}
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" disabled={pending || !Object.keys(edits).length} onClick={() => save()} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {t("save")}</button>
        {hit.in.length > 0 && hit.in.length < sheet.fields.length && <button type="button" onClick={() => setWhole((x) => !x)} className={btnGhost}>{t(whole ? "less" : "all")}</button>}
        {hit.changed > 0 && <button type="button" disabled={pending} onClick={() => save(true)} className={btnGhost}>{t("reset")}</button>}
      </div>
    </Card>
  );
}

const PLACE: [string, L3][] = [["sign", l("Znak (gdziekolwiek jest)", "Sign (wherever it is)", "Segno (ovunque sia)")], ["sun", l("Słońce w znaku", "Sun in", "Sole in")], ["moon", l("Księżyc w znaku", "Moon in", "Luna in")], ["asc", l("Ascendent w znaku", "Ascendant in", "Ascendente in")], ["venus", l("Wenus w znaku", "Venus in", "Venere in")], ["mercury", l("Merkury w znaku", "Mercury in", "Mercurio in")], ["mars", l("Mars w znaku", "Mars in", "Marte in")], ["jupiter", l("Jowisz w znaku", "Jupiter in", "Giove in")], ["saturn", l("Saturn w znaku", "Saturn in", "Saturno in")], ["number", l("Liczba", "Number", "Numero")], ["arc", l("Arkan Matrycy", "Arcanum of the Matrix", "Arcano della Matrice")], ["card", l("Karta tarota", "Tarot card", "Carta dei tarocchi")], ["all", T.everyone]];
const NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
export function LibraryMore({ initial, signs, cards }: { initial: MoreSheet[]; signs: Record<string, string>; /** Names of the 78 cards. */ cards: string[] }) {
  const { L, t } = useT(), [list, setList] = useState(initial), [open, setOpen] = useState<string | null>(null), [lang, setLang] = useState<Lang>(L), [kind, setKind] = useState("sign"), [val, setVal] = useState("aries"), [sure, setSure] = useState<string | null>(null), [busy, setBusy] = useState(false), toast = useToast();
  const values: [string, string][] = kind === "all" ? [] : kind === "number" ? NUMS.map((n) => [String(n), String(n)]) : kind === "arc" ? ARCANA.map((a) => [String(a.n), `${a.numeral}. ${a.name[L]}`]) : kind === "card" ? cards.map((c, i) => [String(i + 1), c]) : SIGNS.map((s) => [s, signs[s] ?? s]);
  const nameOf = (k: string) => { const [a = "", b = ""] = k.split(":"), p = PLACE.find((x) => x[0] === a)?.[1][L] ?? a; return a === "all" ? p : a === "sign" ? signs[b] ?? b : a === "number" ? `${p} ${b}` : a === "arc" ? `${p} ${b}` : a === "card" ? cards[Number(b) - 1] ?? b : `${p.replace(/ (w znaku|in)$/, "")}: ${signs[b] ?? b}`; };
  const put = (id: string, x: Partial<MoreSheet>) => setList((v) => v.map((m) => (m.id === id ? { ...m, ...x } : m)));
  const store = async (next: MoreSheet[]) => { setBusy(true); const r = await setSetting("brain_more", { list: next }); setBusy(false); toast(r.ok ? t("saved") : `✗ ${r.error}`, r.ok ? "ok" : "error"); return r.ok; };
  const done = async (m: MoreSheet) => { if (!m.keys.length) return toast(t("needKey"), "error"); if (LANGS.some((g) => !m.text[g]?.trim())) { setLang(LANGS.find((g) => !m.text[g]?.trim())!); return toast(t("needText"), "error"); } if (await store(list)) setOpen(null); };
  const add = () => { const id = crypto.randomUUID().slice(0, 8); setList((v) => [{ id, title: {}, keys: [], text: {}, on: true, where: "both" }, ...v]); setOpen(id); };
  return (
    <div className="space-y-4">
      <Card><p className="max-w-3xl text-[16px] leading-relaxed text-black/75 dark:text-white/75">{t("moreLead")}</p><button type="button" onClick={add} className={cn(btnPrimary, "mt-5")}>{t("add")}</button></Card>
      {!list.length && <p className="px-1 text-[16px] text-black/60 dark:text-white/60">{t("none")}</p>}
      {list.map((m) => (
        <Card key={m.id}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1 basis-52"><h2 className="font-display text-[1.5rem] leading-tight">{m.title[L] || m.title.pl || m.title.en || m.title.it || "…"}</h2><p className="mt-1 text-[15px] text-black/60 dark:text-white/60">{m.keys.map(nameOf).join(" · ")}</p></div>
            {open !== m.id && <><button type="button" aria-pressed={m.on} disabled={busy} onClick={() => { const next = list.map((x) => (x.id === m.id ? { ...x, on: !x.on } : x)); void store(next).then((ok) => { if (ok) setList(next); }); }} className={pill(m.on)}>{t(m.on ? "on" : "off")}</button><button type="button" onClick={() => setOpen(m.id)} className={btnGhost}>{t("edit")}</button></>}
          </div>
          {open === m.id && (
            <div className="mt-5 space-y-5">
              <div><p className="mb-2 text-[15px] font-medium">{t("about")}</p>
                <div className="flex flex-wrap gap-2">{m.keys.map((k) => <button key={k} type="button" onClick={() => put(m.id, { keys: m.keys.filter((x) => x !== k) })} className={cn(pill(true), "inline-flex items-center gap-2")}>{nameOf(k)} <Icon name="close" className="h-3.5 w-3.5" /></button>)}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <select aria-label={t("about")} value={kind} onChange={(e) => { const k = e.target.value; setKind(k); setVal(k === "number" || k === "arc" || k === "card" ? "1" : "aries"); }} className={cn(inputClass, "w-auto min-w-0 flex-1 basis-48 text-[16px]")}>{PLACE.map(([k, x]) => <option key={k} value={k}>{x[L]}</option>)}</select>
                  {values.length > 0 && <select aria-label={PLACE.find((x) => x[0] === kind)![1][L]} value={val} onChange={(e) => setVal(e.target.value)} className={cn(inputClass, "w-auto min-w-0 flex-1 basis-40 text-[16px]")}>{values.map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select>}
                  <button type="button" disabled={m.keys.length >= 24} onClick={() => { const k = kind === "all" ? "all" : `${kind}:${val}`; if (!m.keys.includes(k)) put(m.id, { keys: [...m.keys, k] }); }} className={btnGhost}>+</button>
                </div>
              </div>
              <Langs lang={lang} set={setLang} missing={LANGS.filter((g) => !m.text[g]?.trim())} />
              <label className="block"><span className="mb-1.5 block text-[15px] font-medium">{t("name")}</span><input lang={lang} maxLength={120} value={m.title[lang] ?? ""} onChange={(e) => put(m.id, { title: { ...m.title, [lang]: e.target.value } })} className={cn(inputClass, "w-full text-[16px]")} /></label>
              <label className="block"><span className="mb-1.5 block text-[15px] font-medium">{t("text")}</span><textarea lang={lang} rows={4} maxLength={1500} value={m.text[lang] ?? ""} onChange={(e) => put(m.id, { text: { ...m.text, [lang]: e.target.value } })} className={cn(textareaClass, "w-full text-[16px] leading-relaxed [field-sizing:content]")} /></label>
              <div role="group" aria-label={t("where")}><p className="mb-2 text-[15px] font-medium">{t("where")}</p><div className="flex flex-wrap gap-2">{(["both", "life", "style"] as const).map((w) => <button key={w} type="button" aria-pressed={m.where === w} onClick={() => put(m.id, { where: w })} className={pill(m.where === w)}>{t(w)}</button>)}</div></div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => void done(m)} className={btnPrimary}>{t("save")}</button>
                <button type="button" onClick={() => { setOpen(null); setList((v) => (initial.some((x) => x.id === m.id) || m.keys.length ? v : v.filter((x) => x.id !== m.id))); }} className={btnGhost}>{t("close")}</button>
                <button type="button" disabled={busy} onClick={() => { if (sure !== m.id) return setSure(m.id); const next = list.filter((x) => x.id !== m.id); void store(next).then((ok) => { if (ok) setList(next); }); }} className={cn(btnDanger, "ml-auto")}>{t(sure === m.id ? "sure" : "del")}</button>
              </div>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

export function LibraryNotes() {
  const { L, t } = useT(), [date, setDate] = useState(""), [name, setName] = useState(""), [lang, setLang] = useState<Lang>(L), [style, setStyle] = useState(false), [out, setOut] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const show = async () => {
    setBusy(true); setOut(null);
    try {
      const [{ numberFacts }, { matrixFacts }, { skyChart }] = await Promise.all([import("@/lib/number-facts"), import("@/lib/matrix-facts"), import("@/lib/sky-facts")]);
      const facts = { numbers: numberFacts(date, name), matrix: matrixFacts(date), sky: (await skyChart({ date, time: "", city: null })).facts.p };
      const r = await fetch("/api/brain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ facts, lang, style }) });
      setOut(r.ok ? await r.text() : "");
    } catch { setOut(""); }
    setBusy(false);
  };
  return (
    <Card>
      <p className="max-w-3xl text-[16px] leading-relaxed text-black/75 dark:text-white/75">{t("aiLead")}</p>
      <form className="mt-5 grid items-end gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void show(); }}>
        <label className="block min-w-0"><span className="mb-1.5 block text-[15px] font-medium">{t("date")}</span><input type="date" required min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} className={cn(inputClass, "w-full text-[16px]")} /></label>
        <label className="block min-w-0"><span className="mb-1.5 block text-[15px] font-medium">{t("person")}</span><input value={name} autoComplete="off" maxLength={120} onChange={(e) => setName(e.target.value)} className={cn(inputClass, "w-full text-[16px]")} /></label>
        <div className="flex flex-wrap gap-2 sm:col-span-2"><Langs lang={lang} set={setLang} /><button type="button" aria-pressed={!style} onClick={() => setStyle(false)} className={pill(!style)}>{t("life")}</button><button type="button" aria-pressed={style} onClick={() => setStyle(true)} className={pill(style)}>{t("style")}</button></div>
        <button type="submit" disabled={busy} className={cn(btnPrimary, "sm:justify-self-start")}>{t(busy ? "wait" : "show")}</button>
      </form>
      {out !== null && <div role="status" className="mt-6">{out ? <><p className="mb-2 text-[15px] text-black/60 dark:text-white/60">{out.length} {t("chars")}</p><pre className="max-h-[36rem] overflow-y-auto rounded-md bg-black/[0.04] p-4 font-sans text-[16px] leading-relaxed whitespace-pre-wrap dark:bg-white/[0.06]">{out}</pre></> : <p className="text-[16px]">{t("empty")}</p>}</div>}
    </Card>
  );
}
