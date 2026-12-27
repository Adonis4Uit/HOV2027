"use client";
import { CardName } from "@/components/matrix/CardName";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { ReportListen } from "@/components/reports/ReportListen";
import { Icon } from "@/components/icons/Icon";
import type { DeepTexts } from "@/lib/brain/matrix-deep";
import { cn } from "@/lib/cn";
import { clashes, nowOf, STORY } from "@/lib/matrix-deep";
import { codeOf, type ProKey, type ProMatrix, ROLE } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { DoorCard, full, put, Quiet, split, useArc, useDay, useRole } from "./bits";
import { useLocale } from "next-intl";

export type PartProps = { x: DeepTexts; m: ProMatrix; date: string; now: Date; app?: boolean };
const LEAD = "mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85", H3 = "font-display text-[clamp(1.6rem,3.6vw,2.1rem)] leading-tight";

/** E59: eight parts in one story. A card that comes back shows another of its sides. */
const TELL: Record<(typeof STORY)[number], [string, string]> = { A: ["is", "plus"], E: ["is", "plus"], B: ["gift", "sl"], love: ["li", "love"], money: ["mi", "money"], D: ["lesson", "kn"], F: ["family", "wa"], personal: ["purpose", "pd"] };
export function StoryPart({ x, m, app, date }: PartProps) {
  const t = useTranslations("MatrixDeep"), lang = useLocale(), arc = useArc(), role = useRole(), day = useDay(), [busy, setBusy] = useState(false), line = lineOf(app);
  const parts = STORY.map((k, i) => {
    const n = m[k], before = STORY.slice(0, i).filter((q) => m[q] === n), again = before.length > 0, bridge = x.say[`story.${i + 1}.${(n + i) % 2 ? "b" : "a"}`]!.replace("{n}", `«${arc.name(n)}»`);
    // A and E share the text «who it is»: at the second meeting the other one is told.
    const twice = before.some((q) => TELL[q][0] === TELL[k][0]), f = TELL[k][twice ? 1 : 0], own = x.arc[n]!;
    return { k, n, bridge, again: again ? x.say["story.again"]!.replace("{n}", `«${arc.name(n)}»`) : "", body: full(own[f] ?? own.is!) };
  });
  const pdf = async () => {
    setBusy(true);
    try {
      const { downloadPdf } = await import("@/lib/pdf/download"), body = [...parts.map((p) => `## ${role(ROLE[p.k])}: ${arc.label(p.n)}\n\n${p.bridge}${p.again ? ` ${p.again}` : ""}\n\n${p.body}`), x.say["story.end"]].join("\n\n");
      await downloadPdf({ title: t("tab.story"), kicker: "House of Venus", subtitle: day(date), body, footer: "House of Venus · houseofvenus.pl", file: "house-of-venus-matrix-story" }); track("mdeep.pdf");
    } finally { setBusy(false); }
  };
  return (
    <section>
      <h2 className={H2}>{t("storyT")}</h2><p className={LEAD}>{t("storyX")}</p>
      <div className="mt-6"><ReportListen blocks={parts.map((p) => `${p.bridge} ${p.again} ${p.body}`)} lang={lang} app={app} title={t("listen")} /></div>
      <ol className="mt-10 max-w-3xl">{parts.map((p, i) => (
        <li key={p.k} className="relative grid grid-cols-[76px_minmax(0,1fr)] gap-x-6 pb-11 sm:grid-cols-[116px_minmax(0,1fr)] sm:gap-x-9">
          {i < parts.length - 1 && <span aria-hidden className="absolute top-[116px] bottom-0 left-[38px] w-px bg-gold/40 sm:top-[176px] sm:left-[58px]" />}
          <DoorCard n={p.n} app={app} sizes="120px" className="relative" />
          <div className="min-w-0"><p className="text-[15.5px] text-gold">{role(ROLE[p.k])}</p><p className="mt-1 font-display text-[clamp(1.35rem,3vw,1.75rem)] leading-snug">{p.bridge}</p>{p.again && <p className="mt-2 text-[17px] leading-relaxed opacity-75">{p.again}</p>}<p className="mt-3 text-[18px] leading-[1.7]">{p.body}</p></div>
        </li>))}</ol>
      <p className={cn("max-w-3xl border-t pt-7 font-display text-[clamp(1.5rem,3.4vw,2rem)] leading-snug", line)}>{x.say["story.end"]}</p>
      <button type="button" disabled={busy} onClick={() => void pdf()} className={cn(GOLD_BTN, "mt-7")}><Icon name="journal" className="h-4 w-4" />{t(busy ? "making" : "pdf")}</button>
    </section>
  );
}

