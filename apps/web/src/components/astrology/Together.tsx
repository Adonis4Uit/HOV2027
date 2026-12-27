"use client";
import { useFeature } from "@/components/ui/SiteUi";
import { MirrorRoom } from "./MirrorRoom";
import { type Element, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { ELEMENT_ICONS, Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { CoupleWeek } from "@/components/cycles/CoupleWeek";
import { bridgeColour } from "@/components/venus/DateNight";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { natalChart } from "@/lib/offline/chart";
import { PALETTES } from "@/lib/style";
import { supabaseBrowser } from "@/lib/supabase/client";
import { areasOf, compare, groupElements, isMinor, KINDS, type Kind, type SynChart, type SynPoint } from "@/lib/synastry";
import { track } from "@/lib/track";
import { PairWheel, TONE_COLOUR } from "./PairWheel";

type Row = { id: number; name: string; date: string; time: string; city: CityOption | null };
type Saved = { id: string; label: string; birth_date: string; birth_time: string | null; birth_city_id: number | null };
type Done = { name: string; date: string; chart: SynChart };
const MAX = 6;
const okDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number(d.slice(0, 4)) >= 1900 && Date.parse(d) <= Date.now();
const ELS: Element[] = ["fire", "earth", "air", "water"];
const EL_COLOUR: Record<Element, string> = { fire: "#C9562B", earth: "#7A8B4F", air: "#9FB0BF", water: "#6FA3B5" };

/** Two charts, or a group of up to six: every planet against every planet, by area of life, and how to dress together. */
export function Together({ signs, signsIn, links, app }: { app?: boolean; signs: Record<Sign, string>; signsIn: Record<Sign, string>; links: { dateNight: boolean; matrix: boolean } }) {
  const t = useTranslations("Together");
  const ts2 = useTranslations("Scenes2.room");
  const room = useFeature("mirrorRoom");
  const te = useTranslations("Calculator.elements");
  const { user, profile } = useAuth();
  const birth = useBirth();
  const seq = useRef(3);
  const [kind, setKind] = useState<Kind>("couple");
  const [rows, setRows] = useState<Row[]>([{ id: 1, name: "", date: "", time: "", city: null }, { id: 2, name: "", date: "", time: "", city: null }]);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [done, setDone] = useState<Done[] | null>(null);
  const [pick, setPick] = useState<[number, number]>([0, 1]);
  const out = useRef<HTMLDivElement>(null);
  const set = (id: number, p: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));

  // The first person is the visitor, when their birth data are already known; nothing typed is replaced.
  useEffect(() => {
    if (!birth.ready || !birth.date) return;
    setRows((r) => (r[0] && !r[0].date ? [{ ...r[0], name: r[0].name || (profile?.full_name ?? "").split(" ")[0] || "", date: birth.date, time: birth.time, city: birth.city }, ...r.slice(1)] : r));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birth.ready, birth.date, birth.city?.id]);
  useEffect(() => {
    if (!user) return;
    void supabaseBrowser().from("saved_charts").select("id, label, birth_date, birth_time, birth_city_id").order("created_at", { ascending: false }).limit(40).then(({ data }) => setSaved((data ?? []) as Saved[]));
  }, [user]);
  const take = async (id: number, s: Saved) => {
    set(id, { name: s.label, date: s.birth_date, time: s.birth_time?.slice(0, 5) ?? "", city: null });
    if (!s.birth_city_id) return;
    try {
      const c = ((await (await fetch(`/api/cities?id=${s.birth_city_id}`)).json()).cities?.[0] ?? null) as CityOption | null;
      if (c) set(id, { city: c });
    } catch { /* the date alone is enough */ }
  };

  const ready = rows.every((r) => okDate(r.date));
  const run = async () => {
    setBusy(true); setError(false);
    try {
      const list = await Promise.all(rows.map(async (r, i) => {
        const d = await natalChart(r.time && r.city ? { date: r.date, time: r.time, cityId: r.city.id } : r.city ? { date: r.date, cityId: r.city.id } : { date: r.date });
        if (!d.chart) throw new Error("chart");
        return { name: r.name.trim() || t("person", { n: i + 1 }), date: r.date, chart: d.chart as SynChart };
      }));
      setDone(list); setPick([0, 1]);
      track("together");
      setTimeout(() => out.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }), 60);
    } catch { setError(true); }
    setBusy(false);
  };

  const young = !!done?.some((p) => isMinor(p.date));
  const eff: Kind = young && kind === "couple" ? "family" : kind;
  const pairs = useMemo(() => {
    if (!done) return [];
    const l: { i: number; j: number; r: ReturnType<typeof compare> }[] = [];
    for (let i = 0; i < done.length; i++) for (let j = i + 1; j < done.length; j++) l.push({ i, j, r: compare(done[i]!.chart, done[j]!.chart, eff) });
    return l;
  }, [done, eff]);
  const cur = pairs.find((p) => p.i === pick[0] && p.j === pick[1]) ?? pairs[0];

  const input = "h-12 w-full rounded-none border-b border-hairline bg-transparent text-[16px] outline-none focus:border-gold";
  const lab = "block text-[12px] text-muted";
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); if (ready && !busy) void run(); }} className="space-y-8">
        <fieldset>
          <legend className={lab}>{t("kind.label")}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {KINDS.map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className={cn("min-h-11 rounded-full border px-5 text-[13px] transition-colors", k === kind ? "border-gold bg-gold/10" : "border-hairline hover:border-gold")}>{t(`kind.${k}`)}</button>)}
          </div>
        </fieldset>
        <ol className="grid gap-4 md:grid-cols-2">
          {rows.map((r, i) => (
            <li key={r.id} className="rounded-3xl border border-hairline p-5 md:p-7">
              <div className="flex min-h-9 items-center justify-between gap-3">
                <p className="font-display text-xl">{r.name.trim() || t("person", { n: i + 1 })}</p>
                {rows.length > 2 && <button type="button" onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))} className="min-h-9 px-2 text-[12px] text-muted underline underline-offset-4 hover:text-ink">{t("remove")}</button>}
              </div>
              {saved.length > 0 && (
                <select aria-label={t("saved")} value="" onChange={(e) => { const s = saved.find((x) => x.id === e.target.value); if (s) void take(r.id, s); }} className="mt-3 h-11 w-full rounded-full border border-hairline bg-bg px-4 text-[14px]">
                  <option value="">{t("saved")}</option>
                  {saved.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              )}
              <div className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <label className="sm:col-span-2"><span className={lab}>{t("name")}</span><input value={r.name} maxLength={40} onChange={(e) => set(r.id, { name: e.target.value })} className={input} /></label>
                <label><span className={lab}>{t("date")}</span><input type="date" required min="1900-01-01" value={r.date} onChange={(e) => set(r.id, { date: e.target.value })} className={input} /></label>
                <label><span className={lab}>{t("time")}</span><input type="time" value={r.time} onChange={(e) => set(r.id, { time: e.target.value })} className={input} /></label>
                <div className="sm:col-span-2"><CityField tone="light" label={t("city")} hint={t("cityHint")} placeholder={t("cityPh")} emptyText={t("cityNone")} value={r.city} onChange={(c) => set(r.id, { city: c })} /></div>
              </div>
              {r.time && !r.city && <p className="mt-3 text-[13px] text-muted">{t("timeNeedsCity")}</p>}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={!ready || busy} className="inline-flex min-h-12 items-center bg-ink px-8 text-[12px] tracking-[0.18em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-40">{busy ? t("wait") : t("go")}</button>
          {rows.length < MAX && <button type="button" onClick={() => setRows((x) => [...x, { id: seq.current++, name: "", date: "", time: "", city: null }])} className="inline-flex min-h-12 items-center border border-hairline px-6 text-[13px] hover:border-gold">+ {t("add")}</button>}
        </div>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{t("error")}</p>}
        <p className="max-w-2xl text-[13px] text-muted">{t("private")}</p>
      </form>

      {done && cur && (
        <div ref={out} className="scroll-mt-[calc(var(--hov-header-h)+1rem)] pt-14">
          {young && <p className="mb-6 rounded-2xl border border-hairline px-5 py-4 text-[14px] text-muted">{t("minor")}</p>}
          {done.length > 2 && <Group done={done} pairs={pairs} cur={cur} onPick={(i, j) => setPick([i, j])} t={t} te={te} />}
          {room && <MirrorRoom key={`${cur.i}-${cur.j}`} a={{ name: done[cur.i]!.name, colours: PALETTES[done[cur.i]!.chart.venus!.sign] }} b={{ name: done[cur.j]!.name, colours: PALETTES[done[cur.j]!.chart.venus!.sign] }} score={cur.r.score} label={ts2("label", { n: cur.r.score })} />}
          <Pair key={`${cur.i}-${cur.j}-${eff}`} a={done[cur.i]!} b={done[cur.j]!} r={cur.r} kind={eff} signs={signs} t={t} app={app} />
          {/* The week for two (idea 21): only for a couple or two friends, never with a minor. */}
          {!young && (eff === "couple" || eff === "friends") && done[cur.i]!.chart.venus && done[cur.j]!.chart.venus && <CoupleWeek a={{ name: done[cur.i]!.name, venus: done[cur.i]!.chart.venus!.sign }} b={{ name: done[cur.j]!.name, venus: done[cur.j]!.chart.venus!.sign }} signsIn={signsIn} />}
          <div className="mt-10 flex flex-wrap gap-3">
            {eff === "couple" && links.dateNight && <Link href="/date-night" className="inline-flex min-h-11 items-center rounded-full border border-hairline px-5 text-[13px] hover:border-gold">{t("dateNight")} →</Link>}
            {links.matrix && <Link href={app ? "/hovapp/my-matrix" : "/matrix#pair"} className="inline-flex min-h-11 items-center rounded-full border border-hairline px-5 text-[13px] hover:border-gold">{t("matrix")} →</Link>}
          </div>
          <p className="mt-8 text-[13px] text-muted">{t("note")}</p>
        </div>
      )}
    </div>
  );
}

