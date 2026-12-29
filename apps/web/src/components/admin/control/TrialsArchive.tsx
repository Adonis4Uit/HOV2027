"use client";
// Admin, Control, «Clean up the trials» (F4): what was born while trying (orders, readings, reports, play money, statistics), saved in an archive that stays and then taken away.
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, soft, useL } from "../studio/kit";
import { useToast } from "../Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass } from "../ui";

const KINDS = ["orders", "readings", "reports", "books", "style", "app_orders", "live", "money", "puppets", "samples", "stats"] as const;
type Kind = (typeof KINDS)[number];
const N: Record<Kind, [ReturnType<typeof l>, ReturnType<typeof l>]> = {
  orders: [l("Zamówienia próbne", "Trial orders", "Ordini di prova"), l("Rzeczy wracają do sprzedaży.", "The pieces go back on sale.", "I capi tornano in vendita.")], readings: [l("Odczyty próbne", "Trial readings", "Letture di prova"), l("Razem z napisanymi tekstami.", "With the texts written.", "Con i testi scritti.")], reports: [l("Raporty HOV próbne", "Trial HOV reports", "Report HOV di prova"), l("Z pytaniami i odpowiedziami.", "With questions and answers.", "Con domande e risposte.")],
  style: [l("Próby stylistki", "Trials of the stylist", "Prove della stilista"), l("Pakiety Matrycy i konsultacje opłacone na niby, z ankietami i wiadomościami.", "Matrix packs and consultations paid for pretend, with surveys and messages.", "Pacchetti Matrice e consulenze pagati per finta, con questionari e messaggi.")],
  books: [l("Książki próbne", "Trial books", "Libri di prova"), l("Zamówienia „Mojej książki” opłacone na niby.", "Orders of «My book» paid for pretend.", "Ordini de «Il mio libro» pagati per finta.")],
  app_orders: [l("Zakupy w aplikacji na próbę", "Trial purchases in the app", "Acquisti di prova nell'app"), l("Premium i Venus Point kupione na niby.", "Premium and Venus Point bought for pretend.", "Premium e Venus Point comprati per finta.")], live: [l("Stoły na żywo próbne", "Trial live tables", "Tavoli dal vivo di prova"), l("Karty i rozmowy.", "Cards and conversations.", "Carte e conversazioni.")], money: [l("Ruchy pieniędzy na niby", "Movements of the play money", "Movimenti dei soldi finti"), l("Salda kont testowych zostają.", "The balances of the test accounts stay.", "I saldi degli account di prova restano.")],
  puppets: [l("Rzeczy kont testowych", "Things of the test accounts", "Cose degli account di prova"), l("Dzienniki, zapisane czytania, powiadomienia. Same konta zostają.", "Diaries, saved readings, notices. The accounts themselves stay.", "Diari, letture salvate, avvisi. Gli account restano.")], samples: [l("Opinie przykładowe", "Sample reviews", "Recensioni di esempio"), l("Te, które nie są od klientek.", "Those that are not from clients.", "Quelle che non sono di clienti.")], stats: [l("Liczby statystyk", "Numbers of the statistics", "Numeri delle statistiche"), l("Odwiedziny i karty liczą się od zera. Zrób to tuż przed otwarciem.", "Visits and cards start from zero. Do it just before opening.", "Visite e carte ripartono da zero. Fallo poco prima di aprire.")],
};
type Saved = { id: number; at: string; name: string; note: string | null; counts: Record<string, number>; size: number };
const T = {
  lead: l("Tutaj są tylko rzeczy powstałe z prób: zaznaczone jako testowe albo należące do kont testowych. Prawdziwych klientek nie da się stąd ruszyć. Najpierw wszystko idzie do archiwum, dopiero potem można coś usunąć.", "Here are only the things born from trials: marked as tests or belonging to test accounts. Real clients cannot be touched from here. First everything goes into the archive, only then something can be removed.", "Qui ci sono solo le cose nate dalle prove: segnate come prova o degli account di prova. Le clienti vere da qui non si possono toccare. Prima va tutto nell'archivio, solo dopo si può togliere qualcosa."),
  s1: l("1. Zapisz w archiwum", "1. Save in the archive", "1. Salva nell'archivio"), name: l("Nazwa, na przykład „próby grudniowe”", "Name, for example «December trials»", "Nome, per esempio «prove di dicembre»"), note: l("Notatka: co było sprawdzane (nieobowiązkowa)", "Note: what was tried (optional)", "Nota: che cosa si provava (facoltativa)"), save: l("Zapisz wszystkie próby", "Save every trial", "Salva tutte le prove"), saved: l("Zapisane w archiwum", "Saved in the archive", "Salvate nell'archivio"),
  s2: l("2. Wybierz, co usunąć", "2. Choose what to remove", "2. Scegli che cosa togliere"), first: l("Najpierw zapisz archiwum: po zapisaniu masz godzinę na sprzątanie.", "Save the archive first: after saving you have an hour to clean up.", "Salva prima l'archivio: dopo hai un'ora per pulire."), go: l("Usuń zaznaczone", "Remove the ticked", "Togli quelle spuntate"), ask: l("Zaznaczone rzeczy znikną ze strony i z kont testowych. Kopia zostaje w archiwum, ale nie wraca sama na swoje miejsce.", "The ticked things disappear from the site and from the test accounts. The copy stays in the archive, but it does not go back in place by itself.", "Le cose spuntate spariscono dal sito e dagli account di prova. La copia resta nell'archivio, ma non torna da sola al suo posto."), yes: l("Tak, usuń", "Yes, remove", "Sì, togli"), no: l("Zostaw", "Leave them", "Lascia"), done: l("Posprzątane", "Cleaned up", "Pulito"), empty: l("Nie ma żadnych prób: jest czysto.", "There are no trials: it is clean.", "Non ci sono prove: è pulito."),
  arch: l("Archiwum prób", "Archive of the trials", "Archivio delle prove"), none: l("Archiwum jest puste.", "The archive is empty.", "L'archivio è vuoto."), dl: l("Pobierz", "Download", "Scarica"), del: l("Usuń z archiwum", "Delete from the archive", "Elimina dall'archivio"), sure: l("Na zawsze?", "For ever?", "Per sempre?"), err: l("Nie udało się. Spróbuj jeszcze raz.", "It did not work. Try again.", "Non è riuscito. Riprova."), unnamed: l("Bez nazwy", "Without a name", "Senza nome"),
};
export function TrialsArchive() {
  const L = useL(), toast = useToast(), [counts, setCounts] = useState<Record<string, number> | null>(null), [list, setList] = useState<Saved[] | null>(null), [name, setName] = useState(""), [note, setNote] = useState(""), [sel, setSel] = useState<Kind[]>([]), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [del, setDel] = useState<number | null>(null), [now] = useState(() => Date.now());
  const rpc = async <X,>(fn: string, a: object = {}) => { const { data, error } = await supabaseBrowser().rpc(fn as never, a as never); if (error) { toast(T.err[L], "error"); return null; } return (data ?? true) as X; };
  const load = useCallback(async () => { const sb = supabaseBrowser(), [a, b] = await Promise.all([sb.rpc("trials_count" as never), sb.rpc("trials_list" as never, { p_id: null } as never)]); setCounts((a.data as Record<string, number> | null) ?? {}); setList((b.data as Saved[] | null) ?? []); }, []);
  useEffect(() => { void load(); }, [load]);
  const total = counts ? KINDS.reduce((a, k) => a + (counts[k] ?? 0), 0) : 0, [fresh, setFresh] = useState(false), can = fresh || (list ?? []).some((x) => now - +new Date(x.at) < 3_600_000);
  const save = async () => { setBusy(true); const r = await rpc("trials_save", { p_name: name.trim(), p_note: note.trim() || null }); setBusy(false); if (r === null) return; setName(""); setNote(""); setFresh(true); toast(T.saved[L], "ok"); void load(); };
  const clear = async () => { setBusy(true); const r = await rpc("trials_clear", { p_what: sel }); setBusy(false); setAsk(false); if (r === null) return; setSel([]); toast(T.done[L], "ok"); void load(); };
  const down = async (x: Saved) => { const d = await rpc<object>("trials_list", { p_id: x.id }); if (!d) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: "application/json" })); a.download = `trials-${x.at.slice(0, 10)}-${x.id}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const drop = async (id: number) => { if (del !== id) return setDel(id); setDel(null); if ((await rpc("trials_drop", { p_id: id })) !== null) void load(); };
  return (
    <div className="space-y-5">
      <Card><p className={cn(soft, "max-w-3xl")}>{T.lead[L]}</p>{counts && !total && <p className="mt-4 font-display text-2xl">{T.empty[L]}</p>}</Card>
      {!!total && <>
        <Card>
          <h2 className="font-display text-2xl">{T.s1[L]}</h2>
          <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} aria-label={T.name[L]} placeholder={T.name[L]} className={cn(inputClass, "h-12")} /><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} aria-label={T.note[L]} placeholder={T.note[L]} className={cn(inputClass, "h-12")} /><button type="submit" disabled={busy} className={cn(btnPrimary, "!h-12 !px-6")}>{T.save[L]}</button></form>
        </Card>
        <Card>
          <h2 className="font-display text-2xl">{T.s2[L]}</h2>
          {!can && <p className={cn(soft, "mt-1")}>{T.first[L]}</p>}
          <ul className={cn("mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3", !can && "opacity-50")}>{KINDS.filter((k) => (counts?.[k] ?? 0) > 0).map((k) => { const on = sel.includes(k); return <li key={k}><label className={cn("flex h-full items-start gap-3 rounded-xl border p-4", can && "cursor-pointer", on ? "border-[#B08D57] bg-[#B08D57]/8" : "border-black/10 dark:border-white/15")}><input type="checkbox" disabled={!can} checked={on} onChange={() => { setAsk(false); setSel(on ? sel.filter((x) => x !== k) : [...sel, k]); }} className="mt-0.5 h-5 w-5 shrink-0 accent-[#B08D57]" /><span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-3 text-[16px]"><span>{N[k][0][L]}</span><b className="font-display text-xl font-normal tabular-nums">{counts![k]}</b></span><span className={cn(soft, "block")}>{N[k][1][L]}</span></span></label></li>; })}</ul>
          {ask ? <div className="mt-4 rounded-xl bg-red-600/8 p-4"><p className="text-[15px] leading-relaxed">{T.ask[L]}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void clear()} className={btnPrimary}>{T.yes[L]}</button><button type="button" onClick={() => setAsk(false)} className={btnGhost}>{T.no[L]}</button></div></div>
            : <button type="button" disabled={!can || !sel.length} onClick={() => setAsk(true)} className={cn(btnPrimary, "mt-4")}>{T.go[L]}</button>}
        </Card>
      </>}
      <Card>
        <h2 className="font-display text-2xl">{T.arch[L]}</h2>
        {list && !list.length && <p className={cn(soft, "mt-2")}>{T.none[L]}</p>}
        <ul className="mt-2 divide-y divide-black/[0.06] dark:divide-white/10">{list?.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4"><div className="min-w-0 flex-1 basis-60"><p className="text-[16px]">{x.name || T.unnamed[L]}</p><p className={soft}>{new Date(x.at).toLocaleString(L, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>{x.note && <p className={cn(soft, "mt-1")}>{x.note}</p>}<p className="mt-1 text-sm text-black/50 dark:text-white/50">{KINDS.filter((k) => x.counts[k]).map((k) => `${N[k][0][L]}: ${x.counts[k]}`).join(", ")}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => void down(x)} className={btnGhost}>{T.dl[L]}</button><button type="button" onClick={() => void drop(x.id)} className={btnDanger}>{del === x.id ? T.sure[L] : T.del[L]}</button></div></li>
        ))}</ul>
      </Card>
    </div>
  );
}
