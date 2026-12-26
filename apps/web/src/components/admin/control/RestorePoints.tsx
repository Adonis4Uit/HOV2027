"use client";
// Admin, Control, «Restore points» (F3): a copy of texts, menus, colours, settings and brain, put back whole or in part. Customers, orders and money are never touched.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, pill, soft, useL } from "../studio/kit";
import { useToast } from "../Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass } from "../ui";

type Point = { id: number; at: string; name: string; auto: boolean; counts: Record<string, number>; size: number; by: string | null };
type Diff = Record<string, { changed: number; gone: number; added: number; names: string[] }>;
const AREAS = { texts: l("Teksty strony", "Texts of the site", "Testi del sito"), contents: l("Strony i treści", "Pages and contents", "Pagine e contenuti"), menus: l("Menu i stopka", "Menus and footer", "Menu e footer"), look: l("Kolory i wygląd", "Colours and look", "Colori e aspetto"), media: l("Obrazy i filmy", "Images and videos", "Immagini e video"), switches: l("Przełączniki funkcji", "Switches of the features", "Interruttori delle funzioni"), brain: l("Mózg i ustawienia czytań", "Brain and settings of the readings", "Cervello e impostazioni delle letture"), shop: l("Ceny odczytów, wysyłka, kategorie", "Prices of readings, shipping, categories", "Prezzi delle letture, spedizioni, categorie"), settings: l("Pozostałe ustawienia", "The other settings", "Le altre impostazioni") } as const;
const T = {
  lead: l("Punkt przywracania to kopia wszystkiego, co ustawiasz w panelu: teksty, menu, kolory, obrazy, przełączniki, mózg czytań. Klientki, zamówienia, rzeczy w sklepie i pieniądze nigdy się nie cofają. Raz w tygodniu, w niedzielę w nocy, kopia robi się sama.", "A restore point is a copy of everything you set in the dashboard: texts, menus, colours, images, switches, the brain of the readings. Clients, orders, pieces in the shop and money never go back. Once a week, on Sunday night, a copy is made by itself.", "Un punto di ripristino è una copia di tutto quello che imposti nel pannello: testi, menu, colori, immagini, interruttori, cervello delle letture. Clienti, ordini, capi del negozio e soldi non tornano mai indietro. Una volta alla settimana, la domenica notte, la copia si fa da sola."),
  name: l("Nazwa, na przykład „przed nowym menu”", "Name, for example «before the new menu»", "Nome, per esempio «prima del nuovo menu»"), make: l("Zrób punkt teraz", "Make a point now", "Fai un punto adesso"), made: l("Punkt zapisany", "Point saved", "Punto salvato"), none: l("Jeszcze żadnego punktu.", "No point yet.", "Ancora nessun punto."),
  auto: l("Kopia tygodniowa", "Weekly copy", "Copia settimanale"), safe: l("Stan sprzed przywracania", "How it was before a restore", "Com'era prima di un ripristino"), mine: l("Mój punkt", "My point", "Il mio punto"), look: l("Co się zmieniło od tamtej pory", "What changed since then", "Che cosa è cambiato da allora"), hide: l("Zwiń", "Close", "Chiudi"), del: l("Usuń", "Delete", "Elimina"), sure: l("Na pewno usunąć?", "Really delete it?", "Eliminare davvero?"),
  same: l("Nic się nie zmieniło: jest tak samo jak wtedy.", "Nothing changed: it is the same as then.", "Non è cambiato niente: è uguale ad allora."), ch: l("zmienione {n}", "changed {n}", "cambiati {n}"), gone: l("usunięte {n}", "removed {n}", "tolti {n}"), add: l("dodane {n}", "added {n}", "aggiunti {n}"), pick: l("Zaznacz, co ma wrócić do tamtego stanu.", "Tick what goes back to how it was then.", "Spunta che cosa deve tornare com'era allora."), all: l("Wszystko", "Everything", "Tutto"),
  go: l("Przywróć zaznaczone", "Put the ticked back", "Rimetti quello spuntato"), ask: l("Zaznaczone części wrócą do stanu z {d}. Najpierw zapiszę obecny stan jako nowy punkt, więc to też da się cofnąć.", "The ticked parts go back to how they were on {d}. First I save how things are now as a new point, so this can be undone too.", "Le parti spuntate tornano com'erano il {d}. Prima salvo com'è adesso in un punto nuovo, così si può annullare anche questo."), yes: l("Tak, przywróć", "Yes, put it back", "Sì, rimetti"), no: l("Zostaw, jak jest", "Leave it as it is", "Lascia così"),
  done: l("Przywrócone elementy: {n}", "Things put back: {n}", "Elementi rimessi: {n}"), err: l("Nie udało się. Spróbuj jeszcze raz.", "It did not work. Try again.", "Non è riuscito. Riprova."), file: l("Pobierz też plik na komputer", "Also download a file to the computer", "Scarica anche un file sul computer"), fileLead: l("Plik na komputerze zostaje, nawet gdyby coś stało się z bazą danych.", "The file on your computer stays even if something happens to the database.", "Il file sul computer resta anche se succede qualcosa al database."),
};
export function RestorePoints() {
  const L = useL(), toast = useToast(), router = useRouter(), [list, setList] = useState<Point[] | null>(null), [name, setName] = useState(""), [busy, setBusy] = useState(false), [open, setOpen] = useState<number | null>(null), [diff, setDiff] = useState<Diff | null>(null), [sel, setSel] = useState<string[]>([]), [ask, setAsk] = useState(false), [del, setDel] = useState<number | null>(null);
  const load = useCallback(async () => { const { data } = await supabaseBrowser().rpc("restore_list" as never); setList((data as Point[] | null) ?? []); }, []);
  useEffect(() => { void load(); }, [load]);
  const when = (s: string) => new Date(s).toLocaleString(L, { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const title = (p: Point) => (p.name.startsWith("↩") ? T.safe[L] : p.name || (p.auto ? T.auto[L] : T.mine[L]));
  const make = async () => { setBusy(true); const { error } = await supabaseBrowser().rpc("restore_make" as never, { p_name: name.trim(), p_auto: false } as never); setBusy(false); if (error) return toast(T.err[L], "error"); setName(""); toast(T.made[L], "ok"); void load(); };
  const see = async (id: number) => { if (open === id) return setOpen(null); setOpen(id); setDiff(null); setSel([]); setAsk(false); const { data, error } = await supabaseBrowser().rpc("restore_diff" as never, { p_id: id } as never); if (error) { toast(T.err[L], "error"); return setOpen(null); } setDiff((data as Diff | null) ?? {}); };
  const apply = async (id: number) => { setBusy(true); const { data, error } = await supabaseBrowser().rpc("restore_apply" as never, { p_id: id, p_areas: sel } as never); setBusy(false); setAsk(false); if (error) return toast(T.err[L], "error"); toast(T.done[L].replace("{n}", String((data as { n?: number } | null)?.n ?? 0)), "ok"); setOpen(null); void load(); await fetch("/api/admin/refresh", { method: "POST" }).catch(() => null); router.refresh(); };
  const drop = async (id: number) => { if (del !== id) return setDel(id); setDel(null); const { error } = await supabaseBrowser().rpc("restore_drop" as never, { p_id: id } as never); if (error) return toast(T.err[L], "error"); void load(); };
  const areas = diff ? (Object.keys(AREAS) as (keyof typeof AREAS)[]).filter((a) => diff[a]) : [];
  return (
    <div className="space-y-5">
      <Card>
        <p className={cn(soft, "max-w-3xl")}>{T.lead[L]}</p>
        <form onSubmit={(e) => { e.preventDefault(); void make(); }} className="mt-5 flex flex-wrap gap-3"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} aria-label={T.name[L]} placeholder={T.name[L]} className={cn(inputClass, "h-12 min-w-0 flex-1 basis-64")} /><button type="submit" disabled={busy} className={cn(btnPrimary, "!h-12 !px-6")}>{T.make[L]}</button></form>
        <p className={cn(soft, "mt-5 border-t border-black/[0.06] pt-4 dark:border-white/10")}>{T.fileLead[L]} <a href="/api/admin/backup" className="underline underline-offset-4">{T.file[L]}</a></p>
      </Card>
      {list && !list.length && <Card><p className={soft}>{T.none[L]}</p></Card>}
      {list?.map((p) => (
        <Card key={p.id}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="min-w-0 flex-1 basis-60"><p className="font-display text-2xl leading-tight">{title(p)}</p><p className={cn(soft, "mt-1")}>{when(p.at)}{p.by ? `, ${p.by}` : ""}</p></div>
            <div className="flex flex-wrap gap-2"><button type="button" aria-expanded={open === p.id} onClick={() => void see(p.id)} className={btnGhost}>{open === p.id ? T.hide[L] : T.look[L]}</button><button type="button" onClick={() => void drop(p.id)} className={btnDanger}>{del === p.id ? T.sure[L] : T.del[L]}</button></div>
          </div>
          {open === p.id && diff && (!areas.length ? <p className={cn(soft, "mt-5")}>{T.same[L]}</p> : (
            <div className="mt-5 border-t border-black/[0.06] pt-5 dark:border-white/10">
              <div className="mb-3 flex flex-wrap items-center gap-3"><p className="min-w-0 flex-1 basis-56 text-[15px]">{T.pick[L]}</p><button type="button" onClick={() => setSel(sel.length === areas.length ? [] : areas)} className={pill(sel.length === areas.length)}>{T.all[L]}</button></div>
              <ul className="grid gap-2 md:grid-cols-2">{areas.map((a) => { const d = diff[a]!, on = sel.includes(a); return <li key={a}><label className={cn("flex h-full cursor-pointer items-start gap-3 rounded-xl border p-4", on ? "border-[#B08D57] bg-[#B08D57]/8" : "border-black/10 dark:border-white/15")}><input type="checkbox" checked={on} onChange={() => { setAsk(false); setSel(on ? sel.filter((x) => x !== a) : [...sel, a]); }} className="mt-0.5 h-5 w-5 shrink-0 accent-[#B08D57]" /><span className="min-w-0"><span className="block text-[16px]">{AREAS[a][L]}</span><span className={cn(soft, "block")}>{[d.changed && T.ch[L].replace("{n}", String(d.changed)), d.gone && T.gone[L].replace("{n}", String(d.gone)), d.added && T.add[L].replace("{n}", String(d.added))].filter(Boolean).join(", ")}</span><span className="mt-1 line-clamp-2 text-sm break-all text-black/45 dark:text-white/45">{d.names.join(", ")}</span></span></label></li>; })}</ul>
              {ask ? <div className="mt-4 rounded-xl bg-amber-500/12 p-4"><p className="text-[15px] leading-relaxed">{T.ask[L].replace("{d}", when(p.at))}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void apply(p.id)} className={btnPrimary}>{T.yes[L]}</button><button type="button" onClick={() => setAsk(false)} className={btnGhost}>{T.no[L]}</button></div></div>
                : <button type="button" disabled={!sel.length} onClick={() => setAsk(true)} className={cn(btnPrimary, "mt-4")}>{T.go[L]}</button>}
            </div>
          ))}
        </Card>
      ))}
    </div>
  );
}
