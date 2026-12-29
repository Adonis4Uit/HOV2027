"use client";
import type { AnyBody } from "@hov/astro/cycles";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AddToCalendar } from "@/components/ui/AddToCalendar";
import { cn } from "@/lib/cn";
import { useChart } from "./chart";
import { H2, lineOf, Night, useBorn } from "./kit";

type Pick = { day: Date; body: AnyBody; point: string; angle: number; score: number };
const GOOD: Partial<Record<AnyBody, number>> = { Venus: 3, Jupiter: 3, Sun: 2, Mercury: 1.6 }, HARD: Partial<Record<AnyBody, number>> = { Saturn: 3, Mars: 2.6 };
const POINT: Record<string, number> = { Venus: 1.4, Sun: 1.3, Asc: 1.3, Moon: 1.25, Mars: 1, Mercury: 1 };
const key = (d: Date) => d.toISOString().slice(0, 10);

/** H15 (switch «skyMonth»): the next thirty days read on one birth chart: three days that help, one to take slowly, and why. */
export function SkyMonth({ app }: { app?: boolean }) {
  const t = useTranslations("SkyMonth"), fmt = useFormatter(), b = useBorn(), c = useChart(b.born), line = lineOf(app), [r, setR] = useState<{ good: Pick[]; care: Pick | null; days: { d: Date; v: number }[] } | null>(null), [on, setOn] = useState<string>("");
  useEffect(() => {
    if (!c) return setR(null);
    let off = false;
    void import("@hov/astro/skies").then(({ touches }) => {
      if (off) return;
      const natal: Record<string, number> = { Sun: c.lon.Sun, Moon: c.lon.Moon, Mercury: c.lon.Mercury, Venus: c.lon.Venus, Mars: c.lon.Mars, ...(c.asc != null ? { Asc: c.asc } : {}) };
      const now = new Date(), t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12), good: Pick[] = [], hard: Pick[] = [], days: { d: Date; v: number }[] = [];
      for (let i = 0; i < 31; i++) {
        const day = new Date(t0 + i * 864e5), ts = touches(natal, day); let plus = 0, minus = 0; const mine: Pick[] = [];
        for (const x of ts) {
          const near = 1 - x.off / 2.2, w = (POINT[x.point] ?? 1) * near;
          if (GOOD[x.body] && (x.angle === 120 || x.angle === 60 || (x.angle === 0 && x.body !== "Mercury"))) { const score = GOOD[x.body]! * w * (x.angle === 60 ? 0.8 : 1); plus += score; mine.push({ day, body: x.body, point: x.point, angle: x.angle, score }); }
          if (HARD[x.body] && (x.angle === 90 || x.angle === 180 || x.angle === 0)) { const score = HARD[x.body]! * w; minus += score; hard.push({ day, body: x.body, point: x.point, angle: x.angle, score }); }
        }
        days.push({ d: day, v: plus - minus }); for (const m of mine) good.push({ ...m, score: m.score + (plus - m.score) * 0.25 - minus * 0.6 });
      }
      const pick: Pick[] = [];
      // First three different planets, then different touches, then whatever is strongest: a slow planet must not fill the month by itself.
      for (const [need, how] of [[4, "body"], [3, "pair"], [2, ""], [1, ""]] as const) for (const g of [...good].sort((x, y) => y.score - x.score)) { if (pick.length >= 3) break; if (pick.every((p) => Math.abs(p.day.getTime() - g.day.getTime()) >= need * 864e5 && (how === "body" ? p.body !== g.body : how === "pair" ? p.body + p.point !== g.body + g.point : true))) pick.push(g); }
      const free = (d: Date) => pick.every((p) => p.day.getTime() !== d.getTime()), weak = days.filter((x) => free(x.d)).sort((x, y) => x.v - y.v)[0];
      const care: Pick | null = hard.filter((h) => free(h.day)).sort((x, y) => y.score - x.score)[0] ?? (weak && pick.length ? { day: weak.d, body: "Moon", point: "", angle: 0, score: 0 } : null);
      setR({ good: pick.sort((x, y) => x.day.getTime() - y.day.getTime()), care, days }); setOn("");
    });
    return () => { off = true; };
  }, [c]);
  const day = (d: Date) => fmt.dateTime(d, { weekday: "long", day: "numeric", month: "long" }), short = (d: Date) => fmt.dateTime(d, { day: "numeric" }), top = Math.max(1, ...(r?.days.map((x) => Math.abs(x.v)) ?? [1]));
  const why = (p: Pick) => t(p.angle === 0 ? "meet" : p.angle === 60 || p.angle === 120 ? "help" : "press", { body: t(`body.${p.body as "Sun"}`), point: t(`mine.${p.point as "Sun"}`) });
  const list = r ? [...r.good.map((p) => ({ p, k: "good" as const })), ...(r.care ? [{ p: r.care, k: "care" as const }] : [])].sort((x, y) => x.p.day.getTime() - y.p.day.getTime()) : [];
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="tile.month" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#3b2b16">
        {r && <><p className="mt-4 max-w-3xl font-display text-[clamp(2rem,6vw,3.9rem)] leading-[1.02] text-balance">{r.good.length ? t("open", { n: r.good.length, d: day(r.good[0]!.day) }) : t("quiet")}</p>
          <div role="img" aria-label={t("strip")} className="mt-9 flex h-28 items-center gap-[3px] sm:gap-1.5">{r.days.map((x) => { const p = list.find((q) => key(q.p.day) === key(x.d)), h = Math.max(6, (Math.abs(x.v) / top) * 100); return <span key={key(x.d)} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"><span className="flex w-full flex-1 items-end"><span className={cn("block w-full rounded-t-[3px]", p?.k === "good" ? "bg-[#E8CB8F]" : p?.k === "care" ? "bg-[#C4607F]" : x.v < 0 ? "bg-white/12" : "bg-white/28")} style={{ height: `${h}%` }} /></span><span className={cn("text-[12px] tabular-nums", p ? "text-white" : "text-white/45 max-sm:invisible")}>{short(x.d)}</span></span>; })}</div>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-white/75"><span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-[#E8CB8F]" />{t("goodKey")}</span><span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-[#C4607F]" />{t("careKey")}</span></p></>}
      </Night>
      {r && <section><h2 className={H2}>{t("listT")}</h2><ol className="mt-8">{list.map(({ p, k }) => <li key={key(p.day) + k} className={cn("grid gap-x-12 gap-y-4 border-t py-9 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}>
        <div><p className={cn("text-[16px]", k === "good" ? "text-gold" : "text-[#A83E63] dark:text-[#E08AA5]")}>{t(k)}</p><h3 className="mt-1 font-display text-[clamp(1.8rem,4.4vw,2.6rem)] leading-tight first-letter:uppercase">{day(p.day)}</h3></div>
        <div className="max-w-2xl"><p className="text-[19px] leading-relaxed">{p.point ? t(`${k === "good" ? "do" : "slow"}.${p.body as "Sun"}` as "do.Sun") : t("slow.none")}</p><p className="mt-3 text-[17px] leading-relaxed opacity-80">{p.point ? `${why(p)} ${t(`where.${p.point as "Sun"}`)}` : t("weak")}</p>
          {k === "good" && <div className="mt-5"><AddToCalendar title={t("ics", { body: t(`body.${p.body as "Sun"}`) })} start={`${key(p.day)}T09:00`} minutes={30} description={t(`do.${p.body as "Sun"}`)} /></div>}</div></li>)}</ol>
        {!list.length && <p className="mt-6 max-w-xl text-[18px] leading-relaxed">{t("quietX")}</p>}</section>}
      {r && <section className={cn("border-t pt-9", line)}><button type="button" aria-expanded={!!on} onClick={() => setOn(on ? "" : "1")} className="min-h-12 text-[17px] underline underline-offset-[6px]">{t("howT")}</button>{on && <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("how")}{c?.asc == null ? ` ${t("rough")}` : ""}</p>}</section>}
    </div>
  );
}
