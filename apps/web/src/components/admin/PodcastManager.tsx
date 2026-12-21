"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { uploadMedia } from "@/lib/files/upload";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { PODCAST_DEFAULT, type Episode, type L3, type Podcast } from "@/lib/podcast";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

type L = "pl" | "en" | "it";
const W = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  section: W("Sekcja", "Section", "Sezione"), on: W("Sekcja włączona (strona /podcast widoczna)", "Section on (page /podcast visible)", "Sezione attiva (pagina /podcast visibile)"),
  title: W("Tytuł", "Title", "Titolo"), lead: W("Opis", "Description", "Descrizione"),
  episodes: W("Odcinki", "Episodes", "Puntate"), add: W("Nowy odcinek", "New episode", "Nuova puntata"),
  audio: W("Plik audio (mp3, m4a, ogg) albo adres", "Audio file (mp3, m4a, ogg) or address", "File audio (mp3, m4a, ogg) o indirizzo"),
  uploading: W("Przesyłam…", "Uploading…", "Carico…"), date: W("Data", "Date", "Data"), text: W("Tekst", "Text", "Testo"),
  cover: W("Okładka (opcjonalnie)", "Cover (optional)", "Copertina (facoltativa)"), published: W("Opublikowany", "Published", "Pubblicata"),
  save: W("Zapisz", "Save", "Salva"), saved: W("Zapisano", "Saved", "Salvato"), del: W("Usuń", "Delete", "Elimina"), sure: W("Usunąć ten odcinek?", "Delete this episode?", "Eliminare questa puntata?"),
  reset: W("Przywróć domyślne teksty", "Back to the default texts", "Torna ai testi predefiniti"), open: W("Otwórz /podcast", "Open /podcast", "Apri /podcast"),
  none: W("Jeszcze żadnych odcinków.", "No episodes yet.", "Ancora nessuna puntata."), up: W("Prześlij", "Upload", "Carica"), help: W("Kwadrat, 1000 px", "Square, 1000 px", "Quadrata, 1000 px"),
};
const blank = (): Episode => ({ id: Math.random().toString(36).slice(2, 10), title: { pl: "", en: "", it: "" }, text: { pl: "", en: "", it: "" }, audio: "", date: new Date().toISOString().slice(0, 10), published: true });

