"use client";
// E69: one arcanum, twenty-two small steps, one a day. She may read ahead: nobody is late here.
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { GOLD_BTN, H2, Kept, lineOf } from "@/components/mine/kit";
import type { DeepTexts } from "@/lib/brain/matrix-deep";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { track } from "@/lib/track";
import { DoorCard, put as fit, useArc, useDay } from "./bits";
import { Ring } from "./MatrixDays";

export type Care = { n: number; d: Record<string, { at: string; t: string }> };
const day0 = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export function CarePart({ x, mine, app }: { x: DeepTexts; mine: number[]; app?: boolean }) {
  const t = useTranslations("MatrixDays"), tm = useTranslations("Mine"), arc = useArc(), say = useDay(), line = lineOf(app), { items, put, drop, where, signed } = useItems<Care>("mdays"), [all, setAll] = useState(false), [open, setOpen] = useState<string | null>(null), [see, setSee] = useState(0), [text, setText] = useState(""), [bad, setBad] = useState(false), [sure, setSure] = useState(false), box = useRef<HTMLDivElement>(null);
  const cur = items?.find((q) => q.ref === open) ?? items?.find((q) => Object.keys(q.data.d ?? {}).length < 22) ?? null, d = cur?.data.d ?? {}, done = new Set(Object.keys(d).map(Number)), next = Math.min(22, done.size + 1), whole = done.size >= 22, today = day0(), rest = !whole && Object.values(d).some((v) => v.at === today), at = see || (whole ? 22 : next), ahead = rest && at === next && !see, step = x.days[at - 1];
  useEffect(() => { setText(d[String(at)]?.t ?? ""); setBad(false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [cur?.ref, at]);
  if (!items) return <div className="min-h-80" />;
  const start = async (n: number) => { const ref = `${Date.now()}`; if (await put(ref, { n, d: {} })) { setOpen(ref); setSee(0); track("mdays.start"); window.setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); } else setBad(true); };
  const keep = async () => { if (!cur) return; const was = d[String(at)], ok = await put(cur.ref, { n: cur.data.n, d: { ...d, [at]: { at: was?.at ?? today, t: text.trim().slice(0, 400) } } }); setBad(!ok); if (ok) { setSee(0); if (at === 22 && !was) track("mdays.end"); } };
  const ended = items.filter((q) => q !== cur && Object.keys(q.data.d ?? {}).length > 0);
  return (
    <section ref={box} className="scroll-mt-28">
      <h2 className={H2}>{t("careT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("careX")}</p>
      {!cur && <div className="mt-9">
        <p className="text-[17px]">{t(mine.length ? "pickMine" : "pick")}</p>
        <ul className="mt-5 grid grid-cols-3 gap-x-4 gap-y-7 sm:grid-cols-4 md:grid-cols-5">{(all || !mine.length ? Array.from({ length: 22 }, (_, i) => i + 1) : mine).map((n) => <li key={n}><button type="button" onClick={() => void start(n)} className="group block w-full text-left"><DoorCard n={n} app sizes="150px" className="transition-transform duration-500 group-hover:-translate-y-1" /><span className="mt-3 block text-[16px] leading-snug group-hover:text-gold"><CardName t={arc.name(n)} /></span></button></li>)}</ul>
        {mine.length > 0 && <button type="button" onClick={() => setAll(!all)} className="mt-6 min-h-12 text-[16.5px] underline underline-offset-[6px]">{t(all ? "onlyMine" : "allCards")}</button>}
      </div>}
      {cur && step && <div className="mt-9 grid items-start gap-x-12 gap-y-9 rounded-[26px] bg-[#1b1420] p-5 text-[#F3E9DD] sm:p-10 xl:grid-cols-[300px_minmax(0,1fr)]">
        <div className="relative mx-auto grid w-full max-w-[300px] place-items-center"><Ring done={done} now={whole ? undefined : next} go={(k) => setSee(k === next && !whole ? 0 : k)} label={(k) => t("dayN", { n: k })} /><DoorCard n={cur.data.n} app={app} sizes="130px" className="absolute w-[40%]" /></div>
        <div className="min-w-0"><p className="text-[16px] text-[#E8CB8F]"><CardName t={arc.name(cur.data.n)} /> · {t("dayOf", { n: at })}</p>
          <h3 className="mt-1 font-display text-[clamp(1.8rem,4.4vw,2.7rem)] leading-[1.05]">{step.t}</h3>
          {ahead ? <><p className="mt-4 text-[17.5px] leading-relaxed text-white/80">{t("rest")}</p><button type="button" onClick={() => setSee(next)} className="mt-3 min-h-12 text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("ahead")}</button></>
          : <><p className="mt-4 text-[18.5px] leading-[1.65]">{fit(step.x, x.arc[cur.data.n]![step.f] ?? "")}</p>
            <label htmlFor="mdays-t" className="mt-7 block text-[16px] text-white/75">{t("note")}</label><textarea id="mdays-t" rows={3} maxLength={400} value={text} onChange={(e) => setText(e.target.value)} className="mt-2 block w-full resize-y rounded-2xl border border-white/25 bg-white/5 px-4 py-3 text-[17.5px] leading-relaxed outline-none focus:border-[#C9A46A]" />
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" onClick={() => void keep()} className={GOLD_BTN}>{t(d[String(at)] ? "again" : at === 22 ? "last" : "done")}</button>{see > 0 && <button type="button" onClick={() => setSee(0)} className="min-h-12 text-[16.5px] underline underline-offset-[6px]">{t("back")}</button>}</div></>}
          {bad && <p role="alert" className="mt-3 text-[16px] text-[#F0A79A]">{tm("failed")}</p>}
        </div>
      </div>}
      {cur && whole && <div className="mt-9 rounded-[26px] bg-[#F4ECDF] p-6 text-[#2A1A20] sm:p-10"><p className="font-display text-[clamp(1.6rem,3.8vw,2.3rem)] leading-snug">{t("whole", { name: arc.name(cur.data.n) })}</p>{(d["1"]?.t || d["22"]?.t) && <div className="mt-6 grid gap-6 md:grid-cols-2">{(["1", "22"] as const).filter((k) => d[k]?.t).map((k) => <blockquote key={k}><p className="text-[15.5px] text-[#8a5a2c]">{t("dayN", { n: Number(k) })} · {say(d[k]!.at)}</p><p className="mt-2 text-[17.5px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{d[k]!.t}</p></blockquote>)}</div>}</div>}
      {cur && <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[16px]"><Kept signed={signed} where={where} app={app} here={app ? "/hovapp/matrix-days" : "/matrix/days"} /></div>}
      {cur && <button type="button" onBlur={() => setSure(false)} onClick={() => { if (whole) { setOpen("new"); setSee(0); } else if (!sure) setSure(true); else { setSure(false); void drop(cur.ref); setOpen(null); } }} className="mt-3 min-h-12 text-[16px] underline underline-offset-[6px] opacity-80">{t(whole ? "other" : sure ? "stopSure" : "stop")}</button>}
      {ended.length > 0 && <><h3 className="mt-12 font-display text-[1.9rem] leading-tight">{t("before")}</h3><ul className={cn("mt-4 border-b", line)}>{ended.map((q) => { const k = Object.values(q.data.d), a = k.map((v) => v.at).sort()[0]!; return <li key={q.ref} className={cn("border-t", line)}><button type="button" onClick={() => { setOpen(q.ref); setSee(0); box.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="flex min-h-20 w-full items-center gap-5 py-3 text-left hover:text-gold"><DoorCard n={q.data.n} app sizes="48px" className="w-11 shrink-0" /><span className="min-w-0 flex-1"><span className="block font-display text-[1.35rem] leading-tight"><CardName t={arc.name(q.data.n)} /></span><span className="block text-[15.5px] opacity-70">{t("since", { day: say(a), n: k.length })}</span></span></button></li>; })}</ul></>}
    </section>
  );
}
