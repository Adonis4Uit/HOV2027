"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { SIGNS } from "@hov/astro/zodiac";
import { NumInput } from "@/components/ui/NumInput";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { adminLang } from "@/lib/admin-print-text";
import { askAi, jsonOf } from "@/lib/ai-client";
import { okLink, PICKS, TEMPLATES, type Campaign } from "@/lib/campaigns";
import { cn } from "@/lib/cn";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const X = {
  start: l("Nowa kampania: wybierz szablon", "New campaign: choose a template", "Nuova campagna: scegli un modello"), lead: l("Szablon ma już teksty w trzech językach. Zmień zdjęcie i słowa, zapisz, włącz.", "A template already has its texts in three languages. Change the picture and the words, save, switch on.", "Il modello ha già i testi nelle tre lingue. Cambia foto e parole, salva, accendi."),
  none: l("Nie ma jeszcze kampanii.", "No campaigns yet.", "Nessuna campagna per ora."), on: l("Włączona: widzą ją wszyscy", "On: everybody can see it", "Accesa: la vedono tutti"), off: l("Szkic: widzi ją tylko zespół", "Draft: only the team can see it", "Bozza: la vede solo il team"),
  slug: l("Adres", "Address", "Indirizzo"), title: l("Tytuł", "Title", "Titolo"), text: l("Tekst", "Text", "Testo"), cta: l("Napis na przycisku", "Words on the button", "Scritta del pulsante"), href: l("Dokąd prowadzi przycisk", "Where the button leads", "Dove porta il pulsante"), badHref: l("Adres musi zaczynać się od / albo https://", "The address must start with / or https://", "L'indirizzo deve iniziare con / o https://"),
  image: l("Zdjęcie", "Picture", "Foto"), look: l("Układ", "Layout", "Aspetto"), cover: l("Zdjęcie na całą szerokość", "Full-width picture", "Foto a tutta larghezza"), split: l("Tekst obok zdjęcia", "Text beside the picture", "Testo accanto alla foto"), until: l("Koniec (odliczanie, opcjonalnie)", "End (countdown, optional)", "Fine (conto alla rovescia, facoltativa)"),
  pick: l("Które rzeczy pokazać", "Which pieces to show", "Quali capi mostrare"), count: l("Ile", "How many", "Quanti"), chosenHint: l("Adresy rzeczy po przecinku", "Addresses of the pieces, separated by commas", "Indirizzi dei capi separati da virgole"),
  trans: l("Przetłumacz na dwa pozostałe języki", "Translate into the other two languages", "Traduci nelle altre due lingue"), transing: l("Tłumaczę…", "Translating…", "Traduco…"), transErr: l("Tłumaczenie się nie udało. Teksty zostały bez zmian.", "The translation failed. The texts are unchanged.", "Traduzione non riuscita. I testi sono rimasti com'erano."), transOk: l("Przetłumaczone: przeczytaj przed zapisaniem", "Translated: read it before saving", "Tradotto: rileggi prima di salvare"),
  save: l("Zapisz", "Save", "Salva"), saved: l("Zapisane", "Saved", "Salvato"), open: l("Otwórz stronę", "Open the page", "Apri la pagina"), copy: l("Kopiuj link", "Copy the link", "Copia il link"), copied: l("Link skopiowany", "Link copied", "Link copiato"), del: l("Usuń", "Delete", "Elimina"), sure: l("Usunąć tę kampanię?", "Delete this campaign?", "Eliminare questa campagna?"), dup: l("Ten adres już istnieje", "This address already exists", "Questo indirizzo esiste già"), back: l("Wszystkie kampanie", "All campaigns", "Tutte le campagne"), unsaved: l("Niezapisane zmiany", "Unsaved changes", "Modifiche non salvate"),
  up: l("Dodaj zdjęcie", "Add a picture", "Aggiungi una foto"), uping: l("Wysyłam…", "Uploading…", "Carico…"),
};
const PN: Record<(typeof PICKS)[number], L3> = { new: l("Najnowsze", "The newest", "I più nuovi"), sale: l("W promocji", "On sale", "In saldo"), sign: l("Dla znaku Wenus", "For a Venus sign", "Per un segno di Venere"), category: l("Z kategorii", "From a category", "Di una categoria"), chosen: l("Wybrane ręcznie", "Chosen by hand", "Scelti a mano"), none: l("Bez rzeczy", "No pieces", "Nessun capo") };

