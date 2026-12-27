"use client";
// F50 (switch «giftPage»): who gives writes name and date and gets a link; who receives opens the Matrix or the number chart already done, without an account.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { MatrixFull } from "@/components/matrix/MatrixFull";
import { GOLD_BTN, H2, INPUT, lineOf, Opening } from "@/components/mine/kit";
import { usePlace, Web } from "@/components/number-deep/bits";
import { SheetBand } from "@/components/sheet/SheetBand";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { okBirth } from "@/lib/born";
import { cn } from "@/lib/cn";
import { type GiftPage as Gift, openGift, packGift } from "@/lib/gift-page";
import { matrixPro, type ProKey } from "@/lib/matrix-pro";
import { numberSteps } from "@/lib/number-deep";
import type { SheetRooms } from "@/lib/sheet";
import { track } from "@/lib/track";

const LANGS = ["pl", "en", "it"] as const, OWN: Record<string, string> = { pl: "Polski", en: "English", it: "Italiano" };
export function GiftPage({ rooms, app }: { rooms: SheetRooms; app?: boolean }) {
  const [g, setG] = useState<Gift | null>(null), [ready, setReady] = useState(false);
  useEffect(() => { const read = () => { setG(openGift(location.hash)); setReady(true); }; read(); addEventListener("hashchange", read); return () => removeEventListener("hashchange", read); }, []);
  if (!ready) return <div aria-hidden className="min-h-[560px] rounded-[26px] bg-[#160d14]" />;
  return g ? <Given key={g.date + g.name} g={g} rooms={rooms} app={app} onMake={() => { history.replaceState(null, "", location.pathname); setG(null); scrollTo({ top: 0 }); }} /> : <Maker app={app} />;
}

function Maker({ app }: { app?: boolean }) {
  const t = useTranslations("GiftPage"), locale = useLocale(), id = useId(), line = lineOf(app), [k, setK] = useState<Gift["k"]>("matrix"), [f, setF] = useState({ name: "", date: "", from: "", note: "" }), [lang, setLang] = useState(locale), [bad, setBad] = useState(false), [url, setUrl] = useState(""), [said, setSaid] = useState(false), out = useRef<HTMLDivElement>(null);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setBad(false); setUrl(""); }, lab = "block text-[15px] text-white/75", pill = (on: boolean) => cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]");
  const make = (e: React.FormEvent) => { e.preventDefault(); if (!okBirth(f.date)) return setBad(true); setUrl(`${location.origin}/${lang}/for-you#${packGift({ k, ...f })}`); setSaid(false); track("gpage.made"); requestAnimationFrame(() => out.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })); };
  const text = t("message", { name: f.name.trim() || t("friend") }), copy = async () => { try { await navigator.clipboard.writeText(url); setSaid(true); } catch { /* the link stays there to be selected */ } }, send = async () => { try { await navigator.share({ title: "House of Venus", text, url }); track("gpage.sent"); } catch { /* closed */ } };
  return (
    <div className="space-y-14">
      <Opening pic="gift" title={t("title")} lead={t("lead")} glow="#4a1c34">
        <form onSubmit={make} className="mt-9 max-w-3xl space-y-7">
          <fieldset><legend className="text-[17px]">{t("whatQ")}</legend><div className="mt-3 flex flex-wrap gap-2.5">{(["matrix", "number"] as const).map((x) => <button key={x} type="button" aria-pressed={k === x} onClick={() => { setK(x); setUrl(""); }} className={pill(k === x)}>{t(`k.${x}`)}</button>)}</div></fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className={lab}>{t("name")}<input required maxLength={60} autoComplete="off" value={f.name} onChange={(e) => set({ name: e.target.value })} className={INPUT} /></label>
            <label className={lab}>{t("date")}<input type="date" required min="1920-01-01" value={f.date} aria-invalid={bad} onChange={(e) => set({ date: e.target.value })} className={INPUT} /></label>
            <label className={lab}>{t("from")}<input maxLength={40} autoComplete="off" value={f.from} onChange={(e) => set({ from: e.target.value })} className={INPUT} /></label>
            <fieldset><legend className={lab}>{t("lang")}</legend><div className="mt-2 flex h-14 items-center gap-2">{LANGS.map((x) => <button key={x} type="button" aria-pressed={lang === x} onClick={() => { setLang(x); setUrl(""); }} className={cn(pill(lang === x), "flex-1 px-2 sm:flex-none sm:px-5")}>{OWN[x]}</button>)}</div></fieldset>
            <label className={cn(lab, "sm:col-span-2")} htmlFor={`${id}n`}>{t("note")}<textarea id={`${id}n`} rows={3} maxLength={240} value={f.note} placeholder={t("notePh")} onChange={(e) => set({ note: e.target.value })} className={cn(INPUT, "h-auto py-3 leading-relaxed")} /></label>
          </div>
          {bad && <p role="alert" className="text-[16px] text-[#F0A79A]">{t("bad")}</p>}
          <button type="submit" className={GOLD_BTN}>{t("make")}<Icon name="gift" className="h-4.5 w-4.5" /></button>
        </form>
        {url && <div ref={out} aria-live="polite" className="hov-two-in mt-9 max-w-3xl border-t border-white/15 pt-8">
          <p className="font-display text-[1.7rem] leading-tight">{t("ready")}</p>
          <input readOnly value={url} aria-label={t("link")} onFocus={(e) => e.target.select()} className={cn(INPUT, "mt-4 text-[15px]")} />
          <div className="mt-5 flex flex-wrap items-center gap-3">{typeof navigator !== "undefined" && "share" in navigator && <button type="button" onClick={() => void send()} className={GOLD_BTN}>{t("send")}</button>}<button type="button" onClick={() => void copy()} className="inline-flex min-h-14 items-center rounded-full border border-white/40 px-7 text-[17px] hover:border-[#C9A46A]">{t(said ? "copied" : "copy")}</button><a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-14 items-center text-[17px] text-[#E8CB8F] underline underline-offset-[6px]">{t("see")}</a></div>
        </div>}
      </Opening>
      <section className={cn("max-w-3xl border-t pt-7", line)}><h2 className="font-display text-[1.6rem] leading-tight">{t("safeT")}</h2><p className="mt-3 text-[17px] leading-relaxed opacity-85">{t("safe")}</p></section>
    </div>
  );
}

