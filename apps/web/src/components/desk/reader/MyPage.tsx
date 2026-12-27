"use client";
/** Her page on the site and the hours she can be asked for (N96, G7 and G9). */
import { useLocale } from "next-intl";
import { useState } from "react";
import { L3Field } from "@/components/admin/L3Field";
import { useToast } from "@/components/admin/Toaster";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { langName, pageOf, TEAM_LANGS, type StaffCard } from "@/lib/staff";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dBtn, dField, dGhost, dRows, l } from "../kit";

const T = {
  page: l("Moja strona", "My page", "La mia pagina"), pageT: l("Zdjęcie, kilka słów, jak wygląda czytanie, najbliższe wolne godziny i opinie, na które masz zgodę.", "Photo, a few words, how a reading goes, the next free hours and the words of clients who agreed.", "Foto, qualche parola, come si svolge una lettura, i prossimi orari liberi e le parole delle clienti che hanno accettato."), show: l("Moja strona jest widoczna", "My page can be seen", "La mia pagina è visibile"), see: l("Zobacz stronę", "See the page", "Vedi la pagina"),
  slug: l("Adres strony", "Address of the page", "Indirizzo della pagina"), langs: l("W jakich językach czytasz", "Languages you read in", "In quali lingue leggi"), how: l("Jak wygląda czytanie z Tobą", "How a reading with you goes", "Come si svolge una lettura con te"), save: l("Zapisz", "Save", "Salva"), saved: l("Zapisane", "Saved", "Salvato"), bad: l("Nie udało się zapisać", "It could not be saved", "Non è stato possibile salvare"),
  hours: l("Moje godziny", "My hours", "I miei orari"), hoursT: l("W tych godzinach klientki mogą prosić o termin przy stole (czas warszawski). Bez własnych godzin obowiązują ogólne godziny stołu.", "In these hours clients can ask for a time at the table (Warsaw time). Without hours of your own the general ones of the table apply.", "In questi orari le clienti possono chiedere un appuntamento al tavolo (ora di Varsavia). Senza orari tuoi valgono quelli generali del tavolo."), own: l("Ustawiam własne godziny", "I set my own hours", "Imposto i miei orari"),
  closed: l("Wolne", "Off", "Libero"), add: l("Dodaj godziny", "Add hours", "Aggiungi orario"), drop: l("Usuń", "Remove", "Togli"), from: l("od", "from", "dalle"), to: l("do", "to", "alle"), days: l("Dni wolne", "Days off", "Giorni di riposo"), addDays: l("Dodaj dni wolne", "Add days off", "Aggiungi giorni di riposo"), copy: l("Tak samo we wszystkie dni robocze", "The same on all working days", "Uguale in tutti i giorni lavorativi"), wrong: l("Godzina „do” musi być późniejsza niż „od”.", "The end must be later than the beginning.", "L'orario di fine deve venire dopo quello di inizio."),
};
export type Hours = { week: Record<string, [string, string][]>; off: { from: string; to: string }[] };
const field = "min-h-12 rounded-xl border border-black/15 bg-white px-3 text-[16px] dark:border-white/20 dark:bg-white/5";

