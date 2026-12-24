import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getFormatter, getTranslations } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { venusRetro } from "@/lib/sky";
import { type Lesson, LESSONS } from "@/lib/venus-school";
import { sheetData } from "@/lib/venus-sheet";
import { CompareVenus, MyAspects, WardrobeTest } from "./SchoolParts";

const H2 = "font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]", DARK = "bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] text-[#F3E9DD]";
const ICON: Record<Lesson, IconName> = { test: "check", compare: "users", planets: "globe", secondhand: "search", firstaid: "heart", retrograde: "moon", art: "star", faq: "journal" };
const L = (app?: boolean) => (app ? "border-white/15" : "border-hairline");

async function List({ app, but }: { app?: boolean; but?: Lesson }) {
  const t = await getTranslations("VenusSchool"), base = `${app ? "/hovapp" : ""}/venus/school`;
  return <ol className="grid gap-x-12 md:grid-cols-2">{LESSONS.filter((k) => k !== but).map((k) => <li key={k}><Link href={`${base}/${k}`} className={cn("group grid h-full grid-cols-[1.75rem_minmax(0,1fr)_1rem] items-start gap-x-4 border-t py-6", L(app))}><Icon name={ICON[k]} className="mt-1 h-6 w-6 text-gold" /><span className="min-w-0"><span className="block font-display text-[clamp(1.5rem,4.4vw,2rem)] leading-tight transition-colors group-hover:text-gold">{t(`topic.${k}.t`)}</span><span className="mt-1.5 block text-[16.5px] leading-relaxed opacity-75">{t(`topic.${k}.x`)}</span></span><span aria-hidden className="mt-2 opacity-50 transition-transform group-hover:translate-x-1">→</span></Link></li>)}</ol>;
}

/** /venus/school: the eight lessons. */
export async function SchoolIndex({ app }: { app?: boolean }) {
  const t = await getTranslations("VenusSchool");
  return <div className="space-y-12 md:space-y-16"><div className={cn("rounded-[26px] p-6 sm:p-10 lg:p-14", DARK)}><h1 className="max-w-3xl font-display text-[clamp(2.8rem,9vw,5.8rem)] leading-[0.93]">{t("title")}</h1><p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/80">{t("lead")}</p></div><List app={app} /></div>;
}

