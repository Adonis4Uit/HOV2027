"use client";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { useNotice, useToast } from "./Toaster";
import { StatusBadge } from "@/components/account/ui";
import { useRouter } from "@/i18n/navigation";
import { resendMail, updateReading } from "@/lib/actions/admin";
import { btnGhost, btnPrimary, textareaClass } from "./ui";
import { AstroTable, type TableSpread } from "./AstroTable";
import { type Past } from "@/lib/consult-card";
import { printHtml } from "@/lib/print-html";
import type { Person } from "@/lib/reading-table";
import type { Lang } from "@/lib/tarot";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ReportEditor } from "./ReportEditor";
import { VoiceNote } from "./VoiceNote";

export function ReadingRow({ r, d, table }: { r: { test?: boolean; /** Given by the team. */ gift?: boolean; /** The voice message; missing = switched off. */ voice?: { path: string | null; secs: number | null }; id: string; number: number; kind: string; status: string; price: string; email: string; name: string; subject: string; date: string; note: string; body?: string; lang?: string; /** What the client wrote with the order. */ ask?: string; who?: Person; past?: Past[] }; table?: { spreads: TableSpread[]; cards: string[] }; d: { kinds: Record<string, string>; status: Record<string, string>; markPaid: string; markCancelled: string; note: string; save: string; saved: string } }) {
  const [note, setNote] = useState(r.note);
  const [body, setBody] = useState(r.body ?? "");
  const [desk, setDesk] = useState(false);
  // «Write» in the list of deadlines (?write=12): the sheet opens by itself. The first time it opens says who took the reading and when.
  const ask = useSearchParams().get("write");
  useEffect(() => { if (ask && new URLSearchParams(location.search).get("write") === String(r.number)) { setDesk(true); const u = new URL(location.href); u.searchParams.delete("write"); history.replaceState(null, "", u); } }, [r.number, ask]);
  useEffect(() => { if (!desk || r.body) return; const sb = supabaseBrowser(); void sb.auth.getSession().then(({ data }) => { const uid = data.session?.user.id; if (uid) void sb.from("readings").update({ started_at: new Date().toISOString(), taken_by: uid } as never).eq("id", r.id).is("started_at" as never, null).then(() => undefined, () => undefined); }); }, [desk, r.id, r.body]);
  const [open, setOpen] = useState(false), [face, setFace] = useState<"sheet" | "table">("sheet"), [beside, setBeside] = useState(true), [paper, setPaper] = useState(false), put = useRef<((md: string) => void) | null>(null);
  const [msg, setMsg] = useState("");
  const [mailed, setMailed] = useState<string | null>(null);
  const notice = useNotice();
  const toast = useToast();
  const loc = useLocale();
  const L = ({
    it: { gift: "Regalo", card: "Scheda da stampare", cardT: "Una pagina con l'essenziale della persona, la domanda e le letture già fatte", cardNo: "La scheda non si è preparata, riprova.", table: "Tavolo", sheet: "Foglio", hide: "Nascondi il tavolo", show: "Mostra il tavolo", inside: "Inserito nel foglio", write: "Scrivi la lettura", writeT: "La lettura scritta da te (con aiuto IA, immagini, titoli): il cliente la legge nella sua pagina e nel PDF.", view: "Apri come la vede il cliente", close: "Chiudi", mail: r.status === "paid" ? "Rimanda l'email “lettura pronta”" : "Rimanda l'email di conferma ordine", mailHint: "Invia di nuovo al cliente l'email di questa lettura", note: "Nota per il cliente", sent: "Email inviata a", at: "alle" },
    en: { gift: "Gift", card: "Card to print", cardT: "One page with the essentials of the person, the question and the readings already made", cardNo: "The card could not be prepared, try again.", table: "Table", sheet: "Sheet", hide: "Hide the table", show: "Show the table", inside: "Put into the sheet", write: "Write the reading", writeT: "The reading written by you (with AI help, pictures, titles): the client reads it on her page and in the PDF.", view: "Open as the client sees it", close: "Close", mail: r.status === "paid" ? "Send the “reading ready” e-mail again" : "Send the order e-mail again", mailHint: "Send the client this reading's e-mail again", note: "Note for the client", sent: "E-mail sent to", at: "at" },
    pl: { gift: "Prezent", card: "Karta do druku", cardT: "Jedna strona z najważniejszymi danymi osoby, pytaniem i poprzednimi odczytami", cardNo: "Karta się nie przygotowała, spróbuj ponownie.", table: "Stół", sheet: "Arkusz", hide: "Ukryj stół", show: "Pokaż stół", inside: "Wstawiono do arkusza", write: "Napisz odczyt", writeT: "Odczyt napisany przez Ciebie (z pomocą AI, obrazami, tytułami): klient czyta go na swojej stronie i w PDF.", view: "Otwórz tak, jak widzi klient", close: "Zamknij", mail: r.status === "paid" ? "Wyślij ponownie e-mail „odczyt gotowy”" : "Wyślij ponownie e-mail zamówienia", mailHint: "Wyślij klientowi ponownie e-mail tego odczytu", note: "Notatka dla klienta", sent: "E-mail wysłany do", at: "o" },
  } as const)[(["it", "en", "pl"].includes(loc) ? loc : "en") as "it"];
  const [pending, start] = useTransition();
  const ui = (["it", "en", "pl"].includes(loc) ? loc : "en") as Lang, told = (["it", "en", "pl"].includes(r.lang ?? "") ? r.lang : ui) as Lang;
  const print = async () => { if (!r.who) return; setPaper(true); try { const { consultCard } = await import("@/lib/consult-card"); printHtml(await consultCard({ number: r.number, kind: d.kinds[r.kind] ?? r.kind, ordered: r.date, email: r.email, note: r.ask ?? "", lang: told, test: !!r.test, who: r.who, past: r.past ?? [] }, ui)); } catch { toast(L.cardNo, "error"); } setPaper(false); };
  const cardBtn = r.who && <button type="button" disabled={paper} title={L.cardT} onClick={() => void print()} className={`${btnGhost} inline-flex items-center gap-2`}><Icon name="reading" className="h-4 w-4" />{L.card}</button>;
  const router = useRouter();
  const act = (patch: { status?: string; astrologer_note?: string; body?: string }) =>
    start(async () => {
      const res = await updateReading(r.id, patch);
      setMsg(res.ok ? "" : res.error);
      if (!res.ok) toast(res.error, "error");
      else if (patch.status === "paid") notice("reading_paid", { n: `#${r.number}` });
      else if (patch.status === "cancelled") notice("reading_cancelled", { n: `#${r.number}` });
      else notice("note_saved");
      router.refresh();
    });
  return (
    <li id={`r-${r.number}`} className="scroll-mt-24 p-4">
      <div className="flex flex-wrap items-center gap-4">
        <p className="w-16 font-mono text-sm">#{r.number}{r.test && <span className="mt-0.5 block w-fit rounded bg-amber-400/25 px-1.5 py-0.5 font-sans text-[9px] font-semibold tracking-[0.12em] text-amber-700 uppercase dark:text-amber-300">Test</span>}{r.gift && <span className="mt-1 flex items-center gap-1 font-sans text-[13px]"><Icon name="gift" className="h-3.5 w-3.5" />{L.gift}</span>}</p>
        <div className="min-w-[200px] flex-1">
          <p className="font-medium">{d.kinds[r.kind]}</p>
          <p className="text-xs text-black/50 dark:text-white/50">{r.name || r.email} · {r.subject} · {r.date}</p>
        </div>
        <StatusBadge status={r.status} label={d.status[r.status] ?? r.status} />
        <p className="w-24 text-right font-mono text-sm">{r.price}</p>
        <div className="flex flex-wrap gap-2">
          {r.status === "pending" && <button type="button" disabled={pending} onClick={() => act({ status: "paid" })} className={btnPrimary}>{d.markPaid}</button>}
          {r.status === "pending" && <button type="button" disabled={pending} onClick={() => act({ status: "cancelled" })} className={btnGhost}>{d.markCancelled}</button>}
          <button type="button" disabled={pending} title={L.mailHint} onClick={() => start(async () => { const res = await resendMail(r.status === "paid" ? "reading_ready" : "reading_received", r.id); if (res.ok) { setMailed(new Date().toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" })); notice("email_sent", { to: r.email }); } else { setMsg(res.error); toast(res.error, "error"); } })} className={`${btnGhost} inline-flex items-center gap-2`}><Icon name="mail" className="h-4 w-4" />{L.mail}</button>
          {cardBtn}
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`${btnGhost} inline-flex items-center gap-2`}><Icon name="edit" className="h-4 w-4" />{L.note}</button>
          <button type="button" onClick={() => setDesk(true)} className={`${btnGhost} inline-flex items-center gap-2 border-[#B08D57]/60`}><Icon name="journal" className="h-4 w-4" />{L.write}{r.body ? " ✎" : ""}</button>
        </div>
      </div>
      {open && (
        <div className="mt-4 space-y-2 pl-0 md:pl-20">
          <label className="block text-[11px] tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{d.note}</label>
          <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} className={textareaClass} />
          <button type="button" disabled={pending} onClick={() => act({ astrologer_note: note })} className={btnPrimary}>{d.save}</button>
        </div>
      )}
      {desk && (
        <div className="fixed inset-0 z-[90] flex flex-col bg-[#F6F2EC] dark:bg-[#0f0d12]" role="dialog" aria-modal>
          <div className="flex flex-wrap items-center gap-2 border-b border-black/10 bg-white/80 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-black/40">
            <b className="mr-auto truncate">#{r.number} · {d.kinds[r.kind]} · {r.name || r.email}</b>
            {table && <button type="button" onClick={() => setBeside(!beside)} className={cn(btnGhost, "hidden lg:inline-flex")}>{beside ? L.hide : L.show}</button>}
            {cardBtn}
            <a href={`/${loc}/readings/view/${r.id}`} target="_blank" rel="noreferrer" className={btnGhost}>{L.view} ↗</a>
            <button type="button" className={btnGhost} onClick={() => setDesk(false)}>{L.close}</button>
          </div>
          {table && <div role="tablist" className="grid grid-cols-2 border-b border-black/10 lg:hidden dark:border-white/10">{(["sheet", "table"] as const).map((k) => <button key={k} type="button" role="tab" aria-selected={face === k} onClick={() => setFace(k)} className={cn("min-h-12 border-b-2 text-[16px]", face === k ? "border-[#B08D57] font-medium" : "border-transparent text-black/60 dark:text-white/60")}>{L[k]}</button>)}</div>}
          <div className={cn("min-h-0 flex-1", table && beside && "lg:grid lg:grid-cols-[minmax(340px,410px)_minmax(0,1fr)]")}>
          {table && r.who && <aside className={cn("h-full overflow-y-auto border-r border-black/10 px-4 py-5 dark:border-white/10", face === "table" ? "" : "max-lg:hidden", !beside && "lg:hidden")}><AstroTable who={r.who} lang={told} first={r.kind === "numerology" ? "number" : r.kind === "matrix" ? "matrix" : r.kind === "tarot" ? "cards" : "sky"} spreads={table.spreads} cards={table.cards} question={r.ask ?? ""} onPut={(md) => { put.current?.(md); toast(L.inside); }} /></aside>}
          <div className={cn("h-full overflow-y-auto", face === "table" && table && "max-lg:hidden")}>
            <div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
              <p className="text-sm text-black/60 dark:text-white/60">{L.writeT}</p>
              <ReportEditor value={body} onChange={setBody} lang={r.lang || loc} folder="readings" rows={26} put={put} narrow={!!table && beside} />
              {r.voice && <VoiceNote id={r.id} path={r.voice.path} secs={r.voice.secs} />}
              <div className="sticky bottom-3 flex justify-end"><button type="button" disabled={pending} onClick={() => act({ body })} className={`${btnPrimary} shadow-lg`}>{d.save}</button></div>
            </div>
          </div>
          </div>
        </div>
      )}
      {mailed && (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-600/10 px-4 py-2 text-sm font-medium text-emerald-800 md:ml-20 dark:text-emerald-300">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white"><Icon name="check" className="h-3.5 w-3.5" /></span>
          <Icon name="mail" className="h-4 w-4" /> {L.sent} {r.email} · {L.at} {mailed}
        </p>
      )}
      {msg && <p className="mt-2 text-sm text-red-700 md:pl-20 dark:text-red-300">{msg}</p>}
    </li>
  );
}
