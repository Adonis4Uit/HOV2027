"use client";
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { Notice } from "@/lib/admin-inbox";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, inputClass } from "./ui";

const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  unseen: l("Do zobaczenia", "To see", "Da vedere"), seen: l("Już widziane", "Already seen", "Già visti"), all: l("Wszystkie", "All", "Tutti"), search: l("Szukaj w powiadomieniach…", "Search the notices…", "Cerca negli avvisi…"),
  mark: l("Widziane", "Seen", "Visto"), un: l("Przywróć", "Put back", "Rimetti da vedere"), markAll: l("Oznacz wszystkie z listy jako widziane", "Mark everything in the list as seen", "Segna tutta la lista come vista"), none: l("Wszystko widziane. Spokojnego dnia!", "Everything has been seen. Have a quiet day!", "Hai visto tutto. Buona giornata!"), nothing: l("Nic nie pasuje.", "Nothing matches.", "Nessun avviso trovato."), open: l("Otwórz", "Open", "Apri"), act: l("Czeka na Ciebie", "Waits for you", "Aspetta te"), err: l("Nie udało się zapisać", "It could not be saved", "Salvataggio non riuscito"), kind: l("Rodzaj", "Kind", "Tipo"), urgent: l("Tylko te, które czekają na działanie", "Only those that wait for an action", "Solo quelli che aspettano un'azione"),
};
const K: Record<string, ReturnType<typeof l>> = { order: l("Zamówienie", "Order", "Ordine"), reading: l("Odczyt", "Reading", "Lettura"), app_order: l("Zamówienie HOV APP", "HOV APP order", "Ordine HOV APP"), request: l("Prośba", "Request", "Richiesta"), review: l("Opinia", "Review", "Recensione"), report: l("Zgłoszenie", "Report", "Segnalazione"), member: l("Nowa osoba", "New member", "Nuovo membro"), subscriber: l("Newsletter", "Newsletter", "Newsletter"), piece_question: l("Pytanie o rzecz", "Question about a piece", "Domanda su un capo"), reader_letter: l("List od klientki", "Letter from a client", "Lettera di una cliente"), contact: l("Zostawiona wiadomość", "Message left", "Messaggio lasciato"), site_check: l("Kontrola poranna", "Morning check", "Controllo del mattino"), question: l("Pytanie ze strony", "Question from a page", "Domanda da una pagina"), gen: l("Raport z problemem", "Report with a problem", "Report con un problema"), error: l("Błąd na stronie", "Error on the site", "Errore sul sito"), withdrawal: l("Odstąpienie od umowy", "Withdrawal", "Recesso"), reminder: l("Przypomnienie", "Reminder", "Promemoria"), privacy: l("Dane osobowe", "Personal data", "Dati personali"), plan: l("Plan: coś się nie udało", "Plan: something did not work", "Programma: qualcosa non è riuscito") };

/** One list for the whole team; each person has their own «seen» marks. */
export function InboxCentre({ list, seen: s0 }: { list: Notice[]; seen: string[] }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], toast = useToast();
  const [seen, setSeen] = useState(() => new Set(s0)), [tab, setTab] = useState<"unseen" | "seen" | "all">("unseen"), [kind, setKind] = useState(""), [q, setQ] = useState(""), [act, setAct] = useState(false), [max, setMax] = useState(40);
  const kinds = useMemo(() => [...new Set(list.map((n) => n.kind))], [list]), left = list.filter((n) => !seen.has(n.id)).length;
  const shown = list.filter((n) => (tab === "all" || seen.has(n.id) === (tab === "seen")) && (!kind || n.kind === kind) && (!act || n.urgent) && (!q || `${n.title} ${n.note ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  const mark = async (ids: string[], on: boolean) => {
    const old = seen, next = new Set(seen); for (const i of ids) if (on) next.add(i); else next.delete(i); setSeen(next);
    const db = supabaseBrowser(), tb = () => db.from("admin_seen" as never);
    const { error } = on ? await tb().upsert(ids.map((item) => ({ item })) as never, { onConflict: "user_id,item", ignoreDuplicates: true }) : await tb().delete().in("item", ids);
    if (error) { setSeen(old); toast(t("err"), "error"); return; }
    if (on && list.every((n) => next.has(n.id))) { const { data: u } = await db.auth.getUser(); if (u.user) await db.from("admin_event_reads").upsert({ user_id: u.user.id, seen_at: new Date().toISOString() }); }
  };
  const pill = (on: boolean) => cn("min-h-11 rounded-full px-5 text-sm", on ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">{(["unseen", "seen", "all"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); setMax(40); }} className={pill(tab === k)}>{t(k)}{k === "unseen" && left ? ` (${left})` : ""}</button>)}</div>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className={cn(inputClass, "h-11 text-base")} /><select aria-label={t("kind")} value={kind} onChange={(e) => setKind(e.target.value)} className={cn(inputClass, "h-11")}><option value="">{t("kind")}: {t("all").toLowerCase()}</option>{kinds.map((k) => <option key={k} value={k}>{K[k]?.[L] ?? k} ({list.filter((n) => n.kind === k).length})</option>)}</select></div>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={act} onChange={(e) => setAct(e.target.checked)} className="h-5 w-5 accent-[#B08D57]" />{t("urgent")}</label>
      {!shown.length ? <p className="py-8 font-display text-2xl">{tab === "unseen" && !q && !kind && !act ? t("none") : t("nothing")}</p> : <>
        <ul className="divide-y divide-black/10 rounded-xl border border-black/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">{shown.slice(0, max).map((n) => { const on = seen.has(n.id); return (
          <li key={n.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 p-4", on && "opacity-60")}>
            <div className="min-w-0 flex-1 basis-64"><p className="text-sm text-black/55 dark:text-white/55">{K[n.kind]?.[L] ?? n.kind} · {new Date(n.at).toLocaleString(L, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{n.urgent && !on && <span className="ml-2 rounded-full bg-[#6E2340] px-2.5 py-0.5 text-xs text-white">{t("act")}</span>}</p><p className="mt-0.5 text-[15px] leading-snug break-words">{n.title}</p>{n.note && <p className="mt-0.5 text-sm break-words text-black/55 dark:text-white/55">{n.note}</p>}</div>
            <div className="flex gap-2"><Link href={n.href} onClick={() => { if (!on) void mark([n.id], true); }} className={btnGhost}>{t("open")}</Link><button type="button" onClick={() => void mark([n.id], !on)} className={btnGhost}>{on ? t("un") : t("mark")}</button></div>
          </li>); })}</ul>
        <div className="flex flex-wrap gap-2">{shown.length > max && <button type="button" onClick={() => setMax(max + 40)} className={btnGhost}>+ {shown.length - max}</button>}{shown.some((n) => !seen.has(n.id)) && <button type="button" onClick={() => void mark(shown.filter((n) => !seen.has(n.id)).map((n) => n.id), true)} className={btnGhost}>{t("markAll")}</button>}</div>
      </>}
    </div>
  );
}
