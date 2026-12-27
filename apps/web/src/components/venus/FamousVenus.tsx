"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { FAMOUS, plain, type Famous } from "@/lib/famous";
import { PALETTES } from "@/lib/venus-traits";

type Row = Omit<Famous, "cat"> & { cat?: Famous["cat"]; note?: string };
const CATS = ["f", "m", "s", "a"] as const;

/** Famous people by name or by Venus sign; names we don't have are looked up on Wikidata, by our server, only when asked. */
export function FamousVenus({ signs, signsIn, start, app }: { app?: boolean; signs: Record<string, string>; signsIn: Record<string, string>; start?: Sign }) {
  const t = useTranslations("Famous"), locale = useLocale(), fmt = useFormatter();
  const { chart } = useMyChart();
  const [q, setQ] = useState(""), [sign, setSign] = useState<Sign | "">(start ?? ""), [cat, setCat] = useState<Famous["cat"] | "">(""), [n, setN] = useState(24);
  const [web, setWeb] = useState<{ q: string; list: Row[] | null } | null>(null);
  const list = useMemo(() => { const w = plain(q).split(/\s+/).filter(Boolean); return FAMOUS.filter((x) => (!sign || x.venus === sign || x.or === sign) && (!cat || x.cat === cat) && w.every((k) => plain(x.name).includes(k))); }, [q, sign, cat]);
  const ask = async () => {
    const s = q.trim(); setWeb({ q: s, list: null });
    try { const r = await fetch(`/api/famous?q=${encodeURIComponent(s)}&l=${locale}`); const d = (await r.json()) as { list: Row[] }; setWeb({ q: s, list: d.list }); } catch { setWeb({ q: s, list: [] }); }
  };
  const card = (x: Row) => {
    const p = PALETTES[x.venus];
    return (
      <li key={x.name + x.date} className="min-w-0">
        <Link href={app ? `/hovapp/venus/${x.venus}` : { pathname: "/venus/style", query: { sign: x.venus } }} className="group flex h-full min-w-0 items-stretch overflow-hidden rounded-2xl border border-hairline bg-surface transition-colors hover:border-gold">
          <span aria-hidden className="grid w-14 shrink-0 place-items-center" style={{ background: `linear-gradient(160deg, ${p[0]}, ${p[1]})` }}><SignGlyph sign={x.venus} className="h-7 w-7 text-white drop-shadow-[0_1px_4px_rgba(0,0,0,.6)]" /></span>
          <span className="min-w-0 flex-1 p-4">
            <span className="block font-display text-xl leading-tight">{x.name}</span>
            <span className="mt-1 block text-[15px] text-gold">{t("venusIn", { sign: signsIn[x.venus] ?? x.venus })}{x.or ? ` ${t("orIn", { sign: signsIn[x.or] ?? x.or })}` : ""}</span>
            <span className="mt-1 block text-[13px] leading-snug text-muted">{fmt.dateTime(new Date(`${x.date}T12:00:00Z`), { dateStyle: "long", timeZone: "UTC" })} · {t("sun", { sign: signs[x.sun] ?? x.sun })}</span>
            {x.note && <span className="mt-1 block text-[13px] leading-snug text-muted">{x.note}</span>}
          </span>
        </Link>
      </li>
    );
  };
  const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-[15px] transition-colors", on ? "border-ink bg-ink text-bg" : "border-hairline hover:border-gold");
  const grid = "mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div>
      <label className="relative block max-w-2xl"><span className="sr-only">{t("ph")}</span><Icon name="search" className="pointer-events-none absolute top-1/2 left-5 h-5 w-5 -translate-y-1/2 text-gold" /><input type="search" value={q} onChange={(e) => { setQ(e.target.value.slice(0, 60)); setN(24); }} onKeyDown={(e) => { if (e.key === "Enter" && !list.length && q.trim().length > 2) void ask(); }} placeholder={t("ph")} className="h-14 w-full rounded-full border border-hairline bg-surface pr-5 pl-13 text-[16px] outline-none focus:border-gold" /></label>
      <div className="mt-5 grid grid-cols-6 gap-1.5 md:grid-cols-12">{SIGNS.map((s) => <button key={s} type="button" aria-pressed={s === sign} aria-label={signs[s]} title={signs[s]} onClick={() => { setSign(s === sign ? "" : s); setN(24); }} className={cn("grid h-12 place-items-center rounded-xl border transition-colors", s === sign ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}><SignGlyph sign={s} className="h-6 w-6 text-gold" /></button>)}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-pressed={!cat} onClick={() => setCat("")} className={chip(!cat)}>{t("all")}</button>
        {CATS.map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => { setCat(cat === c ? "" : c); setN(24); }} className={chip(cat === c)}>{t(c)}</button>)}
        {chart && <button type="button" aria-pressed={sign === chart.venus.sign} onClick={() => { setSign(chart.venus.sign); setN(24); }} className={cn(chip(sign === chart.venus.sign), "flex items-center gap-2")}><Icon name="venus" className="h-4 w-4 text-gold" /> {t("mine")}</button>}
      </div>
      <p aria-live="polite" className="mt-6 text-[15px] text-muted">{list.length ? t("count", { n: list.length }) : t("none")}</p>
      {list.length > 0 && <ul className={cn(grid, "!mt-3")}>{list.slice(0, n).map(card)}</ul>}
      {list.length > n && <button type="button" onClick={() => setN(n + 24)} className="mt-6 inline-flex h-12 items-center rounded-full border border-hairline px-6 text-[15px] hover:border-gold">{t("more")}</button>}
      {q.trim().length > 2 && web?.q !== q.trim() && list.length < 4 && <button type="button" onClick={() => void ask()} className="mt-5 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#7A1E4E] px-6 py-2 text-left text-[15px] text-white hover:bg-[#8f2a5e]"><Icon name="search" className="h-4 w-4 shrink-0" /> {t("look", { q: q.trim() })}</button>}
      {web && web.q === q.trim() && (web.list === null ? <p className="mt-6 text-[15px] text-muted">{t("looking")}</p> : web.list.length ? <><h2 className="mt-8 font-display text-2xl">{t("web")}</h2><ul className={cn(grid, "!mt-3")}>{web.list.map(card)}</ul></> : <p className="mt-6 text-[15px] text-muted">{t("webNone")}</p>)}
      <p className="mt-10 max-w-2xl text-[13px] leading-relaxed text-muted">{t("note")}</p>
    </div>
  );
}
