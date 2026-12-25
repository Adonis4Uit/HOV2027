"use client";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { classicTexts, saveContent } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { minorName, RANKS, SUIT, SUITS } from "@/lib/minor";
import { ARCANA, type Lang } from "@/lib/tarot";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, textareaClass } from "./ui";

/** Admin › Tarot › Classic readings (N66): what the 78 cards say in the classic tarot, on top of the house texts (site_content `classic.<n>`). */
type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it }), LANGS: Lang[] = ["pl", "en", "it"];
const F: [string, L3][] = [
  ["up", l("Prosta: znaczenie", "Upright: meaning", "Dritta: significato")], ["rev", l("Odwrócona: znaczenie", "Reversed: meaning", "Rovesciata: significato")],
  ["loveUp", l("Miłość, prosta", "Love, upright", "Amore, dritta")], ["loveRev", l("Miłość, odwrócona", "Love, reversed", "Amore, rovesciata")],
  ["workUp", l("Praca, prosta", "Work, upright", "Lavoro, dritta")], ["workRev", l("Praca, odwrócona", "Work, reversed", "Lavoro, rovesciata")],
  ["moneyUp", l("Pieniądze, prosta", "Money, upright", "Soldi, dritta")], ["moneyRev", l("Pieniądze, odwrócona", "Money, reversed", "Soldi, rovesciata")],
  ["self", l("Ja: co mówi o mnie", "Myself: what it says about me", "Io: che cosa dice di me")], ["tip", l("Rada karty", "Advice of the card", "Consiglio della carta")],
];
const T = {
  lead: l("Tak karty mówią w klasycznym tarocie: w pokoju, w karcie dnia i w bibliotece. Styl i ubrania to osobne teksty (zakładki Arkana Wielkie i Mniejsze). Tekst jest już w polu: popraw go i zapisz. Puste pole przywraca oryginał.", "This is how the cards speak in the classic tarot: in the room, in the card of the day and in the library. Style and clothes have their own texts (tabs Major and Minor Arcana). The text is already in the field: correct it and save. An empty field brings the original back.", "Così parlano le carte nei tarocchi classici: nella sala, nella carta del giorno e nella biblioteca. Stile e abbigliamento hanno i loro testi (schede Arcani Maggiori e Minori). Il testo è già nel campo: correggilo e salva. Un campo vuoto rimette l'originale."),
  one: l("Wróć do oryginału", "Back to the original", "Torna all'originale"), card: l("Karta", "Card", "Carta"), major: l("Arkana Wielkie", "Major Arcana", "Arcani Maggiori"), save: l("Zapisz", "Save", "Salva"), saved: l("Teksty karty zapisane", "Texts of the card saved", "Testi della carta salvati"), back: l("Teksty House of Venus", "House of Venus texts", "Testi di House of Venus"), wait: l("Chwila…", "One moment…", "Un momento…"), fail: l("Nie udało się wczytać tekstów.", "The texts could not be loaded.", "Non sono riuscito a caricare i testi."), prev: l("Poprzednia", "Previous", "Precedente"), next: l("Następna", "Next", "Successiva"),
};
type Patch = Record<string, Partial<L3> | undefined>;
export function ClassicEditor({ patches }: { patches: Record<string, Record<string, unknown>> }) {
  const L = useLocale() as Lang, t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [n, setN] = useState(1), [lang, setLang] = useState<Lang>(L);
  const [base, setBase] = useState<Record<number, Record<Lang, Record<string, string>>>>({}), [bad, setBad] = useState(false);
  const [edits, setEdits] = useState<Record<number, Patch>>({}), toast = useToast(), router = useRouter(), [pending, start] = useTransition();
  useEffect(() => { if (base[n]) return; let on = true; classicTexts(n).then((r) => { if (!on) return; if (r.ok) { setBad(false); setBase((b) => ({ ...b, [n]: r.base })); } else setBad(true); }, () => on && setBad(true)); return () => { on = false; }; }, [n, base]);
  const saved = (patches[`classic.${n}`] ?? {}) as Patch, v = edits[n] ?? saved, b = base[n]?.[lang];
  const save = (value: Patch | null) => start(async () => {
    const clean = value && Object.fromEntries(Object.entries(value).flatMap(([k, x]) => { const y = Object.fromEntries(LANGS.flatMap((g) => (x?.[g]?.trim() && x[g]!.trim() !== base[n]?.[g]?.[k] ? [[g, x[g]!.trim().slice(0, 900)]] : []))); return Object.keys(y).length ? [[k, y]] : []; }));
    const r = await saveContent(`classic.${n}`, clean && Object.keys(clean).length ? clean : null);
    toast(r.ok ? t("saved") : `✗ ${r.error}`, r.ok ? "ok" : "error");
    if (r.ok) { setEdits((e) => ({ ...e, [n]: (clean ?? {}) as Patch })); router.refresh(); }
  });
  const changed = (k: string) => v[k]?.[lang] !== undefined && v[k]![lang] !== b?.[k];
  const put = (k: string, x: string | undefined) => setEdits((e) => ({ ...e, [n]: { ...v, [k]: { ...v[k], [lang]: x } } }));
  const go = (d: number) => setN((x) => ((x - 1 + d + 78) % 78) + 1);
  return (
    <Card>
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t("lead")}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => go(-1)} aria-label={t("prev")} className={btnGhost}><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
        <select value={n} onChange={(e) => setN(Number(e.target.value))} aria-label={t("card")} className="h-11 min-w-0 flex-1 rounded-md border border-black/10 bg-white px-3 text-[16px] sm:max-w-sm dark:border-white/15 dark:bg-[#1C1A20]">
          <optgroup label={t("major")}>{ARCANA.map((a) => <option key={a.n} value={a.n}>{a.numeral} · {a.name[L]}{patches[`classic.${a.n}`] ? " •" : ""}</option>)}</optgroup>
          {SUITS.map((s, i) => <optgroup key={s} label={SUIT[s].name[L]}>{RANKS.map((r, j) => { const k = 23 + i * 14 + j; return <option key={k} value={k}>{minorName(s, r)[L]}{patches[`classic.${k}`] ? " •" : ""}</option>; })}</optgroup>)}
        </select>
        <button type="button" onClick={() => go(1)} aria-label={t("next")} className={btnGhost}><Icon name="arrow" className="h-4 w-4" /></button>
        <span className="ml-auto flex gap-1">{LANGS.map((g) => <button key={g} type="button" aria-pressed={lang === g} onClick={() => setLang(g)} className={cn("h-11 w-12 rounded-full border text-[14px] uppercase", lang === g ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{g}</button>)}</span>
      </div>
      {bad && !b && <p role="alert" className="mt-6 text-[15px]">{t("fail")}</p>}
      {!bad && !b && <p aria-live="polite" className="mt-6 text-[15px] text-black/60 dark:text-white/60">{t("wait")}</p>}
      {b && <div className="mt-6 grid gap-5 md:grid-cols-2">{F.filter(([k]) => n <= 22 || !["loveRev", "workRev", "moneyRev", "self"].includes(k)).map(([k, label]) => (
        <div key={k}><span className="mb-1.5 flex min-h-8 items-center gap-2 text-[15px] font-medium"><label htmlFor={`classic-${n}-${k}`}>{label[L]}</label>{changed(k) && <button type="button" onClick={() => put(k, undefined)} className="ml-auto min-h-8 text-[14px] text-[#8A6A3A] underline underline-offset-4 dark:text-[#D9BC8A]">{t("one")}</button>}</span>
          <textarea id={`classic-${n}-${k}`} rows={3} value={v[k]?.[lang] ?? b[k]} onChange={(e) => put(k, e.target.value)} onBlur={(e) => { if (!e.target.value.trim()) put(k, undefined); }} className={cn(textareaClass, "w-full text-[16px] leading-relaxed [field-sizing:content]", changed(k) && "!border-[#C6A15B]")} /></div>
      ))}</div>}
      <div className="mt-6 flex flex-wrap gap-2"><button type="button" disabled={pending || !edits[n]} onClick={() => save(v)} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {t("save")}</button><button type="button" disabled={pending || !patches[`classic.${n}`]} onClick={() => save(null)} className={btnGhost}>↺ {t("back")}</button></div>
    </Card>
  );
}
