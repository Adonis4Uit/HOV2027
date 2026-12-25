"use client";
/** Admin › Legal › Withdrawals: one return, step by step, with the legal dates and answers ready in the client's language (B44). */
import { useFormatter, useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { type ReturnPatch, saveReturn } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { addDays, returnStep, STEPS } from "@/lib/returns";
import type { WithdrawalRow } from "./LegalManager";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Field, inputClass, textareaClass } from "./ui";

const L = {
  it: { step: ["Richiesta", "Accettato", "Spedito", "Arrivato", "Controllato", "Rimborsato"], kind: { shop: "Capo", report: "Report", premium: "Premium", other: "Altro" } as Record<string, string>, order: "Apri l'ordine", noOrder: "Ordine non trovato: controlla il numero", total: "Totale dell'ordine", send: "Deve spedire entro il", refund: "Rimborsare entro il", left: (n: number) => (n > 1 ? `mancano ${n} giorni` : n === 1 ? "manca un giorno" : n === 0 ? "oggi" : `scaduto da ${-n} ${n === -1 ? "giorno" : "giorni"}`), wait: "Puoi aspettare il capo o la prova che è partito.", accept: "Accetta il reso", no: "Rifiuta", arrived: "È arrivato", checked: "Controllato", done: "Segna il rimborso", back: "Un passo indietro", state: "Com'è tornato", states: ["Come partito", "Segni d'uso", "Rovinato", "Diverso da quello venduto"], amount: "Importo del rimborso", day: "Giorno", reply: "Risposta alla cliente", replyH: "La legge nel suo account, sotto il reso. Riceve anche un avviso a ogni passo.", ready: "Testo pronto", note: "Nota interna", save: "Salva", saved: "Salvato", track: "Numero del pacco", sure: "Tocca ancora per confermare", after: "Poi apri l'ordine: segna «Rimborsato» e rimetti in vetrina il capo.", ship: "Le spese di spedizione più economiche si rimborsano sempre; quelle del ritorno sono della cliente, se il sito lo dice." },
  en: { step: ["Requested", "Accepted", "Sent", "Arrived", "Checked", "Refunded"], kind: { shop: "Piece", report: "Report", premium: "Premium", other: "Other" } as Record<string, string>, order: "Open the order", noOrder: "Order not found: check the number", total: "Total of the order", send: "She must send it by", refund: "Refund by", left: (n: number) => (n > 1 ? `${n} days left` : n === 1 ? "one day left" : n === 0 ? "today" : `${-n} ${n === -1 ? "day" : "days"} late`), wait: "You may wait for the piece, or for the proof that it was sent.", accept: "Accept the return", no: "Reject", arrived: "It has arrived", checked: "Checked", done: "Mark the refund", back: "One step back", state: "How it came back", states: ["As it left", "Signs of wear", "Damaged", "Not the piece we sold"], amount: "Amount refunded", day: "Day", reply: "Answer to the client", replyH: "She reads it in her account, under the return. She also gets a notice at every step.", ready: "Ready text", note: "Internal note", save: "Save", saved: "Saved", track: "Parcel number", sure: "Tap again to confirm", after: "Then open the order: mark it «Refunded» and put the piece back in the shop.", ship: "The cheapest delivery cost is always refunded; the return parcel is paid by the client, if the site says so." },
  pl: { step: ["Zgłoszony", "Przyjęty", "Wysłany", "Dotarł", "Sprawdzony", "Zwrócone pieniądze"], kind: { shop: "Rzecz", report: "Raport", premium: "Premium", other: "Inne" } as Record<string, string>, order: "Otwórz zamówienie", noOrder: "Nie znaleziono zamówienia: sprawdź numer", total: "Suma zamówienia", send: "Klientka wysyła do", refund: "Zwrot pieniędzy do", left: (n: number) => (n > 1 ? `zostało ${n} dni` : n === 1 ? "został jeden dzień" : n === 0 ? "dzisiaj" : `po terminie: ${-n} ${n === -1 ? "dzień" : "dni"}`), wait: "Możesz poczekać na rzecz albo na dowód nadania.", accept: "Przyjmij zwrot", no: "Odrzuć", arrived: "Dotarł", checked: "Sprawdzony", done: "Zapisz zwrot pieniędzy", back: "Krok wstecz", state: "W jakim stanie wrócił", states: ["Jak przy wysyłce", "Ślady noszenia", "Uszkodzony", "Inny niż sprzedany"], amount: "Kwota zwrotu", day: "Dzień", reply: "Odpowiedź dla klientki", replyH: "Czyta ją na koncie, pod zwrotem. Przy każdym kroku dostaje też powiadomienie.", ready: "Gotowy tekst", note: "Notatka wewnętrzna", save: "Zapisz", saved: "Zapisano", track: "Numer paczki", sure: "Dotknij jeszcze raz, by potwierdzić", after: "Potem otwórz zamówienie: oznacz «Zwrócone» i przywróć rzecz do sklepu.", ship: "Najtańszy koszt dostawy zwraca się zawsze; paczkę zwrotną opłaca klientka, jeśli strona o tym mówi." },
};
/** The answers in the language of the client: {to} = the address of the house, {n} = the amount. */
const READY: Record<string, Record<"accepted" | "arrived" | "checked" | "done" | "rejected", string>> = {
  pl: { accepted: "Dziękujemy za wiadomość. Zwrot jest przyjęty. Zapakuj rzecz tak, jak do Ciebie dotarła, i wyślij ją na adres:\n{to}\nPotem wpisz na koncie numer paczki.", arrived: "Paczka jest już u nas. Sprawdzimy rzecz i damy Ci znać.", checked: "Rzecz jest w porządku. Pieniądze zwracamy tą samą drogą, którą zapłaciłaś.", done: "Zwróciliśmy {n}. W zależności od banku pieniądze pojawią się w ciągu kilku dni.", rejected: "Nie możemy przyjąć tego zwrotu, ponieważ …\nJeśli się nie zgadzasz, odpisz na tę wiadomość: chętnie wrócimy do sprawy." },
  en: { accepted: "Thank you for your message. The return is accepted. Pack the piece the way it reached you and send it to:\n{to}\nThen write the parcel number in your account.", arrived: "Your parcel is here. We will look at the piece and let you know.", checked: "The piece is fine. We send the money back the same way you paid.", done: "We have refunded {n}. Depending on your bank it shows up within a few days.", rejected: "We cannot accept this return because …\nIf you do not agree, write back to us: we are glad to look at it again." },
  it: { accepted: "Grazie del messaggio. Il reso è accettato. Imballa il capo come ti è arrivato e spediscilo a:\n{to}\nPoi scrivi nel tuo account il numero del pacco.", arrived: "Il pacco è da noi. Guardiamo il capo e ti facciamo sapere.", checked: "Il capo è a posto. Ti rimandiamo i soldi nello stesso modo in cui hai pagato.", done: "Abbiamo rimborsato {n}. Secondo la banca arrivano in qualche giorno.", rejected: "Non possiamo accettare questo reso perché …\nSe non sei d'accordo rispondici: lo riguardiamo volentieri." },
};
const today = () => new Date().toLocaleDateString("sv-SE");

