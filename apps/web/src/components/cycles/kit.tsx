"use client";
// Shared pieces of the pages on the cycles of the sky (24/12): the dark opening with the birth details, which opens by itself when we already know them.
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Children, useEffect, useId, useRef, useState } from "react";
import { rememberBirth, useBirth } from "@/components/auth/useBirth";
import { CityField } from "@/components/calculator/CityField";
import { Icon } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { mediaPic } from "@/lib/tile-pics";
import { type Born, okBirth } from "@/lib/born";
import { cn } from "@/lib/cn";
import { moonFace } from "@/lib/moon-face";

export { H2 } from "./look";
export const GOLD_BTN = "inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] transition-colors hover:bg-[#d8b67e] disabled:opacity-60";
export const INPUT = "mt-2 block h-14 w-full rounded-xl border border-white/25 bg-white/[0.04] px-4 text-[17px] text-white [color-scheme:dark] outline-none focus:border-[#C9A46A] aria-[invalid=true]:border-[#F0A79A]";
export const lineOf = (app?: boolean) => (app ? "border-white/15" : "border-hairline");

/** What we know of the birth, the form to write it, and the moment it is ready. */
export function useBorn() {
  const birth = useBirth(), begun = useRef(false);
  const [f, setF] = useState<Born>({ date: "", time: "", city: null }), [born, setBorn] = useState<Born | null>(null), [bad, setBad] = useState<"" | "bad" | "badCity">(""), [edit, setEdit] = useState(false);
  useEffect(() => {
    if (!birth.ready || begun.current) return;
    begun.current = true;
    if (!okBirth(birth.date)) return;
    const q = { date: birth.date, time: birth.city ? birth.time : "", city: birth.city };
    setF(q); setBorn(q);
  }, [birth.ready, birth.date, birth.time, birth.city]);
  const go = () => {
    if (!okBirth(f.date)) return setBad("bad");
    if (f.time && !f.city) return setBad("badCity");
    setBad(""); setBorn({ ...f }); setEdit(false); rememberBirth(f);
  };
  return { f, set: (p: Partial<Born>) => { setBad(""); setF((x) => ({ ...x, ...p })); }, born, bad, go, edit, setEdit, ready: birth.ready };
}
type Hook = ReturnType<typeof useBorn>;

export function BornForm({ b, button, dateOnly, extra }: { b: Hook; button: string; dateOnly?: boolean; /** One more field, after the date. */ extra?: React.ReactNode }) {
  const t = useTranslations("Born"), tc = useTranslations("Calculator.form"), id = useId(), lab = "block text-[15px] text-white/75";
  return (
    <form className="mt-8 max-w-2xl" onSubmit={(e) => { e.preventDefault(); b.go(); }}>
      <div className={cn("grid gap-5", (!dateOnly || !!extra) && "sm:grid-cols-2")}>
        <div><label htmlFor={`${id}d`} className={lab}>{t("date")}</label><input id={`${id}d`} type="date" required min="1920-01-01" max={new Date().toISOString().slice(0, 10)} value={b.f.date} aria-invalid={b.bad === "bad"} onChange={(e) => b.set({ date: e.target.value })} className={INPUT} /></div>
        {extra}
        {!dateOnly && <div><label htmlFor={`${id}t`} className={lab}>{t("time")}</label><input id={`${id}t`} type="time" value={b.f.time} onChange={(e) => b.set({ time: e.target.value })} className={INPUT} /></div>}
        {!dateOnly && <div className="sm:col-span-2"><CityField label={<span className="text-[15px] tracking-normal text-white/75 normal-case">{t("city")}</span>} hint="" placeholder={tc("cityPlaceholder")} emptyText={tc("cityNone")} value={b.f.city} onChange={(city) => b.set({ city })} invalid={b.bad === "badCity"} /></div>}
      </div>
      {!dateOnly && <p className="mt-4 text-[15px] text-white/65">{t("optional")}</p>}
      {b.bad && <p role="alert" className="mt-4 text-[16px] text-[#F0A79A]">{t(b.bad)}</p>}
      <button type="submit" className={cn(GOLD_BTN, "mt-7")}>{button}<Icon name="arrow" className="h-4 w-4" /></button>
    </form>
  );
}

