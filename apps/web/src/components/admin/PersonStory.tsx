"use client";
// G16 (switch «personStory»): before deciding, the whole story of a person in the Salon, in order: reports about her, what she reported, what was hidden, what the team did, her requests and messages (RPC person_story, moderators only).
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { btnGhost } from "./ui";

type Row = { at: string; k: "report" | "reported" | "hidden" | "team" | "request" | "message"; s?: string | null; on?: string | null; t?: string | null; x?: string | null; by?: string | null };
type Story = { id: string; name: string; since: string; blocked: boolean; why?: string | null; banned: boolean; threads: number; posts: number; reviews: number; line: Row[] };
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  open: l("Cała historia", "The whole story", "Tutta la storia"), close: l("Zwiń", "Close", "Chiudi"), wait: l("Szukam…", "Looking…", "Cerco…"), bad: l("Nie udało się wczytać historii.", "The story could not be loaded.", "Non è stato possibile caricare la storia."), gone: l("Treść została usunięta, nie wiadomo już, kto ją napisał.", "The content was deleted: its author is no longer known.", "Il contenuto è stato eliminato: non si sa più chi l'ha scritto."),
  since: l("Z nami od", "With us since", "Con noi dal"), threads: l("wątki", "threads", "discussioni"), posts: l("odpowiedzi", "replies", "risposte"), reviews: l("opinie", "reviews", "recensioni"), blocked: l("Konto zablokowane", "Account blocked", "Account bloccato"), banned: l("Zablokowana w Salonie", "Banned from the Salon", "Bloccata nel Salotto"), clean: l("Żadnych zgłoszeń ani uwag.", "No reports and no notes.", "Nessuna segnalazione e nessuna nota."),
  report: l("Zgłoszenie na jej temat", "Reported by someone", "È stata segnalata"), reported: l("Zgłosiła kogoś", "She reported someone", "Ha segnalato qualcuno"), hidden: l("Ukryta treść", "Hidden content", "Contenuto nascosto"), team: l("Decyzja zespołu", "Decision of the team", "Decisione del team"), request: l("Prośba", "Request", "Richiesta"), message: l("Wiadomość", "Message", "Messaggio"), "t-blocked": l("konto zablokowane", "account blocked", "account bloccato"), "t-unblocked": l("konto odblokowane", "account unblocked", "account sbloccato"),
  "s-open": l("otwarte", "open", "aperta"), "s-done": l("uznane", "accepted", "accolta"), "s-dismissed": l("odrzucone", "dismissed", "ignorata"),
};
const DOT: Record<Row["k"], string> = { report: "bg-red-600", reported: "bg-amber-500", hidden: "bg-red-400", team: "bg-[#6E2340]", request: "bg-sky-500", message: "bg-black/30 dark:bg-white/40" };
const WHO: Record<string, [string, string]> = { thread: ["forum_threads", "author_id"], post: ["forum_posts", "author_id"], wall: ["wall_posts", "author_id"], review: ["reviews", "author_id"], message: ["direct_messages", "sender_id"], answer: ["week_answers", "author_id"] };

export function PersonStory({ user, target }: { user?: string; /** A report: whose content it is about is looked up. */ target?: { type: string; id: string } }) {
  const L = adminLang(useLocale()), t = (k: string) => X[k as keyof typeof X]?.[L] ?? k, [open, setOpen] = useState(false), [s, setS] = useState<Story | null | "bad" | "gone">(null);
  useEffect(() => {
    if (!open || s) return; let on = true;
    void (async () => { const db = supabaseBrowser(); let id = user ?? (target?.type === "profile" ? target.id : ""); if (!id && target && WHO[target.type]) { const [tab, col] = WHO[target.type]!, { data } = await db.from(tab as never).select(col).eq("id", target.id).maybeSingle(); id = String((data as Record<string, unknown> | null)?.[col] ?? ""); } if (!id) return on && setS("gone"); const { data, error } = await db.rpc("person_story" as never, { p_user: id } as never); if (on) setS(error ? "bad" : ((data as unknown as Story | null) ?? "gone")); })();
    return () => { on = false; };
  }, [open, s, user, target]);
  const date = (d: string) => new Date(d).toLocaleDateString(L, { day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={btnGhost}>{t(open ? "close" : "open")}</button>
      {open && <div className="basis-full rounded-2xl bg-black/[0.03] p-5 text-[15.5px] leading-relaxed dark:bg-white/[0.05]">
        {!s ? <p role="status">{t("wait")}</p> : s === "bad" || s === "gone" ? <p>{t(s)}</p> : <>
          <p className="font-display text-2xl leading-tight">{s.name}</p>
          <p className="mt-1">{t("since")} {date(s.since)}. {s.threads} {t("threads")}, {s.posts} {t("posts")}, {s.reviews} {t("reviews")}.</p>
          {(s.blocked || s.banned) && <p className="mt-1 text-red-700 dark:text-red-300">{[s.blocked && `${t("blocked")}${s.why ? `: ${s.why}` : ""}`, s.banned && t("banned")].filter(Boolean).join(". ")}</p>}
          {!s.line.length ? <p className="mt-3">{t("clean")}</p> : <ol className="mt-4 space-y-4 border-l border-black/15 pl-5 dark:border-white/20">{s.line.map((r, i) => <li key={i} className="relative"><i aria-hidden="true" className={cn("absolute top-2 -left-[25.5px] h-2.5 w-2.5 rounded-full", DOT[r.k])} /><p><b className="font-medium">{t(r.k)}</b>{r.s && ` · ${X[`s-${r.s}` as keyof typeof X]?.[L] ?? r.s}`} <span className="text-black/55 dark:text-white/55">· {date(r.at)}{r.by && ` · ${r.by}`}</span></p>{r.t && <p className="[overflow-wrap:anywhere]">{r.k === "team" ? t(`t-${r.t}`) : r.t}</p>}{r.x && <p className="border-l-2 border-black/15 pl-3 text-black/65 [overflow-wrap:anywhere] dark:border-white/20 dark:text-white/65">{r.x}</p>}</li>)}</ol>}
        </>}
      </div>}
    </>
  );
}