/** E61: the age, the year, the month and the day together. */
export function NowPart({ x, date, now, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), day = useDay(), fmt = useFormatter(), o = nowOf(date, now), line = lineOf(app), a = x.arc[o.at.n]!, born = new Date(`${date}T12:00:00`), turn = Math.floor(o.age / 80) * 80;
  const when = (age: number) => { const d = new Date(born); d.setMonth(d.getMonth() + Math.round((turn + age) * 12)); return d; }, from = when(o.at.age), to = when(o.next.age < o.at.age ? 80 : o.next.age), done = Math.min(1, Math.max(0, (+now - +from) / (+to - +from)));
  const my = (d: Date) => day(d, { month: "long", year: "numeric" });
  const rows = [{ k: "year", n: o.year, name: String(now.getFullYear()), s: x.arc[o.year]!.year }, { k: "month", n: o.month, name: day(now, { month: "long" }), s: x.arc[o.month]!.mn }, { k: "day", n: o.day, name: day(now, { weekday: "long", day: "numeric", month: "long" }), s: x.arc[o.day]!.dy }];
  return (
    <section>
      <h2 className={H2}>{t("nowT")}</h2><p className={LEAD}>{t("nowX")}</p>
      <div className="mt-10 grid items-center gap-x-10 gap-y-7 rounded-[26px] bg-[#141a33] p-6 text-[#F3E9DD] sm:p-10 md:grid-cols-[minmax(0,210px)_minmax(0,1fr)]">
        <DoorCard n={o.at.n} app={app} sizes="210px" className="mx-auto w-full max-w-[180px] md:max-w-none" />
        <div className="min-w-0"><p className="text-[16.5px] text-[#E8CB8F]">{t("age", { n: o.age })}</p><h3 className="mt-1 font-display text-[clamp(1.9rem,4.6vw,2.9rem)] leading-[1.02]"><CardName t={arc.name(o.at.n)} /></h3><p className="mt-4 text-[18px] leading-relaxed">{full(a.plus!)}</p><p className="mt-3 text-[17px] leading-relaxed text-white/75">{t("watch")} {full(a.minus!.replace(/^./, (c) => c.toLowerCase()))}</p>
          <div className="mt-6" role="img" aria-label={t("until", { a: my(from), b: my(to) })}><div className="h-1.5 rounded-full bg-white/15"><div className="h-full rounded-full bg-[#C9A46A]" style={{ width: `${Math.round(done * 100)}%` }} /></div><div className="mt-2 flex justify-between gap-4 text-[15px] text-white/70"><span>{my(from)}</span><span className="text-right">{my(to)}</span></div></div>
          <p className="mt-4 text-[16.5px] leading-relaxed text-white/85">{t("then", { name: arc.name(o.next.n) })}</p></div>
      </div>
      <ol className={cn("mt-10 border-b", line)}>{rows.map((r) => (
        <li key={r.k} className={cn("grid grid-cols-[72px_minmax(0,1fr)] gap-x-6 border-t py-7 sm:grid-cols-[92px_190px_minmax(0,1fr)] sm:gap-x-8", line)}><DoorCard n={r.n} app={app} sizes="96px" className="row-span-2 sm:row-span-1" /><div className="min-w-0"><p className="text-[16px] text-gold first-letter:uppercase">{r.name}</p><h3 className="font-display text-[1.45rem] leading-tight"><CardName t={arc.name(r.n)} /></h3></div><p className="mt-2 min-w-0 text-[17.5px] leading-relaxed sm:mt-0">{r.s}</p></li>))}</ol>
      <p className="mt-9 max-w-3xl font-display text-[clamp(1.4rem,3vw,1.85rem)] leading-snug">{new Set([o.at.n, o.year, o.month, o.day]).size < 4 ? t("nowSame") : t("nowAll", { list: fmt.list([arc.name(o.at.n), arc.name(o.year), arc.name(o.month)], { type: "conjunction" }) })}</p>
    </section>
  );
}

