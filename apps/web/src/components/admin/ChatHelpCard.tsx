"use client";
// Dashboard › Settings › Help on WhatsApp and Messenger (C41, 25/12).
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { adminLang } from "@/lib/admin-print-text";
import { CHAT_DEFAULT, normalizeChatHelp, type ChatHelp } from "@/lib/chat-help";
import { setSetting } from "@/lib/save-setting";
import { L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

const T = {
  pl: { title: "Pomoc na WhatsApp i Messengerze", lead: "Przycisk „Napisz do nas” na stronie rzeczy i w Centrum pomocy. W godzinach otwiera czat, poza nimi zbiera wiadomość: znajdziesz ją w Admin › Powiadomienia. Bez numerów zawsze zbiera wiadomość.", wa: "Numer WhatsApp z kierunkowym", ms: "Strona na Messengerze (nazwa albo link)", hours: "Godziny (czas warszawski)", closed: "zamknięte", hol: "Zamknięte w polskie dni wolne (Boże Narodzenie, Wielkanoc, 1 i 3 maja…)", away: "Urlop: nie ma nas", from: "Od", to: "Do", open: "Otwarte", note: "Jedno zdanie od House of Venus (możesz pominąć)", save: "Zapisz", saved: "Zapisane", back: "Domyślne godziny", bad: "Tego numeru nie rozpoznaję: wpisz go z kierunkowym, na przykład +48 600 000 000." },
  en: { title: "Help on WhatsApp and Messenger", lead: "The «Write to us» button on the page of a piece and in the Help centre. In opening hours it opens the chat, outside them it takes a message: you find it in Admin › Notices. Without numbers it always takes a message.", wa: "WhatsApp number with the country code", ms: "Messenger page (name or link)", hours: "Hours (Warsaw time)", closed: "closed", hol: "Closed on Polish public holidays (Christmas, Easter, 1 and 3 May…)", away: "Days away", from: "From", to: "To", open: "Open", note: "One sentence from House of Venus (you can skip it)", save: "Save", saved: "Saved", back: "Default hours", bad: "I do not recognise this number: write it with the country code, for example +48 600 000 000." },
  it: { title: "Assistenza su WhatsApp e Messenger", lead: "Il pulsante «Scrivici» nella pagina del capo e nel Centro assistenza. In orario apre la chat, fuori orario raccoglie il messaggio: lo trovi in Admin › Notifiche. Senza numeri raccoglie sempre il messaggio.", wa: "Numero WhatsApp con il prefisso", ms: "Pagina Messenger (nome o link)", hours: "Orari (ora di Varsavia)", closed: "chiuso", hol: "Chiuso nei giorni festivi polacchi (Natale, Pasqua, 1 e 3 maggio…)", away: "Ferie: non ci siamo", from: "Dal", to: "Al", open: "Aperto", note: "Una frase di House of Venus (puoi saltarla)", save: "Salva", saved: "Salvato", back: "Orari predefiniti", bad: "Non riconosco questo numero: scrivilo con il prefisso, per esempio +48 600 000 000." },
} as const;

export function ChatHelpCard({ initial, ai }: { initial: ChatHelp; ai: boolean }) {
  const loc = useLocale(), t = T[adminLang(loc)], toast = useToast(), [v, setV] = useState({ ...initial, whatsapp: initial.whatsapp && `+${initial.whatsapp}` }), [away, setAway] = useState<string[]>(initial.away ?? ["", ""]), [pending, start] = useTransition();
  const day = (d: number) => new Intl.DateTimeFormat(loc, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + d)));
  const put = (i: number, h: ChatHelp["hours"][number]) => setV({ ...v, hours: v.hours.map((x, j) => (j === i ? h : x)) });
  const save = () => start(async () => {
    const clean = normalizeChatHelp({ ...v, away });
    if (v.whatsapp.trim() && !clean.whatsapp) return toast(t.bad, "error");
    const r = await setSetting("chat_help", clean);
    if (r.ok) { setV({ ...clean, whatsapp: clean.whatsapp && `+${clean.whatsapp}` }); toast(t.saved); } else toast(r.error, "error");
  });
  return (
    <Card title={t.title}>
      <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Field label={t.wa}><input type="tel" value={v.whatsapp} onChange={(e) => setV({ ...v, whatsapp: e.target.value })} placeholder="+48 600 000 000" className={inputClass} /></Field>
        <Field label={t.ms}><input value={v.messenger} onChange={(e) => setV({ ...v, messenger: e.target.value })} placeholder="houseofvenus.pl" className={inputClass} /></Field>
      </div>
      <p className="mt-6 text-[13px] font-medium">{t.hours}</p>
      <ul className="mt-2 divide-y divide-black/8 dark:divide-white/10">
        {v.hours.map((h, i) => (
          <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
            <label className="flex min-h-11 w-40 items-center gap-3 text-sm"><input type="checkbox" checked={!!h} onChange={(e) => put(i, e.target.checked ? ["10:00", "18:00"] : null)} className="h-5 w-5 accent-[#B08D57]" aria-label={`${t.open}: ${day(i)}`} /><span className="first-letter:uppercase">{day(i)}</span></label>
            {h ? <span className="flex items-center gap-2"><input type="time" value={h[0]} onChange={(e) => put(i, [e.target.value, h[1]])} aria-label={`${day(i)} 1`} className={`${inputClass} !w-[8.4rem]`} /> – <input type="time" value={h[1]} onChange={(e) => put(i, [h[0], e.target.value])} aria-label={`${day(i)} 2`} className={`${inputClass} !w-[8.4rem]`} /></span> : <span className="text-sm text-black/55 dark:text-white/55">{t.closed}</span>}
          </li>
        ))}
      </ul>
      <label className="mt-3 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={v.holidays} onChange={(e) => setV({ ...v, holidays: e.target.checked })} className="h-5 w-5 shrink-0 accent-[#B08D57]" /> {t.hol}</label>
      <fieldset className="mt-3"><legend className="mb-1.5 text-[13px] font-medium">{t.away}</legend>
        <div className="flex flex-wrap items-center gap-3">{([t.from, t.to] as const).map((n, i) => <label key={n} className="flex items-center gap-2 text-sm">{n}<input type="date" value={away[i]} onChange={(e) => setAway(i ? [away[0]!, e.target.value] : [e.target.value, away[1]!])} className={`${inputClass} !w-44`} /></label>)}{(away[0] || away[1]) && <button type="button" onClick={() => setAway(["", ""])} className="min-h-11 px-2 text-[13px] underline underline-offset-4">✕</button>}</div>
      </fieldset>
      <div className="mt-5"><L3Field label={t.note} value={v.note} onChange={(note) => setV({ ...v, note })} about="a short note above the button to write to the boutique" rows={2} ai={ai} /></div>
      <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t.save}</button><button type="button" onClick={() => setV({ ...v, hours: CHAT_DEFAULT.hours })} className={btnGhost}>{t.back}</button></div>
    </Card>
  );
}
