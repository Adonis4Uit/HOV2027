"use client";
import { useLocale, useMessages, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { Gated, appSignIn } from "../Gate";

type Lesson = { t: string; p: Record<string, string>; task: string };
type Q = { q: string; o: Record<string, string>; a: string };
type Prog = { lessons: string[]; quiz: number | null; finished_at: string | null };

/** Mini course "Astrology of style": six short lessons, a quiz and a certificate to download. */
export function StyleCourse() {
  const t = useTranslations("Extras.course");
  const msgs = useMessages() as unknown as { Extras: { course: { lessons: Record<string, Lesson>; quiz: Record<string, Q> } } };
  const lessons = Object.entries(msgs.Extras.course.lessons);
  const quiz = Object.values(msgs.Extras.course.quiz);
  const locale = useLocale();
  const on = useFeature("styleCourse");
  const { user, profile } = useAuth();
  const [p, setP] = useState<Prog>({ lessons: [], quiz: null, finished_at: null });
  const [open, setOpen] = useState<string | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [mode, setMode] = useState<"lessons" | "quiz" | "cert">("lessons");
  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await supabaseBrowser().from("course_progress").select("lessons, quiz, finished_at").eq("user_id", user.id).eq("course", "style").maybeSingle();
    if (data) setP({ lessons: data.lessons ?? [], quiz: data.quiz, finished_at: data.finished_at });
  }, [user]);
  useEffect(() => void load(), [load]);
  const save = async (n: Prog) => {
    setP(n);
    if (!user) return;
    await supabaseBrowser().from("course_progress").upsert({ user_id: user.id, course: "style", lessons: n.lessons, quiz: n.quiz, finished_at: n.finished_at }, { onConflict: "user_id,course" });
  };
  const done = (id: string) => {
    if (p.lessons.includes(id)) return;
    track("styleCourse");
    void save({ ...p, lessons: [...p.lessons, id] });
  };
  const pass = Math.ceil(quiz.length * 0.66);
  const submit = () => {
    const score = answers.reduce((s, a, i) => s + (a === Number(quiz[i]!.a) ? 1 : 0), 0);
    const ok = score >= pass;
    void save({ ...p, quiz: score, finished_at: ok ? (p.finished_at ?? new Date().toISOString()) : p.finished_at });
    if (ok) setMode("cert");
  };
  const name = profile?.full_name || t("certAnon");
  const download = () => {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1130;
    const g = c.getContext("2d")!;
    const grd = g.createLinearGradient(0, 0, 1600, 1130);
    grd.addColorStop(0, "#160910");
    grd.addColorStop(1, "#2A0B1D");
    g.fillStyle = grd;
    g.fillRect(0, 0, 1600, 1130);
    g.strokeStyle = "#C9A46A";
    g.lineWidth = 3;
    g.strokeRect(50, 50, 1500, 1030);
    g.lineWidth = 1;
    g.strokeRect(70, 70, 1460, 990);
    g.textAlign = "center";
    g.fillStyle = "#C9A46A";
    g.font = "500 30px Georgia, serif";
    g.fillText("HOUSE OF VENUS", 800, 190);
    g.font = "120px Georgia, serif";
    g.fillText("♀", 800, 330);
    g.fillStyle = "#F3ECE0";
    g.font = "italic 44px Georgia, serif";
    g.fillText(t("certTitle"), 800, 430);
    g.font = "84px Georgia, serif";
    g.fillText(name.slice(0, 40), 800, 570);
    g.font = "32px Georgia, serif";
    g.fillStyle = "#EDE6DA";
    g.fillText(t("certText"), 800, 660);
    g.font = "26px Georgia, serif";
    g.fillStyle = "#C9A46A";
    g.fillText(new Date(p.finished_at ?? Date.now()).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }), 800, 860);
    g.fillText(`${t("certScore")} ${p.quiz ?? 0}/${quiz.length}`, 800, 910);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = "house-of-venus-certificate.png";
    a.click();
  };
  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (!user)
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center">
        <p className="text-sm opacity-80">{t("signIn")}</p>
        <Link href={appSignIn("/hovapp/course", "register")} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[color:var(--app-gold)] px-6 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase">{t("signInBtn")}</Link>
      </div>
    );
  const allRead = lessons.every(([id]) => p.lessons.includes(id));
  return (
    <Gated kind="course" keyId="style">
      <div className="space-y-5">
        <div className="h-2 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[color:var(--app-gold)] transition-[width] duration-700" style={{ width: `${((p.lessons.length + (p.finished_at ? 1 : 0)) / (lessons.length + 1)) * 100}%` }} /></div>
        <div className="flex justify-center gap-2">
          {(["lessons", "quiz", "cert"] as const).map((m) => (
            <button key={m} type="button" disabled={(m === "quiz" && !allRead) || (m === "cert" && !p.finished_at)} onClick={() => setMode(m)} className={cn("min-h-10 rounded-full border px-4 text-[11px] tracking-[0.14em] uppercase disabled:opacity-35", mode === m ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/15")}>{t(`tab.${m}`)}</button>
          ))}
        </div>
        {mode === "lessons" && (
          <ol className="space-y-3">
            {lessons.map(([id, l], i) => (
              <li key={id} className="overflow-hidden rounded-2xl border border-white/10">
                <button type="button" onClick={() => setOpen(open === id ? null : id)} className="flex w-full items-center gap-3 p-4 text-left">
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-display", p.lessons.includes(id) ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/20")}>{p.lessons.includes(id) ? "✓" : i + 1}</span>
                  <span className="font-display text-xl leading-tight">{l.t}</span>
                </button>
                {open === id && (
                  <div className="space-y-3 border-t border-white/10 p-4 text-sm leading-relaxed">
                    {Object.values(l.p).map((x, k) => <p key={k} className="opacity-85">{x}</p>)}
                    <p className="rounded-xl bg-[color:var(--app-gold)]/12 p-3"><b className="font-medium">{t("try")}</b> {l.task}</p>
                    {!p.lessons.includes(id) && <button type="button" onClick={() => { done(id); setOpen(lessons[i + 1]?.[0] ?? null); }} className="flex min-h-11 w-full items-center justify-center rounded-full bg-[color:var(--app-gold)] px-5 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase">{t("done")}</button>}
                  </div>
                )}
              </li>
            ))}
            {allRead && <li><button type="button" onClick={() => setMode("quiz")} className="flex min-h-12 w-full items-center justify-center rounded-2xl border border-[color:var(--app-gold)] px-5 text-[11px] tracking-[0.16em] uppercase">{t("toQuiz")}</button></li>}
          </ol>
        )}
        {mode === "quiz" && (
          <div className="space-y-4">
            {quiz.map((q, i) => (
              <fieldset key={i} className="rounded-2xl border border-white/10 p-4">
                <legend className="px-1 text-sm font-medium">{i + 1}. {q.q}</legend>
                <div className="mt-2 grid gap-2">
                  {Object.values(q.o).map((o, k) => (
                    <button key={k} type="button" onClick={() => setAnswers((a) => { const n = [...a]; n[i] = k; return n; })} className={cn("rounded-xl border px-3 py-2.5 text-left text-sm leading-snug", answers[i] === k ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15" : "border-white/10")}>{o}</button>
                  ))}
                </div>
              </fieldset>
            ))}
            {p.quiz !== null && !p.finished_at && <p className="text-center text-sm opacity-80">{t("retry", { score: p.quiz, total: quiz.length, pass })}</p>}
            <button type="button" disabled={answers.filter((x) => x !== undefined).length < quiz.length} onClick={submit} className="flex min-h-12 w-full items-center justify-center rounded-full bg-[color:var(--app-gold)] px-5 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase disabled:opacity-40">{t("check")}</button>
          </div>
        )}
        {mode === "cert" && p.finished_at && (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-3xl border-2 border-[color:var(--app-gold)] bg-[linear-gradient(135deg,#160910,#2A0B1D)] p-8 text-center text-[#F3ECE0]">
              <p className="text-[11px] tracking-[0.27em] text-[#C9A46A] uppercase">House of Venus</p>
              <p className="mt-3 font-display text-5xl text-[#C9A46A]">♀</p>
              <p className="mt-3 font-display text-xl italic">{t("certTitle")}</p>
              <p className="mt-4 font-display text-4xl leading-tight">{name}</p>
              <p className="mt-3 text-sm opacity-80">{t("certText")}</p>
              <p className="mt-5 text-xs text-[#C9A46A]">{new Date(p.finished_at).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })} · {t("certScore")} {p.quiz}/{quiz.length}</p>
            </div>
            <button type="button" onClick={download} className="flex min-h-12 w-full items-center justify-center rounded-full bg-[color:var(--app-gold)] px-5 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase">{t("download")}</button>
          </div>
        )}
      </div>
    </Gated>
  );
}
