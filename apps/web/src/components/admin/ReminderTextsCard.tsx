"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import { REMINDER_KEYS, REMINDER_TEXTS, reminderText, type ReminderKey, type ReminderTexts } from "@/lib/reminder-texts";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { OwnInput } from "./OwnInput";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

export type PushStats = { devices: number; members: number; everything: number; failing: number; cards: number };
const LANGS = ["pl", "en", "it"] as const;
type L = (typeof LANGS)[number];
const T = {
  it: { title: "Promemoria e notifiche sul telefono", lead: "Le parole che arrivano nella campanella e sul telefono. Il testo è già nel campo: correggilo e salva. Un campo vuoto rimette l'originale.", stats: (s: PushStats) => `${s.members} clienti con le notifiche accese, su ${s.devices} dispositivi. ${s.everything} ricevono anche ordini e messaggi. Carta del giorno al mattino: ${s.cards}.`, none: "Nessuno le ha ancora accese.", missing: "I numeri compaiono dopo l'aggiornamento del database.", card: "{card} = il nome della carta", preview: "Sul telefono", save: "Salva", saved: "Salvato", reset: "Torna ai testi predefiniti", sample: "La Stella",
    k: { show: "Carta del giorno già scoperta", card: "Carta del giorno a sorpresa", outfit: "Outfit del giorno", venus: "Dov'è Venere", diary: "Diario", care: "Cura dei vestiti" } },
  en: { title: "Reminders and phone notifications", lead: "The words that arrive in the bell and on the phone. The text is already in the field: correct it and save. An empty field brings the original back.", stats: (s: PushStats) => `${s.members} clients with notifications on, on ${s.devices} devices. ${s.everything} also receive orders and messages. Card of the day in the morning: ${s.cards}.`, none: "Nobody has switched them on yet.", missing: "The numbers appear after the update of the database.", card: "{card} = the name of the card", preview: "On the phone", save: "Save", saved: "Saved", reset: "Back to the default texts", sample: "The Star",
    k: { show: "Card of the day, already turned", card: "Card of the day, as a surprise", outfit: "Outfit of the day", venus: "Where Venus is", diary: "Diary", care: "Care of the clothes" } },
  pl: { title: "Przypomnienia i powiadomienia na telefonie", lead: "Słowa, które przychodzą do dzwonka i na telefon. Tekst jest już w polu: popraw go i zapisz. Puste pole przywraca oryginał.", stats: (s: PushStats) => `Klientki z włączonymi powiadomieniami: ${s.members}, urządzenia: ${s.devices}. Także zamówienia i wiadomości: ${s.everything}. Karta dnia rano: ${s.cards}.`, none: "Nikt ich jeszcze nie włączył.", missing: "Liczby pojawią się po aktualizacji bazy danych.", card: "{card} = nazwa karty", preview: "Na telefonie", save: "Zapisz", saved: "Zapisano", reset: "Przywróć teksty domyślne", sample: "Gwiazda",
    k: { show: "Karta dnia, od razu odkryta", card: "Karta dnia jako niespodzianka", outfit: "Strój dnia", venus: "Gdzie jest Wenus", diary: "Dziennik", care: "Pielęgnacja ubrań" } },
};

/** Admin › Notifications: the words of the reminders in the three languages, and how many phones have the notifications on (numbers only). */
export function ReminderTextsCard({ texts, stats }: { texts: ReminderTexts; stats: PushStats | null }) {
  const loc = useLocale() as L, t = T[loc] ?? T.en, toast = useToast(), [pending, start] = useTransition();
  const [v, setV] = useState<ReminderTexts>(texts ?? {}), [lang, setLang] = useState<L>(LANGS.includes(loc) ? loc : "pl"), [key, setKey] = useState<ReminderKey>("show");
  const save = (next: ReminderTexts) => start(async () => { const r = await setSetting("reminder_texts", next); if (r.ok) toast(t.saved); else toast(r.error, "error"); });
  return (
    <Card title={t.title}>
      <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{stats ? (stats.devices ? t.stats(stats) : t.none) : t.missing}</p>
      <p className="mt-3 mb-5 text-xs leading-relaxed text-black/50 dark:text-white/50">{t.lead}</p>
      <div className="mb-4 flex flex-wrap gap-1.5">{LANGS.map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={cn("h-9 min-w-11 border px-3 text-xs transition", lang === l ? "border-[#6E2340] bg-[#6E2340] text-white" : "border-black/15 dark:border-white/15")}>{l.toUpperCase()}</button>)}</div>
      <div className="space-y-4">
        {REMINDER_KEYS.map((k) => (
          <Field key={k} label={`${t.k[k]} · ${lang.toUpperCase()}`}>
            <OwnInput value={v[k]?.[lang]} base={REMINDER_TEXTS[k][lang]} maxLength={120} onFocus={() => setKey(k)} onChange={(x) => setV({ ...v, [k]: { ...v[k], [lang]: x } })} />
            {k === "show" && <span className="mt-1 block text-xs text-black/50 dark:text-white/50">{t.card}</span>}
          </Field>
        ))}
      </div>
      <div className="mt-5 rounded-2xl border border-black/10 bg-black/[0.03] p-4 dark:border-white/10 dark:bg-white/[0.04]">
        <p className="text-xs text-black/50 dark:text-white/50">{t.preview}</p>
        <p className="mt-2 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-lg" />
          <span className="min-w-0 text-sm font-medium leading-snug break-words">{reminderText(v, key, lang, t.sample)}</span>
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => save(v)} className={btnPrimary}>{t.save}</button>
        <button type="button" disabled={pending} onClick={() => { setV({}); save({}); }} className={btnGhost}>{t.reset}</button>
      </div>
    </Card>
  );
}