function Given({ g, rooms, app, onMake }: { g: Gift; rooms: SheetRooms; app?: boolean; onMake: () => void }) {
  const t = useTranslations("GiftPage"), place = usePlace(), line = lineOf(app), [open, setOpen] = useState(false), [sel, setSel] = useState<ProKey>("E"), birth = g.date, first = g.name.split(" ")[0] || t("friend"), matrixOn = useFeature("matrixDeep"), chartOn = useFeature("numberChart");
  const m = useMemo(() => matrixPro(birth), [birth]), steps = useMemo(() => numberSteps(birth, g.name, new Date()), [birth, g.name]), who = useMemo(() => ({ date: birth, name: g.name }), [birth, g.name]);
  // The levels with credits and the bridge to the clothes stay for later: this is a present, complete as it is.
  const cfg = { ...rooms[g.k].classic, deep: false, deeper: false, talk: false, bridge: false }, more = g.k === "matrix" ? (matrixOn ? (app ? "/hovapp/matrix-deep" : "/matrix/deep") : null) : chartOn ? (app ? "/hovapp/number-chart" : "/numerology/chart") : null;
  return (
    <div className="space-y-14 md:space-y-20">
      <div className="relative overflow-hidden rounded-[26px] bg-[radial-gradient(120%_100%_at_50%_0%,#5a2038_0%,#160d14_68%)] px-6 py-14 text-center text-[#F3E9DD] sm:px-10 sm:py-20">
        <p className="text-[17px] text-white/80">{g.from ? t("fromX", { name: g.from }) : t("present")}</p>
        <h1 className="mx-auto mt-3 max-w-4xl font-display text-[clamp(3rem,10vw,6.4rem)] leading-[0.92] text-balance [overflow-wrap:anywhere]">{t("for", { name: first })}</h1>
        {g.note && <p className="mx-auto mt-7 max-w-xl font-display text-[clamp(1.3rem,3.4vw,1.75rem)] leading-snug [overflow-wrap:anywhere]">{g.note}</p>}
        {!open && <><p className="mx-auto mt-7 max-w-lg text-[17.5px] leading-relaxed text-white/80">{t(`what.${g.k}` as "what.matrix")}</p><button type="button" onClick={() => { setOpen(true); track("gpage.open"); }} className={cn(GOLD_BTN, "mt-9")}>{t("open")}<Icon name="gift" className="h-4.5 w-4.5" /></button></>}
      </div>
      {open && <div className="hov-two-in space-y-14">
        {g.k === "matrix" ? <MatrixFull m={m} date={birth} sel={sel} onSel={setSel} basic className="mx-auto w-full max-w-[620px]" /> : <div className="mx-auto w-full max-w-[460px] rounded-[26px] bg-[#160d14] p-6 text-[#F3E9DD]"><Web steps={steps} label={(k) => place(k)} /></div>}
        <SheetBand about={g.k} who={who} cfg={cfg} other={false} app={app} />
        <section className={cn("border-t pt-9", line)}><h2 className={H2}>{t("nextT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("next")}</p><div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">{more && <Link href={more} className={GOLD_BTN}>{t("deeper")}</Link>}<button type="button" onClick={onMake} className="min-h-12 text-[17px] underline underline-offset-[6px] hover:text-gold">{t("give")}</button></div></section>
      </div>}
    </div>
  );
}