export type ReturnOrder = { id: string; number: number; total: number; currency: string; status: string };

export function ReturnCard({ w: start, order, address }: { w: WithdrawalRow; order: ReturnOrder | null; address: string }) {
  const loc = useLocale(), t = L[(loc in L ? loc : "en") as keyof typeof L], f = useFormatter(), toast = useToast(), [pending, run] = useTransition();
  const [w, setW] = useState(start), [reply, setReply] = useState(start.reply ?? ""), [note, setNote] = useState(start.admin_note ?? ""), [state, setState] = useState(start.state ?? ""), [n, setN] = useState(Number(start.refund ?? order?.total ?? 0)), [day, setDay] = useState(today()), [sure, setSure] = useState(false);
  const at = returnStep({ status: w.status, sent_on: w.sent_on ?? null, arrived_on: w.arrived_on ?? null, checked_on: w.checked_on ?? null }), no = w.status === "rejected", closed = no || w.status === "done", parcel = w.kind === "shop" || w.kind === "other", cur = w.refund_currency || order?.currency || "PLN";
  const date = (x: string | Date) => f.dateTime(typeof x === "string" && x.length === 10 ? new Date(`${x}T12:00:00Z`) : new Date(x), { day: "numeric", month: "long" });
  const late = (d: Date) => Math.round((Date.parse(d.toLocaleDateString("sv-SE")) - Date.parse(today())) / 864e5);
  const words = READY[w.locale] ?? READY.pl!, amount = f.number(n, { style: "currency", currency: cur, currencyDisplay: "narrowSymbol" });
  const ready = (k: keyof typeof words) => setReply(words[k].replace("{to}", address).replace("{n}", amount));
  const save = (p: ReturnPatch) => run(async () => { setSure(false); const r = await saveReturn(w.id, { reply, admin_note: note, ...p }); if (!r.ok) return toast(r.error, "error"); setW({ ...w, ...(p as Partial<WithdrawalRow>), reply, admin_note: note }); toast(t.saved); });
  const send = addDays(w.created_at, 14), refund = addDays(w.created_at, 14), badge = (d: Date) => { const x = late(d); return <span className={cn("rounded-full px-2.5 py-0.5 text-[13px]", x < 0 ? "bg-[#8e2f22] text-white" : x <= 3 ? "bg-[#C6A15B]/25" : "bg-black/5 dark:bg-white/10")}>{t.left(x)}</span>; };
  const back = () => save(w.status === "done" ? { status: "accepted", refunded_on: null, refund: null } : no ? { status: "new" } : w.checked_on ? { checked_on: null, state: null } : w.arrived_on ? { arrived_on: null } : { status: "new" });
  const key = (closed ? (no ? "rejected" : "done") : at === 0 ? "accepted" : at <= 2 ? "arrived" : at === 3 ? "checked" : "done") as keyof typeof words;
  return (
    <li className="rounded-2xl border border-black/10 p-4 sm:p-5 dark:border-white/15">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><strong className="text-[17px]">{w.name || w.email}</strong><span className="text-[14px] text-black/55 dark:text-white/55">W-{w.id.slice(0, 6).toUpperCase()} · {t.kind[w.kind] ?? w.kind} · {date(w.created_at)} · {w.locale.toUpperCase()}</span></div>
      <p className="mt-1.5 text-[15px] leading-relaxed"><a href={`mailto:${w.email}`} className="underline underline-offset-4">{w.email}</a>{w.items && <> · {w.items}</>}{w.order_ref && <> · {w.order_ref}</>}</p>
      {w.note && <p className="mt-2 border-l-2 border-[#C6A15B] pl-3 text-[15px] leading-relaxed whitespace-pre-line">{w.note}</p>}
      {w.kind === "shop" && <p className="mt-2 text-[15px]">{order ? <><Link href={`/admin/orders/${order.id}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{t.order} #{order.number}</Link><span className="ml-3 text-black/60 dark:text-white/60">{t.total}: {f.number(Number(order.total), { style: "currency", currency: order.currency, currencyDisplay: "narrowSymbol" })}</span></> : <span className="text-black/60 dark:text-white/60">{t.noOrder}</span>}</p>}
      {!no && (
        <ol className="mt-4 flex flex-wrap gap-2">
          {STEPS.map((s, i) => ({ s, i })).filter((x) => parcel || !["sent", "arrived", "checked"].includes(x.s)).map(({ s, i }) => { const d = [w.created_at, null, w.sent_on, w.arrived_on, w.checked_on, w.refunded_on][i]; return <li key={s} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[14px] leading-none", i <= at ? "border-[#C6A15B] bg-[#C6A15B]/15" : "border-black/10 text-black/50 dark:border-white/15 dark:text-white/50")}>{i <= at && <Icon name="check" className="h-3 w-3" />}{t.step[i]}{d && i > 0 && <span className="opacity-60">{date(d)}</span>}</li>; })}
        </ol>)}
      {!closed && (
        <div className="mt-4 space-y-1.5 rounded-xl bg-black/[0.03] p-4 text-[15px] leading-relaxed dark:bg-white/[0.05]">
          {parcel && !w.sent_on && !w.arrived_on && <p>{t.send} <b className="font-medium">{date(send)}</b> {badge(send)}</p>}
          <p>{t.refund} <b className="font-medium">{date(refund)}</b> {badge(refund)}</p>
          {parcel && !w.arrived_on && <p className="text-[14px] text-black/60 dark:text-white/60">{t.wait}</p>}
          {w.tracking && <p>{t.track}: <span className="font-mono">{w.tracking}</span></p>}
        </div>)}
      <div className="mt-4"><div className="flex flex-wrap items-end justify-between gap-2"><span className="text-[14px] font-medium">{t.reply} · {w.locale.toUpperCase()}</span><button type="button" onClick={() => ready(key)} className="inline-flex min-h-11 items-center text-[14px] underline decoration-[#C6A15B] underline-offset-4">{t.ready}</button></div>
        <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} maxLength={3000} className={cn(textareaClass, "mt-1 text-[15px]")} /><p className="mt-1 text-[13.5px] text-black/55 dark:text-white/55">{t.replyH}</p></div>
      {!closed && at >= 3 && !w.checked_on && parcel && <div className="mt-4"><p className="text-[14px] font-medium">{t.state}</p><div className="mt-2 flex flex-wrap gap-2">{t.states.map((x) => <button key={x} type="button" aria-pressed={state === x} onClick={() => setState(state === x ? "" : x)} className={cn("min-h-11 rounded-full border px-4 text-[14px]", state === x ? "border-[#C6A15B] bg-[#C6A15B]/20" : "border-black/15 dark:border-white/15")}>{x}</button>)}</div></div>}
      {w.state && <p className="mt-3 text-[15px]">{t.state}: {w.state}</p>}
      {!closed && at >= 1 && <div className="mt-4 grid max-w-md grid-cols-2 gap-3"><Field label={`${t.amount} (${cur})`}><NumInput type="number" min={0} step="0.01" value={n} onChange={(e) => setN(Math.max(0, Number(e.target.value) || 0))} className={inputClass} /></Field><Field label={t.day}><input type="date" value={day} onChange={(e) => setDay(e.target.value)} className={inputClass} /></Field></div>}
      {!closed && at >= 1 && <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-black/55 dark:text-white/55">{t.ship}</p>}
      <div className="mt-4"><Field label={t.note}><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} className={inputClass} /></Field></div>
      <div className="mt-4 flex flex-wrap gap-2">
        {!closed && at === 0 && <button type="button" disabled={pending} onClick={() => save({ status: "accepted" })} className={cn(btnPrimary, "min-h-11")}>{t.accept}</button>}
        {!closed && parcel && at >= 1 && at <= 2 && <button type="button" disabled={pending} onClick={() => save({ status: "accepted", arrived_on: day })} className={cn(btnPrimary, "min-h-11")}>{t.arrived}</button>}
        {!closed && parcel && at === 3 && <button type="button" disabled={pending} onClick={() => save({ checked_on: day, state: state || null })} className={cn(btnPrimary, "min-h-11")}>{t.checked}</button>}
        {!closed && at >= 1 && <button type="button" disabled={pending || n <= 0} onClick={() => save({ status: "done", refund: n, refund_currency: cur, refunded_on: day })} className={cn(at >= 4 || !parcel ? btnPrimary : btnGhost, "min-h-11")}>{t.done}</button>}
        <button type="button" disabled={pending} onClick={() => save({})} className={cn(btnGhost, "min-h-11")}>{t.save}</button>
        {(at > 0 || no) && !(at === 2) && <button type="button" disabled={pending} onClick={back} className={cn(btnGhost, "min-h-11")}>{t.back}</button>}
        {!closed && <button type="button" disabled={pending} onClick={() => (sure ? save({ status: "rejected" }) : setSure(true))} onBlur={() => setSure(false)} className={cn(btnDanger, "min-h-11")}>{sure ? t.sure : t.no}</button>}
      </div>
      {w.status === "done" && w.kind === "shop" && order && order.status !== "refunded" && <p className="mt-3 text-[14.5px]">{t.after}</p>}
    </li>
  );
}
