"use client";
// H32 (switch «venusBedroom»): the bedroom of each Venus: colours, light, cloth, one thing to add and one to take away.
import { useTranslations } from "next-intl";
import { useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Lang } from "@/lib/tarot";
import { ROOMS } from "@/lib/venus-five";
import { type RoomData, RoomTop, usePick } from "./rooms";

/** A bedroom drawn by us, painted with the four colours of the sign; the lamp can be switched off. */
function Room({ c, on, label }: { c: string[]; on: boolean; label: string }) {
  const [wall, linen, wood, cloth] = c as [string, string, string, string];
  return (
    <svg viewBox="0 0 640 420" role="img" aria-label={label} className="block w-full transition-[filter] duration-700" style={{ filter: on ? "none" : "brightness(.42) saturate(.8)" }}>
      <defs><radialGradient id="hov-lamp"><stop offset="0" stopColor="#FFE6AE" stopOpacity=".95" /><stop offset="1" stopColor="#FFE6AE" stopOpacity="0" /></radialGradient></defs>
      <rect width="640" height="330" fill={wall} /><rect y="330" width="640" height="90" fill={wood} /><path d="M0 330H640" stroke="rgba(0,0,0,.25)" strokeWidth="3" />
      <g><rect x="52" y="52" width="116" height="170" rx="4" fill="#20304a" /><circle cx="128" cy="96" r="16" fill="#F3E9C9" /><path d="M110 52V222M52 137H168" stroke={linen} strokeWidth="5" /><rect x="52" y="52" width="116" height="170" rx="4" fill="none" stroke={linen} strokeWidth="9" /><path d="M28 34C52 90 48 170 30 268L4 268L4 34ZM192 34C168 90 172 170 190 268L216 268L216 34Z" fill={cloth} opacity=".92" /><path d="M0 34H224" stroke="#C9A46A" strokeWidth="6" strokeLinecap="round" /></g>
      <rect x="330" y="50" width="86" height="104" fill="#C9A46A" /><rect x="338" y="58" width="70" height="88" fill={linen} /><path d="M373 78a16 16 0 1 0 .1 0M373 110V136M362 124H384" fill="none" stroke={cloth} strokeWidth="4" />
      <path d="M236 190Q236 168 258 168H508Q530 168 530 190V330H236Z" fill={cloth} /><path d="M252 330V250H514V330Z" fill={linen} /><rect x="258" y="214" width="112" height="50" rx="20" fill={linen} stroke="rgba(0,0,0,.14)" strokeWidth="2" /><rect x="396" y="214" width="112" height="50" rx="20" fill={linen} stroke="rgba(0,0,0,.14)" strokeWidth="2" /><path d="M240 274Q382 252 526 274V352H240Z" fill={wood} /><path d="M240 274Q382 252 526 274V292Q382 270 240 292Z" fill={linen} opacity=".9" /><path d="M300 288V350M382 282V350M464 288V350" stroke="rgba(255,255,255,.14)" strokeWidth="3" /><path d="M246 352V370M520 352V370" stroke="#2a1a14" strokeWidth="9" />
      <rect x="546" y="262" width="74" height="12" rx="3" fill="#2a1a14" /><path d="M556 274V364M610 274V364" stroke="#2a1a14" strokeWidth="6" /><path d="M582 262V214" stroke="#C9A46A" strokeWidth="5" /><path d="M560 214L570 176H594L604 214Z" fill={on ? "#FFE1A0" : linen} />
      {on && <ellipse cx="582" cy="206" rx="170" ry="150" fill="url(#hov-lamp)" style={{ mixBlendMode: "soft-light" }} />}<ellipse cx="382" cy="396" rx="230" ry="18" fill={cloth} opacity=".55" />
    </svg>
  );
}
export function VenusRoom(d: RoomData & { lang: Lang }) {
  const t = useTranslations("VenusRoom"), [s, pick, mine, ready] = usePick(), line = lineOf(d.app), [on, setOn] = useState(true), r = ROOMS[s];
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} />
      <div aria-live="polite" className="space-y-14 md:space-y-20">
        <section><div className="overflow-hidden rounded-[26px] bg-[#1a0d16]"><Room c={r.wall} on={on} label={t("drawing", { sign: d.signsIn[s] })} /></div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-5"><ul className="grid grid-cols-2 gap-x-5 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-6">{r.wall.map((c, i) => <li key={c} className="flex items-center gap-3 text-[16px]"><span className="h-12 w-12 rounded-full ring-1 ring-current/20" style={{ background: c }} />{t(`part.${i as 0}`)}</li>)}</ul><button type="button" aria-pressed={on} onClick={() => setOn(!on)} className="inline-flex min-h-14 items-center rounded-full border border-gold px-7 text-[17px]">{t(on ? "off" : "on")}</button></div></section>
        <section><h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2><dl className="mt-6">{(["light", "cloth", "thing", "out"] as const).map((k) => <div key={k} className={cn("grid gap-x-14 gap-y-2 border-t py-7 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]", line)}><dt className="font-display text-[1.6rem] leading-tight">{t(`h.${k}`)}</dt><dd className="max-w-2xl text-[18px] leading-relaxed">{r[k][d.lang]}</dd></div>)}</dl></section>
        <section className="rounded-[26px] bg-[#2a1026] p-7 text-[#F3E9DD] sm:p-12"><h2 className="text-[17px] text-[#E8CB8F]">{t("tonight")}</h2><p className="mt-3 max-w-3xl font-display text-[clamp(1.8rem,5vw,3.2rem)] leading-[1.1] text-balance">{r.first[d.lang]}</p></section>
      </div>
      <p className="max-w-2xl text-[16.5px] leading-relaxed opacity-80">{t("note")} <Link href={d.app ? "/hovapp/evening" : "/astrology/evening"} className="underline decoration-gold/60 underline-offset-[5px]">{t("evening")}</Link></p>
    </div>
  );
}