/** Admin › Podcast & voice: switch the section, its texts, and the episodes (audio, texts in 3 languages, cover). */
export function PodcastManager({ initial }: { initial: Podcast }) {
  const loc = useLocale();
  const l = (["pl", "en", "it"].includes(loc) ? loc : "en") as L;
  const toast = useToast();
  const [p, setP] = useState<Podcast>(initial);
  const [ed, setEd] = useState<Episode | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();
  const save = (next: Podcast) => { setP(next); start(async () => { const r = await setSetting("podcast", next); toast(r.ok ? T.saved[l] : r.error, r.ok ? "ok" : "error"); }); };
  const tri = (v: L3, set: (x: L3) => void, area = false) => (
    <div className="grid gap-2 sm:grid-cols-3">
      {(["pl", "en", "it"] as const).map((x) => (
        <label key={x} className="block text-[10px] tracking-[0.14em] text-black/50 uppercase dark:text-white/50">{x}
          {area ? <textarea value={v[x]} onChange={(e) => set({ ...v, [x]: e.target.value })} rows={3} className={cn(textareaClass, "mt-1")} /> : <input value={v[x]} onChange={(e) => set({ ...v, [x]: e.target.value })} className={cn(inputClass, "mt-1")} />}
        </label>
      ))}
    </div>
  );
  const upload = async (f: File | undefined) => {
    if (!f || !ed) return;
    setBusy(true);
    const ext = (f.name.split(".").pop() ?? "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3";
    const r = await uploadMedia(`podcast/${crypto.randomUUID()}.${ext}`, f);
    setBusy(false);
    if (r.ok) setEd({ ...ed, audio: r.url }); else toast(r.error, "error");
  };
  const keep = () => {
    if (!ed?.audio) return;
    const eps = p.episodes.some((e) => e.id === ed.id) ? p.episodes.map((e) => (e.id === ed.id ? ed : e)) : [ed, ...p.episodes];
    save({ ...p, episodes: eps.sort((a, b) => b.date.localeCompare(a.date)) });
    setEd(null);
  };
  return (
    <div className="space-y-6">
      <Card title={T.section[l]}>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={p.on} disabled={pending} onChange={(e) => save({ ...p, on: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" /> {T.on[l]}</label>
        <div className="mt-4 space-y-4">
          <Field label={T.title[l]}>{tri(p.title, (x) => setP({ ...p, title: x }))}</Field>
          <Field label={T.lead[l]}>{tri(p.lead, (x) => setP({ ...p, lead: x }), true)}</Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => save(p)} className={btnPrimary}>{T.save[l]}</button>
          <button type="button" disabled={pending} onClick={() => save({ ...p, title: PODCAST_DEFAULT.title, lead: PODCAST_DEFAULT.lead })} className={btnGhost}>{T.reset[l]}</button>
          <a href={`/${l}/podcast`} target="_blank" rel="noreferrer" className={btnGhost}>{T.open[l]} ↗</a>
        </div>
      </Card>

      <Card title={`${T.episodes[l]} · ${p.episodes.length}`}>
        {!ed && <button type="button" onClick={() => setEd(blank())} className={btnPrimary}>+ {T.add[l]}</button>}
        {ed && (
          <div className="space-y-4 rounded-2xl border border-[#B08D57]/40 p-4">
            <Field label={T.audio[l]}>
              <div className="flex flex-wrap items-center gap-2">
                <input type="file" accept="audio/*" disabled={busy} onChange={(e) => void upload(e.target.files?.[0])} className="text-sm" />
                {busy && <span className="text-sm">{T.uploading[l]}</span>}
              </div>
              <input value={ed.audio} onChange={(e) => setEd({ ...ed, audio: e.target.value })} placeholder="https://…" className={cn(inputClass, "mt-2 font-mono text-xs")} />
              {ed.audio && <audio controls src={ed.audio} className="mt-2 w-full" />}
            </Field>
            <Field label={T.date[l]}><input type="date" value={ed.date} onChange={(e) => setEd({ ...ed, date: e.target.value })} className={inputClass} /></Field>
            <Field label={T.title[l]}>{tri(ed.title, (x) => setEd({ ...ed, title: x }))}</Field>
            <Field label={T.text[l]}>{tri(ed.text, (x) => setEd({ ...ed, text: x }), true)}</Field>
            <Field label={T.cover[l]}><ImageUploader value={ed.cover ? [ed.cover] : []} onChange={(v) => setEd({ ...ed, cover: v[0] })} folder="podcast" max={1} labels={{ upload: T.up[l], uploading: T.uploading[l], help: T.help[l] }} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ed.published} onChange={(e) => setEd({ ...ed, published: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" /> {T.published[l]}</label>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!ed.audio || pending} onClick={keep} className={btnPrimary}>{T.save[l]}</button>
              <button type="button" onClick={() => setEd(null)} className={btnGhost}>✕</button>
            </div>
          </div>
        )}
        <ul className="mt-5 divide-y divide-black/5 dark:divide-white/10">
          {p.episodes.length === 0 && <li className="py-3 text-sm text-black/50 dark:text-white/50">{T.none[l]}</li>}
          {p.episodes.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="font-mono text-xs text-black/50 dark:text-white/50">{e.date}</span>
              <span className="min-w-0 flex-1 truncate text-sm">{e.title[l] || e.title.en || e.title.pl || e.id}</span>
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] uppercase", e.published ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-black/10 dark:bg-white/10")}>{e.published ? T.published[l] : "—"}</span>
              <button type="button" onClick={() => setEd(e)} className={btnGhost}>✎</button>
              <button type="button" onClick={() => { if (window.confirm(T.sure[l])) save({ ...p, episodes: p.episodes.filter((x) => x.id !== e.id) }); }} className={btnDanger}>{T.del[l]}</button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