/** E62: three roads, on points that so far had only a short card. */
export function RoadsPart({ x, m, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), line = lineOf(app);
  const R = [{ k: "money", steps: [["in", m.C2, "mi"], ["out", m.C1, "mo"], ["do", m.money, "md"]] }, { k: "love", steps: [["seek", m.D2, "li"], ["shut", m.D1, "lo"], ["do", m.love, "ld"]] }, { k: "aim", steps: [["p40", m.personal, "purpose"], ["p60", m.social, "purpose"], ["p80", m.spiritual, "purpose"]] }] as const;
  return (
    <section>
      <h2 className={H2}>{t("roadsT")}</h2><p className={LEAD}>{t("roadsX")}</p>
      <div className="mt-10 space-y-16">{R.map((r) => (
        <section key={r.k}><h3 className="font-display text-[clamp(1.9rem,4.4vw,2.7rem)] leading-tight">{t(`road.${r.k}`)}</h3>
          <ol className={cn("mt-6 grid border-b md:grid-cols-3 md:border-b-0", line)}>{r.steps.map(([s, n, f], i) => (
            <li key={s} className={cn("grid grid-cols-[84px_minmax(0,1fr)] gap-5 border-t py-6 md:block md:border-t-0 md:py-0", line, i > 0 ? "md:border-l md:pl-7" : "", i < 2 && "md:pr-7")}><DoorCard n={n} app={app} sizes="130px" className="md:w-[120px]" />
              <div className="min-w-0 md:mt-5"><h4 className="text-[16px] text-gold">{t(`step.${s}`)}</h4><p className="mt-1 font-display text-[1.4rem] leading-tight"><CardName t={arc.name(n)} /></p><p className="mt-2 text-[17px] leading-relaxed">{x.arc[n]![f]}</p>{r.k === "aim" && <p className="mt-3 text-[16.5px] leading-relaxed opacity-80">{x.arc[n]!.pd}</p>}</div></li>))}</ol></section>))}</div>
    </section>
  );
}

/** E63: role, pace and the kind of boss. */
export function WorkPart({ x, m, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), [head, role] = split(x.arc[m.C]!.ro!), [h2, pace] = split(x.arc[m.C3]!.pa!);
  return (
    <section>
      <h2 className={H2}>{t("workT")}</h2><p className={LEAD}>{t("workX")}</p>
      <div className="mt-9 grid gap-5 lg:grid-cols-2">
        <article className="grid gap-x-10 gap-y-6 rounded-[26px] bg-[#F4ECDF] p-6 text-[#2A1A20] sm:p-10 md:grid-cols-[170px_minmax(0,1fr)] lg:col-span-2"><DoorCard n={m.C} app={app} sizes="180px" className="w-[150px] md:w-full" /><div className="min-w-0"><p className="text-[16px] text-[#8a5a2c]">{head} · <CardName t={arc.name(m.C)} /></p><p className="mt-3 font-display text-[clamp(1.6rem,3.6vw,2.3rem)] leading-[1.14]">{role}</p><p className="mt-5 text-[17px] leading-relaxed">{t("withGift", { gift: x.arc[m.B]!.gift!.replace(/^./, (c) => c.toLowerCase()).replace(/[.]$/, "") })}</p></div></article>
        {([[h2, pace, m.C3], [t("boss"), x.arc[m.D3]!.bo!, m.D3]] as const).map(([h, s, n], i) => <article key={i} className={cn("rounded-[26px] border p-6 sm:p-8", lineOf(app))}><div className="flex items-center gap-4"><DoorCard n={n} app={app} sizes="64px" className="w-[58px] shrink-0" /><div className="min-w-0"><h3 className="font-display text-[1.6rem] leading-tight">{h}</h3><p className="text-[15.5px] opacity-70"><CardName t={arc.name(n)} /></p></div></div><p className="mt-5 text-[17.5px] leading-relaxed">{s}</p></article>)}
      </div>
    </section>
  );
}

