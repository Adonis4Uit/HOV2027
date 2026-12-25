"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { normalizeSeo, type L3, type SeoSettings } from "@/lib/seo";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./Toaster";
import { btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

const W = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const T = {
  card: W("Wyszukiwarki i podglądy linków", "Search engines and link previews", "Motori di ricerca e anteprime dei link"),
  lead: W(
    "Co Google i media społecznościowe pokazują o House of Venus. Każda strona może mieć własny tytuł; te wartości są domyślne. Mapa strony (sitemap.xml) i robots.txt aktualizują się same.",
    "What Google and social apps show about House of Venus. Pages may set their own titles; these are the defaults. The sitemap (sitemap.xml) and robots.txt update by themselves.",
    "Cosa mostrano Google e i social di House of Venus. Le pagine possono avere un titolo proprio; questi sono i valori predefiniti. La mappa (sitemap.xml) e robots.txt si aggiornano da soli.",
  ),
  title: W("Tytuł strony głównej", "Home page title", "Titolo della home"),
  desc: W("Opis (do 160 znaków)", "Description (up to 160 characters)", "Descrizione (fino a 160 caratteri)"),
  keys: W("Słowa kluczowe (po przecinku)", "Keywords (comma separated)", "Parole chiave (separate da virgola)"),
  image: W("Obraz podglądu linku (1200×630)", "Link preview picture (1200×630)", "Immagine di anteprima (1200×630)"),
  tw: W("Konto X / Twitter (bez @)", "X / Twitter account (without @)", "Account X / Twitter (senza @)"),
  same: W("Profile House of Venus (jeden adres na linię)", "Profiles of House of Venus (one address per line)", "Profili di House of Venus (un indirizzo per riga)"),
  structured: W("Dane strukturalne (ceny, dostępność, autor artykułu w wynikach Google)", "Structured data (prices, availability, article author in Google results)", "Dati strutturati (prezzi, disponibilità, autore nei risultati di Google)"),
  noindex: W("Ukryj cały serwis przed wyszukiwarkami (podgląd prywatny)", "Hide the whole site from search engines (private preview)", "Nascondi tutto il sito ai motori di ricerca (anteprima privata)"),
  preview: W("Podgląd w Google", "Google preview", "Anteprima su Google"),
  save: W("Zapisz", "Save", "Salva"),
  saved: W("Zapisano", "Saved", "Salvato"),
};

export function SeoEditor({ initial }: { initial: SeoSettings }) {
  const loc = useLocale();
  const l = (["pl", "en", "it"] as const).find((x) => x === loc) ?? "en";
  const [s, setS] = useState(initial);
  const [lang, setLang] = useState<keyof L3>(l);
  const [pending, start] = useTransition();
  const toast = useToast();
  const set3 = (k: "title" | "description" | "keywords", v: string) => setS((o) => ({ ...o, [k]: { ...o[k], [lang]: v } }));
  const save = () =>
    start(async () => {
      const r = await setSetting("seo", normalizeSeo(s));
      toast(r.ok ? T.saved[l] : r.error ?? "error", r.ok ? "ok" : "error");
    });
  const d = s.description[lang];
  return (
    <Card title={T.card[l]}>
      <p className="mb-4 text-sm text-black/60 dark:text-white/60">{T.lead[l]}</p>
      <div className="mb-4 flex gap-1">
        {(["pl", "en", "it"] as const).map((x) => (
          <button key={x} type="button" onClick={() => setLang(x)} className={cn("h-8 rounded-full px-3 text-xs uppercase", lang === x ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10")}>{x}</button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <label className="block"><span className={labelClass}>{T.title[l]}</span><input className={inputClass} value={s.title[lang]} maxLength={70} onChange={(e) => set3("title", e.target.value)} /></label>
          <label className="block">
            <span className={labelClass}>{T.desc[l]} · {d.length}</span>
            <textarea className={cn(textareaClass, d.length > 160 && "border-amber-500")} rows={3} value={d} onChange={(e) => set3("description", e.target.value)} />
          </label>
          <label className="block"><span className={labelClass}>{T.keys[l]}</span><input className={inputClass} value={s.keywords[lang]} onChange={(e) => set3("keywords", e.target.value)} /></label>
          <label className="block"><span className={labelClass}>{T.tw[l]}</span><input className={inputClass} value={s.twitter} onChange={(e) => setS({ ...s, twitter: e.target.value })} /></label>
          <label className="block">
            <span className={labelClass}>{T.same[l]}</span>
            <textarea className={textareaClass} rows={3} value={s.sameAs.join("\n")} placeholder="https://instagram.com/…" onChange={(e) => setS({ ...s, sameAs: e.target.value.split("\n").map((x) => x.trim()) })} />
          </label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={s.structured} onChange={(e) => setS({ ...s, structured: e.target.checked })} />{T.structured[l]}</label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={s.noindex} onChange={(e) => setS({ ...s, noindex: e.target.checked })} />{T.noindex[l]}</label>
        </div>
        <div className="space-y-4">
          <div>
            <span className={labelClass}>{T.image[l]}</span>
            <ImageUploader value={s.image ? [s.image] : []} onChange={(v) => setS({ ...s, image: v[v.length - 1] ?? "" })} folder="seo" max={1} labels={{ upload: "Upload", uploading: "…", help: "JPG / PNG · 1200×630" }} />
          </div>
          <div>
            <span className={labelClass}>{T.preview[l]}</span>
            <div className="rounded-lg border border-black/10 bg-white p-4 text-left dark:border-white/15 dark:bg-black/30">
              <p className="text-xs text-[#202124]/70 dark:text-white/60">houseofvenus.pl › {lang}</p>
              <p className="mt-1 text-lg text-[#1a0dab] dark:text-[#8ab4f8]">{s.title[lang] || "House of Venus"}</p>
              <p className="mt-1 text-sm text-[#4d5156] dark:text-white/70">{d.length > 160 ? `${d.slice(0, 157)}…` : d}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <a className="rounded-md bg-black/5 px-3 py-2 dark:bg-white/10" href="/sitemap.xml" target="_blank" rel="noreferrer">sitemap.xml ↗</a>
            <a className="rounded-md bg-black/5 px-3 py-2 dark:bg-white/10" href="/robots.txt" target="_blank" rel="noreferrer">robots.txt ↗</a>
          </div>
        </div>
      </div>
      <button type="button" className={cn(btnPrimary, "mt-5")} disabled={pending} onClick={save}>{T.save[l]}</button>
    </Card>
  );
}
