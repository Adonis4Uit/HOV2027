"use client";
// F37 (switch «matrixProject»): the day something was opened (a shop, a blog, a new job) read like a person. No AI; date and name stay in the browser.
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { useArcTexts } from "@/components/matrix/Side";
import { GOLD_BTN, H2, INPUT, lineOf, MiniCard, Opening } from "@/components/mine/kit";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { matrixPro, type ProKey, ROLE, yearOf } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { DoorCard, full, useArc, useDay, useRole } from "./bits";

type P = { name: string; date: string };
const SLOT = "hov.project", ok = (d: string) => /^(1[89]|20)\d{2}-\d{2}-\d{2}$/.test(d);
const SHARE: ProKey[] = ["E", "A", "B", "C", "D", "money", "love"];
export function ProjectMatrix({ app }: { app?: boolean }) {
  const t = useTranslations("MatrixProject"), tb = useTranslations("KindMatrix.brand2"), arc = useArc(), role = useRole(), day = useDay(), birth = useBirth(), book = useArcTexts(), line = lineOf(app);
  const [f, setF] = useState<P>({ name: "", date: "" }), [p, setP] = useState<P | null>(null), [now, setNow] = useState<Date | null>(null), [busy, setBusy] = useState(false);
  // Kept only while this tab is open: a project is not a person, but the date is still hers.
  useEffect(() => { setNow(new Date()); try { const x = JSON.parse(sessionStorage.getItem(SLOT) ?? "null") as P | null; if (x && ok(x.date)) { setF(x); setP(x); } } catch { /* first time */ } }, []);
  const go = (e: React.FormEvent) => { e.preventDefault(); if (!ok(f.date)) return; const x = { name: f.name.trim(), date: f.date }; setP(x); track("mproj.go"); try { sessionStorage.setItem(SLOT, JSON.stringify(x)); } catch { /* full */ } };
  const m = useMemo(() => (p ? matrixPro(p.date) : null), [p]), mine = useMemo(() => (birth.ready && ok(birth.date) ? matrixPro(birth.date) : null), [birth.ready, birth.date]);
  const say = (n: number, k: string) => full(book?.[n]?.[k] ?? "…"), brand = (n: number) => tb(`${n}` as "1"), name = p?.name || t("it");
  const rows = m ? ([["face", m.A, brand(m.A)], ["win", m.C, say(m.C, "win")], ["risk", m.D, say(m.D, "risk")], ["move", m.B, say(m.B, "move")]] as const) : [];
  const y = now?.getFullYear() ?? 0, years = m && p && now ? [y, y + 1].map((v) => ({ y: v, n: yearOf(p.date, v) })) : [];
  const age = p && now ? Math.floor((+now - +new Date(`${p.date}T12:00:00`)) / 31_556_952_000) : 0;
  const shared = m && mine ? [...new Set(SHARE.map((k) => m[k]))].map((n) => ({ n, a: SHARE.find((k) => mine[k] === n), b: SHARE.find((k) => m[k] === n)! })).filter((s): s is { n: number; a: ProKey; b: ProKey } => !!s.a) : [];
  const pdf = async () => {
    if (!m || !p) return; setBusy(true);
    try { const { downloadPdf } = await import("@/lib/pdf/download"); await downloadPdf({ title: name, kicker: "House of Venus", subtitle: day(p.date), body: [`## ${t("heart")}: ${arc.label(m.E)}\n\n${brand(m.E)}`, ...rows.map(([k, n, s]) => `## ${t(`r.${k}`)}: ${arc.label(n)}\n\n${s}`), ...years.map((v) => `## ${v.y}: ${arc.label(v.n)}\n\n${t("fav")} ${say(v.n, "fav")}\n\n${t("wait")} ${say(v.n, "wait")}`)].join("\n\n"), footer: "House of Venus · houseofvenus.pl", file: "house-of-venus-project" }); track("mproj.pdf"); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-14 md:space-y-20">
      <Opening pic={m ? undefined : "project"} title={t("title")} lead={t("lead")} glow="#4a2a1a" art={m ? <div className="mx-auto w-[58%] max-w-[260px] lg:w-full"><MiniCard c={{ n: m.E }} sizes="260px" /></div> : undefined}>
        <form onSubmit={go} className="mt-8 grid max-w-2xl gap-5 sm:grid-cols-2">
          <label className="block text-[15px] text-white/75">{t("name")}<input maxLength={60} value={f.name} placeholder={t("ph")} onChange={(e) => setF({ ...f, name: e.target.value })} className={INPUT} /></label>
          <label className="block text-[15px] text-white/75">{t("date")}<input type="date" required min="1800-01-01" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={INPUT} /></label>
          <button type="submit" className={cn(GOLD_BTN, "justify-self-start sm:col-span-2")}>{t(p ? "again" : "go")}<Icon name="arrow" className="h-4 w-4" /></button>
        </form>
      </Opening>
      {m && p && <div key={p.date + p.name} aria-live="polite" className="hov-two-in space-y-16">
        <section><p className="text-[16.5px] text-gold">{t("heart")}</p><h2 className="mt-2 max-w-4xl font-display text-[clamp(2rem,5.4vw,3.6rem)] leading-[1.04] text-balance [overflow-wrap:anywhere]">{t("isA", { name, card: arc.name(m.E) })}</h2><p className="mt-5 max-w-2xl font-display text-[clamp(1.35rem,3.2vw,1.8rem)] leading-snug">{brand(m.E)}</p></section>
        <ol className="grid gap-x-14 md:grid-cols-2">{rows.map(([k, n, x]) => <li key={k} className={cn("grid grid-cols-[92px_minmax(0,1fr)] gap-x-6 border-t py-7 sm:grid-cols-[112px_minmax(0,1fr)]", line)}><DoorCard n={n} app={app} sizes="120px" /><div className="min-w-0"><h3 className="text-[16.5px] text-gold">{t(`r.${k}`)}</h3><p className="mt-1.5 font-display text-[clamp(1.35rem,3vw,1.65rem)] leading-snug">{x}</p><p className="mt-2.5 text-[16px] opacity-70"><CardName t={arc.name(n)} /></p></div></li>)}</ol>
        {years.length > 0 && <section><h2 className={H2}>{t(age > 0 ? "yearsT" : "yearsNew", { n: age })}</h2>
          <div className="mt-8 grid gap-x-14 gap-y-10 md:grid-cols-2">{years.map((v) => <div key={v.y} className={cn("grid grid-cols-[84px_minmax(0,1fr)] gap-5 border-t pt-6", line)}><DoorCard n={v.n} app={app} sizes="90px" /><div className="min-w-0"><p className="font-display text-[1.7rem] leading-none tabular-nums">{v.y}</p><p className="mt-1 text-[16px] text-gold"><CardName t={arc.name(v.n)} /></p><p className="mt-3 text-[17px] leading-relaxed"><strong className="font-medium">{t("fav")}</strong> {say(v.n, "fav")}</p><p className="mt-2 text-[17px] leading-relaxed"><strong className="font-medium">{t("wait")}</strong> {say(v.n, "wait")}</p></div></div>)}</div></section>}
        {mine && <section><h2 className={H2}>{t("youT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed">{shared.length ? t("youX", { n: shared.length }) : t("youNone")}</p>
          {shared.length > 0 && <ul className={cn("mt-7 border-b", line)}>{shared.slice(0, 4).map((s) => <li key={s.n} className={cn("grid grid-cols-[64px_minmax(0,1fr)] items-center gap-5 border-t py-5", line)}><DoorCard n={s.n} app={app} sizes="70px" /><p className="text-[17.5px] leading-relaxed">{t("both", { card: arc.name(s.n), a: role(ROLE[s.a]), b: role(ROLE[s.b]) })}</p></li>)}</ul>}</section>}
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4"><button type="button" disabled={busy || !book} onClick={() => void pdf()} className={GOLD_BTN}><Icon name="journal" className="h-4 w-4" />{t(busy ? "making" : "pdf")}</button><p className="max-w-md text-[15.5px] leading-relaxed opacity-70">{t("note")}</p></div>
      </div>}
    </div>
  );
}
