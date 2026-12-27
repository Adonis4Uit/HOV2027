"use client";
import { useLocale } from "next-intl";
import { useState } from "react";
import { useToast } from "@/components/admin/Toaster";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Chip, dBtn, dField, dGhost, dRows, l, Nothing } from "../kit";

export type AfterRow = { reading_id: string; stars: number | null; words: string | null; said_at: string | null; show: boolean; ok: boolean | null; q: string | null; q_at: string | null; a: string | null; a_at: string | null; who: { full_name: string | null } | null; reading: { number: number } | null };
const T = {
  asks: l("Czekają na odpowiedź", "Waiting for an answer", "Aspettano una risposta"), said: l("Jak było", "How it went", "Com'è andata"), done: l("Odpowiedzi wysłane", "Answers sent", "Risposte inviate"), none: l("Na razie cicho", "Quiet for now", "Per ora tutto tranquillo"), noneT: l("Gdy ktoś dopyta o swoje czytanie albo powie, jak było, znajdziesz to tutaj.", "When somebody asks one more thing or says how it went, you will find it here.", "Quando qualcuno chiede ancora qualcosa o racconta com'è andata, lo trovi qui."),
  see: l("Zobacz czytanie", "See the reading", "Vedi la lettura"), write: l("Twoja odpowiedź", "Your answer", "La tua risposta"), send: l("Wyślij", "Send", "Invia"), sent: l("Wysłane", "Sent", "Inviata"), ok: l("Pokaż na mojej stronie", "Show on my page", "Mostra sulla mia pagina"), hide: l("Nie pokazuj", "Do not show", "Non mostrare"), on: l("Na stronie", "On the page", "Sulla pagina"), priv: l("Tylko dla Ciebie", "Only for you", "Solo per te"), bad: l("Nie udało się", "It did not work", "Non è riuscito"), saved: l("Zapisane", "Saved", "Salvato"),
  s: [l("Nie dla mnie", "Not for me", "Non fa per me"), l("Tak sobie", "So so", "Così così"), l("Dobrze", "Good", "Bene"), l("Bardzo dobrze", "Very good", "Molto bene"), l("Dokładnie tego mi było trzeba", "Just what I needed", "Proprio quello che mi serviva")],
};
export function AfterList({ first }: { first: AfterRow[] }) {
  const L = useLocale() as "pl", toast = useToast(), [rows, setRows] = useState(first), asks = rows.filter((r) => r.q && !r.a), said = rows.filter((r) => r.said_at), done = rows.filter((r) => r.q && r.a);
  const act = async (id: string, k: "answer" | "ok" | "hide", a?: string) => { const { data, error } = await supabaseBrowser().rpc("reading_after_do" as never, { p_reading: id, p_do: k, p: a ? { a } : {} } as never); if (error) { toast(T.bad[L], "error"); return false; } setRows((x) => x.map((r) => (r.reading_id === id ? { ...r, ...(data as unknown as Partial<AfterRow>) } : r))); toast(T[k === "answer" ? "sent" : "saved"][L], "ok"); return true; };
  const head = (r: AfterRow) => <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[16px]"><span>{r.who?.full_name || "…"}{r.reading && ` · #${r.reading.number}`}</span><Link href={`/readings/view/${r.reading_id}`} className="min-h-11 content-center underline underline-offset-4">{T.see[L]}</Link></p>;
  if (!rows.length) return <Nothing title={T.none[L]} text={T.noneT[L]} />;
  return (
    <div className="space-y-14">
      {!!asks.length && <section><h2 className="font-display text-[1.9rem] leading-tight">{T.asks[L]}</h2><ul className={cn(dRows, "mt-3")}>{asks.map((r) => <Ask key={r.reading_id} r={r} head={head(r)} send={(a) => act(r.reading_id, "answer", a)} />)}</ul></section>}
      {!!said.length && <section><h2 className="font-display text-[1.9rem] leading-tight">{T.said[L]}</h2><ul className={cn(dRows, "mt-3")}>{said.map((r) => <li key={r.reading_id} className="py-5">{head(r)}<p className="font-display text-[1.4rem] leading-tight">{r.stars && T.s[r.stars - 1]![L]}</p>{r.words && <p className="mt-2 max-w-3xl text-[17px] leading-relaxed whitespace-pre-line">{r.words}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2.5">{!r.show ? <Chip>{T.priv[L]}</Chip> : r.ok ? <><Chip tone="ok">{T.on[L]}</Chip><button type="button" onClick={() => void act(r.reading_id, "hide")} className={dGhost}>{T.hide[L]}</button></> : <><button type="button" onClick={() => void act(r.reading_id, "ok")} className={dBtn}>{T.ok[L]}</button>{r.ok === null && <button type="button" onClick={() => void act(r.reading_id, "hide")} className={dGhost}>{T.hide[L]}</button>}</>}</div></li>)}</ul></section>}
      {!!done.length && <section><h2 className="font-display text-[1.9rem] leading-tight">{T.done[L]}</h2><ul className={cn(dRows, "mt-3")}>{done.map((r) => <li key={r.reading_id} className="py-5">{head(r)}<p className="text-[16.5px] leading-relaxed">{r.q}</p><p className="mt-2 border-l-2 border-[var(--desk)] pl-4 text-[16.5px] leading-relaxed whitespace-pre-line opacity-85">{r.a}</p></li>)}</ul></section>}
    </div>
  );
}
function Ask({ r, head, send }: { r: AfterRow; head: React.ReactNode; send: (a: string) => Promise<boolean> }) {
  const L = useLocale() as "pl", [a, setA] = useState(""), [busy, setBusy] = useState(false);
  return <li className="py-5">{head}<p className="mt-1 max-w-3xl font-display text-[1.45rem] leading-snug whitespace-pre-line">{r.q}</p><textarea rows={4} maxLength={6000} aria-label={T.write[L]} placeholder={T.write[L]} value={a} onChange={(e) => setA(e.target.value)} className={cn(dField, "mt-4 max-w-3xl py-3 leading-relaxed")} /><div className="mt-3"><button type="button" disabled={busy || !a.trim()} onClick={async () => { setBusy(true); await send(a.trim()); setBusy(false); }} className={dBtn}>{T.send[L]}</button></div></li>;
}
