"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { setSetting } from "@/lib/actions/admin";
import { useToast } from "./Toaster";
import { btnPrimary, Card, Field, inputClass } from "./ui";

const L = {
  it: { title: "Cosmic Hold e Velvet Rope", on: "I membri possono tenere da parte un capo", hours: "Ore di prenotazione (1–72)", max: "Capi tenuti insieme per persona (1–5)", note: "Un capo tenuto da qualcuno non si può comprare da altri finché la prenotazione non scade. La stessa persona può ritenere lo stesso capo una volta ogni 7 giorni. Velvet Rope: i capi nascosti si scelgono nell'editor del capo; la pagina è /velvet.", save: "Salva", saved: "Salvato" },
  en: { title: "Cosmic Hold and Velvet Rope", on: "Members can hold a piece aside", hours: "Hours of a hold (1–72)", max: "Pieces held at once per person (1–5)", note: "A piece held by someone cannot be bought by others until the hold ends. The same person can hold the same piece once every 7 days. Velvet Rope: hidden pieces are chosen in the piece editor; the page is /velvet.", save: "Save", saved: "Saved" },
  pl: { title: "Cosmic Hold i Velvet Rope", on: "Członkowie mogą zatrzymać rzecz", hours: "Godziny zatrzymania (1–72)", max: "Rzeczy trzymane naraz na osobę (1–5)", note: "Rzeczy zatrzymanej przez kogoś inni nie kupią, dopóki zatrzymanie nie minie. Ta sama osoba może zatrzymać tę samą rzecz raz na 7 dni. Velvet Rope: ukryte rzeczy wybiera się w edytorze rzeczy; strona to /velvet.", save: "Zapisz", saved: "Zapisano" },
};

export function HoldSettings({ initial }: { initial: { enabled: boolean; hours: number; max: number } }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const [v, setV] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Card title={t.title} className="mb-8">
      <div className="grid gap-5 md:grid-cols-3">
        <label className="flex items-center gap-3 text-sm md:col-span-3">
          <input type="checkbox" checked={v.enabled} onChange={(e) => setV({ ...v, enabled: e.target.checked })} /> {t.on}
        </label>
        <Field label={t.hours}><NumInput type="number" min={1} max={72} value={v.hours} onChange={(e) => setV({ ...v, hours: Number(e.target.value) })} className={inputClass} /></Field>
        <Field label={t.max}><NumInput type="number" min={1} max={5} value={v.max} onChange={(e) => setV({ ...v, max: Number(e.target.value) })} className={inputClass} /></Field>
        <div className="flex items-end">
          <button type="button" disabled={pending} className={btnPrimary} onClick={() => start(async () => { const r = await setSetting("hold", v); r.ok ? toast(t.saved) : toast(r.error, "error"); })}>{t.save}</button>
        </div>
        <p className="text-[11px] leading-relaxed text-black/50 md:col-span-3 dark:text-white/50">{t.note}</p>
      </div>
    </Card>
  );
}
