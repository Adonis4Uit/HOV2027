"use client";
/**
 * The complete Destiny Matrix (owner, 24/12/2026): an enamel disc with every point, the 64 numbers of the ages on the rim,
 * the colours of the seven chakras, the two lines of the family, money and love. Tap a point for its meaning, tap a number of the
 * rim for the age it rules. Same drawing on the site and in the HOV APP, in the light and in the dark theme.
 */
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import type { Matrix, MatrixPointKey } from "@/lib/numerology";
import { useMatrixLook } from "@/lib/matrix-look";
import { ageAt, ageLine, ageOn, chakraMap, LINES, matrixPro, type AgePoint, type ProKey, type ProMatrix } from "@/lib/matrix-pro";
import { pickLang } from "@/lib/tarot";
import { MatrixDiagram } from "./MatrixDiagram";
import { useOracle } from "./OracleProvider";

export const CHAKRA_TONE = ["#7D50A6", "#4A62B5", "#2E7F98", "#3E8158", "#E3BF4E", "#E08A3E", "#B4363F"] as const;
/** The chakra of each point: day and month from the crown to the heart, the centre, then year and karma to the root. */
export const TONE: Partial<Record<ProKey, string>> = {
  A: CHAKRA_TONE[0], B: CHAKRA_TONE[0], A1: CHAKRA_TONE[1], B1: CHAKRA_TONE[1], A2: CHAKRA_TONE[2], B2: CHAKRA_TONE[2], A3: CHAKRA_TONE[3], B3: CHAKRA_TONE[3],
  E: CHAKRA_TONE[4], C2: CHAKRA_TONE[5], D2: CHAKRA_TONE[5], C: CHAKRA_TONE[6], D: CHAKRA_TONE[6],
};
/** Dark figures on the yellow and on the orange, light ones on the others. */
export const inkOn = (tone?: string) => (tone === CHAKRA_TONE[4] || tone === CHAKRA_TONE[5] ? "#140F18" : "#FBF6EC");

const C = 300, R = 196, RIM = 266, K = Math.SQRT1_2;
const DIR: Record<string, [number, number]> = { A: [-1, 0], B: [0, -1], C: [1, 0], D: [0, 1], F: [-K, -K], G: [K, -K], H: [K, K], I: [-K, K] };
const POS = (() => {
  const p: Partial<Record<ProKey, [number, number, number]>> = { E: [C, C, 31], family: [C + 48, C, 15], common: [C + 78, C, 13] };
  for (const [k, [x, y]] of Object.entries(DIR)) {
    const at = (f: number, r: number): [number, number, number] => [C + x * R * f, C + y * R * f, r];
    p[k as ProKey] = at(1, 26); p[`${k}1` as ProKey] = at(0.765, 18.5); p[`${k}2` as ProKey] = at(0.575, 15);
    if (k === "A" || k === "B") p[`${k}3` as ProKey] = at(0.37, 13.5);
  }
  p.balance = [C + 57, C + 57, 14]; p.money = [C + 86, C + 32, 14]; p.love = [C + 32, C + 86, 14];
  return p;
})();
const PATHS = ["personality", "talent", "money", "love", "karma", "father", "mother"] as const;
const PATH_TONE: Record<(typeof PATHS)[number], string> = { personality: "#B58BDD", talent: "#8EA3F0", money: "#6CC48D", love: "#F07BA8", karma: "#E8705E", father: "#6FB4E8", mother: "#F2A6B8" };
export const BASIC: Partial<Record<ProKey, MatrixPointKey>> = { E: "core", A: "personality", B: "talent", C: "material", D: "karmic", F: "fatherAncestry", G: "motherAncestry", H: "fatherKarma", I: "motherKarma", love: "love", money: "money" };
const on = (r: number, age: number): [number, number] => { const a = Math.PI + (age / 80) * Math.PI * 2; return [C + Math.cos(a) * r, C + Math.sin(a) * r]; };
const years = (n: number) => `${Math.floor(n) || (n % 1 ? "" : 0)}${["", "¼", "½", "¾"][Math.round((n % 1) * 4)]}`;

