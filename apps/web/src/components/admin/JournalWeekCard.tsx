"use client";
// Dashboard › Journal › Word and story of the week (C37, C38): by itself every Monday, or the one chosen here.
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { WhyDraw } from "@/components/journal/WhyDraw";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { setSetting } from "@/lib/save-setting";
import { HOUSE_DRAW, houseOfWeek, type HouseKey, type JournalWeek, type WordKey, wordOfWeek } from "@/lib/why";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  pl: { title: "Słowo i historia tygodnia", lead: "W każdy poniedziałek na pierwsze miejsce wchodzi następne słowo i następny dom mody. Jeśli wybierzesz jedno tutaj, zostaje, dopóki nie wrócisz do „samo”.", word: "Słowo", house: "Dom mody", auto: "Samo, co poniedziałek", now: "Teraz", save: "Zapisz", back: "Wróć do automatycznego", saved: "Zapisane. Na stronie widać to po kilku minutach.", texts: "Zmień teksty", off: "wyłączone w Admin › Funkcje" },
  en: { title: "Word and story of the week", lead: "Every Monday the next word and the next fashion house take the first place. If you choose one here, it stays until you go back to «by itself».", word: "Word", house: "Fashion house", auto: "By itself, every Monday", now: "Now", save: "Save", back: "Back to automatic", saved: "Saved. It shows on the site after a few minutes.", texts: "Change the texts", off: "switched off in Admin › Features" },
  it: { title: "Parola e storia della settimana", lead: "Ogni lunedì passano al primo posto la parola e la casa di moda successive. Se ne scegli una qui, resta finché non torni ad «automatica».", word: "Parola", house: "Casa di moda", auto: "Automatica, ogni lunedì", now: "Adesso", save: "Salva", back: "Torna all'automatico", saved: "Salvato. Sul sito si vede dopo qualche minuto.", texts: "Cambia i testi", off: "spenta in Admin › Funzioni" },
} as const;

export function JournalWeekCard({ set, words, houses, off }: { set: JournalWeek; words: (readonly [string, string])[]; houses: (readonly [string, string])[]; off: [boolean, boolean] }) {
  const t = T[adminLang(useLocale())], toast = useToast(), [pending, start] = useTransition(), [v, setV] = useState(set), [own, setOwn] = useState(!!(set.word || set.house));
  const store = (next: JournalWeek) => start(async () => { const r = await setSetting("journal_week", next); if (r.ok) { setV(next); setOwn(!!(next.word || next.house)); toast(t.saved); } else toast(r.error, "error"); });
  const w = wordOfWeek(v), h = houseOfWeek(v);
  const part = (name: string, list: (readonly [string, string])[], value: string, now: string, draw: string, isOff: boolean, on: (k: string) => void) => (
    <div className="flex gap-5 rounded-xl border border-black/10 p-4 dark:border-white/12">
      <div className="h-32 w-[102px] shrink-0 rounded-lg bg-[#F1E8DB] p-2.5 text-[#1A1512]"><WhyDraw k={draw} /></div>
      <div className="min-w-0 flex-1">
        <label className="block text-sm font-medium">{name}{isOff && <span className="font-normal opacity-60"> ({t.off})</span>}<select value={value} onChange={(e) => on(e.target.value)} className={`${inputClass} mt-1.5`}><option value="">{t.auto}</option>{list.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <p className="mt-3 text-sm text-black/60 dark:text-white/60">{t.now}: {list.find(([k]) => k === now)?.[1]}</p>
      </div>
    </div>
  );
  return (
    <Card title={t.title}>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {part(t.word, words, v.word ?? "", w, w, off[0], (k) => setV({ ...v, word: (k || null) as WordKey | null }))}
        {part(t.house, houses, v.house ?? "", h, HOUSE_DRAW[h], off[1], (k) => setV({ ...v, house: (k || null) as HouseKey | null }))}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => store(v)} className={btnPrimary}>{t.save}</button>
        {own && <button type="button" disabled={pending} onClick={() => store({ word: null, house: null })} className={btnGhost}>{t.back}</button>}
        <Link href="/admin/texts" className={btnGhost}>{t.texts}</Link>
      </div>
    </Card>
  );
}
