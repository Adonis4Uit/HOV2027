"use client";
// Idea 24: the mini course of numerology. Seven lessons on a thread of beads, each with a sum to make with one's own date, then the quiz and the certificate.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { saveCertificate } from "@/lib/certificate";
import { cn } from "@/lib/cn";
import { NUM_LESSONS } from "@/lib/numbers-course";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { LessonTry } from "./NumbersCourseTry";

type Q = { q: string; o: string[]; a: number; w: string };
type Prog = { lessons: string[]; quiz: number | null; finished_at: string | null };
const BTN = "inline-flex min-h-14 items-center justify-center gap-3 rounded-full px-8 text-[17px] transition-colors disabled:opacity-40";
const QUIZ = NUM_LESSONS.length, CERT = QUIZ + 1;

export function NumbersCourse({ app, signIn }: { app?: boolean; /** Where the sign-in link goes. */ signIn: string }) {
  const t = useTranslations("NumbersCourse"), quiz = t.raw("quiz") as Q[], locale = useLocale(), { user, profile } = useAuth(), birth = useBirth();
  const [p, setP] = useState<Prog>({ lessons: [], quiz: null, finished_at: null }), [at, setAt] = useState(0), [ans, setAns] = useState<(number | undefined)[]>([]), [shown, setShown] = useState(false);
  const [date, setDate] = useState(""), [name, setName] = useState(""), top = useRef<HTMLDivElement>(null), pass = Math.ceil(quiz.length * 0.7), allRead = NUM_LESSONS.every((k) => p.lessons.includes(k)), line = app ? "border-white/15" : "border-hairline";
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  useEffect(() => { if (profile?.full_name) setName((n) => n || profile.full_name!); }, [profile?.full_name]);
  const put = async (n: Prog) => { setP(n); if (user) await supabaseBrowser().from("course_progress").upsert({ user_id: user.id, course: "numbers", lessons: n.lessons, quiz: n.quiz, finished_at: n.finished_at }, { onConflict: "user_id,course" }); };
  useEffect(() => {
    if (!user) return;
    void supabaseBrowser().from("course_progress").select("lessons, quiz, finished_at").eq("user_id", user.id).eq("course", "numbers").maybeSingle().then(({ data }) => {
      if (!data) return;
      // What was read before signing in is not lost.
      setP((o) => ({ lessons: [...new Set([...((data.lessons as string[] | null) ?? []), ...o.lessons])], quiz: data.quiz ?? o.quiz, finished_at: data.finished_at ?? o.finished_at }));
      const next = NUM_LESSONS.findIndex((k) => !((data.lessons as string[] | null) ?? []).includes(k)); setAt((a) => (a ? a : data.finished_at ? CERT : next < 0 ? QUIZ : next));
    });
  }, [user]);
  const go = (i: number) => { setAt(i); requestAnimationFrame(() => { const el = top.current; if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }); };
  const read = (i: number) => { const k = NUM_LESSONS[i]!; if (!p.lessons.includes(k)) { track("numbersCourse"); void put({ ...p, lessons: [...p.lessons, k] }); } go(i + 1); };
  const score = ans.reduce<number>((s, a, i) => s + (a === quiz[i]?.a ? 1 : 0), 0);
  const check = () => { setShown(true); void put({ ...p, quiz: score, finished_at: score >= pass ? (p.finished_at ?? new Date().toISOString()) : p.finished_at }); };
  const who = profile?.full_name || name || t("cert.anon"), day = new Date(p.finished_at ?? Date.now()).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }), res = `${t("cert.score")} ${p.quiz ?? 0}/${quiz.length}`;
  const beads = [...NUM_LESSONS.map((k, i) => ({ i, n: String(i + 1), l: t(`l.${k}.t`), done: p.lessons.includes(k), off: false })), { i: QUIZ, n: "?", l: t("quizT"), done: !!p.finished_at, off: !allRead && !p.finished_at }, { i: CERT, n: "♀", l: t("cert.t"), done: !!p.finished_at, off: !p.finished_at }];
  return (
    <div ref={top} className="scroll-mt-28">
      <ol className="relative flex items-center justify-between gap-1 before:absolute before:inset-x-4 before:top-1/2 before:h-px before:bg-gold/50 sm:gap-2">
        {beads.map((b) => <li key={b.i} className="relative"><button type="button" disabled={b.off} onClick={() => go(b.i)} aria-current={at === b.i ? "step" : undefined} aria-label={b.l} title={b.l} className={cn("relative grid h-[clamp(1.75rem,8.2vw,3.6rem)] w-[clamp(1.75rem,8.2vw,3.6rem)] place-items-center rounded-full after:absolute after:-inset-x-0.5 after:-inset-y-2.5 border font-display text-[clamp(1rem,4.2vw,1.6rem)] leading-none transition duration-300", at === b.i ? "scale-110 border-gold bg-[#7A1E4E] text-white" : b.done ? "border-gold bg-gold text-[#1A0A14]" : cn("border-gold/50", app ? "bg-[color:var(--app-bg)]" : "bg-bg"), b.off && "opacity-70")}>{b.n}</button></li>)}
      </ol>
      <div className="mt-9 md:mt-14">
        {NUM_LESSONS.map((k, i) => (
          <section key={k} hidden={at !== i} aria-labelledby={`nc-${k}`}>
            <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:gap-16">
              <div><p className="text-[16px] text-gold">{t("lesson", { n: i + 1, of: NUM_LESSONS.length })}</p><h2 id={`nc-${k}`} className="mt-2 font-display text-[clamp(2.3rem,8vw,4rem)] leading-[0.98]">{t(`l.${k}.t`)}</h2>{(t.raw(`l.${k}.p`) as string[]).map((x) => <p key={x} className="mt-5 max-w-[60ch] text-[18px] leading-relaxed">{x}</p>)}</div>
              <div className="rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_62%)] p-6 text-[#F6EBD2] sm:p-9"><p className="mb-6 font-display text-[22px] leading-tight text-[#E8CB8F]">{t(`l.${k}.try`)}</p>{at === i && <LessonTry k={k} you={{ date, setDate, name, setName }} />}</div>
            </div>
            <div className={cn("mt-9 flex flex-wrap items-center gap-4 border-t pt-7", line)}>
              <button type="button" onClick={() => read(i)} className={cn(BTN, "bg-[#7A1E4E] text-[#FBEFE6] hover:bg-[#8f255c] max-sm:w-full")}>{i === QUIZ - 1 ? t("toQuiz") : t("next")}<Icon name="arrow" className="h-4 w-4" /></button>
              {i > 0 && <button type="button" onClick={() => go(i - 1)} className={cn(BTN, "border max-sm:w-full", app ? "border-white/25" : "border-ink/25 hover:border-gold")}>{t("prev")}</button>}
            </div>
          </section>
        ))}
        {at === QUIZ && (
          <section aria-labelledby="nc-quiz"><h2 id="nc-quiz" className="font-display text-[clamp(2.3rem,8vw,4rem)] leading-[0.98]">{t("quizT")}</h2><p className="mt-4 max-w-[60ch] text-[18px] leading-relaxed opacity-80">{t("quizX", { n: quiz.length, pass })}</p>
            <ol className="mt-8 grid gap-x-14 lg:grid-cols-2">{quiz.map((q, i) => <li key={q.q} className={cn("border-t py-7", line)}><fieldset><legend className="font-display text-[clamp(1.4rem,4.4vw,1.8rem)] leading-tight">{q.q}</legend><div className="mt-4 flex flex-wrap gap-2.5">{q.o.map((o, n) => { const on = ans[i] === n, right = shown && n === q.a, bad = shown && on && n !== q.a; return <button key={o} type="button" disabled={shown} aria-pressed={on} onClick={() => setAns((a) => { const c = [...a]; c[i] = n; return c; })} className={cn("min-h-12 rounded-full border px-5 py-2 text-left text-[17px] leading-snug transition-colors", right ? "border-[#4C7A4A] bg-[#4C7A4A] text-white" : bad ? "border-[#A33A3A] text-[#C24A4A] line-through" : on ? "border-[#7A1E4E] bg-[#7A1E4E] text-white" : app ? "border-white/25" : "border-ink/25 hover:border-gold")}>{o}</button>; })}</div>{shown && <p className="mt-3.5 text-[17px] leading-relaxed opacity-85">{q.w}</p>}</fieldset></li>)}</ol>
            <div className={cn("flex flex-wrap items-center gap-5 border-t pt-7", line)}>{shown ? <><p aria-live="polite" className="font-display text-[clamp(1.5rem,5vw,2.1rem)] leading-tight">{score >= pass ? t("passed", { n: score, of: quiz.length }) : t("again", { n: score, of: quiz.length, pass })}</p>{score >= pass ? <button type="button" onClick={() => go(CERT)} className={cn(BTN, "bg-[#7A1E4E] text-[#FBEFE6] hover:bg-[#8f255c]")}>{t("cert.t")}</button> : <button type="button" onClick={() => { setAns([]); setShown(false); go(QUIZ); }} className={cn(BTN, "bg-[#7A1E4E] text-[#FBEFE6] hover:bg-[#8f255c]")}>{t("retry")}</button>}</> : <button type="button" disabled={quiz.some((_, i) => ans[i] === undefined)} onClick={check} className={cn(BTN, "bg-[#7A1E4E] text-[#FBEFE6] hover:bg-[#8f255c] max-sm:w-full")}>{t("check")}</button>}</div>
          </section>
        )}
        {at === CERT && p.finished_at && (
          <section className="mx-auto max-w-3xl"><div className="border-2 border-[#C9A46A] bg-[linear-gradient(135deg,#160910,#2A0B1D)] px-6 py-12 text-center text-[#F3ECE0] outline-1 -outline-offset-[10px] outline-[#C9A46A]/60 sm:px-12 sm:py-16"><p className="text-[17px] text-[#C9A46A]">House of Venus</p><p aria-hidden className="mt-3 font-display text-6xl text-[#C9A46A]">♀</p><h2 className="mt-3 font-display text-[clamp(1.4rem,4.4vw,1.9rem)] italic">{t("cert.title")}</h2><p className="mt-5 font-display text-[clamp(2.2rem,8vw,4rem)] leading-tight">{who}</p><p className="mt-4 text-[17px] text-white/80">{t("cert.text")}</p><p className="mt-7 text-[16px] text-[#C9A46A]">{day} · {res}</p></div>
            <div className="mt-7 flex justify-center"><button type="button" onClick={() => saveCertificate({ title: t("cert.title"), name: who, text: t("cert.text"), date: day, score: res }, "house-of-venus-numbers.png")} className={cn(BTN, "bg-[#7A1E4E] text-[#FBEFE6] hover:bg-[#8f255c]")}>{t("cert.save")}</button></div></section>
        )}
      </div>
      {!user && <p className="mt-9 max-w-[60ch] text-[16px] leading-relaxed opacity-80">{t("guest")} <Link href={signIn} className="text-gold underline underline-offset-[5px]">{t("signIn")}</Link></p>}
    </div>
  );
}
