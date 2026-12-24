"use client";
// Lesson mode of the matrix (idea 27): ten steps with the visitor's own date, each with the rule, the sum written out and the
// meaning, so that anyone who studied the method can check it.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { cn } from "@/lib/cn";
import { matrixPro, type ProKey } from "@/lib/matrix-pro";

const STEPS = ["A", "B", "C", "D", "E", "F", "money", "love", "personal", "social"] as const;
type Step = (typeof STEPS)[number];
const ROLE: Record<Step, string> = { A: "personality", B: "talent", C: "money", D: "karma", E: "centre", F: "father", money: "moneyPoint", love: "lovePoint", personal: "personal", social: "social" };
const XY: [ProKey, number, number][] = [["A", 30, 150], ["B", 150, 30], ["C", 270, 150], ["D", 150, 270], ["F", 65, 65], ["G", 235, 65], ["H", 235, 235], ["I", 65, 235], ["E", 150, 150], ["C2", 205, 150], ["D2", 150, 205], ["balance", 186, 186], ["money", 210, 178], ["love", 178, 210]];
const HOT: Record<Step, ProKey[]> = { A: ["A"], B: ["B"], C: ["C"], D: ["A", "B", "C", "D"], E: ["A", "B", "C", "D", "E"], F: ["F", "G", "H", "I"], money: ["C", "E", "C2", "balance", "money"], love: ["D", "E", "D2", "balance", "love"], personal: ["A", "B", "C", "D"], social: ["F", "G", "H", "I"] };
/** «7 + 7 + 19 = 33 → 3 + 3 = 6» */
function sum(...x: number[]) { let s = x.reduce((a, b) => a + b, 0), out = x.length > 1 ? `${x.join(" + ")} = ${s}` : String(s); while (s > 22) { const d = String(s).split("").map(Number); s = d.reduce((a, b) => a + b, 0); out += ` → ${d.join(" + ")} = ${s}`; } return out; }

export function MatrixLesson({ app }: { app?: boolean }) {
  const t = useTranslations("MatrixLesson"), tr = useTranslations("MatrixPro.roles"), te = useTranslations("MatrixPro.energy");
  const birth = useBirth();
  const [date, setDate] = useState(""), [i, setI] = useState(0);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date), use = ok ? date : "1992-06-23", m = matrixPro(use), k = STEPS[i]!, hot = HOT[k];
  const [y, mo, d] = use.split("-").map(Number) as [number, number, number], yy = String(y).split("").map(Number), last = i === STEPS.length - 1;
  const rows: string[] = { A: [sum(d)], B: [String(mo)], C: [sum(...yy)], D: [sum(m.A, m.B, m.C)], E: [sum(m.A, m.B, m.C, m.D)], F: [sum(m.A, m.B), sum(m.B, m.C), sum(m.C, m.D), sum(m.D, m.A)], money: [sum(m.C, m.E), sum(m.C2, m.D2), sum(m.C2, m.balance)], love: [sum(m.D, m.E), sum(m.C2, m.D2), sum(m.D2, m.balance)], personal: [sum(m.B, m.D), sum(m.A, m.C), sum(m.sky, m.earth)], social: [sum(m.F, m.H), sum(m.G, m.I), sum(m.male, m.female), sum(m.personal, m.social)] }[k];
  const value = { A: m.A, B: m.B, C: m.C, D: m.D, E: m.E, F: m.F, money: m.money, love: m.love, personal: m.personal, social: m.social }[k];
  return (
    <div>
      <h2 className="font-display text-[clamp(2.1rem,4.6vw,3.6rem)] leading-[0.98]">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{t("lead")}</p>
      <label className="mt-6 block max-w-xs text-[15px]">{t("date")}<input type="date" value={date} min="1900-01-01" onChange={(e) => { setDate(e.target.value); offerBirth(e.target.value); }} className="mt-1.5 h-12 w-full rounded-xl border border-hairline bg-surface px-4 text-[16px] outline-none focus:border-gold" /></label>
      {!ok && <p className="mt-2 text-[13px] text-muted">{t("example")}</p>}
      <div className="mt-8 grid items-center gap-8 rounded-[24px] border border-hairline bg-surface p-5 md:grid-cols-[minmax(0,420px)_minmax(0,1fr)] md:gap-14 md:p-10">
        <svg viewBox="0 0 300 300" role="img" aria-label={t(`names.${k}`)} className="mx-auto w-full max-w-[420px]">
          <g fill="none" stroke="var(--color-gold)" strokeOpacity=".4"><path d="M30 150 150 30 270 150 150 270Z" /><path d="M65 65H235V235H65Z" /><path d="M30 150H270M150 30V270M65 65 235 235M235 65 65 235" strokeOpacity=".18" /><path d="M205 150 150 205" strokeDasharray="3 3" /></g>
          {XY.map(([p, x, yv]) => { const on = hot.includes(p), small = ["C2", "D2", "balance", "money", "love"].includes(p), main = p === k || (k === "F" && "FGHI".includes(p)), r = p === "E" ? 21 : small ? 10.5 : 17; if (small && !on) return null; return <g key={p} style={{ transition: "opacity .5s" }} opacity={on ? 1 : 0.32}><circle cx={x} cy={yv} r={r} fill={main ? "#7A1E4E" : app ? "#10131F" : "var(--color-bg)"} stroke="var(--color-gold)" strokeWidth={on ? 1.8 : 1} /><text x={x} y={yv} dy=".35em" textAnchor="middle" fontSize={small ? 9.5 : 14} fill={main ? "#fff" : "currentColor"} className="font-display">{m[p]}</text></g>; })}
        </svg>
        <div key={k} aria-live="polite" className="hov-two-in min-w-0">
          <p className="text-[15px] text-muted">{t("step", { n: i + 1, total: STEPS.length })}</p>
          <h3 className="mt-1 font-display text-[clamp(1.8rem,3.6vw,2.7rem)] leading-tight">{t(`names.${k}`)}</h3>
          <p className="mt-4 text-[16px] leading-relaxed"><span className="text-gold">{t("rule")}.</span> {t(`rules.${k}`)}</p>
          <ul className="mt-4 space-y-1.5 font-mono text-[15px] tabular-nums">{rows.map((r, j) => <li key={j} className={cn(j === rows.length - 1 && "text-gold")}>{r}</li>)}</ul>
          <p className="mt-5 text-[16px] leading-relaxed"><span className="text-gold">{t("yours")}: {value}.</span> {tr(`${ROLE[k]}.text` as "centre.text")} {te(`${value}.light` as "1.light")}</p>
          <div className="mt-7 flex gap-3"><button type="button" disabled={!i} onClick={() => setI(i - 1)} className="min-h-12 rounded-full border border-hairline px-6 text-[15px] hover:border-gold disabled:opacity-35">{t("prev")}</button><button type="button" onClick={() => setI(last ? 0 : i + 1)} className="min-h-12 rounded-full bg-[#7A1E4E] px-7 text-[15px] text-white hover:bg-[#8f2a5e]">{last ? t("end") : t("next")}</button></div>
        </div>
      </div>
    </div>
  );
}
