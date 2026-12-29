"use client";
// H51 (switch «askEditors»): a question of style for the editors. One a week becomes an article; the others get an answer here when there is one.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { appSignIn } from "@/components/hovapp/Gate";
import { GOLD_BTN } from "@/components/mine/kit";
import { Speak } from "@/components/ui/Speak";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Answered } from "@/lib/editor-question";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

type Mine = { id: string; body: string; status: "new" | "chosen" | "answered" | "hidden"; created_at: string };
const table = () => supabaseBrowser().from("editor_questions" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>, MAX = 600;
export function AskEditors({ list, app }: { list: Answered[]; app?: boolean }) {
  const t = useTranslations("AskEditors"), locale = useLocale(), fmt = useFormatter(), { user, profile, loading } = useAuth(), uid = user?.id, id = useId(), [v, setV] = useState(""), [name, setName] = useState<string | null>(null), [mine, setMine] = useState<Mine[] | null>(null), [state, setState] = useState<"" | "busy" | "sent" | "bad" | "many">(""), line = app ? "border-white/15" : "border-hairline", shown = name ?? profile?.full_name?.split(" ")[0] ?? "";
  const load = useCallback(async () => { if (!uid) return; const { data } = await table().select("id, body, status, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(10); setMine((data ?? []) as unknown as Mine[]); }, [uid]);
  useEffect(() => { void load(); }, [load]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); const body = v.trim(); if (body.length < 10 || !uid) return;
    if ((mine ?? []).filter((m) => Date.now() - Date.parse(m.created_at) < 7 * 864e5).length >= 3) return setState("many");
    setState("busy"); const { error } = await table().insert({ user_id: uid, name: shown.trim().slice(0, 40) || null, body: body.slice(0, MAX), locale } as never);
    if (error) return setState("bad");
    setV(""); setState("sent"); track("journal.ask"); void load();
  };
  const drop = async (x: string) => { await table().delete().eq("id", x); void load(); };
  const field = cn("mt-2 block w-full rounded-2xl border bg-transparent px-5 text-[17px] outline-none focus:border-gold", line);
  return (
    <div className="space-y-16 md:space-y-24">
      <section className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16">
        {loading ? <p role="status" className="min-h-40 text-[16.5px] opacity-65">{t("wait")}</p> : !uid ? <div><p className="max-w-xl text-[18px] leading-relaxed">{t("sign")}</p><Link href={app ? appSignIn("/hovapp/ask", "login") : "/login?next=%2Fjournal%2Fask"} className={cn(GOLD_BTN, "mt-6")}>{t("signIn")}</Link></div> : (
          <form onSubmit={(e) => void send(e)}>
            <label htmlFor={`${id}q`} className="font-display text-[1.6rem] leading-tight">{t("yours")}</label>
            <textarea id={`${id}q`} rows={6} minLength={10} maxLength={MAX} required value={v} onChange={(e) => { setV(e.target.value); setState(""); }} placeholder={t("ph")} className={cn(field, "resize-y py-4 leading-relaxed")} />
            <Speak value={v} max={MAX} onText={(x) => { setV(x); setState(""); }} />
            <label htmlFor={`${id}n`} className="mt-6 block text-[16px]">{t("name")}</label>
            <input id={`${id}n`} value={shown} maxLength={40} onChange={(e) => setName(e.target.value)} className={cn(field, "h-14 max-w-sm")} />
            <p className="mt-2 text-[15px] opacity-70">{t("nameX")}</p>
            <button type="submit" disabled={state === "busy" || v.trim().length < 10} className={cn(GOLD_BTN, "mt-7")}>{t(state === "busy" ? "busy" : "send")}</button>
            {state === "sent" && <p role="status" className="mt-4 text-[17px]">{t("sent")}</p>}
            {(state === "bad" || state === "many") && <p role="alert" className="mt-4 text-[17px]">{t(state)}</p>}
          </form>
        )}
        <aside><h2 className="font-display text-[1.6rem] leading-tight">{t("how")}</h2><ol className="mt-4 list-decimal space-y-3 pl-5 text-[17px] leading-relaxed marker:text-gold">{(["1", "2", "3"] as const).map((k) => <li key={k}>{t(`step.${k}`)}</li>)}</ol>
          {!!mine?.length && <><h2 className="mt-10 font-display text-[1.6rem] leading-tight">{t("mine")}</h2><ul className={cn("mt-3 border-b", line)}>{mine.map((m) => <li key={m.id} className={cn("border-t py-4", line)}><p className="text-[16.5px] leading-relaxed">{m.body}</p><p className="mt-1.5 flex flex-wrap items-center gap-x-4 text-[15px] opacity-75">{t(`st.${m.status === "hidden" ? "new" : m.status}`)}{m.status === "new" && <button type="button" onClick={() => void drop(m.id)} className="min-h-11 underline underline-offset-[5px]">{t("drop")}</button>}</p></li>)}</ul></>}
        </aside>
      </section>
      {list.length > 0 && (
        <section>
          <h2 className="font-display text-[clamp(1.9rem,5vw,3rem)] leading-tight">{t("answers")}</h2>
          <ul className="mt-8 space-y-12">{list.map((x) => (
            <li key={x.id} id={x.id} className={cn("scroll-mt-28 border-t pt-8 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14", line)}>
              <div><p className="font-display text-[clamp(1.6rem,3.6vw,2.3rem)] leading-[1.1] text-balance">{x.q}</p><p className="mt-3 text-[15.5px] opacity-70">{x.name ? `${x.name}, ` : ""}{fmt.dateTime(new Date(x.at), { day: "numeric", month: "long", year: "numeric" })}</p></div>
              <div className="mt-5 lg:mt-1">{x.a && <p className="text-[17.5px] leading-[1.75] whitespace-pre-line">{x.a}</p>}{x.href && <Link href={x.href} className="mt-3 inline-flex min-h-11 items-center text-[17px] underline decoration-gold underline-offset-[6px]">{t("read", { title: x.title })}</Link>}</div>
            </li>))}</ul>
        </section>
      )}
    </div>
  );
}
