"use client";
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { ageAt, ageLine, ageOn, chakraMap, codeOf, couplePro, LINES, matrixPro, relationArcanum, ROLE, yearOf, type ProKey, type ProMatrix } from "@/lib/matrix-pro";
import { pickLang } from "@/lib/tarot";
import { useScrollToResult } from "@/lib/useScrollToResult";
import { ArcanumCard } from "./ArcanumCard";
import { useOracle } from "./OracleProvider";
import { WhereFrom } from "./WhereFrom";
import { MatrixFull, MatrixHealth, MatrixLookSwitch } from "./MatrixFull";
import { MatrixStage } from "./MatrixStage";
import { useMatrixLook } from "@/lib/matrix-look";

const C = 220;
const R = 180;
const D = R * Math.SQRT1_2;
const at = (dx: number, dy: number, f: number): [number, number] => [C + dx * f, C + dy * f];
/** Where every point sits (viewBox 0..440): outside → centre on each line, at 1, .80, .62, .42 of the radius. */
const POS: Partial<Record<ProKey, [number, number]>> = (() => {
  const p: Partial<Record<ProKey, [number, number]>> = { E: [C, C] };
  const dir: Record<string, [number, number]> = { A: [-R, 0], B: [0, -R], C: [R, 0], D: [0, R], F: [-D, -D], G: [D, -D], H: [D, D], I: [-D, D] };
  for (const k of ["A", "B", "C", "D"] as const) {
    const [x, y] = dir[k]!;
    p[k] = at(x, y, 1);
    p[`${k}1` as ProKey] = at(x, y, 0.8);
    p[`${k}2` as ProKey] = at(x, y, 0.62);
    p[`${k}3` as ProKey] = at(x, y, 0.42);
  }
  for (const k of ["F", "G", "H", "I"] as const) {
    const [x, y] = dir[k]!;
    p[k] = at(x, y, 1);
    p[`${k}1` as ProKey] = at(x, y, 0.8);
    p[`${k}2` as ProKey] = at(x, y, 0.62);
  }
  const c2 = p.C2!, d2 = p.D2!;
  const bal: [number, number] = [(c2[0] + d2[0]) / 2 + 18, (c2[1] + d2[1]) / 2 + 18];
  p.balance = bal;
  p.money = [(c2[0] + bal[0]) / 2 + 22, (c2[1] + bal[1]) / 2 - 4];
  p.love = [(d2[0] + bal[0]) / 2 - 4, (d2[1] + bal[1]) / 2 + 22];
  return p;
})();
const BIG = new Set<ProKey>(["A", "B", "C", "D", "E", "F", "G", "H", "I"]);
const PURPOSES: ProKey[] = ["sky", "earth", "personal", "male", "female", "social", "spiritual", "planetary"];
type Tab = "map" | "chakra" | "age" | "code" | "purpose";
const ok = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Destiny Matrix Pro: the full octagram with every point, chakras, age line, «your code», purposes, couple mode. */
export function MatrixPro({ reportHref = "/readings?kind=matrix#reading-matrix" }: { reportHref?: string }) {
  const t = useTranslations("MatrixPro");
  const lang = pickLang(useLocale());
  const { arcanum } = useOracle();
  const birth = useBirth();
  const [mode, setMode] = useState<"solo" | "pair">("solo");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [rel, setRel] = useState("");
  const [name, setName] = useState("");
  const [shown, setShown] = useState<{ a: string; b: string; rel: string; mode: "solo" | "pair" } | null>(null);
  const [sel, setSel] = useState<ProKey>("E");
  const [tab, setTab] = useState<Tab>("map"), [lit, setLit] = useState<ProKey[]>([]);
  const [stage, setStage] = useState(false), in3d = useFeature("matrix3d");
  const { look } = useMatrixLook();
  const [ref, scroll] = useScrollToResult<HTMLDivElement>();
  useEffect(() => {
    if (birth.ready && birth.date) setA((d) => d || birth.date);
  }, [birth.ready, birth.date]);

  const m: ProMatrix | null = useMemo(() => {
    if (!shown) return null;
    return shown.mode === "pair" ? couplePro(shown.a, shown.b) : matrixPro(shown.a);
  }, [shown]);
  const pair = shown?.mode === "pair";
  const today = new Date().toISOString().slice(0, 10);
  const field = "h-12 w-full border-b border-ink bg-transparent text-base focus:outline-none";
  const label = "block text-[11px] tracking-[0.19em] text-muted uppercase";

  return (
    <div>
      <header className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("kicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.8rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      </header>

      <div className="mx-auto mt-8 flex w-fit gap-1 rounded-full border border-hairline p-1">
        {(["solo", "pair"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setMode(k)} className={cn("rounded-full px-5 py-2 text-[11px] tracking-[0.2em] uppercase transition", mode === k ? "bg-ink text-bg" : "text-muted hover:text-ink")}>{t(k)}</button>
        ))}
      </div>

      <form
        className="mx-auto mt-6 grid max-w-3xl grid-cols-1 gap-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok(a) || (mode === "pair" && !ok(b))) return;
          setShown({ a, b, rel: ok(rel) ? rel : "", mode });
          setSel("E");
          setTab("map");
          scroll();
        }}
      >
        <label className="block"><span className={label}>{t("date")}</span><input type="date" required min="1900-01-01" max={today} value={a} onChange={(e) => setA(e.target.value)} className={field} /></label>
        {mode === "solo" ? (
          <label className="block"><span className={label}>{t("name")}</span><input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={field} /></label>
        ) : (
          <label className="block"><span className={label}>{t("dateB")}</span><input type="date" required min="1900-01-01" max={today} value={b} onChange={(e) => setB(e.target.value)} className={field} /></label>
        )}
        {mode === "pair" && (
          <label className="block sm:col-span-2"><span className={label}>{t("relDate")}</span><input type="date" min="1900-01-01" max={today} value={rel} onChange={(e) => setRel(e.target.value)} className={field} /></label>
        )}
        <button type="submit" className="inline-flex h-12 items-center justify-center gap-3 bg-ink px-8 text-[11px] tracking-[0.28em] text-bg uppercase hover:bg-plum sm:col-span-2 sm:justify-self-center">
          <Icon name="matrix" className="h-4 w-4" /> {t("calculate")}
        </button>
      </form>

      {m && shown && stage && <MatrixStage m={m} date={pair ? undefined : shown.a} lang={lang} sel={sel} onSel={setSel} onClose={() => setStage(false)} />}
      {m && shown && (
        <div ref={ref} data-print-area className="mt-14 scroll-mt-[var(--hov-header-h)]" key={JSON.stringify(shown)}>
          {name && !pair && <p className="mb-4 text-center font-display text-2xl">{name}</p>}
          {pair && <p className="mx-auto mb-6 max-w-2xl text-center text-sm leading-relaxed text-muted">{t("pairLead")}</p>}
          <nav className="hov-bleed hov-x mb-8 flex justify-start gap-2 overflow-x-auto [scrollbar-width:none] sm:justify-center-safe">
            {(["map", "chakra", ...(pair ? [] : ["age"]), "code", "purpose"] as Tab[]).map((k) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={cn("shrink-0 border px-4 py-2 text-[11px] tracking-[0.16em] uppercase transition", tab === k ? "border-gold bg-gold/10" : "border-hairline text-muted hover:text-ink")}>
                {t(`tab${k[0]!.toUpperCase()}${k.slice(1)}` as "tabMap")}
              </button>
            ))}
          </nav>

          {tab === "map" && (
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
              <div className="flex flex-col items-center">
                <MatrixLookSwitch className="mb-5" />
                {look === "full" ? <MatrixFull m={m} date={pair ? undefined : shown.a} sel={sel} onSel={setSel} lit={lit} /> : <><Octagram m={m} sel={sel} onSel={setSel} /><p className="mt-3 text-xs text-muted">{t("tapHint")}</p></>}
                {in3d && <button type="button" onClick={() => setStage(true)} className="group mt-5 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#0F0C16] px-6 text-[11px] tracking-[0.22em] text-[#F3ECE0] uppercase shadow-[0_18px_40px_-20px_rgba(155,107,255,.8)] transition hover:bg-plum">
                  <span aria-hidden className="relative flex h-5 w-5 items-center justify-center"><span className="absolute inset-0 animate-ping rounded-full bg-[#9B6BFF]/40" /><Icon name="matrix" className="relative h-4 w-4 text-[#C6A15B]" /></span>
                  {t("stageOpen")}
                </button>}
              </div>
              <PointPanel m={m} k={sel} onSel={setSel} lang={lang} card={arcanum(m[sel])} date={pair ? undefined : shown.a} onLight={setLit} />
            </div>
          )}

          {tab === "map" && look === "full" && <MatrixHealth m={m} onSel={(k) => { setSel(k); scroll(); }} />}
          {tab === "chakra" && <ChakraTable m={m} />}
          {tab === "age" && !pair && <AgeLine m={m} date={shown.a} onPick={(n) => { const k = (Object.keys(m) as ProKey[]).find((x) => m[x] === n); if (k) { setSel(k); setTab("map"); } }} />}
          {tab === "code" && <CodeView m={m} />}
          {tab === "purpose" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PURPOSES.map((k) => (
                <button key={k} type="button" onClick={() => { setSel(k); setTab("map"); }} className="border border-hairline p-5 text-left transition hover:border-gold">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="text-[11px] tracking-[0.19em] text-gold uppercase">{t(`roles.${ROLE[k]}.title`)}</span>
                    <span className="font-display text-3xl">{m[k]}</span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{t(`roles.${ROLE[k]}.text`)}</p>
                  <p className="mt-3 text-sm">{t(`energy.${m[k]}.light`)}</p>
                </button>
              ))}
            </div>
          )}

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {!pair && (
              <div className="border border-hairline p-5">
                <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{t("year", { year: new Date().getFullYear() })}</p>
                <p className="mt-2 font-display text-3xl">{yearOf(shown.a, new Date().getFullYear())} · <CardName t={arcanum(yearOf(shown.a, new Date().getFullYear())).full[lang]} /></p>
                <p className="mt-2 text-sm text-muted">{t(`energy.${yearOf(shown.a, new Date().getFullYear())}.advice`)}</p>
              </div>
            )}
            {pair && shown.rel && (
              <div className="border border-hairline p-5">
                <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{t("relation")}</p>
                <p className="mt-2 font-display text-3xl">{relationArcanum(shown.rel)} · <CardName t={arcanum(relationArcanum(shown.rel)).full[lang]} /></p>
                <p className="mt-2 text-sm text-muted">{t("relationText")}</p>
              </div>
            )}
            <div className="flex flex-col justify-between gap-4 border border-gold/50 bg-gold/5 p-5">
              <p className="text-sm leading-relaxed text-muted">{t("disclaimer")}</p>
              <Link href={reportHref} className="inline-flex h-11 w-fit items-center gap-3 bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("report")} <Icon name="arrow" className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Octagram({ m, sel, onSel }: { m: ProMatrix; sel: ProKey; onSel: (k: ProKey) => void }) {
  const t = useTranslations("MatrixPro");
  const p = (k: ProKey) => POS[k]!;
  const ln = (x: ProKey, y: ProKey, o = 1) => <line x1={p(x)[0]} y1={p(x)[1]} x2={p(y)[0]} y2={p(y)[1]} opacity={o} />;
  const hot = new Set(Object.values(LINES).find((l) => l.includes(sel)) ?? [sel]);
  return (
    <svg viewBox="0 0 440 440" className="h-auto w-full max-w-[560px] text-ink" role="group" aria-label={t("title")}>
      <g fill="none" stroke="currentColor" strokeWidth="0.8" className="text-gold">
        <circle cx={C} cy={C} r={R + 20} strokeDasharray="1 5" opacity={0.5} />
        {ln("A", "B")}{ln("B", "C")}{ln("C", "D")}{ln("D", "A")}
        {ln("F", "G")}{ln("G", "H")}{ln("H", "I")}{ln("I", "F")}
        {ln("A", "C", 0.35)}{ln("B", "D", 0.35)}{ln("F", "H", 0.25)}{ln("G", "I", 0.25)}
        {ln("C2", "D2", 0.6)}{ln("C2", "money", 0.6)}{ln("D2", "love", 0.6)}
      </g>
      {(Object.keys(POS) as ProKey[]).map((k) => {
        const [x, y] = p(k);
        const big = BIG.has(k);
        const r = k === "E" ? 22 : big ? 16 : 11;
        const on = sel === k;
        return (
          <g key={k} role="button" tabIndex={0} aria-label={`${k} ${m[k]}`} onClick={() => onSel(k)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSel(k)} className="cursor-pointer outline-none">
            <circle cx={x} cy={y} r={r + 6} fill="transparent" />
            <circle cx={x} cy={y} r={r} className={cn("transition-colors", on ? "fill-gold stroke-gold" : hot.has(k) ? "fill-gold/25 stroke-gold" : "fill-bg stroke-gold/70")} strokeWidth={on ? 2 : 1} />
            <text x={x} y={y} dy="0.35em" textAnchor="middle" className={cn("font-mono", on ? "fill-bg" : "fill-current")} fontSize={k === "E" ? 15 : big ? 12 : 9}>{m[k]}</text>
            {big && k !== "E" && <text x={x} y={y + r + 11} textAnchor="middle" className="fill-current opacity-50" fontSize="8">{k}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function PointPanel({ m, k, onSel, lang, card, date, onLight }: { date?: string; onLight: (ks: ProKey[]) => void; m: ProMatrix; k: ProKey; onSel: (k: ProKey) => void; lang: "pl" | "en" | "it"; card: ReturnType<ReturnType<typeof useOracle>["arcanum"]> }) {
  const t = useTranslations("MatrixPro");
  const role = ROLE[k];
  const n = m[k];
  const line = Object.values(LINES).find((l) => l.includes(k));
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-[170px_1fr] lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)]" key={k}>
      <ArcanumCard a={card} lang={lang} className="hov-rise mx-auto w-[170px] sm:mx-0" sizes="170px" />
      <div className="hov-rise min-w-0">
        <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{k.length <= 2 ? `${k} · ` : ""}{t(`roles.${role}.title`)}</p>
        <h3 className="mt-2 font-display text-3xl leading-tight">{card.numeral} · <CardName t={card.full[lang]} /></h3>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t(`roles.${role}.text`)}</p>
        <WhereFrom m={m} k={k} date={date} onLight={onLight} onSel={onSel} className="mt-3" />
        <dl className="mt-5 space-y-3 text-[15px] leading-relaxed">
          {(["light", "shadow", "advice"] as const).map((f) => (
            <div key={f}><dt className="text-[11px] tracking-[0.19em] text-muted uppercase">{t(f)}</dt><dd className="mt-0.5">{t(`energy.${n}.${f}`)}</dd></div>
          ))}
        </dl>
        {line && line.length > 1 && (
          <div className="mt-5">
            <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("line")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {line.map((x) => (
                <button key={x} type="button" onClick={() => onSel(x)} className={cn("border px-3 py-1.5 font-mono text-xs transition", x === k ? "border-gold bg-gold/10" : "border-hairline text-muted hover:text-ink")}>{x.length <= 2 ? x : t(`roles.${ROLE[x]}.title`)} · {m[x]}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChakraTable({ m }: { m: ProMatrix }) {
  const t = useTranslations("MatrixPro");
  const { rows, total } = chakraMap(m);
  const cell = "px-3 py-3 text-center font-mono";
  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-5 text-center text-sm leading-relaxed text-muted">{t("chakraLead")}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-hairline text-[11px] tracking-[0.16em] text-muted uppercase">
              <th className="px-3 py-2 text-left font-normal" />
              <th className="px-3 py-2 font-normal">{t("chakraBody")}</th><th className="px-3 py-2 font-normal">{t("chakraEnergy")}</th><th className="px-3 py-2 font-normal">{t("chakraEmotion")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.k} className="border-b border-hairline">
                <td className="px-3 py-3"><span className="flex items-center gap-3"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: ["#9B6BFF", "#4B6BFF", "#3FB6E0", "#3FBF7F", "#E8C547", "#F08A3C", "#D9463B"][i] }} /><span><span className="block">{t(`chakras.${r.k}.name`)}</span><span className="block text-xs text-muted">{t(`chakras.${r.k}.area`)}</span></span></span></td>
                <td className={cell}>{r.body}</td><td className={cell}>{r.energy}</td><td className={cn(cell, "text-gold")}>{r.emotion}</td>
              </tr>
            ))}
            <tr className="text-[11px] tracking-[0.16em] uppercase"><td className="px-3 py-3 text-muted">{t("chakraTotal")}</td><td className={cell}>{total.body}</td><td className={cell}>{total.energy}</td><td className={cn(cell, "text-gold")}>{total.emotion}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AgeLine({ m, date, onPick }: { m: ProMatrix; date: string; onPick: (n: number) => void }) {
  const t = useTranslations("MatrixPro");
  const line = useMemo(() => ageLine(m), [m]);
  const age = ageOn(date);
  const { now, next } = ageAt(line, age);
  const box = useRef<HTMLDivElement>(null);
  // The strip opens on today's age, not on birth.
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>("[data-now]");
    if (box.current && el) box.current.scrollLeft = el.offsetLeft - box.current.clientWidth / 2 + el.clientWidth / 2;
  }, [now]);
  return (
    <div>
      <p className="mb-5 text-center text-sm leading-relaxed text-muted">{t("ageLead")}</p>
      <div className="mx-auto mb-6 grid max-w-2xl grid-cols-2 gap-3 text-center">
        <div className="border border-gold/60 bg-gold/5 p-4"><p className="text-[11px] tracking-[0.19em] text-gold uppercase">{t("ageNow", { age })}</p><p className="mt-1 font-display text-3xl">{now.n}</p><p className="mt-1 text-xs text-muted">{t(`energy.${now.n}.light`)}</p></div>
        <div className="border border-hairline p-4"><p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("ageNext", { age: Math.ceil(next.age) })}</p><p className="mt-1 font-display text-3xl">{next.n}</p><p className="mt-1 text-xs text-muted">{t(`energy.${next.n}.light`)}</p></div>
      </div>
      <div ref={box} className="relative hov-bleed hov-x overflow-x-auto pb-3">
        <ol className="flex w-max gap-1.5">
          {line.map((p) => {
            const cur = p === now;
            return (
              <li key={p.age}>
                <button type="button" data-now={cur || undefined} onClick={() => onPick(p.n)} title={`${p.age} ${t("years")}`} className={cn("flex w-11 flex-col items-center border py-2 transition", cur ? "border-gold bg-gold/15" : p.key ? "border-ink/40" : "border-hairline", "hover:border-gold")}>
                  <span className="font-mono text-sm">{p.n}</span>
                  <span className="mt-1 text-[11px] text-muted">{Number.isInteger(p.age) ? p.age : p.age.toFixed(1).replace(".0", "")}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function CodeView({ m }: { m: ProMatrix }) {
  const t = useTranslations("MatrixPro");
  const { repeated, missing } = codeOf(m);
  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-6 text-center text-sm leading-relaxed text-muted">{t("codeLead")}</p>
      <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{t("repeated")}</p>
      {repeated.length ? (
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {repeated.map((r) => (
            <li key={r.n} className="border border-hairline p-4">
              <p className="flex items-baseline justify-between"><span className="font-display text-3xl">{r.n}</span><span className="font-mono text-sm text-gold">{t("times", { n: r.times })}</span></p>
              <p className="mt-1 text-sm">{t(`energy.${r.n}.light`)}</p>
              <p className="mt-1 text-xs text-muted">{t(`energy.${r.n}.advice`)}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-muted">{t("none")}</p>}
      {missing.length > 0 && (
        <>
          <p className="mt-8 text-[11px] tracking-[0.19em] text-muted uppercase">{t("missing")}</p>
          <p className="mt-3 flex flex-wrap gap-2">{missing.map((n) => <span key={n} title={t(`energy.${n}.light`)} className="border border-hairline px-3 py-1 font-mono text-xs text-muted">{n}</span>)}</p>
        </>
      )}
    </div>
  );
}
