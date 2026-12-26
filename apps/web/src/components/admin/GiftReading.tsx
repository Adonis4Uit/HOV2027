"use client";
/** E16: a reading written by the team and given as a gift, to one client or to a whole group. In up to three languages: each one gets the text of her own. Database function gift_reading. */
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { LANGS3, type L3p } from "@/lib/l3";
import { GROUP_TEXT, GROUPS, SIGN_GROUP, type Counts } from "@/lib/letters";
import { SIGN_KEYS } from "@/lib/site-media";
import { supabaseBrowser } from "@/lib/supabase/client";
import { L3Field } from "./L3Field";
import { ReportEditor } from "./ReportEditor";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type P = { id: string; full_name: string | null; email: string | null; locale: string | null };
const KINDS = ["tarot", "numerology", "matrix", "astral", "complete"] as const, TAB = { pl: "Polski", en: "English", it: "Italiano" } as const;
const T = {
  pl: { open: "Podaruj czytanie", title: "Czytanie w prezencie", lead: "Trafia prosto na konto, bez zamówienia i bez płatności. Osoba dostaje powiadomienie i e-mail.", one: "Jedna osoba", group: "Grupa", find: "Szukaj po imieniu albo e-mailu", none: "Nikogo nie znaleziono.", change: "Zmień osobę", groupH: "E-mail dostają tylko osoby, które poprosiły o Listy. Pozostałe zobaczą powiadomienie na koncie. Najwyżej 500 kont naraz.", kind: "Jakie czytanie", auto: "Pod Twoim tekstem pojawią się liczby i mapa z daty urodzenia, jeśli jest na koncie.", text: "Tekst czytania", langH: "Każda osoba dostaje tekst w swoim języku. Jeśli go brakuje, dostaje pierwszy, który jest.", note: "Kilka słów na początek (nieobowiązkowe)", send: "Podaruj", sending: "Wysyłam…", close: "Zamknij", sure: (w: string) => `Podarować to czytanie: ${w}? Tego nie można cofnąć.`, done: (n: number) => `Podarowane czytania: ${n}`, zero: "W tej grupie nikt nie ma konta.", short: "Napisz tekst: co najmniej 20 znaków.", bad: "Nie udało się. Spróbuj jeszcze raz.", noDb: "Prezenty zaczną działać po aktualizacji bazy danych.", acc: "kont" },
  en: { open: "Give a reading", title: "A reading as a gift", lead: "It goes straight to the account, with no order and no payment. The person gets a notice and an e-mail.", one: "One person", group: "A group", find: "Search by name or e-mail", none: "Nobody found.", change: "Change person", groupH: "The e-mail goes only to who asked for the Letters. The others see the notice in the account. At most 500 accounts at a time.", kind: "Which reading", auto: "Under your text the numbers and the chart of the date of birth appear, when it is in the account.", text: "Text of the reading", langH: "Everybody gets the text in their own language. When it is missing, the first one there is.", note: "A few words to begin with (not required)", send: "Give it", sending: "Sending…", close: "Close", sure: (w: string) => `Give this reading to: ${w}? It can't be undone.`, done: (n: number) => `Readings given: ${n}`, zero: "Nobody in this group has an account.", short: "Write the text: at least 20 characters.", bad: "It didn't work. Try again.", noDb: "Gifts will work after the update of the database.", acc: "accounts" },
  it: { open: "Regala una lettura", title: "Una lettura in regalo", lead: "Arriva direttamente nell'account, senza ordine e senza pagamento. La persona riceve un avviso e un'email.", one: "Una persona", group: "Un gruppo", find: "Cerca per nome o email", none: "Nessuno trovato.", change: "Cambia persona", groupH: "L'email arriva solo a chi ha chiesto le Lettere. Gli altri trovano l'avviso nell'account. Al massimo 500 account per volta.", kind: "Quale lettura", auto: "Sotto il tuo testo compaiono i numeri e il tema della data di nascita, se c'è nell'account.", text: "Testo della lettura", langH: "Ognuno riceve il testo nella sua lingua. Se manca, il primo che c'è.", note: "Due parole per cominciare (facoltative)", send: "Regala", sending: "Invio…", close: "Chiudi", sure: (w: string) => `Regalare questa lettura a: ${w}? Non si può annullare.`, done: (n: number) => `Letture regalate: ${n}`, zero: "In questo gruppo nessuno ha un account.", short: "Scrivi il testo: almeno 20 caratteri.", bad: "Non ha funzionato. Riprova.", noDb: "I regali funzioneranno dopo l'aggiornamento del database.", acc: "account" },
};

