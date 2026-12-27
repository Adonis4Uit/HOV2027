"use client";
// G21 (switch «sentinel»), Admin › Control › Sentinel: what the hourly check of the database has noticed (table sentinel_log) and what it watches, with its thresholds (setting «sentinel»).
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "../Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "../ui";

type L3 = { pl: string; en: string; it: string }; type Row = { id: number; kind: string; title: L3; body: L3; href: string | null; at: string; seen_at: string | null };
const KINDS = ["visits", "drop", "errors", "mail", "joins", "reports", "refunds"] as const; type Kind = (typeof KINDS)[number]; type Num = "errors" | "mail" | "joins";
export type SentinelCfg = { kinds?: Partial<Record<Kind, boolean>>; errors?: number; mail?: number; joins?: number };
const DEF: Record<Num, number> = { errors: 20, mail: 3, joins: 10 };
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  quiet: l("Wszystko w porządku. Czujka sprawdza stronę co godzinę.", "All is well. The sentinel checks the site every hour.", "Tutto a posto. La sentinella controlla il sito ogni ora."), off: l("Czujka jest wyłączona w Opcjach.", "The sentinel is switched off in Options.", "La sentinella è spenta nelle Opzioni."), news: l("Do obejrzenia", "To look at", "Da guardare"), old: l("Wcześniejsze", "Earlier", "In passato"), seen: l("Widziałem", "Seen", "Visto"), go: l("Sprawdź", "Check", "Controlla"), all: l("Oznacz wszystko jako widziane", "Mark all as seen", "Segna tutto come visto"),
  what: l("Czego pilnuje", "What it watches", "Che cosa sorveglia"), whatX: l("Powiadomienie dostają administratorzy, na stronie i na Telegramie. To samo ostrzeżenie najwyżej raz na 12 godzin.", "The administrators get a notification, on the site and on Telegram. The same warning at most once every 12 hours.", "L'avviso arriva agli amministratori, sul sito e su Telegram. Lo stesso avviso al massimo una volta ogni 12 ore."), from: l("od", "from", "da"), save: l("Zapisz", "Save", "Salva"), back: l("Przywróć domyślne", "Back to defaults", "Torna ai predefiniti"), saved: l("Zapisano", "Saved", "Salvato"),
  visits: l("Nikt nie wszedł na stronę do 14:00", "Nobody visited the site by 2 pm", "Nessuno è entrato nel sito entro le 14"), drop: l("Wizyty spadły poniżej jednej trzeciej zwykłych", "Visits fell below a third of the usual", "Le visite sono scese sotto un terzo del solito"), errors: l("Błędy na stronie w ciągu godziny", "Errors on the site in one hour", "Errori nel sito in un'ora"), mail: l("Niewysłane e-maile w ciągu trzech godzin", "E-mails not sent in three hours", "E-mail non partite in tre ore"), joins: l("Nowe konta w ciągu godziny", "New accounts in one hour", "Nuovi iscritti in un'ora"), reports: l("Raporty, które się zatrzymały", "Reports that stopped", "Report che si sono fermati"), refunds: l("Pieniądze do oddania klientkom", "Money to give back to clients", "Soldi da restituire alle clienti"),
};
export function SentinelPanel({ on, first }: { on: boolean; first: SentinelCfg }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], toast = useToast(), [rows, setRows] = useState<Row[] | null>(null), [c, setC] = useState<SentinelCfg>(first);
  useEffect(() => { let ok = true; void supabaseBrowser().from("sentinel_log" as never).select("id, kind, title, body, href, at, seen_at").order("at", { ascending: false }).limit(60).then(({ data }) => { if (ok) setRows((data ?? []) as unknown as Row[]); }); return () => { ok = false; }; }, []);
  const mark = async (ids: number[]) => { const { data } = await supabaseBrowser().auth.getUser(), at = new Date().toISOString(), { error } = await supabaseBrowser().from("sentinel_log" as never).update({ seen_at: at, seen_by: data.user?.id ?? null } as never).in("id", ids); if (error) return toast(error.message, "error"); setRows((r) => r?.map((x) => (ids.includes(x.id) ? { ...x, seen_at: at } : x)) ?? r); };
  const save = async (v: SentinelCfg) => { const r = await setSetting("sentinel", v); if (r.ok) { setC(v); toast(t("saved")); } else toast((r as { error?: string }).error ?? "Error", "error"); };
  const fresh = (rows ?? []).filter((r) => !r.seen_at), old = (rows ?? []).filter((r) => r.seen_at), when = (d: string) => new Date(d).toLocaleString(L, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const line = (r: Row) => <li key={r.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-black/10 py-4 first:border-t-0 dark:border-white/10"><div className="min-w-0 flex-1 basis-72"><p className={cn("text-[17px] leading-snug", !r.seen_at && "font-medium")}>{r.title[L] ?? r.title.en}</p><p className="mt-0.5 text-[15px] leading-relaxed text-black/65 dark:text-white/65">{r.body[L] ?? r.body.en ?? ""} {when(r.at)}</p></div><div className="flex gap-2">{r.href && <Link href={r.href} className={btnGhost}>{t("go")}</Link>}{!r.seen_at && <button type="button" onClick={() => void mark([r.id])} className={btnGhost}>{t("seen")}</button>}</div></li>;
  return (
    <div className="space-y-6">
      {!on && <Card><p className="text-[16px]">{t("off")}</p></Card>}
      {rows && (fresh.length ? <Card title={t("news")}><ul>{fresh.map(line)}</ul>{fresh.length > 1 && <button type="button" onClick={() => void mark(fresh.map((r) => r.id))} className={btnGhost}>{t("all")}</button>}</Card> : on && <Card><p className="text-[17px]">{t("quiet")}</p></Card>)}
      <Card title={t("what")}><p className="max-w-3xl text-[15.5px] leading-relaxed text-black/70 dark:text-white/70">{t("whatX")}</p><ul className="mt-3">{KINDS.map((k) => <li key={k} className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-t border-black/10 py-2.5 dark:border-white/10"><label className="flex min-w-0 flex-1 basis-72 cursor-pointer items-center gap-3.5 text-[16px] leading-snug"><input type="checkbox" checked={c.kinds?.[k] !== false} onChange={(e) => setC({ ...c, kinds: { ...c.kinds, [k]: e.target.checked } })} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{t(k)}</label>{k in DEF && <label className="flex items-center gap-2 text-[15px]">{t("from")}<NumInput type="number" min={1} max={1000} value={c[k as Num] ?? DEF[k as Num]} onChange={(e) => setC({ ...c, [k]: Math.max(1, Number(e.target.value) || 1) })} className={cn(inputClass, "w-24")} /></label>}</li>)}</ul>
        <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => void save(c)} className={btnPrimary}>{t("save")}</button><button type="button" onClick={() => void save({})} className={btnGhost}>{t("back")}</button></div></Card>
      {old.length > 0 && <Card title={t("old")}><ul>{old.map(line)}</ul></Card>}
    </div>
  );
}
