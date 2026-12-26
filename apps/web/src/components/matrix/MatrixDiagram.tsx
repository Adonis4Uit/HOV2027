"use client";
import type { Matrix, MatrixPointKey } from "@/lib/numerology";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

const C = 200;
const R = 150;
const Dg = 106;
/** Where each point sits on the octagram (viewBox 0..400). */
export const POS: Partial<Record<MatrixPointKey, [number, number]>> = {
  personality: [C - R, C],
  talent: [C, C - R],
  material: [C + R, C],
  karmic: [C, C + R],
  core: [C, C],
  fatherAncestry: [C - Dg, C - Dg],
  motherAncestry: [C + Dg, C - Dg],
  fatherKarma: [C + Dg, C + Dg],
  motherKarma: [C - Dg, C + Dg],
  love: [C + 45, C + 85],
  money: [C + 85, C + 45],
};

export function MatrixDiagram({ m, selected, onSelect, locked, lit }: { lit?: MatrixPointKey[]; m: Matrix; selected: MatrixPointKey; onSelect: (k: MatrixPointKey) => void; locked: Set<MatrixPointKey> }) {
  const t = useTranslations("Matrix");
  const p = (k: MatrixPointKey) => POS[k]!;
  const line = (a: MatrixPointKey, b: MatrixPointKey, cls = "") => <line x1={p(a)[0]} y1={p(a)[1]} x2={p(b)[0]} y2={p(b)[1]} className={cls} />;
  return (
    <svg viewBox="0 0 400 400" className="h-auto w-full max-w-[520px]" role="group" aria-label={t("diagram")}>
      <g fill="none" stroke="currentColor" strokeWidth="0.8" className="text-gold/60">
        <circle cx={C} cy={C} r={R + 22} strokeDasharray="1 5" className="hov-orbit-slow" style={{ transformOrigin: "200px 200px" }} />
        {line("personality", "talent")}{line("talent", "material")}{line("material", "karmic")}{line("karmic", "personality")}
        {line("fatherAncestry", "motherAncestry")}{line("motherAncestry", "fatherKarma")}{line("fatherKarma", "motherKarma")}{line("motherKarma", "fatherAncestry")}
        {line("personality", "material", "opacity-40")}{line("talent", "karmic", "opacity-40")}
        {line("fatherAncestry", "fatherKarma", "opacity-25")}{line("motherAncestry", "motherKarma", "opacity-25")}
      </g>
      {(Object.keys(POS) as MatrixPointKey[]).map((k, i) => {
        const [x, y] = p(k);
        const big = k === "core";
        const corner = ["personality", "talent", "material", "karmic"].includes(k);
        const r = big ? 30 : corner ? 22 : 17;
        const active = selected === k;
        return (
          <g
            key={k}
            role="button"
            tabIndex={0}
            aria-pressed={active}
            aria-label={`${t(`points.${k}.title`)}: ${m[k]}`}
            onClick={() => onSelect(k)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(k)}
            className="cursor-pointer outline-none [&:focus-visible_circle]:stroke-ink"
            style={{ animation: `hov-pop 700ms ${200 + i * 60}ms both cubic-bezier(.2,.8,.2,1)`, transformOrigin: `${x}px ${y}px` }}
          >
            <circle cx={x} cy={y} r={r + 6} className={cn("fill-transparent transition-all", active && "fill-gold/15", lit?.includes(k) && "fill-gold/30 stroke-gold")} strokeWidth={2} />
            <circle cx={x} cy={y} r={r} strokeWidth={active ? 1.8 : 1} className={cn("transition-colors", big ? "fill-ink stroke-gold" : active ? "fill-gold stroke-gold" : "fill-bg stroke-gold")} />
            <text x={x} y={y} dy="0.36em" textAnchor="middle" className={cn("font-display select-none", big ? "fill-bg text-[22px]" : corner ? "text-[17px]" : "text-[13px]", active && !big ? "fill-bg" : !big && "fill-ink")}>
              {m[k]}
            </text>
            {locked.has(k) && !active && <circle cx={x + r * 0.75} cy={y - r * 0.75} r={4} className="fill-gold" />}
          </g>
        );
      })}
    </svg>
  );
}
