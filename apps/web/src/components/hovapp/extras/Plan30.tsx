"use client";
// HOV APP › Thirty days of Venus (22/12): one small style gesture a day with what is already in the wardrobe. A new day opens the day
// after the last one is done (or at once, if one wants). Progress: in the account (`course_progress`, course «plan30», one entry per
// day as "7:2026-12-22"), or on this phone for guests; what was done before signing in is joined to the account.
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PALETTES } from "@/lib/style";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { appSignIn } from "../Gate";
import { useMyChart } from "../useMyChart";

const KEY = "hov.plan30", TOTAL = 30;
/** Days on which the traits of the visitor's own Venus are shown under the task. */
const EXTRA: Record<number, "palette" | "fabrics" | "signature"> = { 8: "palette", 9: "palette", 10: "palette", 11: "fabrics", 12: "fabrics", 14: "palette", 26: "palette", 28: "signature" };
const LINKS: Record<number, string> = { 23: "/hovapp/rituals", 26: "/hovapp/oracle" };
const WEEKS = [["w1", 1, 7], ["w2", 8, 14], ["w3", 15, 21], ["w4", 22, 30]] as const;

type Done = Record<number, string>;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const toList = (d: Done) => Object.entries(d).map(([n, at]) => `${n}:${at}`);
const fromList = (l: unknown): Done => Object.fromEntries((Array.isArray(l) ? l : []).map((x) => /^(\d{1,2}):(\d{4}-\d{2}-\d{2})$/.exec(String(x))).filter((m) => m && Number(m[1]) >= 1 && Number(m[1]) <= TOTAL).map((m) => [Number(m![1]), m![2]!]));
const readLocal = (): Done => { try { return fromList(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { return {}; } };
const writeLocal = (d: Done | null) => { try { if (d) localStorage.setItem(KEY, JSON.stringify(toList(d))); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } };

export function Plan30() {
  const t = useTranslations("Plan30");
  const ts = useTranslations("SignsIn");
  const st = useTranslations("Style");
  const tm = useTranslations("Extras.app.more");
  const tt = useTranslations("HovApp.today.tools");
  const on = useFeature("plan30");
  const { user, loading } = useAuth();
  const { chart, birth } = useMyChart();
  const [done, setDone] = useState<Done | null>(null);
  const [day, setDay] = useState(1);
  const [early, setEarly] = useState(false);
  const [sure, setSure] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const uid = user?.id;

  const save = useCallback(async (d: Done) => {
    setDone(d);
    if (!uid) return writeLocal(d);
    const n = Object.keys(d).length;
    await supabaseBrowser().from("course_progress").upsert({ user_id: uid, course: "plan30", lessons: toList(d), quiz: null, finished_at: n >= TOTAL ? new Date().toISOString() : null }, { onConflict: "user_id,course" });
  }, [uid]);

  useEffect(() => {
    if (loading) return;
    let live = true;
    const first = (d: Done) => { for (let i = 1; i <= TOTAL; i++) if (!d[i]) return i; return TOTAL; };
    void (async () => {
      const mine = readLocal();
      if (!uid) { setDone(mine); setDay(first(mine)); return; }
      const { data, error } = await supabaseBrowser().from("course_progress").select("lessons").eq("user_id", uid).eq("course", "plan30").maybeSingle();
      if (!live) return;
      const all = { ...mine, ...fromList(data?.lessons) };
      setDone(all); setDay(first(all));
      // Joined to the account only when the account could be read, so a bad connection never overwrites it.
      if (!error && Object.keys(mine).length) { await save(all); writeLocal(null); }
    })();
    return () => { live = false; };
  }, [uid, loading, save]);

  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (!done) return <div className="h-72 animate-pulse rounded-3xl bg-white/5" />;

  const days = t.raw("days") as Record<string, { t: string; d: string }>;
  const count = Object.keys(done).length;
  const next = Array.from({ length: TOTAL }, (_, i) => i + 1).find((i) => !done[i]) ?? null;
  const doneToday = Object.values(done).includes(today());
  const waits = next !== null && doneToday && !early;
  const isOpen = (n: number) => !!done[n] || (n === next && !waits);
  const show = days[day]!, sign = chart?.venus.sign, extra = EXTRA[day];
  const go = (n: number) => { setDay(n); top.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
  const mark = () => { track("plan30"); setEarly(false); void save({ ...done, [day]: today() }); };
  const unmark = () => { const d = { ...done }; delete d[day]; void save(d); };

  return (
    <div className="space-y-7">
      <div>
        <div className="flex items-baseline justify-between text-[13px]"><span className="opacity-75">{t("of", { n: count })}</span><span className="text-[color:var(--app-gold)]">{t(WEEKS.find(([, a, b]) => day >= a && day <= b)![0])}</span></div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={count} aria-label={t("title")} className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[color:var(--app-gold)] transition-[width] duration-700" style={{ width: `${(count / TOTAL) * 100}%` }} /></div>
      </div>

      {count >= TOTAL && (
        <div className="rounded-3xl border border-[color:var(--app-gold)]/60 bg-[color:var(--app-gold)]/10 p-6 text-center">
          <p className="font-display text-3xl leading-tight">{t("endTitle")}</p>
          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed opacity-85">{t("endText")}</p>
        </div>
      )}

      <div ref={top} className="scroll-mt-24">
        <article key={day} className="relative overflow-hidden rounded-3xl border border-white/10 bg-[color:var(--app-panel)] p-6 [animation:hov-app-in_.5s_backwards]">
          <span aria-hidden className="pointer-events-none absolute -top-6 right-2 font-display text-[9rem] leading-none text-[color:var(--app-gold)]/10">{day}</span>
          <p className="relative text-[12px] tracking-[0.12em] text-[color:var(--app-gold)] uppercase">{t("day", { n: day })}{done[day] ? ` · ${t("done")}` : ""}</p>
          <h2 className="relative mt-3 max-w-[85%] font-display text-[2rem] leading-[1.05]">{show.t}</h2>
          <p className="relative mt-4 text-[16px] leading-relaxed opacity-90">{show.d}</p>
          {extra && (sign ? (
            <div className="mt-5 rounded-2xl border border-white/10 p-4">
              <p className="text-[13px] text-[color:var(--app-gold)]">{t("yours", { sign: ts(sign) })}</p>
              {extra === "palette" ? <p className="mt-3 flex gap-2">{PALETTES[sign].map((c) => <span key={c} className="h-10 w-10 rounded-full ring-1 ring-white/30" style={{ background: c }} />)}</p> : <p className="mt-2 font-display text-lg leading-snug">{st(`${sign}.${extra}`)}</p>}
            </div>
          ) : birth.ready && !birth.date ? (
            <p className="mt-5 text-[13px] leading-relaxed opacity-75">{t("noBirth")} <Link href="/hovapp/me" className="text-[color:var(--app-glow)] underline underline-offset-4">{t("addBirth")}</Link></p>
          ) : null)}
          {LINKS[day] && <Link href={LINKS[day]!} className="mt-5 inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-[14px]">{day === 23 ? tm("rituals.t") : tt("tarot.title")} →</Link>}
          <div className="mt-6">
            {done[day] ? (
              <div className="flex flex-wrap gap-2">
                {next !== null && !waits && <button type="button" onClick={() => go(next)} className="min-h-12 flex-1 rounded-full bg-[color:var(--app-gold)] px-6 text-[15px] text-[color:var(--app-bg)]">{t("day", { n: next })} →</button>}
                <button type="button" onClick={unmark} className="min-h-12 rounded-full border border-white/20 px-5 text-[14px] opacity-80">{t("undo")}</button>
              </div>
            ) : isOpen(day) ? <button type="button" onClick={mark} className="min-h-12 w-full rounded-full bg-[color:var(--app-gold)] px-6 text-[15px] text-[color:var(--app-bg)]">{t("done")}</button> : null}
            {waits && next !== null && (done[day] || day === next) && (
              <p className="mt-4 text-[14px] leading-relaxed opacity-80">{t("tomorrow", { n: next })} <button type="button" onClick={() => { setEarly(true); go(next); }} className="min-h-11 text-[color:var(--app-glow)] underline underline-offset-4">{t("next")}</button></p>
            )}
          </div>
        </article>
      </div>

      <section>
        <h2 className="font-display text-2xl">{t("all")}</h2>
        {WEEKS.map(([w, a, b]) => (
          <div key={w} className="mt-4">
            <p className="text-[13px] opacity-70">{t(w)}</p>
            <ol className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2">
              {Array.from({ length: b - a + 1 }, (_, i) => a + i).map((n) => (
                <li key={n}>
                  <button type="button" disabled={!isOpen(n)} onClick={() => go(n)} aria-current={n === day ? "step" : undefined} aria-label={`${t("day", { n })}${done[n] ? ` · ${t("done")}` : isOpen(n) ? "" : ` · ${t("locked")}`}`}
                    className={cn("flex aspect-square w-full items-center justify-center rounded-xl border font-display text-lg transition-colors", done[n] ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : isOpen(n) ? "border-[color:var(--app-gold)] text-[color:var(--app-glow)]" : "border-white/10 opacity-45", n === day && "ring-2 ring-[color:var(--app-glow)] ring-offset-2 ring-offset-[color:var(--app-bg)]")}>{n}</button>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      {!uid && !loading && <p className="text-center text-[13px] leading-relaxed opacity-75">{t("guest")} <Link href={appSignIn("/hovapp/plan")} className="text-[color:var(--app-glow)] underline underline-offset-4">{t("signIn")}</Link></p>}
      {count > 0 && <p className="text-center"><button type="button" onClick={() => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 4000); return; } setSure(false); setEarly(false); setDay(1); void save({}); }} className="min-h-11 px-4 text-[13px] underline underline-offset-4 opacity-70">{t(sure ? "againSure" : "again")}</button></p>}
    </div>
  );
}
