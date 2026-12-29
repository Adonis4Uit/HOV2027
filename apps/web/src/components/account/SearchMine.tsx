"use client";
// H42 (switch «searchMine»): one box inside the account, for readings, reports, pieces, notes and numbers. What is hers is read only when she begins to write.
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useDeferredValue, useEffect, useId, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { FOUND_AT } from "@/components/found/FoundAll";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useCardName } from "@/components/mine/kit";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { type Found, groupOf, useFound } from "@/lib/my-found";
import { MINE_ICON, useMine } from "@/lib/my-search";
import { track } from "@/lib/track";

type Hit = { key: string; kind: string; title: string; text: string; href: string; icon: IconName; image?: string | null; at: string };
const G_ICON = { cards: "tarot", matrix: "matrix", numbers: "numerology", sky: "moon", texts: "journal", notes: "edit" } as const;
/** The words around the first one she wrote. */
function piece(text: string, q: string) {
  const x = text.replace(/\s+/g, " ").trim(), w = q.trim().split(/\s+/)[0]?.toLocaleLowerCase() ?? "", at = w ? x.toLocaleLowerCase().indexOf(w) : -1;
  if (x.length < 150) return x;
  const from = Math.max(0, at - 50); return `${from ? "…" : ""}${x.slice(from, from + 145).trim()}…`;
}
function Results({ q, app, onGone }: { q: string; app?: boolean; onGone: () => void }) {
  const t = useTranslations("SearchMine"), tf = useTranslations("FoundAll.k"), tk = useTranslations("Readings.kinds"), loc = useLocale(), fmt = useFormatter(), { user } = useAuth(), { list } = useFound(), mine = useMine(user?.id ?? null, loc), { name, load, arcanum } = useCardName(), minors = !!list?.some((x) => x.cards?.some((c) => c.n > 22));
  useEffect(() => { if (minors) void load(); }, [minors, load]);
  const all = useMemo<(Hit & { keys: string })[] | null>(() => {
    if (!list || !mine) return null;
    const foundTitle = (x: Found) => x.title || (x.n && !x.cards ? x.n : "") || (x.cards?.length ? x.cards.map(name).join(" · ") : "") || tf(x.k);
    return [
      ...mine.map((m) => { const title = m.k === "reading" ? tk(`${m.title}.title` as "matrix.title") : m.title; return { key: m.key, kind: t(`k.${m.k}`), title, text: ["reading", "order", "report"].includes(m.k) ? m.more : "", href: app && m.k === "report" ? m.href.replace("/account", "/hovapp") : m.href, icon: MINE_ICON[m.k], image: m.image, at: m.at, keys: `${title} ${m.more} ${t(`k.${m.k}`)}` }; }),
      ...list.filter((x) => x.k !== "report").map((x) => { const [site, inApp] = FOUND_AT[x.k], href = x.k === "report" && x.to ? `${app ? "/hovapp" : "/account"}/reports/${x.to}` : x.k === "note" && x.to?.startsWith("/") ? x.to : app ? inApp : site; return { key: x.key, kind: tf(x.k), title: foundTitle(x), text: x.text ?? "", href, icon: G_ICON[groupOf(x.k)], at: x.at, keys: [foundTitle(x), x.text, x.n, tf(x.k), ...(x.cards ?? []).map((c) => arcanum(c.n).name[loc as "it"])].filter(Boolean).join(" ") }; }),
    ].sort((a, b) => (a.at < b.at ? 1 : -1));
  }, [list, mine, loc]); // eslint-disable-line react-hooks/exhaustive-deps
  const hits = useMemo(() => { const f = finder(q); return f && all ? all.filter((x) => f(x.keys)).sort((a, b) => Number(f(b.title)) - Number(f(a.title))) : []; }, [q, all]);
  if (!all) return <p role="status" className="px-5 py-5 text-[16px] opacity-70">{t("reading")}</p>;
  if (!hits.length) return <p role="status" className="px-5 py-5 text-[16.5px]">{t("none")}</p>;
  return (
    <>
      <p role="status" className="px-5 pt-4 text-[15px] opacity-65">{t("n", { n: hits.length })}</p>
      <ul className="max-h-[min(62svh,34rem)] overflow-y-auto overscroll-contain px-2 pt-1 pb-3">{hits.slice(0, 40).map((x) => (
        <li key={x.key}><Link href={x.href} onClick={() => { track("account.search"); onGone(); }} className="grid grid-cols-[48px_minmax(0,1fr)] items-start gap-4 rounded-2xl p-3 transition-colors hover:bg-current/[.05] focus-visible:bg-current/[.05]">
          <span className="relative grid h-12 w-12 place-items-center overflow-hidden rounded-xl border border-gold/40 text-gold">{x.image ? <Image src={x.image} alt="" fill sizes="48px" className="object-cover" unoptimized={x.image.startsWith("data:")} /> : <Icon name={x.icon} className="h-5 w-5" />}</span>
          <span className="min-w-0"><span className="block font-display text-[1.2rem] leading-tight [overflow-wrap:anywhere]">{x.title}</span><span className="mt-1 block text-[15px] opacity-65">{x.kind}, {fmt.dateTime(new Date(x.at), { day: "numeric", month: "long", year: "numeric" })}</span>{x.text && <span className="mt-1 line-clamp-2 text-[15.5px] leading-snug opacity-85 [overflow-wrap:anywhere]">{piece(x.text, q)}</span>}</span>
        </Link></li>))}</ul>
    </>
  );
}
export function SearchMine({ app, className }: { app?: boolean; className?: string }) {
  const t = useTranslations("SearchMine"), on = useFeature("searchMine"), { user } = useAuth(), id = useId(), [q, setQ] = useState(""), late = useDeferredValue(q), line = app ? "border-white/20" : "border-hairline";
  if (!on || !user) return null;
  return (
    <search className={cn("block", className)} onKeyDown={(e) => { if (e.key === "Escape") setQ(""); }}>
      <div className={cn("overflow-hidden rounded-[26px] border transition-colors focus-within:border-gold", line, app ? "bg-white/[0.04]" : "bg-bg")}>
        <label htmlFor={id} className="flex min-h-14 items-center gap-3 px-5"><Icon name="search" className="h-4.5 w-4.5 shrink-0 text-gold" /><span className="sr-only">{t("label")}</span><input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ph")} autoComplete="off" className="min-w-0 flex-1 bg-transparent text-[17px] outline-none [&::-webkit-search-cancel-button]:hidden" />{q && <button type="button" onClick={() => setQ("")} aria-label={t("clear")} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center"><Icon name="close" className="h-4 w-4" /></button>}</label>
        {q.trim().length > 1 && <div className={cn("border-t", line)}><Results q={late} app={app} onGone={() => setQ("")} /></div>}
      </div>
    </search>
  );
}