export function MyPage({ first, hours: h0, uid }: { first: StaffCard; hours: Hours | null; /** An administrator does it for her. */ uid?: string }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en, toast = useToast(), [c, setC] = useState(first), [busy, setBusy] = useState(false), [own, setOwn] = useState(!!h0 && Object.keys(h0.week).length > 0), [h, setH] = useState<Hours>(h0 ?? { week: {}, off: [] }), url = pageOf(c), langs = c.langs ?? [];
  const run = async (f: string, p: Record<string, unknown>) => { setBusy(true); const { data, error } = await supabaseBrowser().rpc(f as never, { ...p, ...(uid ? { p_user: uid } : {}) } as never); setBusy(false); toast(t(error ? "bad" : "saved"), error ? "error" : "ok"); return error ? null : data; };
  const savePage = async () => { const d = await run("staff_page_set", { p: { slug: c.slug ?? "", langs, how: c.how ?? {}, page: c.page !== false } }); if (d) setC(d as unknown as StaffCard); };
  const day = (d: number, x: [string, string][]) => setH({ ...h, week: { ...h.week, [d]: x } }), bad = own && Object.values(h.week).flat().some(([a, b]) => a >= b);
  const saveHours = () => void run("staff_hours_set", { p_week: own ? Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, h.week[d] ?? []])) : {}, p_off: h.off.filter((x) => x.from && x.to).map((x) => (x.from > x.to ? { from: x.to, to: x.from } : x)) });
  return (
    <div className="mt-16 grid gap-14 xl:grid-cols-2">
      <section><h2 className="font-display text-[1.9rem] leading-tight">{t("page")}</h2><p className="mt-2 max-w-xl text-[16px] leading-relaxed opacity-80">{t("pageT")}</p>
        <label className="mt-5 flex min-h-12 cursor-pointer items-center gap-3 text-[16.5px]"><input type="checkbox" checked={c.page !== false} onChange={(e) => setC({ ...c, page: e.target.checked })} className="h-5 w-5 accent-[var(--desk)]" />{t("show")}</label>
        <label className="mt-4 block text-[16px]">{t("slug")}<span className="mt-2 flex items-center gap-2"><span className="shrink-0 text-[15.5px] opacity-70">/readers/</span><input value={c.slug ?? ""} maxLength={40} onChange={(e) => setC({ ...c, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} className={cn(dField, "max-w-60")} /></span></label>
        <fieldset className="mt-6"><legend className="text-[16px]">{t("langs")}</legend><div className="mt-2 flex flex-wrap gap-2">{TEAM_LANGS.map((x) => { const on = langs.includes(x); return <button key={x} type="button" aria-pressed={on} onClick={() => setC({ ...c, langs: on ? langs.filter((y) => y !== x) : [...langs, x] })} className={cn("min-h-11 rounded-full border px-4 text-[15.5px]", on ? "border-[var(--desk)] bg-[var(--desk)] text-[#FBF3E8]" : "border-current/25")}>{langName(x, L)}</button>; })}</div></fieldset>
        <div className="mt-6"><L3Field label={t("how")} value={c.how ?? {}} onChange={(how) => setC({ ...c, how })} about="how a reading with a person of the team goes, step by step, in her own words" rows={6} max={2400} /></div>
        <div className="mt-6 flex flex-wrap items-center gap-3"><button type="button" disabled={busy} onClick={() => void savePage()} className={dBtn}>{t("save")}</button>{url && <Link href={url} target="_blank" className={dGhost}>{t("see")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div>
      </section>
      <section><h2 className="font-display text-[1.9rem] leading-tight">{t("hours")}</h2><p className="mt-2 max-w-xl text-[16px] leading-relaxed opacity-80">{t("hoursT")}</p>
        <label className="mt-5 flex min-h-12 cursor-pointer items-center gap-3 text-[16.5px]"><input type="checkbox" checked={own} onChange={(e) => { setOwn(e.target.checked); if (e.target.checked && !Object.keys(h.week).length) setH({ ...h, week: Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, [["10:00", "18:00"]]])) as unknown as Hours["week"] }); }} className="h-5 w-5 accent-[var(--desk)]" />{t("own")}</label>
        {own && <><ul className={cn(dRows, "mt-3")}>{[1, 2, 3, 4, 5, 6, 0].map((d) => { const x = h.week[d] ?? []; return (
          <li key={d} className="flex flex-wrap items-start gap-x-6 gap-y-2 py-3.5"><span className="min-w-32 pt-3 text-[16.5px] first-letter:uppercase">{new Date(Date.UTC(2026, 10, 1 + d)).toLocaleDateString(L, { weekday: "long", timeZone: "UTC" })}</span>
            <div className="min-w-0 flex-1 space-y-2">{!x.length && <p className="pt-3 text-[16px] opacity-65">{t("closed")}</p>}{x.map((s, i) => <div key={i} className="flex flex-wrap items-center gap-2"><input type="time" aria-label={t("from")} value={s[0]} onChange={(e) => day(d, x.map((y, k) => (k === i ? [e.target.value, y[1]] : y)))} className={field} /><span aria-hidden>–</span><input type="time" aria-label={t("to")} value={s[1]} onChange={(e) => day(d, x.map((y, k) => (k === i ? [y[0], e.target.value] : y)))} className={field} /><button type="button" onClick={() => day(d, x.filter((_, k) => k !== i))} aria-label={t("drop")} className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><Icon name="close" className="h-4 w-4" /></button></div>)}</div>
            {x.length < 4 && <button type="button" onClick={() => day(d, [...x, x.length ? ["18:00", "20:00"] : ["10:00", "18:00"]])} className="min-h-12 text-[15.5px] underline underline-offset-4">{t("add")}</button>}</li>); })}</ul>
          {!!h.week[1]?.length && <button type="button" onClick={() => setH({ ...h, week: { ...h.week, ...Object.fromEntries([2, 3, 4, 5].map((d) => [d, h.week[1]!])) } })} className="mt-2 min-h-11 text-[15.5px] underline underline-offset-4">{t("copy")}</button>}</>}
        <h3 className="mt-7 text-[16.5px]">{t("days")}</h3><div className="mt-2 space-y-2">{h.off.map((o, i) => <div key={i} className="flex flex-wrap items-center gap-2"><input type="date" aria-label={t("from")} value={o.from} onChange={(e) => setH({ ...h, off: h.off.map((y, k) => (k === i ? { from: e.target.value, to: y.to || e.target.value } : y)) })} className={field} /><span aria-hidden>–</span><input type="date" aria-label={t("to")} value={o.to} onChange={(e) => setH({ ...h, off: h.off.map((y, k) => (k === i ? { ...y, to: e.target.value } : y)) })} className={field} /><button type="button" onClick={() => setH({ ...h, off: h.off.filter((_, k) => k !== i) })} aria-label={t("drop")} className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><Icon name="close" className="h-4 w-4" /></button></div>)}</div>
        <button type="button" onClick={() => setH({ ...h, off: [...h.off, { from: "", to: "" }] })} className="mt-1 min-h-11 text-[15.5px] underline underline-offset-4">{t("addDays")}</button>
        {bad && <p role="alert" className="mt-3 text-[16px] text-red-700 dark:text-red-300">{t("wrong")}</p>}
        <div className="mt-5"><button type="button" disabled={busy || bad} onClick={saveHours} className={dBtn}>{t("save")}</button></div>
      </section>
    </div>
  );
}
