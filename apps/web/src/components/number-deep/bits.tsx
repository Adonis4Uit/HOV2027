"use client";
// N89: small pieces shared by the pages that go to the bottom of the numbers.
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { type Step, talkPairs } from "@/lib/number-deep";
import { numberBond } from "@/lib/numerology";

export const TITLE: Record<Step["k"], string> = { life: "lifePath", expression: "expression", soul: "soulUrge", mask: "personality", birthday: "birthday", year: "personalYear", maturity: "" };
/** The name of a position, as on the page of numerology. */
export function usePlace() { const t = useTranslations("Numerology.numbers"), tn = useTranslations("NumberChart"); return (k: Step["k"]) => (k === "maturity" ? tn("maturity") : t(`${TITLE[k]}.title` as "lifePath.title")); }
export const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** Fills {a} {b} {n}…; in Italian «e» before another «e» becomes «ed». */
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? "")).replace(/ e (espressione)/g, " ed $1");
export const BOND = { same: "#F6E3B8", friends: "#C9A46A", challenge: "#D9788A", neutral: "#8b7f8c" } as const;

const AT: Partial<Record<Step["k"], [number, number]>> = { life: [200, 200], expression: [200, 58], soul: [330, 128], mask: [330, 272], year: [200, 342], birthday: [70, 272], maturity: [70, 128] };
/** Her numbers joined by lines: gold where they help each other, red and broken where they quarrel. */
export function Web({ steps, on, go, label }: { steps: Step[]; on?: string; go?: (id: string) => void; label?: (k: Step["k"]) => string }) {
  const pairs = talkPairs(steps);
  return (
    <svg viewBox="0 0 400 400" className="w-full overflow-visible" aria-hidden={go ? undefined : true} role={go ? "group" : undefined}>
      <circle cx="200" cy="200" r="171" fill="none" stroke="#C9A46A" strokeOpacity=".18" />
      {pairs.map((p) => { const a = AT[p.a]!, b = AT[p.b]!, bond = numberBond(p.x, p.y), id = `${p.a}-${p.b}`, dim = !!on && on !== id; return <line key={id} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={BOND[bond]} strokeWidth={on === id ? 5 : bond === "neutral" ? 1.5 : 2.6} strokeDasharray={bond === "challenge" ? "3 8" : undefined} strokeLinecap="round" opacity={dim ? 0.22 : 0.95} className="transition-opacity" />; })}
      {steps.filter((s) => AT[s.k]).map((s) => { const [x, y] = AT[s.k]!, big = s.k === "life", r = big ? 46 : 33, dim = !!on && !on.split("-").includes(s.k); return <g key={s.k} opacity={dim ? 0.35 : 1} className="transition-opacity"><circle cx={x} cy={y} r={r} fill={big ? "#C9A46A" : "#1d1420"} stroke="#C9A46A" strokeWidth="1.6" /><text x={x} y={y + (big ? 17 : 12)} textAnchor="middle" fontSize={big ? 50 : 34} fill={big ? "#1A0A14" : "#F3E9DD"} className="font-display">{s.n}</text>{label && <text x={x} y={y + r + 20} textAnchor="middle" fontSize="14.5" fill="#F3E9DD" stroke="#17101c" strokeWidth="6" paintOrder="stroke" strokeLinejoin="round">{label(s.k)}</text>}</g>; })}
    </svg>
  );
}
/** One way a number was reached: 24 → 6. */
export function Path({ p, className }: { p: number[]; className?: string }) { return <span className={cn("whitespace-nowrap tabular-nums", className)}>{p.map((n, i) => <span key={i}>{i > 0 && <span aria-hidden className="mx-1.5 opacity-55">→</span>}<span className={i === p.length - 1 ? "text-gold" : undefined}>{n}</span></span>)}</span>; }
