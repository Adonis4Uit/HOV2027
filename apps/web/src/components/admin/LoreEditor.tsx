"use client";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { loreTexts, saveContent } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { loreField, loreTitle, SECRETS, SK, SKY, type LoreKind as Kind } from "@/lib/lore-names";
import { ARCANA, type Lang } from "@/lib/tarot";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, textareaClass } from "./ui";

/** Admin › Numerology and Matrix › Texts of the readings (N67): the brain, number by number and arcanum by arcanum (site_content `numlore.<n>`, `arclore.<n>`). */
type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it }), LANGS: Lang[] = ["pl", "en", "it"];
const T = {
  lead: l("Z tych tekstów układają się bezpłatne czytania. Tekst jest już w polu: popraw go i zapisz. Światło, cień, miłość i pieniądze arkanów zmienia się w zakładce Energie, a ich styl i kolory w Tarocie.", "The free readings are composed from these texts. The text is already in the field: correct it and save. Light, shadow, love and money of the arcana are changed in the Energies tab, their style and colours under Tarot.", "Da questi testi nascono le letture gratuite. Il testo è già nel campo: correggilo e salva. Luce, ombra, amore e soldi degli arcani si cambiano nella scheda Energie, il loro stile e i colori nei Tarocchi."),
  skyLead: l("Z tych tekstów układają się karta urodzenia i karta Couture. Tekst jest już w polu: popraw go i zapisz. Księżyc, Merkury, Mars i Ascendent w znakach mają teksty na swoich stronach (Treści).", "The birth chart and the Couture chart are composed from these texts. The text is already in the field: correct it and save. Moon, Mercury, Mars and Ascendant in the signs keep their texts with their own pages (Content).", "Da questi testi nascono la carta natale e la carta Couture. Il testo è già nel campo: correggilo e salva. Luna, Mercurio, Marte e Ascendente nei segni hanno i testi nelle loro pagine (Contenuti)."),
  styleLead: l("Z tych tekstów są zrobione strony Sekrety Wenus. Tekst jest już w polu: popraw go i zapisz. W tekstach o Księżycu zostaw {moon}: w tym miejscu pojawia się znak.", "The pages of the secrets of Venus are made of these texts. The text is already in the field: correct it and save. In the texts of the Moon keep {moon}: the sign appears there.", "Le pagine dei segreti di Venere sono fatte di questi testi. Il testo è già nel campo: correggilo e salva. Nei testi della Luna lascia {moon}: lì compare il segno."), one: l("Wróć do oryginału", "Back to the original", "Torna all'originale"),
  life: l("O życiu", "For life", "Per la vita"), wear: l("O modzie", "For fashion", "Per la moda"),
  num: l("Liczby", "Numbers", "Numeri"), arc: l("Arkana Matrycy", "Arcana of the Matrix", "Arcani della Matrice"), which: l("Którą zmieniasz", "Which one", "Quale"), save: l("Zapisz", "Save", "Salva"), saved: l("Teksty zapisane", "Texts saved", "Testi salvati"), back: l("Teksty House of Venus", "House of Venus texts", "Testi di House of Venus"), wait: l("Chwila…", "One moment…", "Un momento…"), fail: l("Nie udało się wczytać tekstów.", "The texts could not be loaded.", "Non riesco a caricare i testi."),
};
type Patch = Record<string, Partial<L3> | undefined>;
/** The fields of the fashion readings; the others speak of life (N92). */
const WEAR = new Set(["cut", "fabric", "colour", "detail", "scent", "letgo", "look"]);
export function LoreEditor({ patches, book, signs = {} }: { patches: Record<string, Record<string, unknown>>; /** Astrology: the birth chart or the secrets of Venus. Without it: numbers and Matrix. */ book?: "skylore" | "stylelore"; signs?: Record<string, string> }) {
  const sky = !!book, style = book === "stylelore";
  const [wear, setWear] = useState(false), L = useLocale() as Lang, t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [kind, setKind] = useState<Kind>(book ?? "numlore"), [n, setN] = useState<number | string>(style ? "scent-aries" : sky ? SKY[0]! : 1), [lang, setLang] = useState<Lang>(L), id = `${kind}.${n}`;
  const [base, setBase] = useState<Partial<Record<Kind, Record<string, Record<string, L3>>>>>({}), [bad, setBad] = useState(false), [edits, setEdits] = useState<Record<string, Patch>>({}), toast = useToast(), router = useRouter(), [pending, start] = useTransition();
  useEffect(() => { if (base[kind]) return; let on = true; loreTexts(kind).then((r) => { if (!on) return; if (r.ok) { setBad(false); setBase((b) => ({ ...b, [kind]: r.base })); } else setBad(true); }, () => on && setBad(true)); return () => { on = false; }; }, [kind, base]);
  const v = edits[id] ?? ((patches[id] ?? {}) as Patch), b = base[kind]?.[String(n)], list: (number | string)[] = style ? [] : sky ? SKY : kind === "numlore" ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33] : ARCANA.map((a) => a.n);
  const save = (value: Patch | null) => start(async () => {
    const clean = value && Object.fromEntries(Object.entries(value).flatMap(([k, x]) => { const y = Object.fromEntries(LANGS.flatMap((g) => (x?.[g]?.trim() && x[g]!.trim() !== b?.[k]?.[g] ? [[g, x[g]!.trim().slice(0, 900)]] : []))); return Object.keys(y).length ? [[k, y]] : []; }));
    const r = await saveContent(id, clean && Object.keys(clean).length ? clean : null);
    toast(r.ok ? t("saved") : `✗ ${r.error}`, r.ok ? "ok" : "error");
    if (r.ok) { setEdits((e) => ({ ...e, [id]: (clean ?? {}) as Patch })); router.refresh(); }
  });
  const title = (x: string) => loreTitle(kind, x, L, signs);
  const field = (k: string) => loreField(kind, k, L, signs);
  const changed = (k: string) => v[k]?.[lang] !== undefined && v[k]![lang] !== b?.[k]?.[lang];
  const put = (k: string, x: string | undefined) => setEdits((e) => ({ ...e, [id]: { ...v, [k]: { ...v[k], [lang]: x } } }));
  const pill = (on: boolean) => cn("min-h-11 rounded-full border px-5 text-[15px]", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15");
  return (
    <Card>
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t(style ? "styleLead" : sky ? "skyLead" : "lead")}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {!sky && (["numlore", "arclore"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setN(1); }} className={pill(kind === k)}>{t(k === "numlore" ? "num" : "arc")}</button>)}
        <select value={n} onChange={(e) => setN(sky ? e.target.value : Number(e.target.value))} aria-label={t("which")} className="h-11 min-w-0 flex-1 basis-48 rounded-md border border-black/10 bg-white px-3 text-[16px] sm:max-w-xs dark:border-white/15 dark:bg-[#1C1A20]">{style && Object.entries(SECRETS).map(([k, g]) => <optgroup key={k} label={SK[k]![L]}>{g.map((x) => <option key={x} value={x}>{SK[k]![L]}: {title(x)}{patches[`stylelore.${x}`] ? " •" : ""}</option>)}</optgroup>)}{list.map((x) => <option key={x} value={x}>{sky ? title(String(x)) : x}{kind === "arclore" ? `. ${ARCANA[Number(x) - 1]!.name[L]}` : ""}{patches[`${kind}.${x}`] ? " •" : ""}</option>)}</select>
        <span className="ml-auto flex gap-1">{LANGS.map((g) => <button key={g} type="button" aria-pressed={lang === g} onClick={() => setLang(g)} className={cn("h-11 w-12 rounded-full border text-[14px] uppercase", lang === g ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{g}</button>)}</span>
      </div>
      {!b && <p role={bad ? "alert" : "status"} className="mt-6 text-[15px]">{t(bad ? "fail" : "wait")}</p>}
      {b && !sky && <div role="group" className="mt-6 grid max-w-md grid-cols-2 rounded-full border border-black/10 p-1 dark:border-white/15">{[false, true].map((x) => <button key={String(x)} type="button" aria-pressed={wear === x} onClick={() => setWear(x)} className={cn("min-h-11 rounded-full px-4 text-[15px]", wear === x ? "bg-[#1C1A20] text-white dark:bg-[#C6A15B] dark:text-black" : "opacity-70")}>{t(x ? "wear" : "life")}</button>)}</div>}
      {b && <div className="mt-6 grid gap-5 md:grid-cols-2">{Object.keys(b).filter((k) => sky || WEAR.has(k) === wear).map((k) => (
        <div key={k}><span className="mb-1.5 flex min-h-8 items-center gap-2 text-[15px] font-medium"><label htmlFor={`${id}-${k}`}>{field(k)}</label>{changed(k) && <button type="button" onClick={() => put(k, undefined)} className="ml-auto min-h-8 text-[14px] text-[#8A6A3A] underline underline-offset-4 dark:text-[#D9BC8A]">{t("one")}</button>}</span>
          <textarea id={`${id}-${k}`} rows={3} value={v[k]?.[lang] ?? b[k]![lang]} onChange={(e) => put(k, e.target.value)} onBlur={(e) => { if (!e.target.value.trim()) put(k, undefined); }} className={cn(textareaClass, "w-full text-[16px] leading-relaxed [field-sizing:content]", changed(k) && "!border-[#C6A15B]")} /></div>
      ))}</div>}
      <div className="mt-6 flex flex-wrap gap-2"><button type="button" disabled={pending || !edits[id]} onClick={() => save(v)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {t("save")}</button><button type="button" disabled={pending || !patches[id]} onClick={() => save(null)} className={btnGhost}>↺ {t("back")}</button></div>
    </Card>
  );
}
