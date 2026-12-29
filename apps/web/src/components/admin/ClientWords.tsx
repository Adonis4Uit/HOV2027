"use client";
// Admin › Salon › Words of the clients (H58): the best sentence of a review or a message, shown only when she has said yes.
import { useFormatter } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { askAi } from "@/lib/ai-client";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { type L3p } from "@/lib/l3";
import { supabaseBrowser } from "@/lib/supabase/client";
import { L3Field } from "./L3Field";
import { l, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, textareaClass } from "./ui";

type State = "asked" | "yes" | "no" | "hidden";
type Row = { id: string; user_id: string | null; quote: string; lang: string; tr: L3p | null; name: string | null; state: State; asked_at: string };
type Src = { key: string; src: "review" | "message"; id: string; user: string; text: string; at: string; stars?: number };
const T = {
  lead: l("Wybierz jedno zdanie i poproś o zgodę. Osoba dostaje wiadomość, decyduje sama i wybiera podpis. Bez jej «tak» nic się nie pokaże.", "Choose one sentence and ask for permission. She gets a notice, decides by herself and chooses the signature. Without her “yes” nothing is shown.", "Scegli una frase e chiedi il permesso. La persona riceve un avviso, decide da sola e sceglie la firma. Senza il suo «sì» non si vede niente."), from: l("Z opinii i wiadomości", "From reviews and messages", "Da recensioni e messaggi"), find: l("Szukaj słowa", "Find a word", "Cerca una parola"), review: l("Opinia", "Review", "Recensione"), message: l("Wiadomość", "Message", "Messaggio"), take: l("Wybierz zdanie", "Choose the sentence", "Scegli la frase"), ai: l("Podpowiedz najlepsze", "Suggest the best one", "Suggerisci la migliore"), ask: l("Poproś o zgodę", "Ask for permission", "Chiedi il permesso"), asked: l("Prośba wysłana", "Request sent", "Richiesta inviata"), exact: l("Zdanie musi być dokładnie takie, jak zostało napisane.", "The sentence must be exactly as it was written.", "La frase dev'essere esattamente come è stata scritta."), none: l("Nie ma jeszcze słów od zalogowanych klientek.", "No words from signed-in clients yet.", "Ancora nessuna parola da clienti con l'account."), wait: l("Ta część zadziała po aktualizacji bazy danych N102.", "This part will work after the N102 database update.", "Questa parte funziona dopo l'aggiornamento N102 del database."), bad: l("Nie udało się.", "It did not work.", "Non è riuscito."),
  st: { asked: l("Czekają na odpowiedź", "Waiting for an answer", "In attesa di risposta"), yes: l("Na stronie", "On the site", "Sul sito"), no: l("Bez zgody", "No permission", "Senza permesso"), hidden: l("Ukryte", "Hidden", "Nascoste") }, hide: l("Ukryj", "Hide", "Nascondi"), show: l("Pokaż znowu", "Show again", "Mostra di nuovo"), del: l("Usuń", "Delete", "Elimina"), sure: l("Usunąć te słowa?", "Delete these words?", "Eliminare queste parole?"), tr: l("Tłumaczenia", "Translations", "Traduzioni"), save: l("Zapisz", "Save", "Salva"), ok: l("Zapisane", "Saved", "Salvato"), anon: l("bez podpisu", "no signature", "senza firma"),
};
const sb = () => supabaseBrowser(), table = () => sb().from("client_words" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>, plain = (s: string) => s.replace(/\s+/g, " ").trim();
function Take({ s, ai, done }: { s: Src; ai: boolean; done: () => void }) {
  const L = useL(), toast = useToast(), parts = useMemo(() => (s.text.match(/[^.!?\n]+[.!?…]*/g) ?? [s.text]).map(plain).filter((x) => x.length > 12), [s.text]), [q, setQ] = useState(""), [busy, setBusy] = useState(false), good = q.trim().length > 7 && plain(s.text).includes(plain(q));
  const best = async () => { setBusy(true); const r = await askAi("write", [{ role: "user", content: `From this text written by a client of a boutique copy, letter by letter, the one sentence (or two short ones in a row) that says best and most sincerely how she felt. No names of people, no health, no addresses. Text:\n"""${s.text.slice(0, 3000)}"""\nReturn only the sentence, without quotes.` }], L, undefined, { place: "text", plain: true } as never); setBusy(false); if (r.ok) setQ(plain(r.reply.replace(/^["«„“]|["»”]$/g, ""))); else toast(T.bad[L], "error"); };
  const ask = async () => { setBusy(true); const { error } = await sb().rpc("word_ask" as never, { p_user: s.user, p_quote: plain(q), p_src: s.src, p_src_id: s.id, p_lang: /[ąćęłńóśźż]/i.test(q) ? "pl" : /\b(che|una|sono|grazie|abito|molto|è|il)\b/i.test(q) ? "it" : /\b(the|and|was|you|dress|very)\b/i.test(q) ? "en" : "pl" } as never); setBusy(false); toast(error ? T.bad[L] : T.asked[L], error ? "error" : undefined); if (!error) done(); };
  return <div className="mt-3"><div className="flex flex-wrap gap-2">{parts.slice(0, 12).map((x) => <button key={x} type="button" aria-pressed={q === x} onClick={() => setQ(x)} className={cn("rounded-xl border px-3.5 py-2 text-left text-[15px] leading-snug", q === x ? "border-[#C6A15B] bg-[#C6A15B]/12" : "border-black/10 dark:border-white/15")}>{x}</button>)}</div><textarea rows={2} maxLength={400} value={q} onChange={(e) => setQ(e.target.value)} aria-label={T.take[L]} className={cn(textareaClass, "mt-3")} />{q && !good && <p role="alert" className="mt-1.5 text-[15px] text-red-700 dark:text-red-300">{T.exact[L]}</p>}<div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={!good || busy} onClick={() => void ask()} className={btnPrimary}>{T.ask[L]}</button>{ai && <button type="button" disabled={busy} onClick={() => void best()} className={btnGhost}>{busy ? "…" : T.ai[L]}</button>}</div></div>;
}
function Kept({ r, ai, done }: { r: Row; ai: boolean; done: () => void }) {
  const L = useL(), toast = useToast(), [tr, setTr] = useState<L3p>({ ...(r.tr ?? {}), [r.lang]: r.quote }), [open, setOpen] = useState(false);
  const put = async (x: Record<string, unknown>) => { const { error } = await table().update(x as never).eq("id", r.id); toast(error ? T.bad[L] : T.ok[L], error ? "error" : undefined); if (!error) done(); };
  return <li className="border-t border-black/[0.07] py-4 dark:border-white/10"><p className="font-display text-xl leading-snug">«{r.quote}»</p><p className="mt-1.5 text-[15px] opacity-65">{r.name || T.anon[L]}</p>{open && <div className="mt-4"><L3Field label={T.tr[L]} value={tr} onChange={(v) => setTr({ ...v, [r.lang]: r.quote })} about="a sentence written by a client about a boutique; keep her voice, translate only" rows={2} max={400} ai={ai} /><button type="button" onClick={() => void put({ tr })} className={cn(btnPrimary, "mt-3")}>{T.save[L]}</button></div>}
    <div className="mt-2 flex flex-wrap gap-2">{r.state === "yes" && <button type="button" onClick={() => setOpen(!open)} className={btnGhost}>{T.tr[L]}</button>}{(r.state === "yes" || r.state === "hidden") && <button type="button" onClick={() => void put({ state: r.state === "yes" ? "hidden" : "yes" })} className={btnGhost}>{T[r.state === "yes" ? "hide" : "show"][L]}</button>}<button type="button" onClick={async () => { if (!confirm(T.sure[L])) return; await table().delete().eq("id", r.id); done(); }} className={btnDanger}>{T.del[L]}</button></div></li>;
}
export function ClientWords({ ai }: { ai: boolean }) {
  const L = useL(), fmt = useFormatter(), [rows, setRows] = useState<Row[] | null>(null), [bad, setBad] = useState(false), [src, setSrc] = useState<Src[]>([]), [open, setOpen] = useState(""), [q, setQ] = useState(""), [n, setN] = useState(12);
  const load = useCallback(async () => {
    const [w, r, m] = await Promise.all([table().select("id, user_id, quote, lang, tr, name, state, asked_at").order("asked_at", { ascending: false }).limit(200), sb().from("reviews").select("id, author_id, body, rating, created_at").eq("status", "approved").eq("is_sample", false).gte("rating", 4).not("author_id", "is", null).order("created_at", { ascending: false }).limit(150), sb().from("contact_messages").select("id, user_id, body, created_at").not("user_id", "is", null).order("created_at", { ascending: false }).limit(200)]);
    setBad(!!w.error); setRows((w.data ?? []) as unknown as Row[]);
    const a = ((r.data ?? []) as { id: string; author_id: string; body: string | null; rating: number; created_at: string }[]).map((x): Src => ({ key: `r${x.id}`, src: "review", id: x.id, user: x.author_id, text: x.body ?? "", at: x.created_at, stars: x.rating })), b = ((m.data ?? []) as unknown as { id: string; user_id: string; body: string | null; created_at: string }[]).map((x): Src => ({ key: `m${x.id}`, src: "message", id: String(x.id), user: x.user_id, text: x.body ?? "", at: x.created_at }));
    setSrc([...a, ...b].filter((x) => x.text.trim().length > 12).sort((x, y) => (x.at < y.at ? 1 : -1)));
  }, []);
  useEffect(() => { void load(); }, [load]);
  const hit = finder(q), list = src.filter((s) => !hit || hit(s.text));
  if (bad) return <Card title=""><p className="text-[16px]">{T.wait[L]}</p></Card>;
  return (
    <div className="space-y-6">
      <Card title=""><p className="max-w-3xl text-[15px] leading-relaxed opacity-75">{T.lead[L]}</p>{(["yes", "asked", "no", "hidden"] as const).map((s) => { const x = (rows ?? []).filter((r) => r.state === s); return x.length > 0 && <div key={s} className="mt-6"><h3 className="font-display text-xl">{T.st[s][L]} ({x.length})</h3><ul className="mt-2">{x.map((r) => <Kept key={`${r.id}${r.state}`} r={r} ai={ai} done={() => void load()} />)}</ul></div>; })}</Card>
      <Card title={T.from[L]}><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.find[L]} aria-label={T.find[L]} className={cn(inputClass, "max-w-sm")} />{rows && !src.length && <p className="mt-4 text-[15px] opacity-70">{T.none[L]}</p>}
        <ul className="mt-3">{list.slice(0, n).map((s) => <li key={s.key} className="border-t border-black/[0.07] py-4 dark:border-white/10"><p className="text-[15px] opacity-65">{T[s.src][L]}{s.stars ? `, ${s.stars}/5` : ""}, {fmt.dateTime(new Date(s.at), { day: "numeric", month: "long", year: "numeric" })}</p><p className="mt-1.5 max-w-3xl text-[16px] leading-relaxed whitespace-pre-line">{s.text.slice(0, 900)}</p>{open === s.key ? <Take s={s} ai={ai} done={() => { setOpen(""); void load(); }} /> : <button type="button" onClick={() => setOpen(s.key)} className={cn(btnGhost, "mt-3")}>{T.take[L]}</button>}</li>)}</ul>
        {list.length > n && <button type="button" onClick={() => setN(n + 20)} className={cn(btnGhost, "mt-3")}>+ {list.length - n}</button>}</Card>
    </div>
  );
}