type TT = ReturnType<typeof useTranslations<"Together">>;

function Pair({ a, b, r, kind, signs, t, app }: { app?: boolean; a: Done; b: Done; r: ReturnType<typeof compare>; kind: Kind; signs: Record<Sign, string>; t: TT }) {
  const va = a.chart.venus!.sign, vb = b.chart.venus!.sign;
  const mix = bridgeColour(va, vb);
  const verdict = r.score >= 82 ? "high" : r.score >= 68 ? "mid" : "low";
  return (
    <div>
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,460px)_1fr]">
        <figure className="mx-auto w-full max-w-[460px]">
          <PairWheel a={a.chart} b={b.chart} contacts={r.contacts} signs={signs} label={t("wheel", { a: a.name, b: b.name })} />
          <figcaption className="mt-3 flex flex-wrap justify-center gap-x-5 text-[13px] text-muted"><span>{a.name}: {t("inside")}</span><span>{b.name}: {t("outside")}</span></figcaption>
        </figure>
        <div>
          <h2 className="font-display text-[clamp(1.9rem,4.4vw,3rem)] leading-[1.02] break-words">{a.name} &amp; {b.name}</h2>
          <p className="mt-4 flex items-baseline gap-4"><span className="font-display text-[clamp(3.6rem,9vw,5.6rem)] leading-none text-gold">{r.score}</span><span className="max-w-xs text-[16px] leading-snug">{t(`verdict.${verdict}`)}</span></p>
          <dl className="mt-7 space-y-4">
            {areasOf(kind).map((x) => (
              <div key={x}>
                <div className="flex justify-between text-[14px]"><dt>{t(`area.${x}`)}</dt><dd className="font-mono text-gold">{r.areas[x]}</dd></div>
                <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10"><span className="block h-full origin-left animate-[hov-grow_.9s_cubic-bezier(.2,.8,.2,1)_both] rounded-full bg-gold" style={{ width: `${r.areas[x]}%` }} /></div>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <h3 className="mt-14 font-display text-[clamp(1.6rem,3.4vw,2.2rem)] leading-tight">{t("contacts")}</h3>
      {r.contacts.length ? (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {r.contacts.slice(0, 8).map((c) => (
            <li key={`${c.a}${c.b}${c.tone}`} className="rounded-2xl border border-hairline p-5">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: TONE_COLOUR[c.tone] }} />{t(`toneName.${c.tone}`)}</span>
                <span>{t(`area.${c.area}`)}</span>
              </p>
              <p className="mt-2 font-display text-xl leading-snug">{t("line", { pa: t(`point.${c.a}`), a: a.name, pb: t(`point.${c.b}`), b: b.name })}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{t(`pair.${c.key as "sun-sun"}`)} {t(`tone.${c.tone}`)}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-muted">{t("none")}</p>}

      <div className="mt-12 rounded-[28px] border border-hairline p-6 md:p-10">
        <h3 className="font-display text-[clamp(1.6rem,3.4vw,2.2rem)] leading-tight">{t("wear")}</h3>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{t("wearText")}</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <Swatches name={a.name} sign={va} app={app} label={t("venusIn", { sign: signs[va] })} />
          <div className="flex items-center gap-3 sm:flex-col sm:text-center"><span className="h-16 w-16 rounded-full ring-2 ring-gold ring-offset-4 ring-offset-bg" style={{ background: mix }} /><span className="text-[13px] text-muted">{t("bridge")}</span></div>
          <Swatches name={b.name} sign={vb} app={app} label={t("venusIn", { sign: signs[vb] })} />
        </div>
      </div>
    </div>
  );
}

function Swatches({ name, sign, label, app }: { name: string; sign: Sign; label: string; app?: boolean }) {
  return (
    <Link href={`${app ? "/hovapp" : ""}/venus/${sign}`} className="group block">
      <span className="block font-display text-lg">{name}</span>
      <span className="mt-1 flex items-center gap-2 text-[13px] text-muted group-hover:text-gold"><Icon name={ZODIAC_ICONS[sign]} className="h-4 w-4 text-gold" /> {label}</span>
      <span className="mt-3 flex h-12 overflow-hidden rounded-xl">{PALETTES[sign].map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</span>
    </Link>
  );
}

function Group({ done, pairs, cur, onPick, t, te }: { done: Done[]; pairs: { i: number; j: number; r: ReturnType<typeof compare> }[]; cur: { i: number; j: number }; onPick: (i: number, j: number) => void; t: TT; te: (k: Element) => string }) {
  const best = [...pairs].sort((x, y) => y.r.score - x.r.score)[0]!;
  const avg = done.map((_, k) => { const l = pairs.filter((p) => p.i === k || p.j === k); return l.reduce((s, p) => s + p.r.score, 0) / l.length; });
  const glue = avg.indexOf(Math.max(...avg));
  const el = groupElements(done.map((d) => d.chart));
  const total = ELS.reduce((s, e) => s + el[e], 0) || 1;
  const missing = ELS.filter((e) => !el[e]);
  return (
    <section className="mb-14 border-b border-hairline pb-14">
      <h2 className="font-display text-[clamp(1.9rem,4.4vw,3rem)] leading-[1.02]">{t("group")}</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-hairline p-6"><p className="text-[13px] text-muted">{t("best")}</p><p className="mt-1 font-display text-2xl leading-tight break-words">{done[best.i]!.name} &amp; {done[best.j]!.name}</p></div>
        <div className="rounded-3xl border border-hairline p-6"><p className="text-[13px] text-muted">{t("glue")}</p><p className="mt-1 font-display text-2xl leading-tight break-words">{done[glue]!.name}</p></div>
      </div>
      <p className="mt-8 text-[14px]">{t("elements")}</p>
      <div className="mt-3 flex h-4 overflow-hidden rounded-full">{ELS.filter((e) => el[e]).map((e) => <span key={e} title={te(e)} style={{ width: `${(el[e] / total) * 100}%`, background: EL_COLOUR[e] }} />)}</div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">{ELS.filter((e) => el[e]).map((e) => <li key={e} className="inline-flex items-center gap-2"><span style={{ color: EL_COLOUR[e] }}><Icon name={ELEMENT_ICONS[e]} className="h-4 w-4" /></span> {te(e)} {Math.round((el[e] / total) * 100)}%</li>)}</ul>
      {missing.length > 0 && <p className="mt-3 text-[15px] text-muted">{t("missing", { el: missing.map((e) => te(e)).join(", ") })}</p>}
      <p className="mt-8 text-[14px] text-muted">{t("openPair")}</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {pairs.map((p) => {
          const on = p.i === cur.i && p.j === cur.j;
          return <li key={`${p.i}${p.j}`}><button type="button" aria-pressed={on} onClick={() => onPick(p.i, p.j)} className={cn("flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left text-[15px] transition-colors", on ? "border-gold bg-gold/10" : "border-hairline hover:border-gold")}><span className="min-w-0 truncate">{done[p.i]!.name} &amp; {done[p.j]!.name}</span><span className="font-mono text-gold">{p.r.score}</span></button></li>;
        })}
      </ul>
    </section>
  );
}