const Lines = ({ list, app, ok }: { list: string[]; app?: boolean; ok?: boolean }) => <ul className="mt-5">{list.map((x) => <li key={x} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-t py-4 text-[17.5px] leading-relaxed", L(app))}><span aria-hidden className={ok === false ? "opacity-50" : "text-gold"}>{ok === false ? "–" : "✓"}</span>{x}</li>)}</ul>;

async function Body({ k, locale, app }: { k: Lesson; locale: string; app?: boolean }) {
  const t = await getTranslations("VenusSchool"), base = app ? "/hovapp/venus" : "/venus", line = L(app);
  if (k === "test") return <WardrobeTest app={app} base={base} t={t.raw("test") as never} />;
  if (k === "compare") {
    const [d, { signs }, ts, s] = await Promise.all([sheetData(locale), signNames(), getTranslations("Sheet"), getSettings()]);
    return <CompareVenus app={app} night={!app && s.lab.datenight !== false} t={t.raw("cmp") as never} traits={d.traits} signs={signs} looks={Object.fromEntries(SIGNS.map((x) => [x, d.pics[x].look])) as Record<Sign, string>} words={Object.fromEntries(SIGNS.map((x) => [x, { pieces: ts(`signs.${x}.pieces` as "signs.aries.pieces"), jewels: ts(`signs.${x}.jewels` as "signs.aries.jewels") }])) as never} />;
  }
  if (k === "planets") {
    const s = await getSettings(), words = t.raw("planets.body") as Record<string, string[]>, names = t.raw("planets.names") as Record<string, string>, por = app ? "/hovapp/portrait" : "/portrait";
    return <div className="space-y-14"><MyAspects app={app} t={t.raw("planets") as never} words={words} names={names} portrait={pageOn(por, s.features, s.placeOff) ? por : null} />
      <ul className="grid gap-x-12 md:grid-cols-2">{Object.entries(words).map(([b, w]) => <li key={b} className={cn("border-t py-7", line)}><h2 className="font-display text-[clamp(1.8rem,5vw,2.4rem)] leading-none">{names.Venus} + {names[b]}</h2><dl className="mt-4 space-y-3 text-[17px] leading-relaxed">{([["easy", 0], ["hard", 1], ["wear", 2]] as const).map(([x, i]) => <div key={x}><dt className="text-[15px] text-gold">{t(`planets.${x}`)}</dt><dd>{w[i]}</dd></div>)}</dl></li>)}</ul></div>;
  }
  if (k === "secondhand") {
    const [{ signs }, s] = await Promise.all([signNames(), getSettings()]);
    return <div className="space-y-14 md:space-y-20"><section><h2 className={H2}>{t("hunt.checkT")}</h2><ol className="mt-6 grid gap-x-12 md:grid-cols-2">{(t.raw("hunt.check") as string[]).map((x, i) => <li key={x} className={cn("grid grid-cols-[2.75rem_minmax(0,1fr)] items-baseline gap-x-3 border-t py-4", line)}><span aria-hidden className="font-display text-3xl leading-none text-gold tabular-nums">{i + 1}</span><span className="text-[17.5px] leading-relaxed">{x}</span></li>)}</ol></section>
      <section className="grid gap-12 md:grid-cols-2 md:gap-14"><div><h2 className={H2}>{t("hunt.labelT")}</h2><Lines app={app} list={t.raw("hunt.label") as string[]} /></div><div><h2 className={H2}>{t("hunt.saveT")}</h2><ul className="mt-5">{(t.raw("hunt.save") as string[]).map((x, i) => <li key={x} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-t py-4 text-[17.5px] leading-relaxed", line)}><span aria-hidden className={i === 2 ? "opacity-50" : "text-gold"}>{i === 2 ? "–" : "✓"}</span>{x}</li>)}</ul></div></section>
      <section><h2 className={H2}>{t("hunt.lookT")}</h2><ul className="mt-6 grid gap-x-12 md:grid-cols-2">{SIGNS.map((x) => <li key={x} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-4 border-t py-4", line)}><SignGlyph sign={x} variant="line" className="mt-1 h-6 w-6 text-gold" /><div><h3 className="font-display text-[22px] leading-tight">{signs[x]}</h3><p className="mt-1 text-[16.5px] leading-relaxed">{t(`hunt.look.${x}`)}</p></div></li>)}</ul>{s.shopEnabled && <Link href="/shop" className="mt-7 inline-flex min-h-14 items-center gap-3 rounded-full bg-[#7A1E4E] px-8 text-[17px] text-[#FBEFE6] hover:bg-[#8f255c]">{t("hunt.shop")}<Icon name="arrow" className="h-4 w-4" /></Link>}</section></div>;
  }
  if (k === "firstaid") return <dl className="grid gap-x-12 md:grid-cols-2">{(t.raw("fa") as [string, string][]).map(([q, a]) => <div key={q} className={cn("border-t py-6", line)}><dt className="font-display text-[clamp(1.5rem,4.2vw,1.9rem)] leading-tight">{q}</dt><dd className="mt-2.5 text-[17.5px] leading-relaxed"><span className="text-gold">{t("fal.r")}: </span>{a}</dd></div>)}</dl>;
  if (k === "retrograde") {
    const [f, { signsIn }] = await Promise.all([getFormatter(), signNames()]), r = venusRetro(), day = (x: string) => f.dateTime(new Date(`${x}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric" }), span = (x: { from: string; to: string }) => t("re.from", { from: day(x.from), to: day(x.to) }), where = (s: [Sign, Sign]) => (s[0] === s[1] ? signsIn[s[0]] : `${signsIn[s[0]]} → ${signsIn[s[1]]}`);
    return <div className="space-y-14 md:space-y-20"><div className={cn("rounded-[26px] p-6 sm:p-10 lg:p-12", DARK)}><h2 className="font-display text-[clamp(2.1rem,6vw,3.6rem)] leading-[1]">{r.on ? t("re.now") : t("re.direct")}</h2>{r.on && r.last && <p className="mt-3 text-[18px] text-white/85">{t("re.until", { date: day(r.last.to) })}</p>}
        <dl className="mt-7 grid gap-6 sm:grid-cols-2">{[...(r.next[0] ? [[t("re.next"), r.next[0]] as const] : []), ...(r.last && !r.on ? [[t("re.last"), r.last] as const] : [])].map(([n, x]) => <div key={n} className="border-t border-white/15 pt-4"><dt className="text-[15px] text-[#E8CB8F]">{n}</dt><dd className="mt-1.5 font-display text-[clamp(1.4rem,3.8vw,1.8rem)] leading-snug">{span(x)}</dd><dd className="mt-1 text-[16px] text-white/70">{where(x.signs)}</dd></div>)}</dl></div>
      <p className="max-w-3xl font-display text-[clamp(1.45rem,3.8vw,2rem)] leading-snug">{t("re.what")}</p>
      <section className="grid gap-12 md:grid-cols-2 md:gap-14"><div><h2 className={H2}>{t("re.doT")}</h2><Lines app={app} list={t.raw("re.do") as string[]} ok /></div><div><h2 className={H2}>{t("re.dontT")}</h2><Lines app={app} list={t.raw("re.dont") as string[]} ok={false} /></div></section>
      <section><h2 className={H2}>{t("re.list")}</h2><ul className="mt-6">{r.next.map((x) => <li key={x.from} className={cn("flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-t py-4", line)}><span className="font-display text-[clamp(1.35rem,3.8vw,1.7rem)] leading-tight">{span(x)}</span><span className="text-[16px] opacity-70">{where(x.signs)}</span></li>)}</ul></section></div>;
  }
  if (k === "art") return <ol>{(t.raw("art") as [string, string, string][]).map(([y, n, x]) => <li key={n} className={cn("grid gap-x-10 gap-y-2 border-t py-7 md:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] md:py-9", line)}><p className="font-display text-[clamp(1.7rem,5vw,3rem)] leading-none text-gold">{y}</p><div><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.5rem)] leading-tight">{n}</h2><p className="mt-2.5 max-w-2xl text-[17.5px] leading-relaxed">{x}</p></div></li>)}</ol>;
  return <div>{(t.raw("faq") as [string, string][]).map(([q, a], i) => <details key={q} open={i === 0} className={cn("group border-t", line)}><summary className="flex min-h-16 cursor-pointer list-none items-center gap-5 py-4 [&::-webkit-details-marker]:hidden"><h2 className="min-w-0 flex-1 font-display text-[clamp(1.4rem,4.2vw,1.9rem)] leading-tight">{q}</h2><Icon name="plus" className="h-5 w-5 shrink-0 text-gold transition-transform group-open:rotate-45" /></summary><p className="max-w-3xl pb-6 text-[17.5px] leading-relaxed">{a}</p></details>)}</div>;
}

/** One lesson: its own page, then the others. */
export async function SchoolLesson({ k, locale, app }: { k: Lesson; locale: string; app?: boolean }) {
  const t = await getTranslations("VenusSchool"), base = `${app ? "/hovapp" : ""}/venus/school`;
  return (
    <div className="space-y-12 md:space-y-16">
      <header><Link href={base} className="inline-flex min-h-11 items-center text-[16px] text-gold underline underline-offset-[6px]">{t("title")}</Link><h1 className="mt-3 max-w-4xl font-display text-[clamp(2.5rem,8vw,5.2rem)] leading-[0.95]">{t(`topic.${k}.t`)}</h1><p className="mt-4 max-w-2xl text-[18px] leading-relaxed opacity-80">{t(`topic.${k}.x`)}</p></header>
      <Body k={k} locale={locale} app={app} />
      <section className="pt-4"><h2 className={cn(H2, "mb-7")}>{t("all")}</h2><List app={app} but={k} /></section>
    </div>
  );
}
