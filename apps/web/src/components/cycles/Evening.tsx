"use client";
// G47 (switch «eveningPage»): the page of the evening: tomorrow's Moon, a question that closes the day, one thing to let go. A line can stay, only for her.
import { Speak } from "@/components/ui/Speak";
import { eclipticLongitude, moonPhase } from "@hov/astro";
import { SIGNS } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { track } from "@/lib/track";
import { Kept } from "@/components/mine/kit";
import { GOLD_BTN, H2, lineOf, MoonDisc } from "./kit";

const PHASE = ["new", "waxC", "firstQ", "waxG", "full", "wanG", "lastQ", "wanC"] as const, ASKS = 24;
type Sky = { day: string; n: number; date: Date; morrow: Date; angle: number; from: number; to: number; at: Date | null; phase: (typeof PHASE)[number] };
const signOf = (d: Date) => Math.floor(eclipticLongitude("Moon", d) / 30) % 12;
/** After midnight and before four it is still last evening. */
function skyOf(real: Date): Sky {
  const d = new Date(real); if (d.getHours() < 4) d.setDate(d.getDate() - 1);
  const morrow = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 2), noon = new Date(morrow.getTime() + 12 * 3_600_000), from = signOf(morrow), to = signOf(end); let at: Date | null = null;
  if (from !== to) { let a = morrow.getTime(), b = end.getTime(); while (b - a > 60_000) { const m = (a + b) / 2; if (signOf(new Date(m)) === from) a = m; else b = m; } at = new Date(b); }
  const angle = moonPhase(noon).angle, p2 = (x: number) => String(x).padStart(2, "0");
  return { day: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, n: Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), date: d, morrow: noon, angle, from, to, at, phase: PHASE[Math.floor(((angle + 22.5) % 360) / 45)]! };
}
export function Evening({ signsIn, app }: { signsIn: Record<string, string>; app?: boolean }) {
  const t = useTranslations("Evening"), fmt = useFormatter(), { chart } = useMyChart(), line = lineOf(app), mine = useItems<{ x: string; q: number }>("evening"), [s, setS] = useState<Sky | null>(null), [x, setX] = useState<string | null>(null), [state, setState] = useState<"" | "ok" | "bad">(""), [more, setMore] = useState(false);
  useEffect(() => setS(skyOf(new Date())), []);
  const had = mine.items?.find((i) => i.ref === s?.day)?.data, text = x ?? had?.x ?? "", q = s ? (had?.q ?? (s.n * 7) % ASKS) : 0, past = (mine.items ?? []).filter((i) => i.ref !== s?.day).sort((a, b) => b.ref.localeCompare(a.ref)), day = (d: Date) => fmt.dateTime(d, { weekday: "long", day: "numeric", month: "long" }), moon = chart?.moon?.sign, venus = chart?.venus?.sign;
  const save = async () => { if (!s) return; const ok = text.trim() ? await mine.put(s.day, { x: text.trim().slice(0, 1200), q }) : (await mine.drop(s.day), true); setState(ok ? "ok" : "bad"); if (ok) track("evening.line"); };
  const yours = s && moon === SIGNS[s.from] ? "yoursMoon" : s && venus === SIGNS[s.from] ? "yoursVenus" : null;
  return (
    <div className="space-y-16 md:space-y-24">
      <section className="relative overflow-hidden rounded-[26px] bg-[radial-gradient(110%_90%_at_80%_0%,#2b3358_0%,#101225_58%,#0b0c18_100%)] p-6 text-[#EFE9F2] sm:p-10 lg:p-14">
        <div className="grid items-center gap-x-12 gap-y-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
          <div className="min-w-0"><h1 className="font-display text-[clamp(2.7rem,8vw,5rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
            {s && <div className="mt-9"><p className="text-[17px] text-[#E3C98F]">{t("tomorrow", { d: day(s.morrow) })}</p><p className="mt-2 flex items-start gap-4 font-display text-[clamp(1.8rem,4.6vw,2.9rem)] leading-[1.08]"><SignGlyph sign={SIGNS[s.from]!} variant="line" className="mt-1 h-9 w-9 shrink-0 text-[#E3C98F]" /><span>{t("moonIn", { s: signsIn[SIGNS[s.from]!]! })}</span></p>
              <p className="mt-4 max-w-xl text-[18px] leading-relaxed">{t(`m.${SIGNS[s.from]!}`)}</p>
              {s.at && <p className="mt-3 max-w-xl text-[16.5px] leading-relaxed text-white/75">{t("then", { h: fmt.dateTime(s.at, { hour: "numeric", minute: "2-digit" }), s: signsIn[SIGNS[s.to]!]! })}</p>}
              {yours && <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-[#F0DDBB]">{t(yours)}</p>}</div>}
          </div>
          {s && <div className="mx-auto w-44 text-center sm:w-56"><MoonDisc angle={s.angle} label={t(`p.${s.phase}.n`)} className="w-full" /><p className="mt-5 text-[17px] text-white/85">{t(`p.${s.phase}.n`)}</p></div>}
        </div>
      </section>
      {s && <section className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div><h2 className="text-[17px] text-gold">{t("askT")}</h2><p className="mt-3 font-display text-[clamp(1.8rem,4.8vw,2.9rem)] leading-[1.12] text-balance">{t(`q.${q}`)}</p>
          <label className="mt-7 block"><span className="text-[16.5px]">{t("write")}</span><textarea rows={5} maxLength={1200} disabled={!mine.items} value={text} onChange={(e) => { setX(e.target.value); setState(""); }} className={cn("mt-2.5 block w-full resize-y rounded-[18px] border bg-transparent px-5 py-4 text-[17.5px] leading-relaxed outline-none focus:border-gold", line)} /><Speak value={text} max={1200} onText={(v) => { setX(v); setState(""); }} /></label>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"><button type="button" disabled={!mine.items || x === null} onClick={() => void save()} className={cn(GOLD_BTN, "disabled:opacity-50")}>{t("keep")}</button><p role="status" className="text-[16px]">{state === "ok" ? t("kept") : state === "bad" ? t("bad") : ""}</p></div>
          <Kept signed={mine.signed} where={mine.where} app={app} here={app ? "/hovapp/evening" : "/astrology/evening"} className="mt-5" /></div>
        <div className={cn("border-t pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12", line)}><h2 className="font-display text-[1.9rem] leading-tight">{t("letT")}</h2><p className="mt-4 text-[18px] leading-relaxed">{t(`p.${s.phase}.x`)}</p><h2 className="mt-10 font-display text-[1.9rem] leading-tight">{t("doT")}</h2><p className="mt-4 text-[18px] leading-relaxed">{t(`d.${s.n % 7}`)}</p></div>
      </section>}
      {past.length > 0 && <section><h2 className={H2}>{t("past")}</h2><ul className="mt-7">{past.slice(0, more ? 200 : 5).map((i) => <li key={i.ref} className={cn("grid gap-x-10 gap-y-1.5 border-t py-5 md:grid-cols-[13rem_minmax(0,1fr)]", line)}><span className="text-[16px] text-gold">{fmt.dateTime(new Date(`${i.ref}T12:00:00`), { day: "numeric", month: "long" })}</span><span className="min-w-0"><span className="block text-[16px] opacity-70">{i.data.q >= 0 && i.data.q < ASKS ? t(`q.${i.data.q}`) : ""}</span><span className="mt-1.5 block text-[17.5px] leading-relaxed whitespace-pre-line">{i.data.x}</span></span></li>)}</ul>{past.length > 5 && !more && <button type="button" onClick={() => setMore(true)} className="mt-3 min-h-12 text-[17px] text-gold underline underline-offset-[6px]">{t("older", { n: past.length - 5 })}</button>}</section>}
    </div>
  );
}
