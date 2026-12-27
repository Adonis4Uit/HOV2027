"use client";
// Admin › Help centre › Unclear passages (G49): what people pointed at with «I don't understand this», the same passage counted once, the most marked first.
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Feedback } from "./QuestionsManager";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  open: l("Do poprawienia", "To rewrite", "Da riscrivere"), solved: l("Poprawione", "Rewritten", "Riscritti"), none: l("Nikt nie wskazał jeszcze niejasnego fragmentu.", "Nobody has pointed at an unclear passage yet.", "Nessuno ha ancora indicato un passaggio poco chiaro."), noneS: l("Nie ma jeszcze poprawionych fragmentów.", "No rewritten passages yet.", "Ancora nessun passaggio riscritto."),
  see: l("Zobacz na stronie", "See it on the page", "Vedi nella pagina"), done: l("Poprawione", "Rewritten", "Riscritto"), again: l("Wróć do listy", "Back to the list", "Rimetti in lista"), find: l("Szukaj w fragmentach i stronach", "Search passages and pages", "Cerca nei passaggi e nelle pagine"), saved: l("Zapisane", "Saved", "Salvato"),
  lead: l("Fragmenty wskazane przez odwiedzających. Po uproszczeniu tekstu oznacz je jako poprawione.", "Passages pointed out by visitors. Once the text is simpler, mark them as rewritten.", "Passaggi indicati dai visitatori. Quando il testo è più semplice, segnali come riscritti."),
};
const times = (n: number, L: "pl" | "en" | "it") => (L === "it" ? (n === 1 ? "1 persona" : `${n} segnalazioni`) : L === "en" ? (n === 1 ? "1 person" : `${n} reports`) : n === 1 ? "1 zgłoszenie" : `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "zgłoszenia" : "zgłoszeń"}`);

export function UnclearList({ rows }: { rows: Feedback[] }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], toast = useToast(), router = useRouter(), [tab, setTab] = useState<"open" | "solved">("open"), [busy, setBusy] = useState(""), [q, setQ] = useState("");
  const all = useMemo(() => { const m = new Map<string, { key: string; page: string; locale: string; text: string; ids: string[]; why: string[]; at: string; solved: boolean }>(); for (const r of rows) { if (!r.passage) continue; const solved = r.status === "solved", key = `${solved}|${r.locale}|${r.page}|${r.passage.toLowerCase()}`, x = m.get(key) ?? { key, page: r.page, locale: r.locale, text: r.passage, ids: [], why: [], at: r.created_at, solved }; x.ids.push(r.id); if (r.question) x.why.push(r.question); if (r.created_at > x.at) x.at = r.created_at; m.set(key, x); } return [...m.values()].sort((a, b) => b.ids.length - a.ids.length || b.at.localeCompare(a.at)); }, [rows]);
  const find = q.trim() ? finder(q) : null, list = all.filter((x) => x.solved === (tab === "solved") && (!find || find(`${x.text} ${x.page} ${x.why.join(" ")}`)));
  const go = async (x: (typeof all)[number], solved: boolean) => { setBusy(x.key); let bad: string | null = null; for (const id of x.ids) { const { error } = await supabaseBrowser().rpc("answer_feedback" as never, { p_id: id, p_reply: "", p_solved: solved } as never); if (error) { bad = error.message; break; } } setBusy(""); toast(bad ?? t("saved"), bad ? "error" : "ok"); if (!bad) router.refresh(); };
  return (
    <Card>
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t("lead")}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">{(["open", "solved"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={cn("min-h-11 rounded-full px-5 text-[15px]", tab === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10")}>{t(k)} ({all.filter((x) => x.solved === (k === "solved")).length})</button>)}{all.length > 5 && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("find")} aria-label={t("find")} className={cn(inputClass, "min-w-0 flex-1 sm:max-w-sm")} />}</div>
      {!list.length && <p className="mt-6 text-[15px]">{t(tab === "open" ? "none" : "noneS")}</p>}
      <ul className="mt-4 divide-y divide-black/10 dark:divide-white/10">{list.map((x) => (
        <li key={x.key} className="py-6">
          <p className="text-[15px] text-black/60 dark:text-white/60"><b className="font-medium text-black dark:text-white">{times(x.ids.length, L)}</b> · {x.locale.toUpperCase()} · {x.page} · {new Date(x.at).toLocaleDateString(L)}</p>
          <blockquote className="mt-3 max-w-3xl border-l-2 border-[#B08D57] pl-4 text-[17px] leading-relaxed whitespace-pre-line">{x.text}</blockquote>
          {x.why.length > 0 && <ul className="mt-3 max-w-3xl space-y-1.5 text-[15.5px] leading-relaxed">{x.why.slice(0, 6).map((w, i) => <li key={i}>«{w}»</li>)}</ul>}
          <div className="mt-4 flex flex-wrap gap-2.5"><button type="button" disabled={busy === x.key} onClick={() => void go(x, !x.solved)} className={x.solved ? btnGhost : btnPrimary}>{t(x.solved ? "again" : "done")}</button><a href={`/${x.locale}${x.page}#:~:text=${encodeURIComponent(x.text.split(" ").slice(0, 6).join(" ")).replace(/-/g, "%2D")}`} target="_blank" rel="noopener" className={btnGhost}>{t("see")}</a></div>
        </li>))}</ul>
    </Card>
  );
}
