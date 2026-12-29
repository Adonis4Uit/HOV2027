"use client";
// Idea 26: guided questions of the matrix. Eleven points, two questions each, with the member's own energy in that point;
// the answers go in matrix_notes, which only she can read (row security), and can be edited, deleted and printed.
import { Speak } from "@/components/ui/Speak";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { destinyMatrix, type MatrixPointKey } from "@/lib/numerology";
import { supabaseBrowser } from "@/lib/supabase/client";
import { pickLang } from "@/lib/tarot";
import { CardName } from "./CardName";
import { ArcanumCard } from "./ArcanumCard";
import { useOracle } from "./OracleProvider";

const POINTS = ["core", "personality", "talent", "love", "money", "material", "karmic", "motherAncestry", "fatherAncestry", "motherKarma", "fatherKarma"] as const satisfies readonly MatrixPointKey[];
type P = (typeof POINTS)[number];
/** The octagram behind the points: where each one sits (viewBox 0..200). */
const XY: Record<P, [number, number]> = { core: [100, 100], personality: [16, 100], talent: [100, 16], material: [184, 100], karmic: [100, 184], love: [121, 145], money: [145, 121], fatherAncestry: [41, 41], motherAncestry: [159, 41], fatherKarma: [159, 159], motherKarma: [41, 159] };
type Note = { id: string; point: string; arcanum: number; question: string; answer: string; updated_at: string };
const table = () => supabaseBrowser().from("matrix_notes" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>;
const known = (p: string): p is P => (POINTS as readonly string[]).includes(p);

export function MatrixDiary({ app }: { app?: boolean }) {
  const t = useTranslations("MatrixDiary"), tm = useTranslations("Matrix.points"), locale = useLocale(), lang = pickLang(locale), { arcanum } = useOracle(), { user } = useAuth(), birth = useBirth(), uid = user?.id;
  const [date, setDate] = useState(""), [i, setI] = useState(0), [second, setSecond] = useState(false), [draft, setDraft] = useState<Record<string, string>>({}), [notes, setNotes] = useState<Note[] | null>(null), [live, setLive] = useState(true), [state, setState] = useState<"" | "busy" | "saved" | "failed">(""), [ask, setAsk] = useState<string | null>(null), [edit, setEdit] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null), book = useRef<HTMLDivElement>(null);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const load = useCallback(async () => {
    if (!uid) return setNotes(null);
    const { data, error } = await table().select("id, point, arcanum, question, answer, updated_at").eq("user_id", uid).order("updated_at", { ascending: false }).limit(200);
    setLive(!error); setNotes(error ? null : ((data as unknown as Note[]) ?? []));
  }, [uid]);
  useEffect(() => { void load(); }, [load]);

  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date), m = useMemo(() => (ok ? destinyMatrix(date) : null), [ok, date]);
  const k = POINTS[i]!, n = m ? m[k] : 0, card = m ? arcanum(n) : null, slot = `${k}.${second ? "b" : "a"}`, question = t(`q.${slot}` as "q.core.a"), text = draft[slot] ?? "", done = new Set((notes ?? []).map((x) => x.point));
  const go = (x: number) => { setI((x + POINTS.length) % POINTS.length); setSecond(false); setState(""); setEdit(null); };
  const save = async () => {
    const answer = text.trim().slice(0, 3000);
    if (!uid || !answer || !m) return;
    setState("busy");
    const row = { point: k, arcanum: n, question: question.slice(0, 400), answer };
    const { error } = edit ? await table().update({ answer, updated_at: new Date().toISOString() } as never).eq("id", edit) : await table().insert({ ...row, user_id: uid } as never);
    setState(error ? "failed" : "saved");
    if (!error) { setDraft((d) => ({ ...d, [slot]: "" })); setEdit(null); void load(); }
  };
  const reopen = (x: Note) => {
    if (!known(x.point)) return;
    const b = x.question === t(`q.${x.point}.b` as "q.core.b");
    setI(POINTS.indexOf(x.point)); setSecond(b); setDraft((d) => ({ ...d, [`${x.point}.${b ? "b" : "a"}`]: x.answer })); setEdit(x.id); setState("");
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const remove = async (id: string) => { const { error } = await table().delete().eq("id", id); setAsk(null); if (!error) setNotes((l) => (l ?? []).filter((x) => x.id !== id)); if (edit === id) setEdit(null); };

  /** Prints only the diary (the matrix page has a print area of its own, and the diary must never slip into it). */
  const print = () => {
    const html = document.documentElement, others = [...document.querySelectorAll("[data-print-area]")], mine = book.current;
    if (!mine) return;
    others.forEach((e) => e.removeAttribute("data-print-area")); mine.setAttribute("data-print-area", ""); html.classList.add("hov-print");
    const back = () => { html.classList.remove("hov-print"); mine.removeAttribute("data-print-area"); others.forEach((e) => e.setAttribute("data-print-area", "")); window.removeEventListener("afterprint", back); };
    window.addEventListener("afterprint", back); window.print(); window.setTimeout(back, 60_000);
  };

  const line = app ? "border-white/15" : "border-hairline", mute = app ? "text-[color:var(--app-ink)]/70" : "text-muted", box = cn("rounded-[24px] border", line, app ? "bg-[rgb(var(--app-deep)/.7)]" : "bg-surface");
  const main = cn("inline-flex min-h-12 items-center justify-center gap-2 px-6 text-[16px] disabled:opacity-45", app ? "rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[#1A0410]" : "rounded-full bg-ink text-bg transition-colors hover:bg-plum");
  const soft = cn("inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-5 text-[15px] hover:border-gold", line);
  return (
    <div ref={top} className="scroll-mt-32">
      <h2 className="font-display text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[0.98]">{t("title")}</h2>
      <p className={cn("mt-4 max-w-2xl text-[16px] leading-relaxed", mute)}>{t("lead")}</p>
      <label className="mt-6 block max-w-xs text-[15px]">{t("date")}<input type="date" value={date} min="1900-01-01" max={new Date().toISOString().slice(0, 10)} onChange={(e) => { setDate(e.target.value); offerBirth(e.target.value); }} className={cn("mt-1.5 h-12 w-full rounded-xl border px-4 text-[16px] outline-none focus:border-gold", line, app ? "bg-black/25 [color-scheme:dark]" : "bg-surface")} /></label>
      {!m || !card ? <p className={cn("mt-3 text-[15px]", mute)}>{t("start")}</p> : (
        <div className={cn("mt-8 grid gap-8 p-5 md:p-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-14", box)}>
          <div className="min-w-0">
            <svg viewBox="0 0 200 200" className="mx-auto w-full max-w-[320px]" role="img" aria-label={t("progress", { n: done.size, total: POINTS.length })}>
              <g fill="none" stroke="var(--color-gold)" strokeOpacity=".4"><path d="M16 100 100 16 184 100 100 184Z" /><path d="M41 41H159V159H41Z" /><path d="M16 100H184M100 16V184M41 41 159 159M159 41 41 159" strokeOpacity=".18" /></g>
              {POINTS.map((p, j) => { const [x, y] = XY[p], on = j === i, r = p === "love" || p === "money" ? 8.5 : p === "core" ? 14 : 12; return (
                <g key={p} onClick={() => go(j)} className="cursor-pointer"><title>{tm(`${p}.title`)}</title>
                  <circle cx={x} cy={y} r={r + 5} fill="transparent" />
                  {on && <circle cx={x} cy={y} r={r + 3.5} fill="none" stroke="var(--color-gold)" className="motion-safe:animate-pulse" />}
                  <circle cx={x} cy={y} r={r} fill={done.has(p) ? "#C6A15B" : app ? "#1b0c1a" : "var(--color-bg)"} stroke="#C6A15B" strokeWidth={on ? 1.6 : 0.8} style={{ transition: "fill .5s" }} />
                  <text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={r * 0.86} fill={done.has(p) ? "#1c1424" : "currentColor"} className="pointer-events-none">{m[p]}</text>
                </g>); })}
            </svg>
            {uid && live && <p className={cn("mt-4 text-center text-[15px]", mute)}>{t("progress", { n: done.size, total: POINTS.length })}</p>}
          </div>
          <div key={slot} className="hov-two-in min-w-0">
            <div className="flex items-start gap-5">
              <ArcanumCard a={card} lang={lang} className="w-[86px] shrink-0 sm:w-[112px]" sizes="112px" />
              <div className="min-w-0">
                <p className="font-display text-[1.35rem] leading-tight text-gold"><CardName t={card.full[lang]} /></p>
                <h3 className="mt-1.5 font-display text-[clamp(1.7rem,3.4vw,2.5rem)] leading-tight">{tm(`${k}.title`)}</h3>
                <p className={cn("mt-1.5 text-[15px] leading-relaxed", mute)}>{t("energy", { n })}</p>
                <p className={cn("mt-1.5 text-[15px] leading-relaxed", mute)}>{t("words")}: {card.keywords[lang].slice(0, 4).join(", ")}</p>
              </div>
            </div>
            <p className="mt-6 font-display text-[clamp(1.35rem,2.6vw,1.8rem)] leading-snug">{question}</p>
            <textarea rows={5} value={text} maxLength={3000} aria-label={question} placeholder={t("placeholder")} onChange={(e) => { setDraft((d) => ({ ...d, [slot]: e.target.value })); if (state !== "busy") setState(""); }} className={cn("mt-4 w-full resize-y rounded-2xl border px-4 py-3 text-[16px] leading-relaxed outline-none focus:border-gold", line, app ? "bg-black/25" : "bg-bg")} /><Speak value={text} max={3000} onText={(v) => { setDraft((d) => ({ ...d, [slot]: v })); if (state !== "busy") setState(""); }} />
            {!uid ? <p className={cn("mt-3 text-[15px] leading-relaxed", mute)}>{t("signIn")} <Link href={app ? "/hovapp/login?next=/hovapp/oracle" : "/login?next=/matrix"} className="border-b border-current text-gold">{t("login")}</Link></p>
              : <p aria-live="polite" className={cn("mt-3 min-h-6 text-[15px]", state === "failed" ? "text-red-600 dark:text-red-300" : mute)}>{state === "saved" ? t("saved") : state === "failed" ? t("failed") : t("private")}</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              {uid && live && <button type="button" disabled={!text.trim() || state === "busy"} onClick={() => void save()} className={main}><Icon name="check" className="h-4 w-4" /> {t("save")}</button>}
              <button type="button" onClick={() => { setSecond((x) => !x); setState(""); setEdit(null); }} className={soft}>{t("other")}</button>
            </div>
            <div className={cn("mt-7 flex items-center justify-between gap-3 border-t pt-5", line)}>
              <button type="button" onClick={() => go(i - 1)} aria-label={t("prev")} className={cn(soft, "w-12 px-0")}><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
              <span className={cn("text-[15px]", mute)}>{i + 1} / {POINTS.length}</span>
              <button type="button" onClick={() => go(i + 1)} aria-label={t("next")} className={cn(soft, "w-12 px-0")}><Icon name="arrow" className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      )}
      {uid && live && notes && (
        <div ref={book} className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-display text-[clamp(1.7rem,3.2vw,2.4rem)] leading-tight">{t("diary")}</h3>{notes.length > 0 && !app && <button type="button" onClick={print} data-print-hide className={soft}>{t("print")}</button>}</div>
          {!notes.length ? <p className={cn("mt-3 text-[16px]", mute)}>{t("empty")}</p> : (
            <ul className="mt-5 grid gap-4 md:grid-cols-2">
              {notes.map((x) => (
                <li key={x.id} className={cn("p-5", box)}>
                  <p className={cn("text-[14px]", mute)}>{known(x.point) ? tm(`${x.point}.title`) : x.point} · {x.arcanum} · {new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(x.updated_at))}</p>
                  <p className="mt-2 font-display text-[20px] leading-snug">{x.question}</p>
                  <p className="mt-3 text-[16px] leading-relaxed whitespace-pre-wrap break-words">{x.answer}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px]" data-print-hide>
                    {ask === x.id ? <><span>{t("sure")}</span><button type="button" onClick={() => void remove(x.id)} className="min-h-11 border-b border-current text-red-600 dark:text-red-300">{t("yes")}</button><button type="button" onClick={() => setAsk(null)} className="min-h-11 border-b border-current">{t("no")}</button></>
                      : <><button type="button" onClick={() => reopen(x)} className="min-h-11 border-b border-transparent text-gold hover:border-current">{t("edit")}</button><button type="button" onClick={() => setAsk(x.id)} className={cn("min-h-11 border-b border-transparent hover:border-current", mute)}>{t("remove")}</button></>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
