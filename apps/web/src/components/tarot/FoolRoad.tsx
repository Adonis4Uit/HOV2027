"use client";
// E41 (switch «foolRoad»): the Fool walks past the twenty-one Major Arcana, each card asks one question; the answers become a booklet to read, download and keep.
import { Speak } from "@/components/ui/Speak";
import { CardName } from "@/components/matrix/CardName";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2, Kept, lineOf, MiniCard, Opening, useCardName } from "@/components/mine/kit";
import type { FoolStop } from "@/lib/brain/tarot-fool";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { track } from "@/lib/track";

const MAX = 1500, ALL = 21;
type A = { a: string };
/** The road seen from above: `cols` stops in a row, then it turns back. */
function plan(cols: number) {
  const rows = Math.ceil(ALL / cols), H = rows === 1 ? 26 : rows * 26;
  const at = Array.from({ length: ALL }, (_, i) => { const r = Math.floor(i / cols), c = i % cols, x = ((r % 2 ? cols - 1 - c : c) + 0.5) * (100 / cols), y = rows === 1 ? 13 + Math.sin(i * 0.9) * 6 : r * 26 + 13 + Math.sin(c * 1.3) * 3; return { x: +x.toFixed(2), y: +y.toFixed(2) }; });
  let d = `M${at[0]!.x} ${at[0]!.y}`;
  for (let i = 1; i < ALL; i++) { const p = at[i - 1]!, q = at[i]!, turn = i % cols === 0; if (turn) { const s = p.x > 50 ? 1 : -1, out = +(p.x + s * (50 / cols) * 1.1).toFixed(2); d += `C${out} ${p.y} ${out} ${q.y} ${q.x} ${q.y}`; } else { const m = +((p.x + q.x) / 2).toFixed(2); d += `C${m} ${p.y} ${m} ${q.y} ${q.x} ${q.y}`; } }
  return { at, d, H };
}
const WIDE = plan(ALL), TALL = plan(7);