/** The dark opening: title and form, or the result with «change the details». */
export function Night({ b, title, lead, button, dateOnly, art, children: kids, extra, pic, glow = "#3a1230" }: { b: Hook; /** A picture of Admin › Images › Openings, while there is only the form. */ pic?: string; extra?: React.ReactNode; title: string; lead: string; button: string; dateOnly?: boolean; art?: React.ReactNode; glow?: string; /** The result: replaces title and form. */ children?: React.ReactNode }) {
  // Two empty results are a list, and a list is never empty for React: count what is really there, or the form disappears.
  const children = Children.toArray(kids).length ? kids : null;
  const t = useTranslations("Born"), form = <BornForm b={b} button={button} dateOnly={dateOnly} extra={extra} />, src = mediaPic(useSiteUi().media, pic?.startsWith("tile.") ? pic : `open.${pic}`), side = !!pic && !!src && !children;
  return (
    <div className={cn("relative overflow-hidden rounded-[26px] text-[#F3E9DD]", !side && "p-6 sm:p-10 lg:p-14")} style={{ background: `radial-gradient(120% 90% at 85% 0%, ${glow} 0%, #160d14 60%)` }}>
      {side && <div aria-hidden className="hov-open-pic relative aspect-[5/4] w-full sm:aspect-[2/1] lg:absolute lg:top-0 lg:right-0 lg:aspect-auto lg:h-full lg:max-h-[900px] lg:w-[46%]"><Image src={src} alt="" fill priority sizes="(min-width: 1280px) 552px, (min-width: 1024px) 46vw, 100vw" className="object-cover" /></div>}
      <div className={cn("relative grid grid-cols-1 items-center gap-10", !!art && "lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]", side && "-mt-10 p-6 pt-0 sm:-mt-16 sm:p-10 sm:pt-0 lg:mt-0 lg:min-h-[620px] lg:p-14")}>
        <div className={cn("min-w-0", side && "lg:max-w-[54%]")}>
          {children ? <><h1 className="text-[17px] text-white/75">{title}</h1>{children}</> : <>
            <h1 className="max-w-3xl font-display text-[clamp(2.7rem,8.5vw,5rem)] leading-[0.95] text-balance">{title}</h1>
            <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{lead}</p>
            {form}
          </>}
          {children && (b.edit ? <div className="mt-8 border-t border-white/12">{form}</div> : <button type="button" onClick={() => b.setEdit(true)} className="mt-6 flex min-h-12 items-center gap-2.5 text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("change")}</button>)}
        </div>
        {art}
      </div>
    </div>
  );
}

/** The real Moon, lit as she was. */
export function MoonDisc({ angle, label, className }: { angle: number; label: string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let off = false;
    void moonFace(560, angle).then((c) => { if (off || !c || !box.current) return; c.className = "h-full w-full"; c.setAttribute("aria-hidden", "true"); box.current.replaceChildren(c); });
    return () => { off = true; };
  }, [angle]);
  // Drawn at once as a flat shape; the real map of the Moon takes its place when it arrives.
  const a = ((angle % 360) + 360) % 360, waxing = a <= 180, k = Math.cos((a * Math.PI) / 180);
  return <span ref={box} role="img" aria-label={label} aria-hidden={label ? undefined : true} className={cn("block aspect-square rounded-full bg-[#2a2430] shadow-[0_0_70px_rgba(230,215,190,.22)]", className)}><svg viewBox="-50 -50 100 100" className="block h-full w-full" aria-hidden="true"><path d={`M0 -49A49 49 0 0 1 0 49A${(49 * Math.abs(k)).toFixed(2)} 49 0 0 ${k > 0 ? 0 : 1} 0 -49Z`} fill="#E6D9BE" transform={waxing ? undefined : "scale(-1 1)"} /></svg></span>;
}

/** A list of short facts: a name and its text, two by two on a computer. */
export function Rows({ rows, app }: { rows: [React.ReactNode, React.ReactNode][]; app?: boolean }) {
  return <dl className="grid gap-x-14 md:grid-cols-2">{rows.map(([k, x], i) => <div key={i} className={cn("border-t py-6", lineOf(app))}><dt className="font-display text-2xl leading-tight">{k}</dt><dd className="mt-2 text-[17px] leading-relaxed opacity-85">{x}</dd></div>)}</dl>;
}