/** Admin › Pages › Campaigns: a landing page from a template (idea 50). */
export function CampaignsManager({ initial, signNames, categories }: { initial: Campaign[]; signNames: Record<string, string>; categories: { slug: string; label: string }[] }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], toast = useToast(), router = useRouter(), [busy, start] = useTransition();
  const [list, setList] = useState(initial), [cur, setCur] = useState<{ was: string; c: Campaign } | null>(null), [lang, setLang] = useState<keyof L3>(L), [tr, setTr] = useState(false);
  const store = (next: Campaign[], done?: () => void) => start(async () => { const r = await setSetting("campaigns", next); if (!r.ok) return toast(r.error, "error"); setList(next); toast(t("saved")); done?.(); router.refresh(); });
  if (!cur) return (
    <div className="space-y-4">
      <Card title={t("start")}><p className="mb-4 text-sm text-black/60 dark:text-white/60">{t("lead")}</p><div className="flex flex-wrap gap-2">{TEMPLATES.map((x) => <button key={x.key} type="button" className={btnGhost} onClick={() => setCur({ was: "", c: { slug: `${x.key}-${new Date().toISOString().slice(5, 10)}`, on: false, look: "cover", image: "", value: "", count: 8, until: "", ...x.c } })}>{x.name[L]}</button>)}</div></Card>
      {!list.length && <p className="text-sm text-black/55 dark:text-white/55">{t("none")}</p>}
      <ul className="space-y-2">{list.map((c) => <li key={c.slug}><button type="button" onClick={() => setCur({ was: c.slug, c })} className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-black/10 px-4 text-left hover:border-[#B08D57] dark:border-white/15"><span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", c.on ? "bg-emerald-500" : "bg-black/25 dark:bg-white/30")} /><span className="min-w-0 flex-1"><span className="block truncate">{c.title[L] || c.slug}</span><span className="block truncate font-mono text-xs opacity-60">/c/{c.slug}</span></span><span className="shrink-0 text-xs opacity-60">{c.on ? "on" : "off"}</span></button></li>)}</ul>
    </div>
  );
  const c = cur.c, set = (p: Partial<Campaign>) => setCur({ ...cur, c: { ...c, ...p } }), text3 = (k: "title" | "text" | "cta", v: string) => set({ [k]: { ...c[k], [lang]: v } });
  const dirty = JSON.stringify(list.find((x) => x.slug === cur.was)) !== JSON.stringify(c), url = `/${lang}/c/${c.slug}`;
  const save = () => { if (!c.slug) return; if (!okLink(c.href)) return toast(t("badHref"), "error"); if (list.some((x) => x.slug === c.slug && x.slug !== cur.was)) return toast(t("dup"), "error"); store(cur.was ? list.map((x) => (x.slug === cur.was ? c : x)) : [c, ...list], () => setCur({ was: c.slug, c })); };
  const translate = async () => {
    setTr(true);
    const next = { title: { ...c.title }, text: { ...c.text }, cta: { ...c.cta } }, names = { pl: "Polish", en: "English", it: "Italian" };
    let ok = true;
    for (const to of (["pl", "en", "it"] as const).filter((x) => x !== lang)) {
      const r = await askAi("translate", [{ role: "user", content: `Translate the values of this JSON from ${names[lang]} into ${names[to]} for a second-hand fashion shop: natural, warm, short. Answer ONLY with the JSON, same keys.\n${JSON.stringify({ title: c.title[lang], text: c.text[lang], cta: c.cta[lang] })}` }], to);
      try { if (!r.ok) throw new Error(); const j = jsonOf(r.reply); if (!j) throw new Error(); for (const k of ["title", "text", "cta"] as const) if (typeof j[k] === "string" && j[k]) next[k][to] = j[k] as string; } catch { ok = false; }
    }
    setCur((x) => x && { ...x, c: { ...x.c, ...next } }); setTr(false); toast(ok ? t("transOk") : t("transErr"), ok ? undefined : "error");
  };
  return (
    <div className="grid gap-4 pb-24 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-4">
        <button type="button" onClick={() => setCur(null)} className="min-h-11 text-sm underline underline-offset-4">← {t("back")}</button>
        <Card>
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">{(["pl", "en", "it"] as const).map((x) => <button key={x} type="button" aria-pressed={lang === x} onClick={() => setLang(x)} className={cn("min-h-10 rounded-full px-4 text-sm uppercase", lang === x ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10")}>{x}</button>)}<button type="button" disabled={tr || !c.title[lang]} onClick={() => void translate()} className={btnGhost}>{tr ? t("transing") : t("trans")}</button></div>
            <Field label={t("title")}><input value={c.title[lang]} maxLength={120} onChange={(e) => text3("title", e.target.value)} className={cn(inputClass, "h-12 text-lg")} /></Field>
            <Field label={t("text")}><textarea rows={5} maxLength={1200} value={c.text[lang]} onChange={(e) => text3("text", e.target.value)} className={textareaClass} /></Field>
            <div className="grid gap-5 sm:grid-cols-2"><Field label={t("cta")}><input value={c.cta[lang]} maxLength={40} onChange={(e) => text3("cta", e.target.value)} className={inputClass} /></Field><Field label={t("href")}><input value={c.href} onChange={(e) => set({ href: e.target.value })} className={cn(inputClass, "font-mono")} /></Field></div>
          </div>
        </Card>
        <Card title={t("image")}><ImageUploader max={1} value={c.image ? [c.image] : []} onChange={(v) => set({ image: v[0] ?? "" })} folder="pages" labels={{ upload: t("up"), uploading: t("uping"), help: "" }} /></Card>
      </div>
      <div className="min-w-0 space-y-4 xl:pt-15">
        <Card>
          <div className="space-y-5">
            <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">{c.on ? t("on") : t("off")}<input type="checkbox" checked={c.on} onChange={(e) => set({ on: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" /></label>
            <Field label={t("slug")}><div className="flex items-center gap-1 font-mono text-sm">/c/<input value={c.slug} maxLength={60} onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} className={inputClass} /></div></Field>
            <Field label={t("look")}><select value={c.look} onChange={(e) => set({ look: e.target.value as "cover" })} className={inputClass}><option value="cover">{t("cover")}</option><option value="split">{t("split")}</option></select></Field>
            <Field label={t("pick")}><select value={c.pick} onChange={(e) => set({ pick: e.target.value as "new", value: "" })} className={inputClass}>{PICKS.map((x) => <option key={x} value={x}>{PN[x][L]}</option>)}</select></Field>
            {(c.pick === "sign" || c.pick === "category") && <div className="flex flex-wrap gap-1.5">{(c.pick === "sign" ? SIGNS.map((s) => ({ slug: s as string, label: signNames[s] ?? s })) : categories).map((o) => { const v = c.value.split(",").filter(Boolean), on = v.includes(o.slug); return <button key={o.slug} type="button" aria-pressed={on} onClick={() => set({ value: (on ? v.filter((y) => y !== o.slug) : [...v, o.slug]).join(",") })} className={cn("min-h-10 rounded-full border px-3 text-sm", on ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15")}>{o.label}</button>; })}</div>}
            {c.pick === "chosen" && <Field label={t("chosenHint")}><textarea rows={3} value={c.value} onChange={(e) => set({ value: e.target.value })} className={cn(textareaClass, "font-mono")} /></Field>}
            {c.pick !== "none" && <Field label={t("count")}><NumInput type="number" min={2} max={24} value={c.count} onChange={(e) => set({ count: Number(e.target.value) || 8 })} className={inputClass} /></Field>}
            <Field label={t("until")}><input type="datetime-local" value={c.until ? new Date(Date.parse(c.until) - new Date(c.until).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""} onChange={(e) => set({ until: e.target.value ? new Date(e.target.value).toISOString() : "" })} className={inputClass} /></Field>
          </div>
        </Card>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy || !c.slug} onClick={save} className={btnPrimary}>{t("save")}</button>
          {cur.was && !dirty && <><a href={url} target="_blank" rel="noopener" className={btnGhost}>{t("open")}</a><button type="button" className={btnGhost} onClick={() => void navigator.clipboard.writeText(location.origin + url).then(() => toast(t("copied")))}>{t("copy")}</button></>}
          {cur.was && <button type="button" disabled={busy} className={btnDanger} onClick={() => confirm(t("sure")) && store(list.filter((x) => x.slug !== cur.was), () => setCur(null))}>{t("del")}</button>}
          {dirty && <span className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{t("unsaved")}</span>}
        </div>
      </div>
    </div>
  );
}