export function MatrixFull({ m, date, sel, onSel, basic, locked, lit: from, className }: { /** Points to light: the ones the chosen number is made of (F31). */ lit?: ProKey[];
  m: ProMatrix; /** Birth date: the ages with today marked (without it, a couple, the rim has the numbers only). */ date?: string;
  sel: ProKey; onSel: (k: ProKey) => void;
  /** The short matrix: the eleven main points only. */ basic?: boolean; locked?: (k: ProKey) => boolean; className?: string;
}) {
  const t = useTranslations("MatrixPro"), tf = useTranslations("MatrixFull"), lang = pickLang(useLocale());
  const { arcanum } = useOracle();
  const [path, setPath] = useState<(typeof PATHS)[number] | null>(null);
  const [pick, setPick] = useState<AgePoint | null>(null);
  const rim = useMemo(() => ageLine(m), [m]);
  const age = date ? ageOn(date) : null, now = age != null ? ageAt(rim, age).now : null;
  const shown = pick ?? now, keys = (Object.keys(POS) as ProKey[]).filter((k) => !basic || BASIC[k] || from?.includes(k));
  const hot = new Set<ProKey>(path ? LINES[path] : []), fed = new Set<ProKey>(from ?? []);
  const ln = (a: ProKey, b: ProKey, o: number, tone = "#D9B46C", w = 1) => <line key={a + b} x1={POS[a]![0]} y1={POS[a]![1]} x2={POS[b]![0]} y2={POS[b]![1]} stroke={tone} strokeOpacity={o} strokeWidth={w} />;
  const arc = (to: number) => { const [x0, y0] = on(RIM - 21, 0), [x1, y1] = on(RIM - 21, to); return `M${x0} ${y0}A${RIM - 21} ${RIM - 21} 0 ${to > 40 ? 1 : 0} 1 ${x1} ${y1}`; };
  const press = (f: () => void) => ({ role: "button" as const, tabIndex: 0, onClick: f, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } } });
  return (
    <div className={cn("w-full", className)}>
      <svg viewBox="0 0 600 600" className="mx-auto block h-auto w-full max-w-[640px] drop-shadow-[0_24px_50px_rgba(30,14,34,.35)]" role="group" aria-label={t("title")} data-matrix="full">
        <defs>
          <radialGradient id="hov-mf-disc" cx="50%" cy="42%" r="60%"><stop offset="0" stopColor="#34203B" /><stop offset=".62" stopColor="#1B1222" /><stop offset="1" stopColor="#0E0A12" /></radialGradient>
          <linearGradient id="hov-mf-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3DDA4" /><stop offset=".5" stopColor="#B98B45" /><stop offset="1" stopColor="#F0D79A" /></linearGradient>
          <radialGradient id="hov-mf-shine" cx="34%" cy="26%" r="75%"><stop offset="0" stopColor="#fff" stopOpacity=".42" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></radialGradient>
          <marker id="hov-mf-f" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill={PATH_TONE.father} /></marker>
          <marker id="hov-mf-m" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill={PATH_TONE.mother} /></marker>
        </defs>
        <circle cx={C} cy={C} r={297} fill="url(#hov-mf-disc)" stroke="url(#hov-mf-gold)" strokeWidth={4} />
        <circle cx={C} cy={C} r={RIM + 22} fill="none" stroke="#D9B46C" strokeOpacity={0.35} />
        <circle cx={C} cy={C} r={RIM - 21} fill="none" stroke="#D9B46C" strokeOpacity={0.35} />

        {/* The rim: one number every year and a quarter, the age written at every tenth year. */}
        {rim.map((p) => {
          const ten = p.age % 10 === 0, five = p.age % 5 === 0, cur = shown === p, [x, y] = on(RIM, p.age), [tx, ty] = on(RIM - 21, p.age), [ix, iy] = on(RIM - 35, p.age);
          return (
            <g key={p.age} {...press(() => setPick(p))} aria-label={`${years(p.age)} ${t("years")}: ${p.n}`} className="cursor-pointer outline-none [&:focus-visible_circle]:stroke-white">
              <circle cx={x} cy={y} r={13} fill={cur ? "#D9B46C" : "transparent"} />
              {ten ? (
                <><circle cx={x} cy={y} r={15} fill={cur ? "#F3DDA4" : "url(#hov-mf-gold)"} /><text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={15} fontWeight={600} fill="#1B1222">{p.age}</text></>
              ) : (
                <text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={five ? 18 : 15.5} fontWeight={five ? 600 : 400} fill={cur ? "#1B1222" : five ? "#F3DDA4" : "#F3ECE0"} fillOpacity={five || cur ? 1 : 0.8}>{p.n}</text>
              )}
              {!ten && <circle cx={tx} cy={ty} r={five ? 3 : 1.6} fill="#D9B46C" />}
              {five && !ten && <text x={ix} y={iy} dy=".36em" textAnchor="middle" fontSize={13} fill="#D9B46C">{p.age}</text>}
            </g>
          );
        })}
        {age != null && age > 0 && age < 80 && (<><path d={arc(age)} fill="none" stroke="#F3DDA4" strokeWidth={3} strokeLinecap="round" /><circle cx={on(RIM - 21, age)[0]} cy={on(RIM - 21, age)[1]} r={6.5} fill="#F3DDA4" stroke="#1B1222" strokeWidth={2} /></>)}

        {/* The two squares, the cross, the lines of the family. */}
        <g fill="none">
          {([["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"], ["F", "G"], ["G", "H"], ["H", "I"], ["I", "F"]] as [ProKey, ProKey][]).map(([a, b]) => ln(a, b, 0.75, "#D9B46C", 1.3))}
          {ln("A", "C", 0.3)}{ln("B", "D", 0.3)}
          {basic ? <>{ln("F", "H", 0.3)}{ln("G", "I", 0.3)}</> : (
            <>
              <line x1={C - 24} y1={C - 24} x2={POS.F2![0] + 14} y2={POS.F2![1] + 14} stroke={PATH_TONE.father} strokeWidth={1.8} markerEnd="url(#hov-mf-f)" />
              <line x1={C + 24} y1={C + 24} x2={POS.H2![0] - 14} y2={POS.H2![1] - 14} stroke={PATH_TONE.father} strokeWidth={1.8} markerEnd="url(#hov-mf-f)" />
              <line x1={C + 24} y1={C - 24} x2={POS.G2![0] - 14} y2={POS.G2![1] + 14} stroke={PATH_TONE.mother} strokeWidth={1.8} markerEnd="url(#hov-mf-m)" />
              <line x1={C - 24} y1={C + 24} x2={POS.I2![0] + 14} y2={POS.I2![1] - 14} stroke={PATH_TONE.mother} strokeWidth={1.8} markerEnd="url(#hov-mf-m)" />
              <path d={`M${POS.C2![0]} ${POS.C2![1]}L${POS.balance![0]} ${POS.balance![1]}L${POS.D2![0]} ${POS.D2![1]}`} stroke="#F3ECE0" strokeOpacity={0.55} strokeDasharray="4 4" />
            </>
          )}
          {path && LINES[path]!.slice(1).map((k, i) => (POS[k] && POS[LINES[path]![i]!] && (!basic || (BASIC[k] && BASIC[LINES[path]![i]!])) ? ln(LINES[path]![i]!, k, 0.95, PATH_TONE[path], 4) : null))}
        </g>
        {!basic && (<g aria-hidden><text x={C + 39} y={C + 38} textAnchor="middle" fontSize={21} fontWeight={600} fill={PATH_TONE.money}>$</text><path transform={`translate(${C + 19} ${C + 47}) scale(.8)`} d="M12 21C5 15 2 11.5 2 7.8 2 4.7 4.4 2.5 7.2 2.5c1.9 0 3.7 1 4.8 2.7 1.1-1.700 2.9-2.7 4.8-2.7 2.8 0 5.2 2.2 5.2 5.3C22 11.5 19 15 12 21Z" fill={PATH_TONE.love} /></g>)}

        {[...fed].map((k) => (POS[k] && POS[sel] ? <line key={`from-${k}`} x1={POS[k]![0]} y1={POS[k]![1]} x2={POS[sel]![0]} y2={POS[sel]![1]} stroke="#F3DDA4" strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" className="hov-from" /> : null))}
        {keys.map((k) => {
          const [x, y, r] = POS[k]!, tone = TONE[k], mine = sel === k, lit = hot.has(k);
          return (
            <g key={k} {...press(() => { setPick(null); onSel(k); })} aria-pressed={mine} aria-label={`${k} ${m[k]}`} data-k={k} className="cursor-pointer outline-none [&:focus-visible_circle]:stroke-white">
              <circle cx={x} cy={y} r={Math.max(r + 5, 20)} fill="transparent" />
              {fed.has(k) && <circle cx={x} cy={y} r={r + 8} fill="#F3DDA4" fillOpacity={0.28} stroke="#F3DDA4" strokeWidth={3} />}
              {(mine || lit) && <circle cx={x} cy={y} r={r + 5} fill="none" stroke={path && lit ? PATH_TONE[path] : "#F3DDA4"} strokeWidth={2.5} />}
              <circle cx={x} cy={y} r={r} fill={tone ?? "#F6EFE3"} stroke={tone ? "#F3ECE0" : "#B98B45"} strokeOpacity={tone ? 0.55 : 1} strokeWidth={1.4} />
              {tone && <circle cx={x} cy={y} r={r} fill="url(#hov-mf-shine)" />}
              <text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={k === "E" ? 30 : r > 20 ? 25 : r > 16 ? 19 : 16} fontWeight={600} fill={tone ? inkOn(tone) : "#1B1222"}>{m[k]}</text>
              {locked?.(k) && <circle cx={x + r * 0.76} cy={y - r * 0.76} r={5} fill="#F3DDA4" stroke="#1B1222" strokeWidth={1.5} />}
            </g>
          );
        })}
      </svg>

      {shown && (
        <div role="status" className="mx-auto mt-5 flex max-w-[560px] items-center gap-4 border-y border-[color:var(--color-gold,#B98B45)]/35 py-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1B1222] font-display text-xl text-[#F3DDA4]">{shown.n}</span>
          <p className="min-w-0 text-sm leading-relaxed"><span className="block text-xs opacity-70">{tf(pick ? "ageRange" : "ageToday", { a: years(shown.age), b: years(shown.age + 1.25), n: age ?? 0 })}</span><CardName t={arcanum(shown.n).full[lang]} />. {t(`energy.${shown.n}.light`)}</p>
        </div>
      )}
      <p className="mt-3 text-center text-xs opacity-70">{tf("hint")}</p>
      {!basic && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {PATHS.map((p) => (
            <button key={p} type="button" aria-pressed={path === p} onClick={() => { setPath(path === p ? null : p); if (path !== p) onSel(p === "love" ? "love" : LINES[p]![0]!); }} className={cn("inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-[13px] transition", path === p ? "border-current" : "border-current/20 opacity-80 hover:opacity-100")}>
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: PATH_TONE[p] }} />{t(`roles.${p === "love" ? "lovePoint" : p}.title`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The health card: the seven chakras with body, energy and emotions, in the colours of the disc. */
export function MatrixHealth({ m, onSel }: { m: ProMatrix; onSel: (k: ProKey) => void }) {
  const t = useTranslations("MatrixPro"), tf = useTranslations("MatrixFull");
  const { rows, total } = chakraMap(m), from: [ProKey, ProKey][] = [["A", "B"], ["A1", "B1"], ["A2", "B2"], ["A3", "B3"], ["E", "E"], ["C2", "D2"], ["C", "D"]];
  const num = "h-11 w-full rounded-full font-display text-xl hover:bg-current/5";
  return (
    <section className="mx-auto mt-14 max-w-3xl">
      <h3 className="font-display text-3xl">{tf("health")}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("chakraLead")}</p>
      <table className="mt-5 w-full table-fixed border-collapse">
        <thead><tr className="text-xs text-muted"><th className="w-[46%]" /><th className="pb-2 font-normal">{t("chakraBody")}</th><th className="pb-2 font-normal">{t("chakraEnergy")}</th><th className="pb-2 font-normal">{t("chakraEmotion")}</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.k} className="border-t border-hairline">
              <td className="py-2.5 pr-2"><span className="flex items-center gap-3"><span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold" style={{ background: CHAKRA_TONE[i], color: inkOn(CHAKRA_TONE[i]) }}>{i + 1}</span><span className="min-w-0 text-sm leading-snug">{t(`chakras.${r.k}.name`)}<span className="block text-xs text-muted">{t(`chakras.${r.k}.area`)}</span></span></span></td>
              <td className="text-center"><button type="button" className={num} onClick={() => onSel(from[i]![0])}>{r.body}</button></td>
              <td className="text-center"><button type="button" className={num} onClick={() => onSel(from[i]![1])}>{r.energy}</button></td>
              <td className="text-center font-display text-xl text-gold">{r.emotion}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-gold/50 font-display text-xl"><td className="py-3 font-sans text-sm">{t("chakraTotal")}</td><td className="text-center">{total.body}</td><td className="text-center">{total.energy}</td><td className="text-center text-gold">{total.emotion}</td></tr>
        </tbody>
      </table>
    </section>
  );
}

/** «New | Classic», for the visitor (only with the switch `matrixChoice`). */
export function MatrixLookSwitch({ className }: { className?: string }) {
  const tf = useTranslations("MatrixFull"), { look, choice, set } = useMatrixLook();
  if (!choice) return null;
  return (
    <div role="group" aria-label={tf("look")} className={cn("mx-auto flex w-fit rounded-full border border-current/20 p-1 text-[13px]", className)}>
      {(["full", "classic"] as const).map((l) => <button key={l} type="button" aria-pressed={look === l} onClick={() => set(l)} className={cn("min-h-9 rounded-full px-4 transition", look === l ? "bg-[#1B1222] text-[#F3DDA4]" : "opacity-70 hover:opacity-100")}>{tf(l)}</button>)}
    </div>
  );
}

/** The short matrix (site and HOV APP) in the look in use; same props as MatrixDiagram plus the date. */
export function MatrixMap({ date, m, selected, onSelect, locked, lit }: { lit?: ProKey[]; date: string; m: Matrix; selected: MatrixPointKey; onSelect: (k: MatrixPointKey) => void; locked: Set<MatrixPointKey> }) {
  const { look } = useMatrixLook();
  const full = useMemo(() => matrixPro(date), [date]);
  const sel = (Object.keys(BASIC) as ProKey[]).find((k) => BASIC[k] === selected) ?? "E";
  return (
    <div className="w-full">
      <MatrixLookSwitch className="mb-5" />
      {look === "full" ? <MatrixFull m={full} date={date} basic sel={sel} onSel={(k) => BASIC[k] && onSelect(BASIC[k]!)} locked={(k) => !!BASIC[k] && locked.has(BASIC[k]!)} lit={lit} /> : <div className="flex justify-center"><MatrixDiagram m={m} selected={selected} onSelect={onSelect} locked={locked} lit={lit?.map((k) => BASIC[k]).filter((k): k is MatrixPointKey => !!k)} /></div>}
    </div>
  );
}
