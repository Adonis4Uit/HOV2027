"use client";
/** Dashboard › Settings › Holiday mode (idea E26): the days away, the day the parcels leave again, where it is said, with a preview. */
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { AWAY_DEFAULT, AWAY_PLACES, awayDate, awayState, awayWords, dayAfter, normalizeAway, type AwayCfg, type AwayPlace } from "@/lib/away";
import { cn } from "@/lib/cn";
import { sayL3 } from "@/lib/l3";
import { setSetting } from "@/lib/save-setting";
import { L3Field } from "./L3Field";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  title: l("Tryb urlopowy", "Holiday mode", "Modalità vacanza"),
  lead: l("Podaj dni wolne: strona sama powie, kiedy odpoczywasz i kiedy paczki znowu wychodzą, a potem sama przestanie. Sklep i czytania działają cały czas. Zdjęty zostaje tylko napis o wysyłce w 24 godziny.", "Give the days away: the site says by itself when you rest and when the parcels leave again, then stops by itself. The shop and the readings keep working. Only the label about shipping within 24 hours is taken off.", "Indica i giorni di vacanza: il sito dice da solo quando riposi e quando ripartono i pacchi, poi smette da solo. Lo shop e le letture continuano a funzionare. Sparisce solo la scritta della spedizione in 24 ore."),
  on: l("Włączony w tych dniach", "On during these days", "Acceso in questi giorni"), from: l("Pierwszy dzień wolny", "First day away", "Primo giorno via"), to: l("Ostatni dzień wolny", "Last day away", "Ultimo giorno via"), ship: l("Paczki wychodzą od", "Parcels leave from", "I pacchi ripartono da"), before: l("Zapowiedź ile dni wcześniej", "Say it how many days before", "Annuncio quanti giorni prima"),
  where: l("Gdzie to widać", "Where it is seen", "Dove si vede"), own: l("Własny tekst (puste = gotowy). Możesz wpisać {from}, {to}, {ship}: zamienią się w daty.", "Your own text (empty = the ready one). You can write {from}, {to}, {ship}: they become the dates.", "Un testo tuo (vuoto = quello pronto). Puoi scrivere {from}, {to}, {ship}: diventano le date."), edit: l("Zmień tekst", "Change the text", "Cambia il testo"), close: l("Zamknij", "Close", "Chiudi"),
  save: l("Zapisz", "Save", "Salva"), saved: l("Zapisano", "Saved", "Salvato"), back: l("Jak na początku", "Back to default", "Come all'inizio"), bad: l("Podaj pierwszy i ostatni dzień, w dobrej kolejności.", "Give the first and the last day, in the right order.", "Indica il primo e l'ultimo giorno, nell'ordine giusto."),
  long: l("Od pierwszego dnia do wysyłki mija {a} dni. Prawo daje na dostawę najwyżej 30 dni, chyba że druga strona zgodzi się na dłużej.", "From the first day to the shipping there are {a} days. The law allows at most 30 days to deliver, unless the buyer agrees to more.", "Dal primo giorno alla spedizione passano {a} giorni. La legge dà al massimo 30 giorni per consegnare, se chi compra non accetta un tempo più lungo."),
  st: { now: l("Teraz widoczny na stronie", "On the site right now", "Adesso è visibile sul sito"), soon: l("Teraz widoczna zapowiedź", "The announcement is on the site", "Adesso si vede l'annuncio"), off: l("Teraz nic nie widać", "Nothing is seen right now", "Adesso non si vede niente") },
  places: { strip: l("Pasek na górze każdej strony", "Strip at the top of every page", "Striscia in cima a ogni pagina"), shop: l("Strona rzeczy i zamówienie", "Page of the piece and checkout", "Pagina del capo e checkout"), reply: l("Odpowiedź na wiadomość z Centrum pomocy", "Answer to a message from the Help centre", "Risposta a un messaggio dal Centro assistenza"), readings: l("Strona odczytów osobistych", "Page of the personal readings", "Pagina delle letture personali") } as Record<AwayPlace, Record<"pl" | "en" | "it", string>>,
};
export function AwayCard({ initial, ai }: { initial: AwayCfg; ai: boolean }) {
  const L = useL(), t = useTranslations("Away"), locale = useLocale(), toast = useToast(), [busy, start] = useTransition(), [v, setV] = useState(initial), [open, setOpen] = useState<AwayPlace | null>(null);
  const good = !!v.from && !!v.to && v.from <= v.to, clean = normalizeAway(v), state = awayState(clean, new Date()), span = good ? Math.round((Date.parse(clean.ship) - Date.parse(v.from)) / 864e5) : 0;
  const save = (x: AwayCfg) => { if (x.on && !(x.from && x.to && x.from <= x.to)) return toast(T.bad[L], "error"); start(async () => { const c = normalizeAway(x), r = await setSetting("away_mode", c); if (r.ok) setV(c); toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error"); }); };
  const say = (p: AwayPlace) => { const own = sayL3(v.words[p], locale); return own ? awayWords(own, clean, locale) : t(`${p}.now`, { from: awayDate(clean.from, locale), to: awayDate(clean.to, locale), ship: awayDate(clean.ship, locale) }); };
  const date = (k: "from" | "to" | "ship", value: string) => setV((x) => { const n = { ...x, [k]: value }; if (k === "from" && n.to && n.to < value) n.to = value; if (k !== "ship" && n.to && (n.ship <= n.to || x.ship === dayAfter(x.to))) n.ship = dayAfter(n.to); return n; });
  return (
    <Card title={T.title[L]}>
      <p className={cn("max-w-3xl", soft)}>{T.lead[L]}</p>
      <label className="mt-5 flex min-h-11 items-center gap-3 text-[15px]"><input type="checkbox" checked={v.on} onChange={(e) => setV({ ...v, on: e.target.checked })} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{T.on[L]} <span className="text-black/55 dark:text-white/55">· {T.st[state ?? "off"][L]}</span></label>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(["from", "to", "ship"] as const).map((k) => <label key={k} className="block text-[15px]">{T[k][L]}<input type="date" value={v[k]} min={k === "to" ? v.from : k === "ship" ? dayAfter(v.to) : undefined} onChange={(e) => date(k, e.target.value)} className={cn(inputClass, "mt-1.5 block w-full")} /></label>)}
        <label className="block text-[15px]">{T.before[L]}<input type="number" min={0} max={30} value={v.before} onChange={(e) => setV({ ...v, before: Math.min(30, Math.max(0, Number(e.target.value) || 0)) })} className={cn(inputClass, "mt-1.5 block w-full")} /></label>
      </div>
      {span > 14 && <p className="mt-3 text-[15px] leading-relaxed text-[#8A4B1E] dark:text-[#E3B27A]">{T.long[L].replace("{a}", String(span))}</p>}
      <p className="mt-7 text-[15px] font-medium">{T.where[L]}</p>
      <ul className="mt-1 divide-y divide-black/[0.07] dark:divide-white/10">
        {AWAY_PLACES.map((p) => (
          <li key={p} className="py-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-[15px]"><input type="checkbox" checked={v.places[p]} onChange={(e) => setV({ ...v, places: { ...v.places, [p]: e.target.checked } })} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{T.places[p][L]}</label><button type="button" onClick={() => setOpen(open === p ? null : p)} aria-expanded={open === p} className="min-h-11 text-[15px] underline underline-offset-4">{open === p ? T.close[L] : T.edit[L]}</button></div>
            {good && v.places[p] && <p className="ml-8 text-[15px] leading-relaxed text-black/60 dark:text-white/60">{say(p)}</p>}
            {open === p && <div className="mt-3 sm:ml-8"><L3Field label={T.places[p][L]} value={v.words[p] ?? {}} onChange={(x) => setV({ ...v, words: { ...v.words, [p]: x } })} about="a short holiday notice of a second-hand boutique; keep {from}, {to} and {ship} as they are" rows={2} ai={ai} /><p className={cn("mt-2", soft)}>{T.own[L]}</p></div>}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => save(v)} className={btnPrimary}>{T.save[L]}</button><button type="button" disabled={busy} onClick={() => save(AWAY_DEFAULT)} className={btnGhost}>{T.back[L]}</button></div>
    </Card>
  );
}
