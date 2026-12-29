"use client";
// Account › My words (H58): the sentence House of Venus would like to quote. Yes or no, with the signature she wants; she can change her mind whenever she likes.
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { GOLD_BTN } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Row = { id: string; quote: string; name: string | null; state: "asked" | "yes" | "no" | "hidden" };
export function MyWords() {
  const t = useTranslations("MyWords"), { user, profile } = useAuth(), uid = user?.id, [rows, setRows] = useState<Row[] | null>(null), [names, setNames] = useState<Record<string, string>>({}), [busy, setBusy] = useState(""), [bad, setBad] = useState(false), first = profile?.full_name?.split(" ")[0] ?? "";
  const load = useCallback(async () => { if (!uid) return; const { data } = await (supabaseBrowser().from("client_words" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>).select("id, quote, name, state").eq("user_id", uid).neq("state", "hidden").order("asked_at", { ascending: false }); setRows((data ?? []) as unknown as Row[]); }, [uid]);
  useEffect(() => { void load(); }, [load]);
  const say = async (r: Row, yes: boolean) => { setBusy(r.id); setBad(false); const { error } = await supabaseBrowser().rpc("word_answer" as never, { p_id: r.id, p_yes: yes, p_name: names[r.id] ?? r.name ?? first } as never); setBusy(""); if (error) setBad(true); else await load(); };
  return (
    <div className="max-w-3xl">
      <h2 className="font-display text-[clamp(2rem,5vw,3rem)] leading-tight">{t("title")}</h2><p className="mt-3 text-[17px] leading-relaxed opacity-85">{t("lead")}</p>
      {!rows ? <p role="status" className="mt-8 text-[16px] opacity-60">{t("wait")}</p> : !rows.length ? <p className="mt-8 text-[17px]">{t("none")}</p> : <ul className="mt-8">{rows.map((r) => (
        <li key={r.id} className="border-t border-hairline py-8"><blockquote className="font-display text-[clamp(1.6rem,4vw,2.3rem)] leading-[1.2] text-balance">«{r.quote}»</blockquote>
          {r.state !== "yes" && <><label className="mt-6 block max-w-sm text-[16px]">{t("name")}<input value={names[r.id] ?? r.name ?? first} maxLength={40} onChange={(e) => setNames({ ...names, [r.id]: e.target.value })} className="mt-2 h-14 w-full rounded-2xl border border-hairline bg-transparent px-5 text-[17px] outline-none focus:border-gold" /></label><p className="mt-2 text-[15px] opacity-70">{t("nameX")}</p></>}
          <p className="mt-4 text-[16px]">{t(`st.${r.state === "hidden" ? "no" : r.state}`)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">{r.state !== "yes" && <button type="button" disabled={busy === r.id} onClick={() => void say(r, true)} className={cn(GOLD_BTN)}>{t("yes")}</button>}{r.state !== "no" && <button type="button" disabled={busy === r.id} onClick={() => void say(r, false)} className="min-h-12 text-[16px] underline decoration-gold underline-offset-[6px]">{t(r.state === "yes" ? "stop" : "no")}</button>}</div></li>))}</ul>}
      {bad && <p role="alert" className="mt-4 text-[16px]">{t("bad")}</p>}
    </div>
  );
}
