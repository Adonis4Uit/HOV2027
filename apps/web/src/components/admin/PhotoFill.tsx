"use client";
// The sheet of a piece filled in from its photo (idea 57): the vision model proposes, the staff ticks what is right.
// Nothing is written over by itself, and size, condition, measures and price are never guessed.
import { useLocale } from "next-intl";
import { useState } from "react";
import { SIGNS } from "@hov/astro/zodiac";
import type { ProductInput } from "@/lib/actions/admin";
import { adminLang } from "@/lib/admin-print-text";
import { aiErrText, photoData } from "@/lib/ai-client";
import { askVision, type VisionGarment } from "@/lib/vision";
import { cn } from "@/lib/cn";
import { mainLang } from "@/lib/piece-i18n";
import { btnGhost, btnPrimary, Card } from "./ui";

type L3 = { pl: string; en: string; it: string };
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const X = {
  title: l("Wypełnij ze zdjęcia", "Fill in from the photo", "Compila dalla foto"), lead: l("AI ogląda pierwsze zdjęcie i proponuje pola. Zaznacz, co jest prawdą, resztę zostaw.", "The AI looks at the first photo and proposes the fields. Tick what is true, leave the rest.", "L'IA guarda la prima foto e propone i campi. Spunta quello che è giusto, il resto lascialo."),
  first: l("Najpierw dodaj zdjęcie.", "Add a photo first.", "Prima aggiungi una foto."), go: l("Obejrzyj zdjęcie", "Look at the photo", "Guarda la foto"), busy: l("Oglądam zdjęcie…", "Looking at the photo…", "Guardo la foto…"), lang: l("Język tekstów", "Language of the texts", "Lingua dei testi"),
  no: l("Na tym zdjęciu nie widać jednej rzeczy. Wybierz zdjęcie z całą rzeczą na pierwszym miejscu.", "One single piece cannot be seen in this photo. Put a photo of the whole piece first.", "In questa foto non si riconosce un capo solo. Metti per prima una foto del capo intero."), img: l("Nie udało się wczytać zdjęcia.", "The photo could not be loaded.", "Non sono riuscito a caricare la foto."),
  apply: l("Wpisz zaznaczone", "Fill in what is ticked", "Inserisci quelli spuntati"), done: l("Wpisane. Sprawdź i zapisz.", "Filled in. Check and save.", "Inseriti. Controlla e salva."), label: l("Tkaninę i epokę sprawdź na metce: ze zdjęcia to tylko przypuszczenie.", "Check fabric and era on the label: from a photo they are only a guess.", "Tessuto ed epoca controllali sull'etichetta: dalla foto sono solo un'ipotesi."), now: l("teraz", "now", "adesso"),
  f: { title: l("Tytuł", "Title", "Titolo"), category: l("Kategoria", "Category", "Categoria"), era: l("Epoka", "Era", "Epoca"), fabric: l("Tkanina", "Fabric", "Tessuto"), color: l("Kolor", "Colour", "Colore"), note: l("Opis", "Description", "Descrizione"), venus: l("Znaki Wenus", "Venus signs", "Segni di Venere") },
};
type Key = keyof typeof X.f;
type Row = { k: Key; v: string | string[]; show: string; on: boolean; was: string };

