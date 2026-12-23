"use client";
// New idea I8 (23/12): true or false about fabrics and care. Ten questions, one minute, an explanation for every one missed.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** The right answers, in the order of the texts TrueFalse.q. */
const RIGHT = [false, true, false, true, true, false, true, false, true, false, true, false, true, false] as const;
type Q = { q: string; a: string };
const mix = (n: number) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };

export function TrueFalse() {
  const t = useTranslations("TrueFalse");
  const all = t.raw("q") as Q[];
  const [list, setList] = useState<number[] | null>(null), [i, setI] = useState(0), [ans, setAns] = useState<boolean[]>([]), [left, setLeft] = useState(60), [flash, setFlash] = useState<boolean | null>(null);
  const run = !!list && i < list.length && left > 0;
  useEffect(() => { if (!run) return; const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(id); }, [run]);
  const start = () => { setList(mix(RIGHT.length).slice(0, 10)); setI(0); setAns([]); setLeft(60); setFlash(null); };
  const say = (v: boolean) => { if (!list || flash !== null) return; const ok = RIGHT[list[i]!] === v; setFlash(ok); setAns((a) => [...a, ok]); window.setTimeout(() => { setFlash(null); setI((x) => x + 1); }, 420); };
  const good = ans.filter(Boolean).length;
  return (
    <div className="overflow-hidden rounded-3xl bg-[radial-gradient(80%_90%_at_20%_10%,#6B2A3C,#1C0C13)] p-6 text-[#F8EBDD] md:p-10">
      <h2 className="font-display text-3xl leading-tight md:text-4xl">{t("title")}</h2>
      {!list ? <><p className="mt-2 max-w-lg text-[15px] leading-relaxed text-white/75">{t("lead")}</p><button type="button" onClick={start} className="mt-6 min-h-12 rounded-full bg-[#E8C27A] px-8 text-[16px] text-[#24130C]">{t("start")}</button></>
      : run ? (
        <div className="mt-5">
          <div className="flex items-center justify-between text-[15px] tabular-nums"><span>{i + 1} / {list.length}</span><span className={cn(left < 11 && "text-[#FFB4A0]")}>{left} s</span></div>
          <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-[#E8C27A] transition-[width] duration-1000 ease-linear" style={{ width: `${(left / 60) * 100}%` }} /></div>
          <p key={i} aria-live="polite" className="mt-6 min-h-[5.5em] max-w-2xl animate-[hov-fade-in_.3s_both] font-display text-[clamp(1.45rem,4vw,2.1rem)] leading-tight">{all[list[i]!]!.q}</p>
          <div className={cn("mt-5 grid grid-cols-2 gap-3 rounded-2xl transition-shadow", flash === true && "shadow-[0_0_0_4px_#6FBF8B]", flash === false && "shadow-[0_0_0_4px_#E0705A]")}>
            <button type="button" onClick={() => say(true)} className="min-h-16 rounded-2xl bg-[#F8EBDD] font-display text-2xl text-[#24130C] active:scale-95">{t("true")}</button>
            <button type="button" onClick={() => say(false)} className="min-h-16 rounded-2xl border-2 border-[#F8EBDD] font-display text-2xl active:scale-95">{t("false")}</button>
          </div>
        </div>
      ) : (
        <div className="mt-5 animate-[hov-fade-in_.5s_both]">
          <p className="font-display text-2xl">{t("score", { n: good, of: list.length })}</p>
          <p className="mt-1 text-[16px] text-white/80">{t(good >= 9 ? "best" : good >= 6 ? "well" : "try")}</p>
          <ul className="mt-5 space-y-4">{list.slice(0, ans.length).map((k, j) => !ans[j] && <li key={k} className="border-l-2 border-[#E8C27A] pl-4 text-[15px] leading-relaxed"><b className="font-medium">{all[k]!.q}</b> <span className="text-[#E8C27A]">{t(RIGHT[k] ? "true" : "false")}.</span> <span className="text-white/80">{all[k]!.a}</span></li>)}</ul>
          <button type="button" onClick={start} className="mt-6 min-h-12 rounded-full bg-[#E8C27A] px-8 text-[16px] text-[#24130C]">{t("again")}</button>
        </div>
      )}
    </div>
  );
}