/** E64: two points that pull in different directions, and how to make them agree. */
export function ClashPart({ x, m, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), role = useRole(), all = clashes(m), [i, setI] = useState(0), c = all[i] ?? all[0];
  if (!c) return <section><h2 className={H2}>{t("clashT")}</h2><p className={LEAD}>{t("clashNone")}</p></section>;
  const Side = ({ k, n, end }: { k: ProKey; n: number; end?: boolean }) => <div className={cn("min-w-0", end && "text-right")}><DoorCard n={n} app={app} sizes="180px" className={cn("w-full max-w-[150px]", end && "ml-auto")} /><p className="mt-4 text-[15.5px] text-[#E8CB8F]">{role(ROLE[k])}</p><h3 className="font-display text-[clamp(1.4rem,3.6vw,2rem)] leading-tight"><CardName t={arc.name(n)} /></h3><p className="mt-3 text-[17px] leading-relaxed"><span className="text-white/65">{t("wants")}</span> {full(x.arc[n]!.wa!)}</p><p className="mt-1.5 text-[17px] leading-relaxed"><span className="text-white/65">{t("fears")}</span> {full(x.arc[n]!.fe!)}</p></div>;
  return (
    <section>
      <h2 className={H2}>{t("clashT")}</h2><p className={LEAD}>{t("clashX")}</p>
      {all.length > 1 && <div role="group" aria-label={t("clashPick")} className="mt-7 flex flex-wrap gap-2.5">{all.map((q, j) => <button key={j} type="button" aria-pressed={q === c} onClick={() => setI(j)} className={cn("min-h-12 rounded-full border px-5 text-[16px]", q === c ? "border-gold bg-gold/15" : cn(lineOf(app), "hover:border-gold"))}><CardName t={arc.name(q.x)} /> / <CardName t={arc.name(q.y)} /></button>)}</div>}
      <div key={i} className="hov-two-in mt-8 overflow-hidden rounded-[26px] bg-[#2a1026] text-[#F3E9DD]">
        <div className="relative grid grid-cols-2 gap-6 p-6 sm:gap-12 sm:p-10"><span aria-hidden className="absolute top-9 left-1/2 h-32 w-px sm:top-10 sm:bottom-10 sm:h-auto rotate-[7deg] bg-[#C9A46A]/45" /><Side k={c.a} n={c.x} /><Side k={c.b} n={c.y} end /></div>
        <div className="border-t border-white/12 p-6 sm:p-10"><p className="max-w-3xl text-[18px] leading-relaxed">{x.say[`clash.${c.key}.q`]}</p><h4 className="mt-7 text-[16.5px] text-[#E8CB8F]">{t("agree")}</h4><p className="mt-2 max-w-3xl font-display text-[clamp(1.5rem,3.4vw,2.05rem)] leading-snug">{x.say[`clash.${c.key}.d`]}</p></div>
      </div>
    </section>
  );
}

/** E65: the three cards of the karmic tail, what comes back and how it comes undone. */
export function KnotPart({ x, m, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), tail = [m.D, m.D1, m.D2], kinds = new Set(tail).size, say = x.say[kinds === 1 ? "knot.one" : kinds === 2 ? "knot.two" : "knot.three"];
  // The same card twice: the second time it says its shadow in everyday life.
  const rows = [{ k: "root", n: m.D, s: x.arc[m.D]!.kn }, { k: "daily", n: m.D1, s: m.D1 === m.D ? full([x.arc[m.D1]!.ss0, x.arc[m.D1]!.ss1].join("; ").replace(/^./, (c) => c.toUpperCase())) : x.arc[m.D1]!.kn }, { k: "out", n: m.D2, s: m.D2 === m.D || m.D2 === m.D1 ? x.arc[m.D]!.un : `${x.arc[m.D]!.un} ${x.arc[m.D2]!.un}` }];
  return (
    <section>
      <h2 className={H2}>{t("knotT")}</h2><p className={LEAD}>{say}</p>
      <div className="relative mt-10">
        <svg viewBox="0 0 900 120" preserveAspectRatio="none" aria-hidden className="hidden h-24 w-full md:block"><path d="M40 60C200 60 250 6 330 40S430 112 360 104 250 30 430 24 620 60 860 60" fill="none" stroke="#C9A46A" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg>
        <ol className="grid gap-10 md:grid-cols-3 md:gap-9">{rows.map((r) => <li key={r.k} className="grid grid-cols-[96px_minmax(0,1fr)] gap-5 md:block"><DoorCard n={r.n} app={app} sizes="150px" className="md:w-[130px]" /><div className="min-w-0 md:mt-5"><h3 className={H3}>{t(`knot.${r.k as "root"}`)}</h3><p className="mt-1 text-[16px] text-gold"><CardName t={arc.name(r.n)} /></p><p className="mt-3 text-[17.5px] leading-relaxed">{r.s}</p></div></li>)}</ol>
      </div>
    </section>
  );
}

