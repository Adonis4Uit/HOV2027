"use client";
// H25 (switch «matrixAloud»): touch a point and hear it, while it lights up on the drawing; or let the whole Matrix speak, point after point.
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Night, useBorn } from "@/components/cycles/kit";
import { ALL_POINTS } from "@/components/matrix/MatrixPanel";
import { MatrixDiagram } from "@/components/matrix/MatrixDiagram";
import { useArcTexts } from "@/components/matrix/Side";
import { H2, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { saysOf } from "@/lib/matrix-side";
import { destinyMatrix, type MatrixPointKey } from "@/lib/numerology";
import { track } from "@/lib/track";
import { DoorCard, full, useArc } from "./bits";

const TAG: Record<string, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" }, NONE = new Set<MatrixPointKey>();
/** Speaks a list of sentences with the voice of the device, one after the other. */
function useVoice() {
  const lang = useLocale(), run = useRef(0), [can, setCan] = useState<boolean | null>(null), [rate, setRate] = useState(0.95);
  useEffect(() => { if (!("speechSynthesis" in window)) return setCan(false); const get = () => setCan(speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(lang)) || !speechSynthesis.getVoices().length); get(); speechSynthesis.addEventListener?.("voiceschanged", get); return () => { run.current++; speechSynthesis.cancel(); speechSynthesis.removeEventListener?.("voiceschanged", get); }; }, [lang]);
  const stop = useCallback(() => { run.current++; if ("speechSynthesis" in window) speechSynthesis.cancel(); }, []);
  const say = useCallback((parts: string[], done: (ok: boolean) => void) => {
    if (!("speechSynthesis" in window)) return done(false);
    const id = ++run.current; speechSynthesis.cancel();
    const next = (i: number) => { if (id !== run.current) return; if (i >= parts.length) return done(true); const u = new SpeechSynthesisUtterance(parts[i]!); u.lang = TAG[lang] ?? "en-GB"; u.rate = rate; const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang)); if (v) u.voice = v; u.onend = () => window.setTimeout(() => next(i + 1), 260); u.onerror = (e) => { if (id === run.current && e.error !== "interrupted" && e.error !== "canceled") done(false); }; speechSynthesis.speak(u); };
    next(0);
  }, [lang, rate]);
  return { can, say, stop, rate, setRate };
}

export function MatrixAloud({ app }: { app?: boolean }) {
  const t = useTranslations("MatrixAloud"), tm = useTranslations("Matrix"), ts = useTranslations("Side.part"), b = useBorn(), book = useArcTexts(), arc = useArc(), line = lineOf(app), voice = useVoice(), date = b.born?.date ?? "", m = useMemo(() => (date ? destinyMatrix(date) : null), [date]);
  const [sel, setSel] = useState<MatrixPointKey>("core"), [on, setOn] = useState<"" | "one" | "all">(""), [bad, setBad] = useState(false), box = useRef<HTMLDivElement>(null);
  const words = (k: MatrixPointKey): string[] => { if (!m || !book) return []; const n = m[k], [main, more] = saysOf("classic", k), x = book[n]; return [`${tm(`points.${k}.title`)}. ${arc.name(n)}.`, full(tm(`points.${k}.text`)), full(x?.[main] ?? ""), ...more.slice(0, 2).filter((f) => x?.[f]).map((f) => `${ts(f as "plus")}: ${full(x![f]!)}`)].filter((s) => s.length > 1); };
  const play = (k: MatrixPointKey, all: boolean) => { setSel(k); setOn(all ? "all" : "one"); setBad(false); voice.say(words(k), (ok) => { if (!ok) { setOn(""); setBad(true); return; } const next = all ? ALL_POINTS[ALL_POINTS.indexOf(k) + 1] : undefined; if (next) window.setTimeout(() => play(next, true), 650); else setOn(""); }); };
  const stop = () => { voice.stop(); setOn(""); };
  const touch = (k: MatrixPointKey) => { play(k, false); track("maloud.point"); const r = box.current?.getBoundingClientRect(); if (r && r.top > window.innerHeight * 0.75) box.current!.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
  const list = words(sel), btn = "inline-flex min-h-14 items-center justify-center gap-3 rounded-full px-7 text-[17px]";
  return (
    <div className="space-y-16 md:space-y-24">
      {!m ? <Night pic="tile.voicebook" b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#40233a" /> :
        <div className="overflow-hidden rounded-[26px] p-6 text-[#F3E9DD] sm:p-10 lg:p-14" style={{ background: "radial-gradient(110% 80% at 30% 20%, #40233a 0%, #160d14 62%)" }}>
          <h1 className="font-display text-[clamp(2.4rem,7vw,4.4rem)] leading-[0.98] text-balance">{t("title")}</h1><p className="mt-4 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("hint")}</p>
          <div className="mt-9 grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div data-theme="dark" className={cn("mx-auto w-full max-w-[520px]", on && "[&_[aria-pressed=true]_circle:last-of-type]:animate-pulse")}><MatrixDiagram m={m} selected={sel} onSelect={touch} locked={NONE} lit={on ? [sel] : undefined} /></div>
            <div ref={box} aria-live="polite" className="min-w-0"><div className="grid grid-cols-[84px_minmax(0,1fr)] items-start gap-5 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-7"><DoorCard n={m[sel]} app sizes="130px" /><div className="min-w-0"><p className="text-[16.5px] text-[#E8CB8F]">{tm(`points.${sel}.title`)}</p><h2 className="mt-1 font-display text-[clamp(1.7rem,4.4vw,2.5rem)] leading-[1.05] text-balance">{arc.name(m[sel])}</h2></div></div>
              <div className="mt-6 space-y-3 text-[17.5px] leading-relaxed">{list.slice(1).map((x, i) => <p key={`${sel}${i}`} className={i === 1 ? "font-display text-[1.5rem] leading-snug" : "text-white/85"}>{x}</p>)}</div>
              <div className="mt-7 flex flex-wrap items-center gap-3">{on ? <button type="button" onClick={stop} className={cn(btn, "bg-[#C9A46A] text-[#1A0A14]")}><span aria-hidden className="h-3.5 w-3.5 rounded-[3px] bg-current" />{t("stop")}</button> : <button type="button" onClick={() => { play(ALL_POINTS[0]!, true); track("maloud.all"); }} className={cn(btn, "bg-[#C9A46A] text-[#1A0A14]")}><svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M3 1.5v13l11-6.5z" /></svg>{t("all")}</button>}
                <label className="flex min-h-14 items-center gap-3 rounded-full border border-white/25 px-5 text-[16px]">{t("speed")}<select value={voice.rate} onChange={(e) => voice.setRate(Number(e.target.value))} className="bg-transparent text-[16px] outline-none [&>option]:text-black">{[0.8, 0.95, 1.1, 1.25].map((r) => <option key={r} value={r}>{r}×</option>)}</select></label></div>
              {(voice.can === false || bad) && <p role="status" className="mt-4 text-[16px] leading-relaxed text-[#F0C9A0]">{t("noVoice")}</p>}</div></div>
          <button type="button" onClick={() => b.setEdit(!b.edit)} className="mt-8 min-h-12 text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("change")}</button>
        </div>}
      {m && b.edit && <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly />}
      <section className={cn("grid gap-x-14 gap-y-5 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("howT")}</h2><div className="space-y-4 text-[17.5px] leading-relaxed"><p>{t("how1")}</p><p>{t("how2")}</p></div></section>
    </div>
  );
}