function Road({ wide, now, done, go, label }: { wide?: boolean; now: number; done: Set<number>; go: (n: number) => void; label: (n: number) => string }) {
  const { at, d, H } = wide ? WIDE : TALL, me = at[now - 1]!, hgt = wide ? 120 : 246;
  return (
    <div className={cn("relative w-full", wide ? "hidden lg:block" : "lg:hidden")} style={{ height: hgt }}>
      <svg viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full"><path d={d} fill="none" stroke="#C9A46A" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
      {at.map((p, i) => { const n = i + 1, on = n === now, ok = done.has(n); return (
        <button key={n} type="button" onClick={() => go(n)} aria-current={on ? "step" : undefined} aria-label={label(n)} className="group absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${p.x}%`, top: `${(p.y / H) * 100}%` }}>
          <span className={cn("grid h-8 w-8 place-items-center rounded-full border text-[14px] leading-none transition-colors", ok ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-[#C9A46A]/60 bg-[#21101c] text-[#E8CB8F] group-hover:bg-[#3a1a31]", on && "ring-2 ring-[#F6E3B8] ring-offset-2 ring-offset-[#21101c]")}>{n}</span></button>); })}
      <span aria-hidden className="pointer-events-none absolute w-6 -translate-x-1/2 transition-[left,top] duration-1000 ease-out motion-reduce:transition-none" style={{ left: `${me.x}%`, top: `calc(${(me.y / H) * 100}% - 54px)` }}><MiniCard c={{ n: 22 }} sizes="40px" alt={false} className="rounded-[3px]" /></span>
    </div>
  );
}

export function FoolRoad({ road, app }: { road: FoolStop[]; app?: boolean }) {
  const t = useTranslations("FoolRoad"), tm = useTranslations("Mine"), fmt = useFormatter(), { items, put, drop, where, signed } = useItems<A>("fool"), { arcanum, lang } = useCardName(), line = lineOf(app);
  const box = useRef<HTMLElement>(null), book = useRef<HTMLElement>(null), [now, setNow] = useState(0), [text, setText] = useState(""), [state, setState] = useState<"" | "ok" | "bad">(""), [push, setPush] = useState(false), [busy, setBusy] = useState(false), [old, setOld] = useState(0), [sure, setSure] = useState(false);
  // Every journey has its number: «2.7» is the seventh card of the second one.
  const trips = useMemo(() => { const m = new Map<number, Map<number, { a: string; at: string }>>(); for (const x of items ?? []) { const [k, n] = x.ref.split(".").map(Number); if (!k || !n || n > ALL || !x.data.a) continue; m.set(k, (m.get(k) ?? new Map()).set(n, { a: x.data.a, at: x.at })); } return m; }, [items]);
  const last = Math.max(1, ...trips.keys()), [fresh, setFresh] = useState(0), trip = fresh || last, mine = trips.get(trip) ?? new Map<number, { a: string; at: string }>(), done = new Set(mine.keys()), next = Array.from({ length: ALL }, (_, i) => i + 1).find((n) => !done.has(n)) ?? ALL;
  const name = (n: number) => arcanum(n).full[lang], stop = road[now - 1], begun = done.size > 0, whole = done.size === ALL;
  const keep = useCallback(async (n: number, v: string) => { const a = v.trim().slice(0, MAX); if (a === (mine.get(n)?.a ?? "")) return true; const ok = a ? await put(`${trip}.${n}`, { a }) : (await drop(`${trip}.${n}`), true); setState(ok ? "ok" : "bad"); return ok; }, [mine, put, drop, trip]);
  const go = (n: number, move = true) => { if (now && now !== n) void keep(now, text); setNow(n); setText(mine.get(n)?.a ?? ""); setPush(false); setState(""); if (move) window.setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  const on = async () => { if (!now || !(await keep(now, text))) return; if (!done.size) track("fool.start"); if (now === ALL) { track("fool.end"); window.setTimeout(() => book.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); return; } go(now + 1); };
  // What is written stays also when the page is closed in the middle of a sentence.
  useEffect(() => { if (!now) return; const h = window.setTimeout(() => void keep(now, text), 1500); return () => window.clearTimeout(h); }, [now, text, keep]);
  const shown = old ? trips.get(old) ?? mine : mine, pages = [...shown].sort((a, b) => a[0] - b[0]), days = pages.map(([, x]) => x.at.slice(0, 10)).sort(), day = (d: string) => fmt.dateTime(new Date(`${d}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric" });
  const pdf = async () => {
    setBusy(true);
    try {
      const [{ downloadPdf }, { pictureBytes, cardBlock, own }] = await Promise.all([import("@/lib/pdf/download"), import("@/lib/pdf/card-bytes")]), images: Record<string, Uint8Array> = {};
      await Promise.all(pages.map(async ([n]) => { const s = arcanum(n).image, b = await pictureBytes(typeof s === "string" ? s : (s?.src ?? "")); if (b) images[`c${n}`] = b; }));
      const body = [t("bookLead"), ...pages.map(([n, x]) => cardBlock({ img: images[`c${n}`] && `c${n}`, k: `${n} · ${name(n)}`, t: road[n - 1]!.ask, lines: [own(x.a)] }))].filter(Boolean).join("\n\n");
      await downloadPdf({ title: t("bookT"), kicker: "House of Venus", subtitle: days.length ? (days[0] === days.at(-1) ? day(days[0]!) : `${day(days[0]!)} – ${day(days.at(-1)!)}`) : "", body, images, footer: "House of Venus · houseofvenus.pl", file: "house-of-venus-fool" }); track("fool.pdf");
    } finally { setBusy(false); }
  };
  const again = () => { setFresh(last + (trips.has(last) ? 1 : 0)); setOld(0); setNow(1); setText(""); setSure(false); setState(""); window.setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  return (
    <div className="space-y-20 md:space-y-28">
      <Opening title={t("title")} lead={t("lead")} glow="#574018" art={<div aria-hidden className="relative mx-auto w-[56%] max-w-[250px] lg:w-[70%] lg:max-w-[290px]"><span className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,#C9A46A33,transparent_65%)]" /><MiniCard c={{ n: 22 }} sizes="290px" alt={false} className="hov-rise rotate-[4deg]" /></div>}>
        <button type="button" disabled={!items} onClick={() => go(whole ? 1 : next)} className={cn(GOLD_BTN, "mt-8")}>{t(whole ? "reread" : begun ? "resume" : "start", { n: next })}<Icon name="arrow" className="h-4 w-4" /></button>
        <p className="mt-5 max-w-md text-[16px] leading-relaxed text-white/70">{begun && !whole ? t("soFar", { n: done.size }) : t("pace")}</p>
      </Opening>

      {stop && <section ref={box} className="scroll-mt-24 overflow-hidden rounded-[26px] bg-[#21101c] text-[#F3E9DD]">
        <div className="px-2 pt-10 sm:px-6 lg:px-8"><Road now={now} done={done} go={go} label={(n) => `${n}. ${name(n)}`} /><Road wide now={now} done={done} go={go} label={(n) => `${n}. ${name(n)}`} /></div>
        <div key={now} className="grid items-start gap-x-14 gap-y-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:p-14 lg:pt-10">
          <div className="hov-rise mx-auto w-[56%] max-w-[230px] lg:w-full lg:max-w-none"><MiniCard c={{ n: now }} sizes="320px" /></div>
          <div className="min-w-0">
            <p className="text-[16.5px] text-[#E8CB8F]">{t("stop", { n: now, card: name(now) })}</p>
            <p className="mt-4 max-w-2xl text-[18px] leading-relaxed text-white/85">{stop.scene}</p>
            <label htmlFor="fool-answer" className="mt-7 block max-w-2xl font-display text-[clamp(1.75rem,4.8vw,2.7rem)] leading-[1.08] text-balance">{stop.ask}</label>
            <textarea id="fool-answer" rows={6} maxLength={MAX} value={text} onChange={(e) => { setText(e.target.value); setState(""); }} placeholder={t("here")} className="mt-6 block w-full resize-y rounded-[14px] border-0 px-5 py-3 text-[18px] leading-[36px] text-[#2A1A20] shadow-[0_24px_50px_-26px_rgba(0,0,0,.9)] outline-none placeholder:text-[#2A1A20]/45 focus-visible:ring-2 focus-visible:ring-[#C9A46A]" style={{ background: "repeating-linear-gradient(#FBF5EA 0 35px, #d9c8ac 35px 36px)", backgroundPosition: "0 12px", backgroundAttachment: "local" }} /><Speak value={text} max={MAX} onText={(v) => { setText(v); setState(""); }} />
            <div className="mt-3 flex min-h-8 flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[15.5px] text-white/65"><button type="button" aria-expanded={push} onClick={() => setPush(!push)} className="min-h-11 text-[#E8CB8F] underline underline-offset-[6px]">{t("help")}</button><span role="status">{state === "ok" ? t("kept") : state === "bad" ? tm("failed") : text.length > MAX - 300 ? t("left", { n: MAX - text.length }) : ""}</span></div>
            {push && <p className="hov-rise mt-1 max-w-2xl text-[17px] leading-relaxed text-white/90">{stop.push}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" onClick={() => void on()} className={GOLD_BTN}>{t(now === ALL ? "end" : text.trim() ? "on" : "skip")}<Icon name="arrow" className="h-4 w-4" /></button>{now > 1 && <button type="button" onClick={() => go(now - 1)} className="min-h-12 text-[16.5px] underline underline-offset-[6px]">{t("back")}</button>}</div>
          </div>
        </div>
      </section>}

      {(pages.length > 0 || trips.size > 0) && <section ref={book} className="scroll-mt-24">
        <h2 className={H2}>{t("bookT")}</h2>
        <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t(shown.size === ALL ? "bookDone" : "bookX", { n: shown.size })}{days.length > 0 && ` ${days[0] === days.at(-1) ? day(days[0]!) : t("dates", { a: day(days[0]!), b: day(days.at(-1)!) })}.`}</p>
        {trips.size > 1 && <div role="group" aria-label={t("trips")} className="mt-6 flex flex-wrap gap-2.5">{[...trips.keys()].sort((a, b) => b - a).map((k) => { const act = (old || trip) === k; return <button key={k} type="button" aria-pressed={act} onClick={() => setOld(k)} className={cn("min-h-12 rounded-full border px-5 text-[16px]", act ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{t("trip", { n: k })}</button>; })}</div>}
        {shown.size === ALL && <div className="mt-9 grid gap-6 md:grid-cols-2">{([["first", 1], ["last", ALL]] as const).map(([k, n]) => <blockquote key={k} className="rounded-[24px] bg-[#F4ECDF] p-6 text-[#2A1A20] sm:p-9"><p className="text-[16px] text-[#8a5a2c]">{t(k)}</p><p className="mt-3 font-display text-[clamp(1.4rem,3vw,1.9rem)] leading-snug whitespace-pre-line [overflow-wrap:anywhere]">{shown.get(n)!.a}</p></blockquote>)}</div>}
        <ol className={cn("mt-10 border-b", line)}>{pages.map(([n, x]) => <li key={n} className={cn("grid grid-cols-[64px_minmax(0,1fr)] gap-x-5 border-t py-7 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-x-9", line)}><MiniCard c={{ n }} sizes="100px" alt={false} /><div className="min-w-0 max-w-3xl"><p className="text-[15.5px] text-gold">{n}. <CardName t={name(n)} /></p><h3 className="mt-1 font-display text-[clamp(1.35rem,3vw,1.7rem)] leading-tight">{road[n - 1]!.ask}</h3><p className="mt-3 text-[17.5px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{x.a}</p>{(old || trip) === trip && <button type="button" onClick={() => go(n)} className="mt-2 min-h-11 text-[15.5px] underline underline-offset-[6px] opacity-75 hover:text-gold">{t("edit")}</button>}</div></li>)}</ol>
        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">{pages.length > 0 && <button type="button" disabled={busy} onClick={() => void pdf()} className={GOLD_BTN}><Icon name="journal" className="h-4 w-4" />{t(busy ? "making" : "pdf")}</button>}{begun && <button type="button" onClick={() => (sure ? again() : setSure(true))} onBlur={() => setSure(false)} className="min-h-12 text-[16.5px] underline underline-offset-[6px]">{t(sure ? "againSure" : "again")}</button>}</div>
        <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/fool" : "/tarot/fool"} className="mt-6" />
      </section>}
    </div>
  );
}
