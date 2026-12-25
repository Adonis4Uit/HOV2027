"use client";
import { useFormatter, useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { setSetting } from "@/lib/save-setting";
import { CHECKED, type L3, nextDay, V_CITIES, V_KINDS, V_PLACES, type VintagePlaces, type VKind, type VPlace, type When } from "@/lib/vintage-places";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

const LANGS = ["pl", "en", "it"] as const;
const T = {
  it: { title: "Vintage vicino a te", lead: "Negozi, mercati e sartorie della guida nel Journal e nella HOV APP. Nascondi un posto che ha chiuso, correggi un indirizzo o aggiungine altri.", checked: "Indirizzi di House of Venus controllati nel mese di", find: "Cerca un nome, una via, una città", market: "Mercato", shop: "Negozio", repair: "Riparazioni", add: "Aggiungi un posto", edit: "Modifica", hide: "Nascondi", show: "Mostra", back: "Torna all'originale", del: "Elimina", cancel: "Annulla", save: "Salva", saved: "Guida aggiornata", name: "Nome", city: "Città", addr: "Indirizzo", kind: "Tipo", url: "Sito (facoltativo)", open: "Quando è aperto", what: "Che cosa si trova", days: "Giorni del mercato", nth: "Quale settimana del mese", every: "Ogni settimana", first: "La prima", second: "La seconda", third: "La terza", fourth: "La quarta", last: "L'ultima", from: "Dal mese", to: "Al mese", year: "Tutto l'anno", next: "Prossima data", need: "Servono almeno il nome, la città e l'indirizzo.", hidden: "Nascosto", yours: "Aggiunto da te", fixed: "Corretto da te", all: "Tutte le città" },
  en: { title: "Vintage near you", lead: "Shops, markets and menders of the guide in the Journal and in the HOV APP. Hide a place that has closed, correct an address or add others.", checked: "Addresses of House of Venus checked in", find: "Search a name, a street, a city", market: "Market", shop: "Shop", repair: "Repairs", add: "Add a place", edit: "Edit", hide: "Hide", show: "Show", back: "Back to the original", del: "Delete", cancel: "Cancel", save: "Save", saved: "Guide updated", name: "Name", city: "City", addr: "Address", kind: "Kind", url: "Website (optional)", open: "When it is open", what: "What there is", days: "Days of the market", nth: "Which week of the month", every: "Every week", first: "The first", second: "The second", third: "The third", fourth: "The fourth", last: "The last", from: "From the month", to: "To the month", year: "All year", next: "Next day", need: "The name, the city and the address are needed.", hidden: "Hidden", yours: "Added by you", fixed: "Corrected by you", all: "All the cities" },
  pl: { title: "Vintage blisko Ciebie", lead: "Sklepy, targi i pracownie z przewodnika w Journalu i w HOV APP. Ukryj miejsce, które się zamknęło, popraw adres albo dodaj nowe.", checked: "Adresy House of Venus sprawdzone:", find: "Szukaj nazwy, ulicy, miasta", market: "Targ", shop: "Sklep", repair: "Naprawy", add: "Dodaj miejsce", edit: "Edytuj", hide: "Ukryj", show: "Pokaż", back: "Wróć do oryginału", del: "Usuń", cancel: "Anuluj", save: "Zapisz", saved: "Przewodnik zaktualizowany", name: "Nazwa", city: "Miasto", addr: "Adres", kind: "Rodzaj", url: "Strona (opcjonalnie)", open: "Kiedy otwarte", what: "Co tam jest", days: "Dni targu", nth: "Który tydzień miesiąca", every: "Co tydzień", first: "Pierwszy", second: "Drugi", third: "Trzeci", fourth: "Czwarty", last: "Ostatni", from: "Od miesiąca", to: "Do miesiąca", year: "Cały rok", next: "Najbliższy termin", need: "Potrzebne są nazwa, miasto i adres.", hidden: "Ukryte", yours: "Dodane przez Ciebie", fixed: "Poprawione przez Ciebie", all: "Wszystkie miasta" },
};
const tag = "rounded bg-black/5 px-2 py-0.5 text-[11px] dark:bg-white/10";

/** Admin › Journal › Vintage near you: the places of the guide. */
export function VintagePlacesCard({ set }: { set: VintagePlaces }) {
  const loc = useLocale() as keyof L3, t = T[loc] ?? T.en, fmt = useFormatter(), toast = useToast(), [pending, start] = useTransition();
  const [v, setV] = useState<VintagePlaces>(set), [q, setQ] = useState(""), [city, setCity] = useState(""), [form, setForm] = useState<VPlace | null>(null);
  const all = useMemo(() => [...V_PLACES.map((p) => v.own.find((o) => o.id === p.id) ?? p), ...v.own.filter((o) => !V_PLACES.some((p) => p.id === o.id))], [v]);
  const cityName = (id: string) => V_CITIES.find((c) => c.id === id)?.name[loc] ?? id, cities = [...new Set(all.map((p) => p.city))], ok = finder(q);
  const list = all.filter((p) => (!city || p.city === city) && (!ok || ok(`${p.name} ${p.addr} ${cityName(p.city)} ${t[p.kind]}`)));
  const store = (next: VintagePlaces, done?: () => void) => start(async () => { const r = await setSetting("vintage_places", next); if (r.ok) { setV(next); done?.(); toast(t.saved); } else toast(r.error, "error"); });
  const house = (id: string) => V_PLACES.some((p) => p.id === id), put = (x: Partial<VPlace>) => setForm((f) => f && { ...f, ...x }), when = (x: Partial<When> | null) => setForm((f) => { if (!f) return f; const w = x ? { ...(f.when ?? { d: [] }), ...x } : undefined; return { ...f, when: w && w.d.length ? w : undefined }; });
  const save = () => { if (!form) return; if (!form.name.trim() || !form.city.trim() || !form.addr.trim()) return toast(t.need, "error"); const known = V_CITIES.find((c) => Object.values(c.name).some((n) => n.toLowerCase() === form.city.trim().toLowerCase())); const p = { ...form, city: known?.id ?? form.city.trim() }; store({ ...v, own: [...v.own.filter((o) => o.id !== p.id), p] }, () => setForm(null)); };
  const month = (n: number) => fmt.dateTime(new Date(2026, n - 1, 1, 12), { month: "long" }), day = (n: number) => fmt.dateTime(new Date(2026, 1, 1 + n, 12), { weekday: "short" }), soon = form?.kind === "market" ? nextDay(form.when, new Date()) : null;
  return (
    <Card title={t.title}>
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead} {t.checked} {fmt.dateTime(new Date(`${CHECKED}T12:00:00Z`), { month: "long", year: "numeric" })}.</p>
      {form ? (
        <div className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.name}><input value={form.name} maxLength={80} onChange={(e) => put({ name: e.target.value })} className={inputClass} /></Field>
            <Field label={t.kind}><select value={form.kind} onChange={(e) => put({ kind: e.target.value as VKind })} className={inputClass}>{V_KINDS.map((k) => <option key={k} value={k}>{t[k]}</option>)}</select></Field>
            <Field label={t.city}><input list="hov-vcities" value={V_CITIES.some((c) => c.id === form.city) ? cityName(form.city) : form.city} maxLength={40} onChange={(e) => put({ city: V_CITIES.find((c) => c.name[loc] === e.target.value)?.id ?? e.target.value })} className={inputClass} /><datalist id="hov-vcities">{V_CITIES.map((c) => <option key={c.id} value={c.name[loc]} />)}</datalist></Field>
            <Field label={t.addr}><input value={form.addr} maxLength={160} onChange={(e) => put({ addr: e.target.value })} className={inputClass} /></Field>
          </div>
          <Field label={t.url}><input type="url" inputMode="url" value={form.url ?? ""} maxLength={300} placeholder="https://" onChange={(e) => put({ url: e.target.value || undefined })} className={inputClass} /></Field>
          <div className="grid gap-4 md:grid-cols-3">{LANGS.map((l) => <div key={l} className="space-y-3"><Field label={`${t.open} ${l.toUpperCase()}`}><input value={form.open?.[l] ?? ""} maxLength={200} onChange={(e) => put({ open: { ...form.open, [l]: e.target.value } })} className={inputClass} /></Field><Field label={`${t.what} ${l.toUpperCase()}`}><textarea rows={3} value={form.what?.[l] ?? ""} maxLength={300} onChange={(e) => put({ what: { ...form.what, [l]: e.target.value } })} className={textareaClass} /></Field></div>)}</div>
          {form.kind === "market" && <div className="space-y-4 rounded-xl border border-black/10 p-4 dark:border-white/12">
            <div><p className="mb-2 text-sm">{t.days}</p><div className="flex flex-wrap gap-1.5">{[1, 2, 3, 4, 5, 6, 0].map((n) => { const on = !!form.when?.d.includes(n); return <button key={n} type="button" aria-pressed={on} onClick={() => when({ d: on ? form.when!.d.filter((x) => x !== n) : [...(form.when?.d ?? []), n] })} className={cn("h-10 min-w-12 rounded-lg border px-2.5 text-sm", on ? "border-[#C6A15B] bg-[#C6A15B]/20" : "border-black/12 dark:border-white/15")}>{day(n)}</button>; })}</div></div>
            {form.when && <div className="grid gap-4 sm:grid-cols-3">
              <Field label={t.nth}><select value={form.when.nth ?? ""} onChange={(e) => when({ nth: e.target.value ? Number(e.target.value) : undefined })} className={inputClass}><option value="">{t.every}</option>{([[1, "first"], [2, "second"], [3, "third"], [4, "fourth"], [-1, "last"]] as const).map(([n, k]) => <option key={n} value={n}>{t[k]}</option>)}</select></Field>
              <Field label={t.from}><select value={form.when.m?.[0] ?? ""} onChange={(e) => when({ m: e.target.value ? [Number(e.target.value), form.when?.m?.[1] ?? 12] : undefined })} className={inputClass}><option value="">{t.year}</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{month(i + 1)}</option>)}</select></Field>
              {form.when.m && <Field label={t.to}><select value={form.when.m[1]} onChange={(e) => when({ m: [form.when!.m![0], Number(e.target.value)] })} className={inputClass}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{month(i + 1)}</option>)}</select></Field>}
            </div>}
            {soon && <p className="text-sm">{t.next}: {fmt.dateTime(soon, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>}
          </div>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t.save}</button>
            <button type="button" onClick={() => setForm(null)} className={btnGhost}>{t.cancel}</button>
            {v.own.some((o) => o.id === form.id) && <button type="button" disabled={pending} onClick={() => store({ ...v, own: v.own.filter((o) => o.id !== form.id) }, () => setForm(null))} className={house(form.id) ? btnGhost : btnDanger}>{house(form.id) ? t.back : t.del}</button>}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.find} aria-label={t.find} className={inputClass} />
            <select value={city} aria-label={t.city} onChange={(e) => setCity(e.target.value)} className={inputClass}><option value="">{t.all}</option>{cities.map((c) => <option key={c} value={c}>{cityName(c)}</option>)}</select>
            <button type="button" onClick={() => setForm({ id: `v${Date.now().toString(36)}`, kind: "shop", city: city || "warszawa", name: "", addr: "" })} className={btnPrimary}>+ {t.add}</button>
          </div>
          <ul className="mt-4 divide-y divide-black/8 dark:divide-white/10">
            {list.map((p) => { const off = v.off.includes(p.id), mine = v.own.some((o) => o.id === p.id); return (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
                <span className={cn("min-w-52 flex-1", off && "opacity-45")}><span className="flex flex-wrap items-center gap-2"><span className="text-[15px] font-medium">{p.name}</span><span className={tag}>{t[p.kind]}</span>{off && <span className={tag}>{t.hidden}</span>}{mine && <span className={cn(tag, "bg-[#C6A15B]/20 dark:bg-[#C6A15B]/25")}>{house(p.id) ? t.fixed : t.yours}</span>}</span><span className="mt-0.5 block opacity-65">{cityName(p.city)}, {p.addr}</span></span>
                <span className="flex gap-1.5"><button type="button" onClick={() => setForm(p)} className={cn(btnGhost, "h-9 text-xs")}>{t.edit}</button><button type="button" disabled={pending} onClick={() => store({ ...v, off: off ? v.off.filter((x) => x !== p.id) : [...v.off, p.id] })} className={cn(btnGhost, "h-9 text-xs")}>{off ? t.show : t.hide}</button></span>
              </li>
            ); })}
          </ul>
        </>
      )}
    </Card>
  );
}
