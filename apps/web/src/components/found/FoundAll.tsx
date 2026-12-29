"use client";
// F49 (switch «foundAll»): every reading, note, dreamed number and card she looked after, by month, with a search and the way back to where it was born.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useSiteLink } from "@/components/hovapp/SiteLink";
import { GOLD_BTN, H2, Kept, lineOf, MiniCard, useCardName } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { type Found, FOUND_GROUPS, type FoundGroup, type FoundKind, groupOf, useFound } from "@/lib/my-found";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";

const GROUPS = Object.keys(FOUND_GROUPS) as FoundGroup[], PAGE = 40;
export const FOUND_AT: Record<FoundKind, [site: string, app: string]> = {
  tarot: ["/account/tarot", "/hovapp/tarot"], reading: ["/tarot/after", "/hovapp/after"], season: ["/tarot/season", "/hovapp/season"], number: ["/numerology/diary", "/hovapp/numbers"], transit: ["/astrology/diary", "/hovapp/transits"], note: ["/account/saved", "/hovapp/saved"], cardnote: ["/tarot/notebook", "/hovapp/notebook"],
  answer: ["/tarot/answers", "/hovapp/answers"], court: ["/tarot/court", "/hovapp/court"], day_when: ["/numerology/day-when", "/hovapp/day"], fool: ["/tarot/fool", "/hovapp/fool"], mdays: ["/matrix/days", "/hovapp/matrix-days"], maloud: ["/matrix/days", "/hovapp/matrix-days"], mthen: ["/matrix/days", "/hovapp/matrix-days"], dreamnum: ["/numerology/dreams", "/hovapp/number-dreams"], cycle: ["/numerology/past", "/hovapp/number-past"],
  cardphoto: ["/tarot/memories", "/hovapp/memories"], evening: ["/astrology/evening", "/hovapp/evening"],
  diary: ["/account/year", "/hovapp/diary"], matrixnote: ["/account/matrix", "/hovapp/my-matrix"], deep: ["/account/readings", "/hovapp/me"], report: ["/account/reports", "/hovapp/reports"], chart: ["/account/profile", "/hovapp/me"],
};
export function FoundAll({ app }: { app?: boolean }) {
  const t = useTranslations("FoundAll"), fmt = useFormatter(), lang = pickLang(useLocale()), { list, bad, signed, again } = useFound(), { name, load, arcanum } = useCardName(), siteOk = useSiteLink(), line = lineOf(app), [g, setG] = useState<FoundGroup | "">(""), [q, setQ] = useState(""), [max, setMax] = useState(PAGE), [open, setOpen] = useState("");
  // The names of the 56 minor cards are read only when a reading has them.
  const minors = !!list?.some((x) => x.cards?.some((c) => c.n > 22));
  useEffect(() => { if (minors) void load(); }, [minors, load]);
  const title = (x: Found) => x.title || (x.n && x.n.length < 5 && !x.cards ? "" : x.n && x.k === "day_when" ? fmt.dateTime(new Date(`${x.n}T12:00:00`), { day: "numeric", month: "long", year: "numeric" }) : x.n) || (x.cards?.length ? x.cards.map(name).join(" · ") : "") || t(`k.${x.k}`);
  const hit = finder(q), found = useMemo(() => (list ?? []).filter((x) => (!g || groupOf(x.k) === g) && (!hit || hit([x.title, x.text, x.n, t(`k.${x.k}`), ...(x.cards ?? []).flatMap((c) => [name(c), arcanum(c.n).name[lang]])].filter(Boolean).join(" ")))), [list, g, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const months: [string, Found[]][] = []; for (const x of found.slice(0, max)) { const m = fmt.dateTime(new Date(x.at), { month: "long", year: "numeric" }); if (months.at(-1)?.[0] === m) months.at(-1)![1].push(x); else months.push([m, [x]]); }
  const href = (x: Found) => { const [s, a] = FOUND_AT[x.k]; if (x.k === "report" && x.to) return `${app ? "/hovapp" : "/account"}/reports/${x.to}`; if (x.k === "note" && x.to?.startsWith("/")) return x.to; return app ? a : s; }, here = app ? "/hovapp/found" : "/account/found";
  if (!list) return <div aria-hidden className="h-72 animate-pulse rounded-[26px] bg-current/5" />;
  if (!list.length) return <div className={cn("rounded-[26px] border p-8 sm:p-12", line)}><h2 className="max-w-xl font-display text-[clamp(1.8rem,5vw,2.7rem)] leading-[1.05] text-balance">{t(bad ? "bad" : "empty")}</h2>{!bad && <p className="mt-4 max-w-xl text-[17.5px] leading-relaxed opacity-85">{t("emptyX")}</p>}<div className="mt-7">{bad ? <button type="button" onClick={() => void again()} className={GOLD_BTN}>{t("retry")}</button> : <Link href={app ? "/hovapp/oracle" : "/tarot"} className={GOLD_BTN}>{t("begin")}</Link>}</div>{!signed && <Kept signed={signed} where="device" app={app} here={here} className="mt-6" />}</div>;
  return (
    <div>
      <p className="text-[17px] leading-relaxed">{t("count", { n: list.length, date: fmt.dateTime(new Date(list.at(-1)!.at), { month: "long", year: "numeric" }) })}</p>
      <label className={cn("mt-6 flex min-h-14 max-w-2xl items-center gap-3 rounded-full border px-5 focus-within:border-gold", line)}><Icon name="search" className="h-4.5 w-4.5 shrink-0 opacity-65" /><span className="sr-only">{t("search")}</span><input type="search" value={q} onChange={(e) => { setQ(e.target.value); setMax(PAGE); }} placeholder={t("search")} className="min-w-0 flex-1 bg-transparent text-[17px] outline-none [&::-webkit-search-cancel-button]:hidden" />{q && <button type="button" onClick={() => setQ("")} aria-label={t("clear")} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center"><Icon name="close" className="h-4 w-4" /></button>}</label>
      <div role="group" aria-label={t("filter")} className="mt-4 flex flex-wrap gap-2">{(["", ...GROUPS] as const).map((k) => { const n = k ? list.filter((x) => groupOf(x.k) === k).length : list.length; return n > 0 && <button key={k || "all"} type="button" aria-pressed={g === k} onClick={() => { setG(k); setMax(PAGE); if (k) track("found.filter"); }} className={cn("min-h-11 rounded-full border px-4.5 text-[16px] transition-colors", g === k ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{t(`g.${k || "all"}` as "g.all")} <span className="tabular-nums opacity-60">{n}</span></button>; })}</div>
      {bad && <p role="alert" className="mt-5 text-[16px]">{t("part")} <button type="button" onClick={() => void again()} className="min-h-11 underline underline-offset-[6px]">{t("retry")}</button></p>}
      {!found.length && <p className="mt-10 text-[17.5px]">{t("none")}</p>}
      <div className="mt-10 space-y-14">{months.map(([m, xs]) => <section key={m}><h2 className={cn(H2, "first-letter:uppercase")}>{m}</h2><ol className={cn("mt-5 border-b", line)}>{xs.map((x) => { const long = (x.text?.length ?? 0) > 220, full = open === x.key, to = href(x), here2 = !app || to.startsWith("/hovapp") || siteOk; return (
        <li key={x.key} className={cn("grid grid-cols-[52px_minmax(0,1fr)] gap-x-5 border-t py-6 sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-x-8", line)}>
          <div>{x.cards?.[0] ? <MiniCard c={x.cards[0]} sizes="64px" alt={false} /> : x.n && x.n.length < 5 ? <span className="block pt-1 text-center font-display text-[1.9rem] leading-none text-gold tabular-nums">{x.n}</span> : <span className="grid aspect-square place-items-center rounded-full border border-gold/50 text-gold"><Icon name={ICON[groupOf(x.k)]} className="h-5 w-5" /></span>}</div>
          <div className="min-w-0">
            <p className="text-[15.5px] opacity-70">{title(x) !== t(`k.${x.k}`) && `${t(`k.${x.k}`)}, `}{fmt.dateTime(new Date(x.at), { day: "numeric", month: "long" })}</p>
            <h3 className="mt-1 font-display text-[1.45rem] leading-tight [overflow-wrap:anywhere]">{title(x)}</h3>
            {x.cards && x.cards.length > 0 && x.title && <p className="mt-1.5 text-[16px] opacity-80">{x.cards.map(name).join(" · ")}</p>}
            {x.text && <p className={cn("mt-2.5 max-w-3xl text-[17px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]", long && !full && "line-clamp-3")}>{x.text}</p>}
            {(long || here2) && <p className="mt-2 flex flex-wrap gap-x-7">{long && <button type="button" aria-expanded={full} onClick={() => setOpen(full ? "" : x.key)} className="min-h-11 text-[16px] underline underline-offset-[6px] hover:text-gold">{t(full ? "less" : "all")}</button>}{here2 && <Link href={to} onClick={() => track("found.open")} className="inline-flex min-h-11 items-center text-[16px] underline underline-offset-[6px] hover:text-gold">{t("go")}</Link>}</p>}
          </div>
        </li>); })}</ol></section>)}</div>
      {found.length > max && <button type="button" onClick={() => setMax(max + PAGE)} className={cn(GOLD_BTN, "mt-10")}>{t("more", { n: found.length - max })}</button>}
      <Kept signed={signed} where={signed ? "account" : "device"} app={app} here={here} className="mt-10" />
    </div>
  );
}
const ICON = { cards: "tarot", matrix: "matrix", numbers: "numerology", sky: "moon", texts: "reading", notes: "edit" } as const;
