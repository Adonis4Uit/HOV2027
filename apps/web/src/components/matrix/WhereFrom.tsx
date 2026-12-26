"use client";
// F31 (switch «matrixFrom»): the calculation behind a number of the Matrix; while it is open the points it is made of light up on the drawing.
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { down, litFor, type Source, wayTo } from "@/lib/matrix-from";
import { type ProKey, type ProMatrix, ROLE } from "@/lib/matrix-pro";
import { track } from "@/lib/track";

/** Every point with a name one can find on the drawing. */
export function usePointName() {
  const t = useTranslations("MatrixFrom"), r = useTranslations("MatrixPro.roles");
  return (k: Source): string => {
    if (k === "day" || k === "month" || k === "year") return t(k);
    const inner = /^([A-I])([123])$/.exec(k);
    if (inner) return t("step", { name: t(`at.${inner[1] as "A"}`), n: Number(inner[2]) });
    return /^[A-I]$/.test(k) ? t(`at.${k as "A"}`) : r(`${ROLE[k]}.title` as "centre.title");
  };
}

export function WhereFrom({ m, k, date, onLight, onSel, can, app, className }: { m: ProMatrix; k: ProKey; date?: string; /** Which points to light up. */ onLight?: (ks: ProKey[]) => void; onSel?: (k: ProKey) => void; /** Points one can open here. */ can?: (k: ProKey) => boolean; app?: boolean; className?: string }) {
  const t = useTranslations("MatrixFrom"), on = useFeature("matrixFrom"), name = usePointName(), id = useId(), [open, setOpen] = useState(false), way = useMemo(() => wayTo(m, k, date), [m, k, date]);
  useEffect(() => { onLight?.(open ? litFor(k) : []); }, [open, k]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onLight?.([]), []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!on || !way.length) return null;
  const gold = app ? "text-[color:var(--app-gold)]" : "text-gold", line = app ? "border-white/15" : "border-hairline", three = k === "A" || k === "B" || k === "C";
  return (
    <div className={className} data-print-hide>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => { setOpen(!open); if (!open) track("matrix.from"); }} className={cn("inline-flex min-h-12 items-center gap-2.5 text-left text-[16.5px] underline decoration-1 underline-offset-[7px]", gold)}>{t("open")}<Icon name="arrow" className={cn("h-3.5 w-3.5 shrink-0 transition-transform", open ? "-rotate-90" : "rotate-90")} /></button>
      {open && (
        <div id={id} className="hov-rise mt-3">
          <ol className={cn("border-b", line)}>
            {way.map((s, i) => {
              const last = i === way.length - 1, path = down(s.sum), digits = s.from[0]?.k === "year";
              return (
                <li key={s.k} className={cn("border-t py-4", line)}>
                  <p className={cn("text-[15.5px]", last ? "" : "opacity-75")}>{name(s.k)}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2.5 font-display text-[1.5rem] leading-none tabular-nums">
                    {s.from.map((f, j) => {
                      const key = f.k as ProKey, tap = !digits && f.k !== "day" && f.k !== "month" && !!onSel && (can?.(key) ?? true), box = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-2.5";
                      return <span key={`${f.k}${j}`} className="inline-flex items-center gap-2">{j > 0 && <span aria-hidden className="opacity-60">+</span>}{tap ? <button type="button" onClick={() => onSel!(key)} title={name(f.k)} aria-label={`${name(f.k)}: ${f.n}`} className={cn(box, "border-current/40 transition-colors hover:border-current", gold)}>{f.n}</button> : <span title={name(f.k)} className={cn(box, line)}>{f.n}</span>}</span>;
                    })}
                    {(s.from.length > 1 || path.length > 1) && path.map((n, j) => <span key={j} className="inline-flex items-center gap-2"><span aria-hidden className="opacity-60">{j ? "→" : "="}</span><span className={cn(j === path.length - 1 && gold)}>{n}</span></span>)}
                  </p>
                  {!digits && s.from.length > 1 && <p className="mt-2.5 text-[15.5px] leading-snug opacity-75">{s.from.map((f) => name(f.k)).join(" + ")}</p>}
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-[15.5px] leading-relaxed opacity-75">{t(way.some((s) => s.sum > 22) ? "over" : three ? "date" : "why")}</p>
        </div>
      )}
    </div>
  );
}
