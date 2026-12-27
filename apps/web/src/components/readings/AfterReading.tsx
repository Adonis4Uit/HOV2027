"use client";
/** After a reading (N96, G2 and G3): how it went, and one more question within the time set in Admin. */
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

export type After = { stars: number | null; words: string | null; show: boolean; said_at: string | null; q: string | null; q_at: string | null; a: string | null; a_at: string | null };
const box = "mt-3 w-full resize-none rounded-[18px] border border-current/25 bg-transparent px-5 py-4 text-[17px] leading-relaxed outline-none focus:border-gold", btn = "inline-flex min-h-13 items-center rounded-full bg-ink px-7 text-[16.5px] text-bg transition-colors hover:bg-plum disabled:opacity-50";

export function AfterReading({ id, first, say, ask, until }: { id: string; first: After | null; /** «How did it go?» is open. */ say: boolean; /** One more question can still be asked. */ ask: boolean; until?: string }) {
  const t = useTranslations("After"), loc = useLocale(), [a, setA] = useState(first), [stars, setStars] = useState(first?.stars ?? 0), [words, setWords] = useState(first?.words ?? ""), [show, setShow] = useState(first?.show ?? false), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [bad, setBad] = useState<"" | "say" | "ask" | "late">(""), [edit, setEdit] = useState(!first?.said_at);
  const go = async (k: "say" | "ask") => { setBusy(true); setBad(""); const { data, error } = await supabaseBrowser().rpc("reading_after_do" as never, { p_reading: id, p_do: k, p: k === "say" ? { stars, words: words.trim(), show } : { q: q.trim() } } as never); setBusy(false); if (error) return setBad(error.message.includes("late") ? "late" : k); setA(data as unknown as After); if (k === "say") setEdit(false); };
  if (!say && !ask && !a?.q) return null;
  return (
    <section className="mx-auto mt-16 max-w-4xl print:hidden"><div className={cn("grid gap-10 border-t border-hairline pt-10", say && (ask || a?.q) && "md:grid-cols-2 md:gap-14")}>
      {(ask || a?.q) && <div><h2 className="font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-tight text-balance">{t(a?.q ? "yourQ" : "askT")}</h2>
        {a?.q ? <><p className="mt-4 text-[17px] leading-relaxed whitespace-pre-line">{a.q}</p>{a.a ? <div className="mt-5 border-l-2 border-gold pl-5"><p className="text-[17.5px] leading-relaxed whitespace-pre-line">{a.a}</p></div> : <p className="mt-4 text-[16px] text-muted">{t("wait")}</p>}</>
          : <><p className="mt-3 text-[16.5px] leading-relaxed text-muted">{t("ask", { d: until ? new Date(until).toLocaleString(loc, { weekday: "long", hour: "2-digit", minute: "2-digit" }) : "" })}</p><textarea rows={4} maxLength={800} aria-label={t("askT")} value={q} onChange={(e) => setQ(e.target.value)} className={box} /><button type="button" disabled={busy || q.trim().length < 3} onClick={() => void go("ask")} className={cn(btn, "mt-4")}>{t("send")}</button></>}
        {(bad === "ask" || bad === "late") && <p role="alert" className="mt-3 text-[16px] text-red-700 dark:text-red-300">{t(bad === "late" ? "late" : "bad")}</p>}</div>}
      {say && <div><h2 className="font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-tight text-balance">{t(edit ? "how" : "thanks")}</h2>
        {edit ? <><p className="mt-3 text-[16.5px] leading-relaxed text-muted">{t("howT")}</p>
          <div role="radiogroup" aria-label={t("how")} className="mt-4 flex flex-wrap gap-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={stars === n} onClick={() => setStars(n)} className={cn("min-h-12 rounded-full border px-4 text-[16px] transition-colors", stars === n ? "border-gold bg-gold/15" : "border-current/25 hover:border-current/50")}>{t(`s.${n}` as "s.1")}</button>)}</div>
          <textarea rows={3} maxLength={1200} aria-label={t("words")} placeholder={t("words")} value={words} onChange={(e) => setWords(e.target.value)} className={cn(box, "mt-4")} />
          {!!words.trim() && <label className="mt-3 flex cursor-pointer items-start gap-3 text-[16px] leading-relaxed"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#8A6A33]" />{t("show")}</label>}
          <button type="button" disabled={busy || !stars} onClick={() => void go("say")} className={cn(btn, "mt-5")}>{t("send")}</button></>
          : <><p className="mt-3 text-[16.5px] leading-relaxed">{t(`s.${a?.stars ?? 5}` as "s.1")}{a?.words && `. ${a.words}`}</p><button type="button" onClick={() => setEdit(true)} className="mt-2 min-h-11 text-[16px] underline underline-offset-4">{t("change")}</button></>}
        {bad === "say" && <p role="alert" className="mt-3 text-[16px] text-red-700 dark:text-red-300">{t("bad")}</p>}</div>}
    </div></section>
  );
}
