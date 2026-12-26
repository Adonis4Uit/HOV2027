"use client";
/** Admin › One price list › «My book» (N93): paid or free, price, an offer with its dates, corrections; the books sold, and one given as a present. */
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link, useRouter } from "@/i18n/navigation";
import { BOOK_COLS, BOOK_DEFAULT, type BookCfg, type BookOrder, bookAdmin, giveBook, normalizeBook } from "@/lib/book";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  title: l("Moja książka", "My book", "Il mio libro"), lead: l("PDF z kartami, Matrycą, liczbami i niebem jednej osoby. Konta testowe płacą za niego pieniędzmi na niby.", "The PDF with the cards, the Matrix, the numbers and the sky of one person. Test accounts pay for it with play money.", "Il PDF con carte, Matrice, numeri e cielo di una persona. Gli account di prova lo pagano con i soldi finti."), page: l("Zobacz stronę", "See the page", "Vedi la pagina"),
  paid: l("Płatna", "Paid", "A pagamento"), free: l("Darmowa", "Free", "Gratis"), price: l("Cena w PLN", "Price in PLN", "Prezzo in PLN"), eur: l("Cena w EUR (puste = kurs dnia)", "Price in EUR (empty = rate of the day)", "Prezzo in EUR (vuoto = cambio del giorno)"), fix: l("Ile razy można poprawić dane urodzenia", "How many times the birth details can be corrected", "Quante volte si possono correggere i dati di nascita"),
  offer: l("Promocja", "Offer", "Offerta"), offerT: l("Zero znaczy: za darmo przez te dni. Stara cena jest przekreślona, a po ostatnim dniu wraca sama.", "Zero means: free on those days. The old price is crossed out and comes back by itself after the last day.", "Zero vuol dire: gratis in quei giorni. Il vecchio prezzo compare barrato e dopo l'ultimo giorno torna da solo."), from: l("Od", "From", "Dal"), until: l("Do", "Until", "Al"),
  save: l("Zapisz", "Save", "Salva"), saved: l("Zapisano", "Saved", "Salvato"), def: l("Domyślne", "Default", "Predefinito"), now: l("Dziś klientka widzi", "What a client sees today", "Oggi la cliente vede"),
  sold: l("Zamówienia", "Orders", "Ordini"), none: l("Nikt jeszcze nie zamówił książki.", "Nobody has ordered a book yet.", "Nessuno ha ancora ordinato un libro."), err: l("Nie udało się wczytać listy.", "The list could not be loaded.", "Non sono riuscito a caricare l'elenco."), more: l("Pokaż wszystkie", "Show all", "Mostra tutti"),
  give: l("Podaruj książkę", "Give a book", "Regala un libro"), giveT: l("E-mail osoby z kontem", "E-mail of a person with an account", "Email di una persona con account"), given: l("Książka podarowana, osoba dostała powiadomienie", "Book given, the person has been told", "Libro regalato, la persona ha ricevuto l'avviso"), miss: l("Nie ma konta z tym adresem", "No account with this address", "Nessun account con questo indirizzo"),
  test: l("test", "test", "prova"), me: l("dla siebie", "for herself", "per sé"), gift: l("na prezent", "as a present", "da regalare"), made: l("złożona {n} razy", "made {n} times", "composto {n} volte"),
  st: { pending: l("Czeka na płatność", "Waiting for the payment", "In attesa di pagamento"), paid: l("Opłacona", "Paid", "Pagato"), cancelled: l("Anulowana", "Cancelled", "Annullato"), refunded: l("Zwrócona", "Refunded", "Rimborsato") },
  act: { paid: l("Płatność dotarła", "The payment arrived", "Il pagamento è arrivato"), cancel: l("Anuluj", "Cancel", "Annulla"), refund: l("Zwrot", "Refund", "Rimborsa") }, sure: l("Na pewno?", "Sure?", "Confermi?"),
};

