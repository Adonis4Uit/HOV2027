"use client";
import { useEffect, useState } from "react";
import { heavyMedia, optimizeMedia } from "@/lib/actions/media-optimize";
import { btnPrimary, Card } from "./ui";

const T = {
  it: { title: "Velocità delle immagini", lead: "Le foto pesanti (spesso PNG da strumenti IA) rallentano il sito. Qui si alleggeriscono tutte in una volta: stesso indirizzo, max 2560 px, WebP di alta qualità. Le nuove foto vengono già alleggerite al caricamento. Agisce sulle immagini di Supabase e sulla loro copia sul server (Gestione file), se c'è.", none: "Nessuna immagine pesante: il sito è leggero.", n: "immagini pesanti", total: "in tutto", go: "Alleggerisci adesso", working: "Lavoro…", saved: "risparmiati", done: "Fatto" },
  en: { title: "Image speed", lead: "Heavy photos (often PNGs from AI tools) slow the site down. Here they are all made lighter at once: same address, max 2560 px, high-quality WebP. New photos are already made lighter when uploaded. It works on the Supabase pictures and on their copy on the server (File manager), if there is one.", none: "No heavy images: the site is light.", n: "heavy images", total: "in total", go: "Make them lighter now", working: "Working…", saved: "saved", done: "Done" },
  pl: { title: "Szybkość obrazów", lead: "Ciężkie zdjęcia (często PNG z narzędzi AI) spowalniają stronę. Tutaj wszystkie są odchudzane naraz: ten sam adres, maks. 2560 px, WebP wysokiej jakości. Nowe zdjęcia są odchudzane już przy wgrywaniu. Działa na obrazach w Supabase i na ich kopii na serwerze (Menedżer plików), jeśli jest.", none: "Brak ciężkich obrazów: strona jest lekka.", n: "ciężkich obrazów", total: "łącznie", go: "Odchudź teraz", working: "Pracuję…", saved: "zaoszczędzono", done: "Gotowe" },
} as const;
const mb = (b: number) => `${(b / 1048576).toFixed(1)} MB`;

/** Admin › Images: finds heavy pictures in Storage and re-encodes them in place, a few at a time. */
export function MediaOptimizer({ locale }: { locale: string }) {
  const t = T[locale as keyof typeof T] ?? T.en;
  const [list, setList] = useState<{ name: string; size: number }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [doneN, setDoneN] = useState(0);
  const [saved, setSaved] = useState(0);
  const [err, setErr] = useState("");
  useEffect(() => { void heavyMedia().then((r) => setList(r.list), () => setList([])); }, []);
  const run = async () => {
    if (!list) return;
    setBusy(true);
    setErr("");
    let rest = [...list];
    while (rest.length) {
      const part = rest.slice(0, 3);
      rest = rest.slice(3);
      const r = await optimizeMedia(part.map((x) => x.name)).catch((e: unknown) => ({ ok: false, done: [], error: String(e) }));
      setDoneN((n) => n + part.length);
      setSaved((s) => s + r.done.reduce((a, x) => a + (x.before - x.after), 0));
      if (!r.ok) { setErr(r.error ?? "error"); break; }
    }
    setBusy(false);
    void heavyMedia().then((r) => setList(r.list));
  };
  if (!list) return null;
  const total = list.reduce((a, x) => a + x.size, 0);
  return (
    <Card title={t.title} className="mb-8">
      <p className="mb-4 max-w-3xl text-sm text-black/60 dark:text-white/60">{t.lead}</p>
      {list.length === 0 && !busy ? (
        <p className="text-sm text-emerald-700 dark:text-emerald-400">✓ {t.none}{saved > 0 && ` · ${mb(saved)} ${t.saved}`}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <p className="text-sm"><b>{list.length}</b> {t.n} · {mb(total)} {t.total}</p>
          <button type="button" disabled={busy} onClick={run} className={btnPrimary}>{busy ? `${t.working} ${doneN}/${list.length}` : t.go}</button>
          {saved > 0 && <span className="text-sm text-emerald-700">{mb(saved)} {t.saved}</span>}
          {busy && <span className="h-1.5 w-40 overflow-hidden rounded-full bg-black/10"><span className="block h-full bg-[#7A1E4E] transition-all" style={{ width: `${(doneN / Math.max(1, list.length)) * 100}%` }} /></span>}
          {err && <span className="text-sm text-red-700">{err}</span>}
        </div>
      )}
    </Card>
  );
}