export function GiftReading({ kinds, signs }: { kinds: Record<string, string>; signs: Record<string, string> }) {
  const L = adminLang(useLocale()), t = T[L], toast = useToast(), router = useRouter(), [open, setOpen] = useState(false), [who, setWho] = useState<"one" | "group">("one"), [q, setQ] = useState(""), [found, setFound] = useState<P[] | null>(null), [p, setP] = useState<P | null>(null), [group, setGroup] = useState<string>("loyal"), [counts, setCounts] = useState<Counts | null>(null), [kind, setKind] = useState<(typeof KINDS)[number]>("tarot"), [body, setBody] = useState<L3p>({}), [tab, setTab] = useState<(typeof LANGS3)[number]>(L), [note, setNote] = useState<L3p>({}), [busy, setBusy] = useState(false);
  useEffect(() => {
    const s = q.trim().replace(/[%,()*\\]/g, " ").trim(); if (s.length < 2) { setFound(null); return; }
    let off = false; const id = window.setTimeout(() => void supabaseBrowser().from("profiles").select("id, full_name, email, locale").or(`full_name.ilike.%${s}%,email.ilike.%${s}%`).limit(8).then(({ data }) => { if (!off) setFound((data ?? []) as P[]); }), 250);
    return () => { off = true; window.clearTimeout(id); };
  }, [q]);
  useEffect(() => { if (open && who === "group" && !counts) void supabaseBrowser().rpc("group_counts" as never).then(({ data }) => setCounts((data as Counts | null) ?? {})); }, [open, who, counts]);
  const gname = (g: string) => (g.startsWith("sign:") ? SIGN_GROUP.name[L].replace("{s}", signs[g.slice(5)] ?? g.slice(5)) : GROUP_TEXT[g as keyof typeof GROUP_TEXT].name[L]), ready = LANGS3.some((x) => (body[x] ?? "").trim().length >= 20), name = who === "one" ? p?.full_name || p?.email || "" : gname(group);
  const send = async () => {
    if (!ready) { toast(t.short, "error"); return; }
    if (!confirm(t.sure(name))) return;
    setBusy(true); const { data, error } = await supabaseBrowser().rpc("gift_reading" as never, { p_user: who === "one" ? p!.id : null, p_group: who === "group" ? group : null, p_kind: kind, p_body: body, p_note: note } as never); setBusy(false);
    if (error) { toast(/function|schema cache/i.test(error.message) ? t.noDb : t.bad, "error"); return; }
    const n = Number(data); toast(n ? t.done(n) : t.zero, n ? "ok" : "error"); if (n) { setOpen(false); setBody({}); setNote({}); setP(null); setQ(""); router.refresh(); }
  };
  const chip = (on: boolean) => cn("min-h-11 rounded-full border px-5 text-[15px]", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15"), soft = "text-[15px] leading-relaxed text-black/65 dark:text-white/65", lab = "mb-2 block text-[15px] font-medium";
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={cn(btnPrimary, "mb-6 inline-flex min-h-11 items-center gap-2")}><Icon name="gift" className="h-4 w-4" />{t.open}</button>;
  return (
    <Card title={t.title} className="mb-8">
      <p className={cn(soft, "max-w-3xl")}>{t.lead}</p>
      <div className="mt-5 flex flex-wrap gap-2">{(["one", "group"] as const).map((k) => <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={chip(who === k)}>{t[k]}</button>)}</div>
      {who === "one" ? (p ? <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[17px]"><span>{p.full_name || p.email}{p.full_name && <span className={soft}> · {p.email}</span>}{p.locale && <span className={soft}> · {p.locale.toUpperCase()}</span>}</span><button type="button" onClick={() => setP(null)} className="min-h-11 text-[15px] underline underline-offset-4">{t.change}</button></p> : (
        <div className="mt-4 max-w-xl"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t.find} placeholder={t.find} data-no-phrases className={cn(inputClass, "min-h-12")} />{found && (found.length ? <ul className="mt-2 divide-y divide-black/8 rounded-xl border border-black/10 dark:divide-white/10 dark:border-white/12">{found.map((x) => <li key={x.id}><button type="button" onClick={() => { setP(x); if (x.locale && (LANGS3 as readonly string[]).includes(x.locale)) setTab(x.locale as (typeof LANGS3)[number]); }} className="block min-h-13 w-full px-4 py-2.5 text-left hover:bg-black/4 dark:hover:bg-white/6"><span className="block text-[16px]">{x.full_name || x.email}</span>{x.full_name && <span className={cn(soft, "block text-[14px]")}>{x.email}</span>}</button></li>)}</ul> : <p className={cn(soft, "mt-2")}>{t.none}</p>)}</div>
      )) : (
        <div className="mt-4 max-w-xl"><select value={group} onChange={(e) => setGroup(e.target.value)} aria-label={t.group} className={cn(inputClass, "min-h-12")}>{[...GROUPS.filter((g) => g !== "letter"), ...SIGN_KEYS.map((s) => `sign:${s}`)].map((g) => <option key={g} value={g}>{gname(g)}{counts?.[g] ? ` · ${counts[g]![0]}` : ""}</option>)}</select><p className={cn(soft, "mt-2")}>{t.groupH}</p></div>
      )}
      <div className="mt-6"><span className={lab}>{t.kind}</span><div className="flex flex-wrap gap-2">{KINDS.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>{kinds[k] ?? k}</button>)}</div>{kind !== "tarot" && <p className={cn(soft, "mt-2")}>{t.auto}</p>}</div>
      <div className="mt-6"><L3Field label={t.note} value={note} onChange={setNote} about="a few words at the top of a reading given as a gift" rows={2} max={1500} /></div>
      <div className="mt-6"><span className={lab}>{t.text}</span><p className={cn(soft, "mb-3 max-w-3xl")}>{t.langH}</p><div role="tablist" className="mb-3 flex gap-2">{LANGS3.map((x) => <button key={x} type="button" role="tab" aria-selected={tab === x} onClick={() => setTab(x)} className={chip(tab === x)}>{TAB[x]}{(body[x] ?? "").trim().length >= 20 ? " ✓" : ""}</button>)}</div>
        <ReportEditor key={tab} value={body[tab] ?? ""} onChange={(v) => setBody((o) => ({ ...o, [tab]: v }))} lang={tab} folder="readings" rows={14} /></div>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" disabled={busy || !ready || (who === "one" && !p)} onClick={() => void send()} className={cn(btnPrimary, "min-h-11")}>{busy ? t.sending : t.send}</button><button type="button" onClick={() => setOpen(false)} className={cn(btnGhost, "min-h-11")}>{t.close}</button></div>
    </Card>
  );
}
