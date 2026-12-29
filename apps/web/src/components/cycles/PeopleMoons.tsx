"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { instantOf, okBirth, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useChart } from "./chart";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "./kit";

type Person = { id: string; name: string; sign: number; /** The Moon changed sign that day and the hour is not known. */ or?: number };
const MOOD = ["same", "near", "talk", "spark", "calm", "far", "mirror"] as const;

/** H19 (switch «peopleMoons»): the Moons of the people in the passports next to one's own: who calms and who sets on fire. */
export function PeopleMoons({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("PeopleMoons"), b = useBorn(), c = useChart(b.born), { user } = useAuth(), line = lineOf(app), [list, setList] = useState<Person[]>([]), [read, setRead] = useState(false), [name, setName] = useState(""), [date, setDate] = useState(""), [on, setOn] = useState("");
  const moonOf = async (day: string, time?: string | null): Promise<{ sign: number; or?: number }> => {
    const { longitudeOf } = await import("@hov/astro/cycles"), at = (h: string) => Math.floor(longitudeOf("Moon", instantOf(day, h)) / 30) % 12;
    if (time) return { sign: at(time.slice(0, 5)) };
    const sign = at("12:00"), a = at("00:01"), z = at("23:59"); return { sign, ...(a !== sign ? { or: a } : z !== sign ? { or: z } : {}) };
  };
  useEffect(() => {
    if (!user) return setRead(true);
    let off = false;
    void supabaseBrowser().from("saved_charts").select("id, label, birth_date, birth_time").order("created_at", { ascending: false }).limit(40).then(async ({ data }) => {
      const rows = await Promise.all((data ?? []).filter((x) => x.birth_date).map(async (x) => ({ id: x.id, name: x.label || "…", ...(await moonOf(x.birth_date!, x.birth_time)) })));
      if (!off) { setList((l) => [...rows, ...l.filter((y) => y.id.startsWith("n"))]); setRead(true); }
    });
    return () => { off = true; };
  }, [user]);
  const mine = c ? Math.floor(c.lon.Moon / 30) % 12 : null, dist = (x: number) => { const d = Math.abs(x - (mine ?? 0)) % 12; return Math.min(d, 12 - d); };
  const add = async () => { if (!okBirth(date) || !name.trim()) return; const p = { id: `n${Date.now()}`, name: name.trim().slice(0, 40), ...(await moonOf(date)) }; setList((l) => [...l, p]); setOn(p.id); setName(""); setDate(""); };
  const calm = list.filter((p) => [0, 2, 4].includes(dist(p.sign))), fire = list.filter((p) => ![0, 2, 4].includes(dist(p.sign))), inp = cn("mt-2 block h-14 w-full rounded-xl border bg-transparent px-4 text-[17px]", app ? "border-white/20 [color-scheme:dark]" : "border-hairline");
  const Row = (p: Person) => { const m = MOOD[dist(p.sign)]!, open = on === p.id; return <li key={p.id} className={cn("border-t", line)}><button type="button" aria-expanded={open} onClick={() => setOn(open ? "" : p.id)} className="grid w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 py-5 text-left"><SignGlyph sign={SIGNS[p.sign]!} variant="line" className="h-8 w-8 text-gold" /><span className="min-w-0"><span className="block truncate font-display text-[1.5rem] leading-tight">{p.name}</span><span className="block text-[15.5px] opacity-75">{t("moonIn", { sign: signsIn[SIGNS[p.sign]!] })}{p.or !== undefined && ` ${t("orIn", { sign: signsIn[SIGNS[p.or]!] })}`}</span></span><span className="text-[15.5px] text-gold">{t(`m.${m}.t`)}</span></button>
    {open && <div className="max-w-2xl pb-7 pl-14 text-[17px] leading-relaxed"><p>{t(`m.${m}.x`)}</p><p className="mt-3"><strong className="font-medium">{t("needs", { name: p.name })}</strong> {t(`need.${SIGNS[p.sign]!}`)}</p><p className="mt-3 opacity-85">{t(`m.${m}.d`)}</p></div>}</li>; };
  return (
    <div className="space-y-16 md:space-y-24">
      <Night pic="tile.moons" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#2a2a52">
        {mine != null && <><p className="mt-4 flex items-center gap-5 font-display text-[clamp(2.2rem,6.6vw,4.2rem)] leading-[1] text-balance"><SignGlyph sign={signAt(mine * 30 + 1)} variant="line" className="h-14 w-14 shrink-0 text-[#E8CB8F]" />{t("yours", { sign: signsIn[SIGNS[mine]!] })}</p><p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/85">{t("youNeed")} {t(`need.${SIGNS[mine]!}`)}</p></>}
      </Night>
      {mine != null && <>
        {list.length > 0 && <div className="grid gap-x-14 gap-y-14 lg:grid-cols-2">{([["calm", calm], ["fire", fire]] as const).map(([k, xs]) => <section key={k}><h2 className={H2}>{t(`${k}T`)}</h2><p className="mt-3 text-[16.5px] leading-relaxed opacity-80">{t(`${k}X`)}</p>{xs.length ? <ul className="mt-6">{xs.map(Row)}</ul> : <p className={cn("mt-6 border-t pt-5 text-[17px] opacity-75", line)}>{t(`${k}0`)}</p>}</section>)}</div>}
        <section className={cn("border-t pt-9", line)}><h2 className={H2}>{t(list.length ? "addMore" : "addT")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t(user ? "addX" : "addGuest")} {user && <Link href="/account/passports" className="underline underline-offset-[5px]">{t("passports")}</Link>}</p>
          <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="mt-6 grid max-w-3xl gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"><label className="text-[15.5px]">{t("name")}<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className={inp} /></label><label className="text-[15.5px]">{t("date")}<input type="date" min="1920-01-01" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className={inp} /></label><button type="submit" disabled={!name.trim() || !okBirth(date) || !read} className={GOLD_BTN}>{t("add")}</button></form>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("fair")}</p></section>
      </>}
    </div>
  );
}
