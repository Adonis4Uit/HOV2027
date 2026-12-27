"use client";
// G38 (switch «birthHour»): the hour of birth in numbers: how somebody enters, which hours of the day return as theirs, the quarter of the day they came in.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { useUiMedia } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";
import { numberBond, numerology, reduce } from "@/lib/numerology";
import { track } from "@/lib/track";

const src = (x: unknown) => (typeof x === "string" ? x : (x as { src?: string } | null)?.src) ?? "", two = (n: number) => String(n).padStart(2, "0"), P = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [Math.round((200 + r * Math.cos(a)) * 100) / 100, Math.round((200 + r * Math.sin(a)) * 100) / 100] as const; };
/** An hour written as numbers: 18:30 → 1+8+3+0 = 12 → 3. */
export const hourNumber = (h: number, m: number) => reduce(`${two(h)}${two(m)}`.split("").reduce((a, c) => a + Number(c), 0) || 9, false);
const quarter = (h: number) => (h < 6 ? "night" : h < 12 ? "morning" : h < 18 ? "noon" : "evening");
export function BirthHour({ app }: { app?: boolean }) {
  const t = useTranslations("BirthHour"), birth = useBirth(), line = lineOf(app), pic = src(useUiMedia("open.hour")), begun = useRef(false), [val, setVal] = useState(""), [time, setTime] = useState("");
  useEffect(() => { if (birth.ready && !begun.current) { begun.current = true; if (/^\d{2}:\d{2}/.test(birth.time)) { setVal(birth.time.slice(0, 5)); setTime(birth.time.slice(0, 5)); } } }, [birth.ready, birth.time]);
  const [h, m] = time ? (time.split(":").map(Number) as [number, number]) : [0, 0], n = time ? (hourNumber(h, m) as 1) : 0, q = quarter(h), digits = `${two(h)}${two(m)}`.split(""), sum = digits.reduce((a, c) => a + Number(c), 0), life = birth.date ? reduce(numerology(birth.date).lifePath, false) : 0, bond = n && life ? numberBond(n, life) : null, mine = n ? Array.from({ length: 24 }, (_, k) => k).filter((k) => reduce(k || 24, false) === n) : [];
  const form = <form className="mt-8 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (val) { setTime(val); track("nhour.go"); } }}><label className="block"><span className="text-[16px] text-white/75">{t("hour")}</span><input type="time" value={val} onChange={(e) => setVal(e.target.value)} className="mt-2 block h-14 w-44 rounded-full border border-white/30 bg-black/25 px-5 text-[19px] outline-none [color-scheme:dark] focus:border-[#C9A46A]" /></label><button type="submit" disabled={!val} className={cn(GOLD_BTN, "h-14 disabled:opacity-50")}>{t(n ? "again" : "go")}</button></form>;
  return (
    <div className="space-y-14 md:space-y-20">
      <section className="overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#4a2a3c_0%,#160d14_60%)] text-[#F3E9DD] lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:p-14">{n ? <><p className="text-[17px] text-white/75">{t("title")}</p><p className="mt-3 flex flex-wrap items-baseline gap-x-3 text-[17px] text-white/80 tabular-nums">{digits.join(" + ")} = {sum}{sum > 9 && <> → {n}</>}</p><div className="mt-2 flex items-end gap-6"><span className="font-display text-[clamp(6rem,20vw,11rem)] leading-[0.78] text-[#E8CB8F]">{n}</span><h1 className="pb-2 font-display text-[clamp(1.9rem,5vw,3.2rem)] leading-[1.02] text-balance">{t(`n.${n}.t`)}</h1></div><p className="mt-7 max-w-xl text-[18px] leading-relaxed text-white/88">{t(`n.${n}.x`)}</p></> : <><h1 className="font-display text-[clamp(2.6rem,7.6vw,4.7rem)] leading-[0.96] text-balance">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p></>}{form}</div>
        {n ? <div className="grid place-items-center p-6 sm:p-10"><svg viewBox="0 0 400 400" className="w-full max-w-[420px]" role="img" aria-label={t("dial", { list: mine.map((k) => `${k}:00`).join(", ") })}>
          <circle cx="200" cy="200" r="186" fill="#120810" stroke="#C9A46A" strokeOpacity=".5" /><circle cx="200" cy="200" r="128" fill="none" stroke="#C9A46A" strokeOpacity=".22" />
          {Array.from({ length: 24 }, (_, k) => { const on = mine.includes(k), [x, y] = P(k * 15, 157), [a, b] = P(k * 15, 128), [c, d] = P(k * 15, on ? 112 : 121); return <g key={k}><line x1={a} y1={b} x2={c} y2={d} stroke="#C9A46A" strokeWidth={on ? 3 : 1.2} />{on && <circle cx={x} cy={y} r="19" fill="#C9A46A" />}<text x={x} y={y + 6} textAnchor="middle" fontSize="17" fill={on ? "#1A0A14" : "#F3E9DD"} fillOpacity={on ? 1 : 0.62}>{k}</text></g>; })}
          {(() => { const [x, y] = P((h + m / 60) * 15, 104); return <><line x1="200" y1="200" x2={x} y2={y} stroke="#E8CB8F" strokeWidth="3.5" strokeLinecap="round" /><circle cx={x} cy={y} r="7" fill="#E8CB8F" /></>; })()}<circle cx="200" cy="200" r="8" fill="#E8CB8F" /><text x="200" y="250" textAnchor="middle" fontSize="26" fill="#F3E9DD" className="font-display">{time}</text></svg></div>
          // eslint-disable-next-line @next/next/no-img-element
          : pic && <div aria-hidden className="aspect-[5/4] lg:aspect-auto"><img {...lightImg(pic, 1080)} alt="" className="h-full max-h-[620px] w-full object-cover" /></div>}
      </section>
      {!!n && <>
        <section className="grid gap-x-14 gap-y-11 md:grid-cols-2">{([["yours", t("yoursT"), `${t("yoursX", { list: mine.map((k) => `${k}:00`).join(", ") })} ${t(`n.${n}.g`)}`], ["q", t(`q.${q}.t`), t(`q.${q}.x`)]] as const).map(([k, a, b]) => <div key={k} className={cn("border-t pt-7", line)}><h2 className="font-display text-[clamp(1.7rem,4.4vw,2.3rem)] leading-tight">{a}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{b}</p></div>)}</section>
        {bond && <section><h2 className={H2}>{t("bondT")}</h2><div className={cn("mt-7 grid items-center gap-x-12 gap-y-6 rounded-[24px] border p-6 sm:p-9 md:grid-cols-[auto_minmax(0,1fr)]", line)}><p className="flex items-center gap-5 font-display text-[4.4rem] leading-none tabular-nums"><span className="text-gold">{n}</span><span aria-hidden className="h-px w-12 bg-gold" /><span>{life}</span></p><p className="text-[17.5px] leading-relaxed">{t(`bond.${bond}`, { n, life })}</p></div></section>}
      </>}
      <section><h2 className={H2}>{t("allT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("allX")}</p><ul className="mt-7 grid gap-x-14 md:grid-cols-2 lg:grid-cols-3">{([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).map((k) => <li key={k} className={cn("flex gap-5 border-t py-6", line)}><span className="w-7 shrink-0 font-display text-[2.6rem] leading-[0.85] text-gold">{k}</span><div className="min-w-0"><h3 className="font-display text-[1.35rem] leading-tight">{t(`n.${k}.t`)}</h3><p className="mt-1.5 text-[16.5px] leading-relaxed">{t(`n.${k}.g`)}</p></div></li>)}</ul></section>
    </div>
  );
}