/** E68: ten signals of one arcanum: which ones are true this week. Nothing is kept. */
export function LightPart({ x, m, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), code = codeOf(m), mine = [...new Set([m.A, m.E, m.B, m.C, m.D, ...code.repeated.map((r) => r.n)])].slice(0, 7), [n, setN] = useState(m.A), [ok, setOk] = useState<Set<string>>(new Set());
  const list = [0, 1, 2, 3, 4].flatMap((i) => (["sl", "ss"] as const).map((k) => `${k}${i}`)).sort((a, b) => ((a.charCodeAt(1) * 7 + Number(a[2]) * 13 + n) % 11) - ((b.charCodeAt(1) * 7 + Number(b[2]) * 13 + n) % 11)), up = [...ok].filter((k) => k.startsWith("sl")).length, down = ok.size - up;
  return (
    <section>
      <h2 className={H2}>{t("lightT")}</h2><p className={LEAD}>{t("lightX")}</p>
      <div role="group" aria-label={t("lightPick")} className="-mx-5 mt-7 flex gap-3 overflow-x-auto px-5 py-2 lg:mx-0 lg:px-0">{mine.map((k) => <button key={k} type="button" aria-pressed={k === n} aria-label={arc.label(k)} onClick={() => { setN(k); setOk(new Set()); }} className={cn("w-[74px] shrink-0 rounded-[10px] transition", k === n ? "-translate-y-1 ring-2 ring-gold ring-offset-4 ring-offset-transparent" : "opacity-60 hover:opacity-100")}><DoorCard n={k} app sizes="80px" /></button>)}</div>
      <h3 className={cn(H3, "mt-7")}><CardName t={arc.name(n)} /></h3><p className="mt-1 text-[16.5px] opacity-75">{t("lightHow")}</p>
      <ul className={cn("mt-5 grid border-b md:grid-cols-2 md:gap-x-10", lineOf(app))}>{list.map((k) => { const y = ok.has(k), s = x.arc[n]![k]!; return <li key={k} className={cn("border-t", lineOf(app))}><button type="button" aria-pressed={y} onClick={() => setOk((o) => { const c = new Set(o); if (y) c.delete(k); else c.add(k); return c; })} className="flex min-h-15 w-full items-center gap-4 py-3 text-left text-[17.5px] leading-snug"><span aria-hidden className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-colors", y ? (k.startsWith("sl") ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-[#6d3b57] bg-[#6d3b57] text-white") : "border-current opacity-40")}>{y && <Icon name="check" className="h-3.5 w-3.5" />}</span><span className="first-letter:uppercase">{s}</span></button></li>; })}</ul>
      <div aria-live="polite" className="mt-8 min-h-32">{ok.size > 0 && <><div aria-hidden className="flex h-3 max-w-xl overflow-hidden rounded-full"><span className="bg-[#C9A46A] transition-[flex-grow] duration-500" style={{ flexGrow: up }} /><span className="bg-[#6d3b57] transition-[flex-grow] duration-500" style={{ flexGrow: down }} /></div><p className="mt-4 max-w-2xl font-display text-[clamp(1.4rem,3vw,1.85rem)] leading-snug">{t(up > down ? "moreLight" : up < down ? "moreShadow" : "even", { a: up, b: down })}</p><p className="mt-2 max-w-2xl text-[17.5px] leading-relaxed">{up > down ? x.arc[n]!.gift : x.arc[n]!.un}</p></>}</div>
      <Quiet>{t("lightKeep")}</Quiet>
    </section>
  );
}
export { put };