function eraFrom(s = ""): string | null {
  const x = s.toLowerCase();
  if (/contemp|modern|202\d/.test(x)) return "Contemporary";
  if (/y2k|2000|200\d/.test(x)) return "Y2K";
  if (/201\d/.test(x)) return "2010s";
  const m = /(?:19)?([5-9])0\s*['’]?s?/.exec(x);
  if (m) return `${m[1]}0s`;
  return /19[0-4]\d|[2-4]0s/.test(x) ? "Pre-1950" : null;
}
function categoryFrom(g: VisionGarment, slugs: string[]) {
  const y = (g.type ?? "").toLowerCase(), want = g.category === "bottom" ? [/skirt|spódn|gonna/.test(y) ? "skirts" : "trousers"] : /\bfur\b|futro|pelliccia/.test(y) ? ["furs", "coats"] : /blazer|suit|tailor|marynark|giacca sartor|smoking|tuxedo/.test(y) ? ["tailoring"] : /\bhat\b|beret|kapelusz|cappello/.test(y) ? ["hats", "accessories"] : ({ dress: ["dresses"], outerwear: ["coats"], top: ["tops"], knitwear: ["knitwear"], shoes: ["shoes", "accessories"], bag: ["bags", "accessories"], jewellery: ["jewellery", "accessories"], accessory: ["accessories"] } as Record<string, string[]>)[g.category ?? ""] ?? [];
  return want.find((x) => slugs.includes(x)) ?? null;
}
export function PhotoFill({ p, onApply, categories, signNames }: { p: ProductInput; onApply: (x: Partial<ProductInput>) => void; categories: { slug: string; label: string }[]; signNames: Record<string, string> }) {
  const L = adminLang(useLocale()), t = (k: Exclude<keyof typeof X, "f">) => X[k][L];
  const [own, setLang] = useState<string | null>(null), lang = own ?? mainLang(p.i18n), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [rows, setRows] = useState<Row[]>([]);
  const look = async () => {
    setBusy(true); setMsg(""); setRows([]);
    try {
      const img = await photoData(p.images[0]!, 1024);
      if (!img) return setMsg(t("img"));
      const [g, v] = await Promise.all([askVision<VisionGarment>("garment", img, lang), askVision<{ venus?: { sign: string; score: number }[]; title?: string; description?: string }>("venus", img, lang)]);
      if (!g.ok) return setMsg(aiErrText(g.error));
      if (!g.data.is_garment) return setMsg(t("no"));
      const d = g.data, w = v.ok ? v.data : {}, out: Row[] = [];
      const add = (k: Key, val: string | string[] | null | undefined, show?: string, was = "", empty = !was) => { if (val && val.length) out.push({ k, v: val, show: show ?? String(val), was, on: empty }); };
      const cat = categoryFrom(d, categories.map((c) => c.slug)), signs = (w.venus ?? []).map((x) => x.sign?.toLowerCase()).filter((s) => (SIGNS as readonly string[]).includes(s)).slice(0, 3), era = eraFrom(d.era), nameOf = (s: string) => categories.find((c) => c.slug === s)?.label ?? s;
      add("title", w.title || d.type, undefined, p.title);
      add("category", cat, cat ? nameOf(cat) : "", nameOf(p.category), !p.id && cat !== p.category);
      add("era", era, undefined, p.era, !p.id && era !== p.era);
      add("fabric", d.material, undefined, p.fabric);
      add("color", d.colors?.slice(0, 2).map((c) => c.name).join(", "), undefined, p.color);
      add("note", w.description || d.summary, undefined, p.note);
      add("venus", signs, signs.map((s) => signNames[s] ?? s).join(", "), p.venus.map((s) => signNames[s] ?? s).join(", "));
      setRows(out);
    } catch { setMsg(aiErrText("net")); } finally { setBusy(false); }
  };
  const apply = () => { onApply(Object.fromEntries(rows.filter((r) => r.on).map((r) => [r.k, r.v])) as Partial<ProductInput>); setRows([]); setMsg(t("done")); };
  return (
    <Card title={t("title")}>
      <p className="text-sm text-black/60 dark:text-white/60">{p.images.length ? t("lead") : t("first")}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy || !p.images.length} onClick={() => void look()} className={btnGhost}>{busy ? t("busy") : t("go")}</button>
        <label className="flex min-h-10 items-center gap-2 text-sm">{t("lang")}<select value={lang} onChange={(e) => setLang(e.target.value)} className="h-10 rounded-md border border-black/15 bg-transparent px-2 uppercase dark:border-white/20">{["en", "pl", "it"].map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
      </div>
      <div aria-live="polite">
        {msg && <p className="mt-3 text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}
        {rows.length > 0 && <>
          <ul className="mt-4 divide-y divide-black/10 border-y border-black/10 dark:divide-white/10 dark:border-white/10">{rows.map((r, i) => <li key={r.k}><label className="flex cursor-pointer gap-3 py-3 text-sm"><input type="checkbox" checked={r.on} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} className="mt-0.5 h-5 w-5 shrink-0 accent-[#B08D57]" /><span className={cn("min-w-0", !r.on && "opacity-60")}><span className="font-medium">{X.f[r.k][L]}:</span> {r.show}{r.was && r.was !== r.show && <span className="mt-0.5 block text-xs opacity-60">{t("now")}: {r.was.slice(0, 140)}</span>}</span></label></li>)}</ul>
          <p className="mt-3 text-sm text-black/60 dark:text-white/60">{t("label")}</p>
          <button type="button" disabled={!rows.some((r) => r.on)} onClick={apply} className={cn(btnPrimary, "mt-3")}>{t("apply")}</button>
        </>}
      </div>
    </Card>
  );
}
