"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { StaffPanel } from "@/components/team/Staff";
import { useFeature, useUiMedia } from "@/components/ui/SiteUi";
import type { LiveCfg } from "@/lib/live-cfg";
import type { LivePrice } from "@/lib/live-server";
import { TablePrice } from "./TablePrice";
import { AskTime, IcsButton } from "./AskTime";
import { MoveTime, PackCard, WaitList } from "./LobbyPlus";
import { SoundCheck } from "./SoundCheck";
import { type PackPrice, useLiveExtra } from "@/lib/live-extra";
import type { Payment } from "@/lib/settings";
import { ROOM_BTN, ROOM_GHOST } from "@/components/tarot-room/kit";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { appSignIn } from "@/components/hovapp/Gate";
import { cn } from "@/lib/cn";
import { liveMine, liveNew, livePlan, type LiveRow } from "@/lib/live";
import { atTable, pageOf, type StaffCard } from "@/lib/staff";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";

const field = "min-h-13 w-full rounded-[16px] border border-white/25 bg-black/25 px-4 text-[17px] outline-none placeholder:text-white/50 focus:border-[#C9A46A]";
/** The door of the live tables: with one of us, or with somebody of yours (F24). */
export function LiveLobby({ team, reader, two, app, cfg, ask, price, payment }: { payment: Payment; cfg: LiveCfg; price: LivePrice; /** Switch «liveAsk»: a day and an hour can be asked for. */ ask?: boolean; team: StaffCard[]; reader: boolean; two: boolean; app?: boolean }) {
  const t = useTranslations("LiveTable"), loc = useLocale(), lang = pickLang(loc), { user, profile } = useAuth(), router = useRouter(), path = usePathname(), base = app ? "/hovapp/live" : "/tarot/live";
  const [q, setQ] = useState(""), [q2, setQ2] = useState(""), [me, setMe] = useState(""), [busy, setBusy] = useState(""), [bad, setBad] = useState(""), [rows, setRows] = useState<LiveRow[]>([]), [sure, setSure] = useState(""), room = useUiMedia("desk.room"), mayPair = useFeature("liveDuo"), [pair, setPair] = useState(false), [who, setWho] = useState(""), load = () => void liveMine().then(setRows), now = team.filter(atTable), first = (profile?.full_name ?? "").trim().split(/\s+/)[0] ?? "";
  useEffect(() => { if (user) void liveMine().then(setRows); }, [user]);
  const { x: more, load: again } = useLiveExtra(!!user && reader), waits = useFeature("liveWaitlist"), pack = more?.pack.on ? more.pack : null;
  // From the page of whoever reads: «?with=kaja».
  useEffect(() => { const w = new URLSearchParams(location.search).get("with"), c = w ? team.find((x) => x.slug === w) : null; if (c) setWho(c.user_id); }, [team]);
  const go = async (k: "reader" | "two") => {
    setBusy(k); setBad(""); const x = await liveNew(k, k === "two" ? { n: 3, q: q2.trim(), rev: true, name: me.trim() || first } : { n: 3, spread: "ppf", q: q.trim(), rev: true, name: first, ...(who ? { wish: who } : {}), ...(pair ? { pair: true } : {}) }, lang);
    if (!x) { setBusy(""); setBad(k); return; } track(k === "two" ? "live.two" : "live.reader"); router.push(`${base}/${x.code}`);
  };
  const open = rows.filter((r) => r.status === "open" || r.status === "pay" || r.status === "wait" || r.status === "ask"), lang3 = lang as "pl", when = (x: string) => new Date(x).toLocaleString(loc, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const drop = async (code: string) => { if (sure !== code) { setSure(code); return; } setSure(""); if (await livePlan(code, "cancel")) setBad("reader"); load(); };
  return (
    <div className="space-y-6 md:space-y-8">
      {!!open.length && <ul className="divide-y divide-current/12 border-y border-current/12">{open.map((r) => { const plan = r.status === "ask" || !!(r.at && Date.parse(r.at) > Date.now()); return (
        <li key={r.code} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4"><span className="min-w-0 flex-1 basis-60 text-[17px] leading-snug">{t(r.kind === "two" ? "two.name" : "withUs")}<span className="mt-0.5 block text-[15.5px] opacity-75">{r.pay === "pending" ? t("pay.row") + (r.at ? ` · ${when(r.at)}` : "") : r.status === "ask" ? t("ask.wait", { d: r.at ? when(r.at) : "" }) : r.at ? t("booked", { d: when(r.at) }) : when(r.created)}{r.by && ` · ${r.by}`}</span></span>
          <span className="flex flex-wrap items-center gap-x-5 text-[16px]">{r.status !== "ask" && r.at && plan && <IcsButton at={r.at} code={r.code} base={base} mins={cfg.mins || 45} />}{r.kind === "reader" && plan && <button type="button" onClick={() => void drop(r.code)} className="min-h-11 underline underline-offset-4">{t(sure === r.code ? "ask.sure" : "ask.cancel")}</button>}{r.kind === "reader" && plan && r.at && r.pay !== "pending" && more && <MoveTime code={r.code} at={r.at} x={more} days={cfg.ask.days} onDone={() => { load(); void again(); }} />}{r.status !== "ask" && <Link href={`${base}/${r.code}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{t(r.pay === "pending" ? "pay.go" : "resume")}</Link>}</span></li>); })}</ul>}
      {reader && <section className="relative overflow-hidden rounded-[28px] bg-[#170b14] text-[#F3E9DD] [color-scheme:dark]"><div aria-hidden className="hov-desk-pic relative h-52 sm:h-64 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[72%]">{room && <Image src={room} alt="" fill priority sizes="(min-width: 1024px) 70vw, 100vw" className="hov-desk-zoom object-cover object-[62%_50%]" />}</div><div aria-hidden className="absolute inset-0 hidden bg-[linear-gradient(90deg,#170b14_24%,rgba(23,11,20,.62)_58%,rgba(23,11,20,.5))] lg:block" /><div className="relative -mt-10 grid gap-10 p-6 pt-0 sm:p-10 sm:pt-0 lg:mt-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:p-14">
        <div><h2 className="font-display text-[clamp(2rem,6vw,3.6rem)] leading-[1] text-balance">{t("withUs")}</h2><p className="mt-4 max-w-xl text-[17.5px] leading-relaxed text-white/85">{t("withUsT")}</p>{cfg.note[lang3] && <p className="mt-3 max-w-xl text-[16.5px] leading-relaxed text-[#E8C27A]">{cfg.note[lang3]}</p>}
          <TablePrice price={pair ? { ...price, ...price.pair } : price} className="mt-6" />
          <label className="mt-7 block text-[16.5px]">{t("q")}<textarea rows={3} maxLength={400} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("qPh")} className={cn(field, "mt-2 resize-none py-3 leading-relaxed")} /></label>
          {mayPair && <label className="mt-4 flex cursor-pointer items-start gap-3 text-[16.5px] leading-snug"><input type="checkbox" checked={pair} onChange={(e) => setPair(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#C9A46A]" /><span>{t("duo.t")}<span className="mt-1 block text-[15.5px] text-white/75">{t("duo.x")}</span></span></label>}
          {user ? <button type="button" disabled={!!busy} onClick={() => void go("reader")} className={cn(ROOM_BTN, "mt-5")}>{t(busy === "reader" ? "coming" : "sit")}</button> : <Link href={app ? appSignIn(path) : `/login?next=${encodeURIComponent(path)}`} className={cn(ROOM_BTN, "mt-5")}>{t("signIn")}</Link>}
          {!user && <p className="mt-3 text-[15.5px] text-white/75">{t("signInT")}</p>}{bad === "reader" && <p role="alert" className="mt-3 text-[16px] text-[#F3A7A0]">{t("bad")}</p>}
        </div>
        <div>{now.length ? <><p className="mb-3 text-[16.5px]">{t("nowAt")}</p><div className="space-y-3">{now.map((c) => <StaffPanel key={c.user_id} c={c} lang={loc} className="border-white/25 bg-[#170b14]/75 backdrop-blur-sm">{pageOf(c, app) && <Link href={pageOf(c, app)!} className="mt-3 inline-flex min-h-11 items-center text-[16px] underline underline-offset-4">{t("page")}</Link>}</StaffPanel>)}</div></> : <div className="rounded-[24px] border border-white/25 bg-[#170b14]/75 p-6 backdrop-blur-sm"><p className="font-display text-[1.45rem] leading-tight">{t("nobody")}</p><p className="mt-2 text-[16.5px] leading-relaxed text-white/85">{t("nobodyT")}</p><Link href={"/readings"} className={cn(ROOM_GHOST, "mt-5")}>{t("written")}</Link>{team.some((c) => pageOf(c, app)) && <p className="mt-6 border-t border-white/15 pt-4 text-[16px]">{t("whoReads")} {team.filter((c) => pageOf(c, app)).map((c, i) => <span key={c.user_id}>{i > 0 && ", "}<Link href={pageOf(c, app)!} className="underline underline-offset-4 hover:text-[#E8C27A]">{c.name}</Link></span>)}</p>}</div>}</div>
      </div>
        {ask && <AskTime team={team} reader={who || undefined} pair={pair} cfg={cfg} q={q} name={first} lang={lang} signed={!!user} onDone={load} />}
        {user && more && ((ask && waits) || pack || more.mine) && <div className="relative grid gap-x-14 gap-y-12 border-t border-white/15 bg-[#170b14]/70 px-6 py-9 sm:px-10 lg:grid-cols-2 lg:px-14">{ask && waits && <WaitList mine={more.wait} team={team} uid={user.id} onDone={() => void again()} />}{(pack || more.mine) && <PackCard price={(pack ?? { on: false }) as PackPrice} mine={more.mine} payment={payment} onDone={() => void again()} />}</div>}
        <SoundCheck />
      </section>}
      {two && <section className="grid gap-8 rounded-[28px] border border-current/15 p-6 sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-14">
        <div><h2 className="font-display text-[clamp(2rem,6vw,3.6rem)] leading-[1] text-balance">{t("two.name")}</h2><p className="mt-4 max-w-xl text-[17.5px] leading-relaxed opacity-85">{t("two.t")}</p></div>
        <div className="space-y-4"><label className="block text-[16.5px]">{t("two.me")}<input value={me} maxLength={40} placeholder={first} onChange={(e) => setMe(e.target.value)} className="mt-2 min-h-13 w-full rounded-[16px] border border-current/25 bg-transparent px-4 text-[17px] outline-none focus:border-gold" /></label>
          <label className="block text-[16.5px]">{t("two.q")}<textarea rows={2} maxLength={400} value={q2} onChange={(e) => setQ2(e.target.value)} placeholder={t("two.qPh")} className="mt-2 block w-full resize-none rounded-[16px] border border-current/25 bg-transparent px-4 py-3 text-[17px] leading-relaxed outline-none focus:border-gold" /></label>
          <button type="button" disabled={!!busy} onClick={() => void go("two")} className="inline-flex min-h-13 items-center gap-3 rounded-full bg-ink px-7 text-[16.5px] text-bg transition-colors hover:bg-plum disabled:opacity-50">{t(busy === "two" ? "coming" : "two.go")}<Icon name="arrow" className="h-4 w-4" /></button><p className="text-[15.5px] leading-relaxed opacity-75">{t("two.note")}</p>{bad === "two" && <p role="alert" className="text-[16px] text-red-700 dark:text-red-300">{t("bad")}</p>}
        </div>
      </section>}
    </div>
  );
}