export function BookAdmin({ cfg, rate }: { cfg: BookCfg; rate: number }) {
  const L = useL(), loc = useLocale(), toast = useToast(), router = useRouter(), [busy, start] = useTransition(), [v, setV] = useState(cfg), [rows, setRows] = useState<BookOrder[] | null>(null), [bad, setBad] = useState(false), [all, setAll] = useState(false), [sure, setSure] = useState(""), [mail, setMail] = useState(""), [kind, setKind] = useState<"me" | "gift">("me");
  const load = useCallback(async () => { const { data, error } = (await supabaseBrowser().from("book_orders" as never).select(BOOK_COLS).order("created_at", { ascending: false }).limit(300)) as unknown as { data: BookOrder[] | null; error: unknown }; setBad(!!error); setRows(data ?? []); }, []);
  useEffect(() => { void load(); }, [load]);
  const money = (n: number, c: string) => new Intl.NumberFormat(loc, { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n), day = (x: string) => new Date(x).toLocaleDateString(loc, { day: "numeric", month: "short", year: "numeric" });
  const save = (x: BookCfg) => start(async () => { const n = normalizeBook(x), r = await setSetting("book", n); if (r.ok) { setV(n); toast(T.saved[L]); router.refresh(); } else toast(r.error, "error"); });
  const today = new Date().toLocaleDateString("sv-SE"), o = v.offer, live = v.mode === "paid" && o.on && (!o.from || today >= o.from) && (!o.until || today <= o.until), eur = (p: number, e: number | null) => e || Math.ceil(p / rate);
  const sees = v.mode === "free" || (live && !o.pln) ? T.free[L] : live ? `${money(o.pln, "PLN")} · ${money(eur(o.pln, o.eur), "EUR")}` : `${money(v.pln, "PLN")} · ${money(eur(v.pln, v.eur), "EUR")}`;
  const act = (id: string, a: "paid" | "cancel" | "refund") => { if (a !== "paid" && sure !== id + a) return setSure(id + a); setSure(""); start(async () => { const { error } = await bookAdmin(id, a); toast(error ? error.message : T.saved[L], error ? "error" : "ok"); void load(); }); };
  const give = () => start(async () => { const { error } = await giveBook(mail, kind); toast(error ? (/missing/.test(error.message) ? T.miss[L] : error.message) : T.given[L], error ? "error" : "ok"); if (!error) { setMail(""); void load(); } });
  const lab = "block text-[14.5px] text-black/65 dark:text-white/65", inp = cn(inputClass, "mt-1.5 block w-full"), pill = (on: boolean) => cn("min-h-11 rounded-full border px-5 text-[15px] transition-colors", on ? "border-[#1C1B1A] bg-[#1C1B1A] text-white dark:border-white dark:bg-white dark:text-black" : "border-black/15 dark:border-white/20");
  const list = all ? (rows ?? []) : (rows ?? []).slice(0, 6);
  return (
    <div id="book" className="scroll-mt-28"><Card>
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h2 className="font-display text-2xl">{T.title[L]}</h2><p className={cn("mt-2 max-w-3xl", soft)}>{T.lead[L]} <Link href="/my-book" target="_blank" className="underline underline-offset-4">{T.page[L]}</Link></p></div>
        <p className="text-[15px]">{T.now[L]}: <span className="font-medium">{sees}</span></p></div>
      <div role="group" aria-label={T.title[L]} className="mt-5 flex flex-wrap gap-2">{(["paid", "free"] as const).map((m) => <button key={m} type="button" aria-pressed={v.mode === m} onClick={() => setV({ ...v, mode: m })} className={pill(v.mode === m)}>{T[m][L]}</button>)}</div>
      {v.mode === "paid" && <>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <label className={lab}>{T.price[L]}<NumInput type="number" min={1} value={v.pln} onChange={(e) => setV({ ...v, pln: Number(e.target.value) || 0 })} className={inp} /></label>
          <label className={lab}>{T.eur[L]}<input type="number" min={0} value={v.eur ?? ""} placeholder={`≈ ${Math.ceil(v.pln / rate)}`} onChange={(e) => setV({ ...v, eur: Number(e.target.value) || null })} className={inp} /></label>
          <label className={lab}>{T.fix[L]}<NumInput type="number" min={0} max={20} value={v.changes} onChange={(e) => setV({ ...v, changes: Number(e.target.value) || 0 })} className={inp} /></label>
        </div>
        <label className="mt-6 flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={o.on} onChange={(e) => setV({ ...v, offer: { ...o, on: e.target.checked } })} className="h-5 w-5 accent-[#1C1B1A] dark:accent-[#C9A46A]" />{T.offer[L]}</label>
        {o.on && <><p className={cn("max-w-3xl", soft)}>{T.offerT[L]}</p><div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className={lab}>{T.price[L]}<NumInput type="number" min={0} value={o.pln} onChange={(e) => setV({ ...v, offer: { ...o, pln: Number(e.target.value) || 0 } })} className={inp} /></label>
          <label className={lab}>{T.eur[L]}<input type="number" min={0} value={o.eur ?? ""} placeholder={`≈ ${Math.ceil(o.pln / rate)}`} onChange={(e) => setV({ ...v, offer: { ...o, eur: Number(e.target.value) || null } })} className={inp} /></label>
          <label className={lab}>{T.from[L]}<input type="date" value={o.from} onChange={(e) => setV({ ...v, offer: { ...o, from: e.target.value } })} className={inp} /></label>
          <label className={lab}>{T.until[L]}<input type="date" value={o.until} min={o.from || undefined} onChange={(e) => setV({ ...v, offer: { ...o, until: e.target.value } })} className={inp} /></label>
        </div></>}
      </>}
      <div className="mt-6 flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} onClick={() => save(BOOK_DEFAULT)} className={btnGhost}>{T.def[L]}</button><button type="button" disabled={busy} onClick={() => save(v)} className={btnPrimary}>{T.save[L]}</button></div>

      <h3 className="mt-8 text-[17px] font-medium">{T.sold[L]}</h3>
      {bad ? <p role="alert" className="mt-2 text-[15px]">{T.err[L]}</p> : !rows ? <div aria-hidden className="mt-3 h-16 animate-pulse rounded-lg bg-black/5 dark:bg-white/5" /> : !rows.length ? <p className={cn("mt-2", soft)}>{T.none[L]}</p> : (
        <ul className="mt-2 *:border-b *:border-black/[0.07] dark:*:border-white/10">
          {list.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3 text-[15px]">
              <div className="min-w-0"><p className="[overflow-wrap:anywhere]">#{x.number} · {x.email ?? ""}{x.is_test && ` · ${T.test[L]}`}</p><p className="mt-0.5 text-black/60 dark:text-white/60">{day(x.created_at)} · {T[x.kind][L]} · {Number(x.price) ? money(Number(x.price), x.currency) : T.free[L]} · {T.st[x.status][L]}{x.made > 0 && ` · ${T.made[L].replace("{n}", String(x.made))}`}</p></div>
              <div className="flex flex-wrap gap-2">{(x.status === "pending" ? (["paid", "cancel"] as const) : x.status === "paid" ? (["refund"] as const) : []).map((a) => <button key={a} type="button" disabled={busy} onClick={() => act(x.id, a)} className={a === "paid" ? btnPrimary : btnGhost}>{sure === x.id + a ? T.sure[L] : T.act[a][L]}</button>)}</div>
            </li>
          ))}
        </ul>
      )}
      {!all && (rows?.length ?? 0) > 6 && <button type="button" onClick={() => setAll(true)} className={cn(btnGhost, "mt-3")}>{T.more[L]} ({rows!.length})</button>}
      <form onSubmit={(e) => { e.preventDefault(); if (mail.trim()) give(); }} className="mt-6 flex flex-wrap items-end gap-3">
        <label className={cn(lab, "min-w-0 flex-1 basis-64")}>{T.giveT[L]}<input type="email" required value={mail} onChange={(e) => setMail(e.target.value)} className={inp} /></label>
        <select aria-label={T.give[L]} value={kind} onChange={(e) => setKind(e.target.value as "me" | "gift")} className={cn(inputClass, "w-auto")}><option value="me">{T.me[L]}</option><option value="gift">{T.gift[L]}</option></select>
        <button type="submit" disabled={busy || !mail.trim()} className={btnGhost}>{T.give[L]}</button>
      </form>
    </Card></div>
  );
}
