"use client";
/** Every model we can use, read live from the providers' APIs: text models per provider, image models of all providers.
 * Each row shows provider and maker, and its "i" opens the model card (price, billing, our use). */
import { useEffect, useMemo, useState } from "react";
import { Icon as SIcon } from "./Icon";
import { useLocale } from "next-intl";
import { aiImgModels, aiModels, aiProviders, type AiProv, type ImgModel } from "@/lib/ai-client";
import { AI_PROVIDERS } from "@/lib/ai-settings";
import { ModelChip } from "./ModelChip";

const T = {
  en: { text: "Text and vision models", image: "Image models", provider: "Provider", load: "Load", loading: "Loading…", search: "Search", only18: "18+ only", i2i: "edits photos", free: "free", vision: "sees images", none: "Nothing found.", nokey: "no key yet", ready: "ready", copy: "Copy", copied: "Copied", count: "models", perImg: "per image", all: "all", help: "Lists read live from each provider. Copy a name and paste it in a chain (AI Venus Mini › Models, Settings) or choose it in the chat and in the image studio." },
  it: { text: "Modelli di testo e visione", image: "Modelli per immagini", provider: "Servizio", load: "Carica", loading: "Carico…", search: "Cerca", only18: "solo 18+", i2i: "modifica foto", free: "gratis", vision: "vede immagini", none: "Nessun risultato.", nokey: "chiave mancante", ready: "pronto", copy: "Copia", copied: "Copiato", count: "modelli", perImg: "a immagine", all: "tutti", help: "Elenchi letti dal vivo da ogni servizio. Copia un nome e incollalo in una catena (AI Venus Mini › Modelli, Impostazioni) oppure sceglilo nella chat e nello studio immagini." },
  pl: { text: "Modele tekstu i wizji", image: "Modele obrazów", provider: "Dostawca", load: "Wczytaj", loading: "Ładowanie…", search: "Szukaj", only18: "tylko 18+", i2i: "edytuje zdjęcia", free: "darmowy", vision: "widzi obrazy", none: "Nic nie znaleziono.", nokey: "brak klucza", ready: "gotowy", copy: "Kopiuj", copied: "Skopiowano", count: "modeli", perImg: "za obraz", all: "wszystkie", help: "Listy czytane na żywo od dostawców. Skopiuj nazwę i wklej w łańcuch (AI Venus Mini › Modele, Ustawienia) albo wybierz w czacie i studiu obrazów." },
};

