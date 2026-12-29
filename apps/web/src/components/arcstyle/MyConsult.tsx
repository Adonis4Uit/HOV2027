"use client";
/* eslint-disable @next/next/no-img-element */
/** Account › My stylist (N103): every consultation from the payment to the lookbook: survey and photographs, dates, messages, answer. */
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { TestPay } from "@/components/sim/TestPay";
import { PointsPay } from "@/components/pay/PointsPay";
import { GOLD_BTN } from "@/components/mine/kit";
import { Icon } from "@/components/icons/Icon";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { dropPhoto, photoUrls, sendPhoto, styleMine, type StyleOrder, type StylePhoto } from "@/lib/style-orders";
import { useStyleOrders } from "./hooks";
import { Lookbook } from "./Lookbook";
import { OrderTalk } from "./OrderTalk";
import { useFive } from "./points";

const KIND = ["dress", "top", "bottom", "coat", "shoes", "bag", "jewel", "me"] as const, ASK = ["life", "love", "hate", "body", "size", "budget", "goal"] as const, STEPS = ["form", "dates", "set", "work", "done"] as const;
export function MyConsult({ max, app }: { /** Photographs allowed. */ max: number; app?: boolean }) {
  const t = useTranslations("StyleMine"), tk = useTranslations("Consult"), fmt = useFormatter(), o = useStyleOrders(), want = useSearchParams().get("o"), list = o.list.filter((x) => x.kind !== "pack" && x.status !== "cancelled"), [id, setId] = useState<string | null>(want), cur = list.find((x) => x.id === id) ?? list[0], line = app ? "border-white/15" : "border-hairline";
  if (!o.ready) return <div aria-hidden className={cn("h-60 animate-pulse rounded-[24px] border", line)} />;
  if (o.bad) return <p role="alert" className="text-[17px]">{t("bad")} <button type="button" onClick={() => void o.load()} className="underline underline-offset-[6px] hover:text-gold">{t("again")}</button></p>;
  if (!cur) return <div className="max-w-2xl"><p className="text-[18px] leading-relaxed">{t("none")}</p><Link href={app ? "/hovapp/stylist" : "/consultations"} className={cn(GOLD_BTN, "mt-6")}>{t("see")}<Icon name="arrow" className="h-4 w-4" /></Link></div>;
  return (
    <div>
      {list.length > 1 && <div role="group" aria-label={t("which")} className="hov-scroll-x -mx-5 mb-10 flex gap-2.5 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">{list.map((x) => <button key={x.id} type="button" aria-pressed={x.id === cur.id} onClick={() => setId(x.id)} className={cn("min-h-12 shrink-0 rounded-full border px-5 text-[16px] transition-colors", x.id === cur.id ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{tk(`k.${x.kind as "online"}.t`)} · {fmt.dateTime(new Date(x.created_at), { day: "numeric", month: "short" })}</button>)}</div>}
      <One key={cur.id} o={cur} uid={o.uid!} max={max} line={line} app={app} reload={o.load} put={(x) => o.setList((l) => l.map((y) => (y.id === x.id ? x : y)))} />
    </div>
  );
}

function One({ o, uid, max, line, app, reload, put }: { o: StyleOrder; uid: string; max: number; line: string; app?: boolean; reload: () => Promise<void>; put: (x: StyleOrder) => void }) {
  const t = useTranslations("StyleMine"), tk = useTranslations("Consult"), fmt = useFormatter(), locale = useLocale(), birth = useBirth(), [urls, setUrls] = useState<Record<string, string>>({}), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [edit, setEdit] = useState(false);
  const [f, setF] = useState<Record<string, string>>(() => Object.fromEntries(ASK.map((k) => [k, String(o.form[k] ?? "")]))), [ph, setPh] = useState<StylePhoto[]>(o.photos), saved = useRef(JSON.stringify([f, o.photos]));
  const five = useFive(birth.date ? { date: birth.date, time: birth.time, city: birth.city } : null), paths = useMemo(() => ph.map((x) => x.path).join("|"), [ph]);
  useEffect(() => { if (!paths) return; let on = true; void photoUrls(paths.split("|")).then((u) => on && setUrls((x) => ({ ...x, ...u }))); return () => { on = false; }; }, [paths]);
  const steps = o.kind === "look" ? STEPS.filter((x) => x !== "dates" && x !== "set") : STEPS, at = (steps as readonly string[]).indexOf(o.step), when = (d: string) => fmt.dateTime(new Date(d), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }), late = !!o.support_until && new Date(o.support_until) < new Date();
  const body = () => ({ form: { ...f, ...(birth.date ? { born: birth.date, time: birth.time || undefined, place: birth.city?.name } : {}), ...(five ? { five } : {}) }, photos: ph.map(({ path, k, note }) => ({ path, k, note })) });
  const keep = async (what: "form" | "send") => { setBusy(what); setErr(""); const r = await styleMine(o.id, what, body()); setBusy(""); if (r.error || !r.order) return setErr("err"); saved.current = JSON.stringify([f, ph]); put(r.order); setPh(r.order.photos); setEdit(false); if (what === "send") window.scrollTo({ top: 0, behavior: "smooth" }); };
  // What she types is kept by itself while she fills the survey.
  useEffect(() => { if (o.status !== "paid" || o.step !== "form" || JSON.stringify([f, ph]) === saved.current) return; const i = setTimeout(() => { const now = JSON.stringify([f, ph]); void styleMine(o.id, "form", body()).then((r) => { if (r.order) saved.current = now; }); }, 1600); return () => clearTimeout(i); }, [f, ph]); // eslint-disable-line react-hooks/exhaustive-deps
  const add = async (files: File[]) => { const room = max - ph.length, take = files.slice(0, Math.max(0, room)); if (files.length > room) setErr("full"); else setErr(""); for (let i = 0; i < take.length; i++) { setBusy(t("sending", { a: i + 1, b: take.length })); const p = await sendPhoto(uid, o.id, take[i]!); if (p) setPh((x) => [...x, { path: p }]); else setErr("photo"); } setBusy(""); };
  const fields = (
    <div className="space-y-12">
      <section><h2 className="font-display text-[clamp(1.9rem,4.6vw,2.7rem)] leading-tight">{t("askT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("askX")}</p>
        <div className="mt-7 grid gap-x-10 gap-y-7 md:grid-cols-2">{ASK.map((k) => <label key={k} className={cn("block text-[17px] leading-snug", k === "goal" && "md:col-span-2")}>{t(`a.${k}`)}<textarea value={f[k]} rows={k === "size" || k === "budget" ? 2 : 3} maxLength={1200} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={cn("mt-2.5 block w-full rounded-2xl border bg-transparent p-4 text-[17px] leading-relaxed outline-none focus:border-gold", line)} /></label>)}</div>
        {!birth.date && birth.ready && <p className="mt-6 text-[16.5px]">{t("birth")} <Link href={app ? "/hovapp/me" : "/account/profile"} className="text-gold underline underline-offset-[6px]">{t("birthGo")}</Link></p>}</section>
      <section><h2 className="font-display text-[clamp(1.9rem,4.6vw,2.7rem)] leading-tight">{t("photoT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("photoX", { n: max })}</p>
        <PhotoButtons onFiles={(x) => void add(x)} multiple busy={busy && busy !== "form" && busy !== "send" ? busy : false} disabled={ph.length >= max} className="mt-5" />
        {!!ph.length && <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:grid-cols-4">{ph.map((x, i) => <li key={x.path} className="min-w-0">
          <div className={cn("relative aspect-[3/4] overflow-hidden rounded-[16px] border", line)}>{urls[x.path] && <img src={urls[x.path]} alt={x.note ?? ""} className="h-full w-full object-cover" />}<button type="button" aria-label={t("drop")} onClick={() => { void dropPhoto(x.path); setPh(ph.filter((y) => y !== x)); }} className="absolute top-2 right-2 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white"><Icon name="trash" className="h-4 w-4" /></button></div>
          <select value={x.k ?? ""} aria-label={t("kind")} onChange={(e) => setPh(ph.map((y, j) => (j === i ? { ...y, k: e.target.value || undefined } : y)))} className={cn("mt-2.5 h-12 w-full rounded-xl border bg-transparent px-3 text-[16px]", line, app && "[&>option]:text-black")}><option value="">{t("kind")}</option>{KIND.map((k) => <option key={k} value={k}>{t(`p.${k}`)}</option>)}</select>
          <input value={x.note ?? ""} maxLength={200} placeholder={t("note")} aria-label={t("note")} onChange={(e) => setPh(ph.map((y, j) => (j === i ? { ...y, note: e.target.value } : y)))} className={cn("mt-2 h-12 w-full rounded-xl border bg-transparent px-3 text-[16px] outline-none focus:border-gold", line)} /></li>)}</ul>}
        <p className="mt-6 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("private")}</p></section>
      {err && <p role="alert" className="text-[17px]">{t(`e.${err}` as "e.err")}</p>}
      <div className="flex flex-wrap items-center gap-4"><button type="button" disabled={!!busy} onClick={() => void keep("send")} className={GOLD_BTN}>{busy === "send" ? "…" : t(o.step === "form" ? "sendAll" : "saveAll")}</button>{edit && <button type="button" onClick={() => setEdit(false)} className="min-h-12 px-2 text-[16.5px] underline underline-offset-[6px]">{t("close")}</button>}</div>
    </div>
  );
  return (
    <div className="space-y-12">
      <header><p className="text-[16.5px] text-gold">{t("number", { n: o.number })}</p><h2 className="mt-1 font-display text-[clamp(2.2rem,5.6vw,3.6rem)] leading-[1.02] text-balance">{tk(`k.${o.kind as "online"}.t`)}</h2></header>
      {o.status === "pending" ? <div><p className="max-w-2xl text-[17.5px] leading-relaxed">{t("unpaid")}</p>{o.is_test ? <TestPay kind="style" id={o.id} title={tk(`k.${o.kind as "online"}.t`)} onPaid={() => void reload()} className="mt-5 max-w-xl" /> : <Link href={app ? "/hovapp/stylist#order" : "/consultations#order"} className="mt-5 inline-flex min-h-12 items-center text-[17px] text-gold underline underline-offset-[6px]">{t("how")}</Link>}<PointsPay kind="style" id={o.id} pln={Number(o.pln)} cost={o.points || undefined} uid={uid} onPaid={() => void reload()} className="mt-5 max-w-xl" /></div>
      : o.status === "refunded" ? <p className="text-[17.5px]">{t("refunded")}</p> : <>
        <ol className={cn("grid border-t", line)} style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label={t("stepsT")}>{steps.map((x, i) => <li key={x} aria-current={i === at ? "step" : undefined} className={cn("-mt-px border-t-2 pt-3 pr-2 text-[14px] leading-tight sm:text-[16px]", i <= at ? "border-gold" : "border-transparent opacity-55")}><span className="max-sm:sr-only">{t(`st.${x}`)}</span></li>)}</ol>
        <p aria-hidden className="-mt-1 text-[16.5px] sm:hidden">{at + 1}/{steps.length} · {t(`st.${steps[Math.max(0, at)]!}`)}</p>
        {o.step === "form" && fields}
        {o.step === "dates" && (o.dates.length ? <section><h3 className="font-display text-[clamp(1.9rem,4.6vw,2.7rem)] leading-tight">{t("pickT")}</h3>{o.place && <p className="mt-3 text-[17px]">{o.place}</p>}<ul className="mt-6 grid gap-3 md:grid-cols-2">{o.dates.map((d) => { const gone = new Date(d) < new Date(); return <li key={d}><button type="button" disabled={gone || !!busy} onClick={async () => { setBusy("pick"); const r = await styleMine(o.id, "pick", { at: d }); setBusy(""); if (r.order) put(r.order); else setErr("err"); }} className={cn("min-h-16 w-full rounded-[18px] border px-5 text-left text-[17.5px] transition-colors first-letter:uppercase hover:border-gold disabled:opacity-45", line)}>{when(d)}</button></li>; })}</ul><p className="mt-4 text-[16px] opacity-75">{t("pickX")}</p></section> : <p className="max-w-2xl text-[18px] leading-relaxed">{t("waitDates")}</p>)}
        {o.step === "set" && o.at && <section className="rounded-[24px] border border-gold p-6 sm:p-8"><p className="text-[17px] text-gold">{t("setT")}</p><p className="mt-1 font-display text-[clamp(1.8rem,5vw,3rem)] leading-tight first-letter:uppercase">{when(o.at)}</p>{o.place && <p className="mt-3 text-[17.5px] [overflow-wrap:anywhere]">{/^https?:\/\//.test(o.place) ? <a href={o.place} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-[6px]">{o.place}</a> : o.place}</p>}{o.dates.filter((d) => new Date(d) > new Date()).length > 1 && <details className="mt-5"><summary className="cursor-pointer text-[16.5px] underline underline-offset-[6px]">{t("other")}</summary><ul className="mt-3 flex flex-wrap gap-2.5">{o.dates.filter((d) => d !== o.at && new Date(d) > new Date()).map((d) => <li key={d}><button type="button" onClick={async () => { const r = await styleMine(o.id, "pick", { at: d }); if (r.order) put(r.order); }} className={cn("min-h-12 rounded-full border px-5 text-[16px] hover:border-gold", line)}>{when(d)}</button></li>)}</ul></details>}</section>}
        {o.step === "work" && <p className="max-w-2xl text-[18px] leading-relaxed">{t("working")}</p>}
        {o.step === "done" && <Lookbook o={o} urls={urls} line={line} />}
        {err && o.step !== "form" && !edit && <p role="alert" className="text-[17px]">{t(`e.${err}` as "e.err")}</p>}
        {o.step !== "form" && o.step !== "done" && (edit ? fields : <button type="button" onClick={() => setEdit(true)} className="min-h-12 text-[17px] underline decoration-gold underline-offset-[7px]">{t("editAll", { n: ph.length })}</button>)}
        <section className={cn("border-t pt-10", line)}><h3 className="font-display text-[clamp(1.9rem,4.6vw,2.7rem)] leading-tight">{t("talkT")}</h3>{o.support_until && !late && <p className="mt-2 text-[16.5px] opacity-80">{t("until", { d: new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(new Date(o.support_until)) })}</p>}<OrderTalk id={o.id} line={line} closed={late} className="mt-6 max-w-3xl" /></section>
      </>}
    </div>
  );
}