export function ModelsExplorer() {
  const locale = useLocale();
  const t = T[(locale as keyof typeof T)] ?? T.en;
  const [kind, setKind] = useState<"text" | "image">("text");
  const [prov, setProv] = useState<Record<string, AiProv>>({});
  const [p, setP] = useState("nano");
  const [list, setList] = useState<{ id: string; vision?: boolean; free?: boolean }[] | null>(null);
  const [imgs, setImgs] = useState<ImgModel[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [f, setF] = useState({ nsfw: false, i2i: false, free: false, vision: false, ip: "all" });
  const [copied, setCopied] = useState("");

  useEffect(() => { void aiProviders().then((r) => "providers" in r && r.providers && setProv(r.providers)); }, []);
  const loadText = (k: string) => { setP(k); setBusy(true); setList(null); void aiModels(k).then((r) => { setList("info" in r && r.info ? r.info : []); setBusy(false); }); };
  useEffect(() => { if (kind === "text" && !list) loadText(p); if (kind === "image" && !imgs) { setBusy(true); void aiImgModels("all").then((r) => { setImgs("models" in r && r.models ? r.models : []); setBusy(false); }); } }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = q.trim().toLowerCase();
  const shownText = useMemo(() => (list ?? []).filter((m) => (!s || m.id.toLowerCase().includes(s)) && (!f.free || m.free) && (!f.vision || m.vision)), [list, s, f]);
  const shownImg = useMemo(() => (imgs ?? []).filter((m) => (!s || `${m.id} ${m.name} ${m.maker}`.toLowerCase().includes(s)) && (!f.nsfw || m.nsfw) && (!f.i2i || m.i2i) && (f.ip === "all" || m.provider === f.ip)), [imgs, s, f]);
  const copy = (id: string) => { void navigator.clipboard?.writeText(id); setCopied(id); window.setTimeout(() => setCopied(""), 1500); };
  const chip = (on: boolean, label: string, fn: () => void) => <button type="button" onClick={fn} className={`h-8 shrink-0 rounded-full px-3 text-xs whitespace-nowrap ${on ? "bg-[#B08D57] text-white" : "border border-black/15 dark:border-white/15"}`}>{label}</button>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {chip(kind === "text", t.text, () => setKind("text"))}
        {chip(kind === "image", t.image, () => setKind("image"))}
      </div>
      <p className="text-xs text-black/55 dark:text-white/55">{t.help}</p>
      {kind === "text" && (
        <div className="hov-tabs flex gap-2 overflow-x-auto pb-1">
          {AI_PROVIDERS.map((x) => (
            <button key={x.k} type="button" onClick={() => loadText(x.k)} className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs whitespace-nowrap ${p === x.k ? "bg-[#17151A] text-white dark:bg-white dark:text-[#1c1424]" : "border border-black/15 dark:border-white/15"}`}>
              <span className={`h-2 w-2 rounded-full ${prov[x.k]?.ready ? "bg-emerald-400" : "bg-black/25 dark:bg-white/25"}`} />{x.name}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-10 min-w-0 flex-1 basis-56 rounded-lg border border-black/15 dark:border-white/15 bg-black/[0.04] dark:bg-white/5 px-3 text-sm" />
        {kind === "text" ? <>{chip(f.free, t.free, () => setF({ ...f, free: !f.free }))}{chip(f.vision, t.vision, () => setF({ ...f, vision: !f.vision }))}</> : <>
          {chip(f.nsfw, t.only18, () => setF({ ...f, nsfw: !f.nsfw }))}{chip(f.i2i, t.i2i, () => setF({ ...f, i2i: !f.i2i }))}
          <select value={f.ip} onChange={(e) => setF({ ...f, ip: e.target.value })} className="h-8 rounded-full border border-black/15 dark:border-white/15 bg-white px-2 dark:bg-[#1c1424] text-xs">
            <option value="all">{t.all}</option>{[...new Set((imgs ?? []).map((m) => m.provider))].map((x) => <option key={x} value={x}>{AI_PROVIDERS.find((y) => y.k === x)?.name ?? x}</option>)}
          </select>
        </>}
      </div>
      {busy && <p className="text-sm text-black/60 dark:text-white/60">{t.loading}</p>}
      {!busy && (
        <p className="text-xs text-black/50 dark:text-white/50">{kind === "text" ? shownText.length : shownImg.length} {t.count}{kind === "text" && prov[p] && !prov[p]!.ready ? ` · ${t.nokey}` : ""}</p>
      )}
      <ul className="grid gap-2 lg:grid-cols-2">
        {kind === "text" && shownText.slice(0, 400).map((m) => (
          <li key={m.id} className="flex min-w-0 items-center gap-2 rounded-lg border border-black/10 bg-white dark:border-white/10 dark:bg-white/[0.03] px-3 py-2">
            <ModelChip id={m.id} className="min-w-0 flex-1" />
            {m.free && <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 text-[10px] text-emerald-200">{t.free}</span>}
            {m.vision && <span className="shrink-0 text-xs" title={t.vision}><SIcon name="eye" size={14} className="inline-block align-[-2px]" /></span>}
            <button type="button" onClick={() => copy(m.id)} className="h-7 shrink-0 rounded-full border border-black/15 dark:border-white/15 px-2 text-[11px]">{copied === m.id ? t.copied : t.copy}</button>
          </li>
        ))}
        {kind === "image" && shownImg.slice(0, 400).map((m) => (
          <li key={m.id} className="min-w-0 rounded-lg border border-black/10 bg-white dark:border-white/10 dark:bg-white/[0.03] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <ModelChip id={m.id} className="min-w-0 flex-1" />
              <button type="button" onClick={() => copy(m.id)} className="h-7 shrink-0 rounded-full border border-black/15 dark:border-white/15 px-2 text-[11px]">{copied === m.id ? t.copied : t.copy}</button>
            </div>
            <p className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-black/55 dark:text-white/55">
              <span>{m.name}</span>
              {m.price != null && <span>{m.price === 0 ? t.free : `$${m.price.toFixed(4)} ${t.perImg}`}</span>}
              {m.i2i && <span>{t.i2i}</span>}
              {m.nsfw && <span className="text-rose-300">18+</span>}
              {m.steps && <span>steps {m.steps}</span>}{m.cfg && <span>cfg {m.cfg}</span>}
            </p>
          </li>
        ))}
      </ul>
      {!busy && (kind === "text" ? list && !shownText.length : imgs && !shownImg.length) && <p className="text-sm text-black/55 dark:text-white/55">{t.none}</p>}
    </div>
  );
}
