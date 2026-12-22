import { getFormatter, getTranslations } from "next-intl/server";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { moonChapters, moonReturns, yearLine, type LinePoint, type Passage } from "@/lib/sky-line";
import { signNames } from "@/lib/i18n-helpers";

type Pos = { longitude?: number; sign?: string } | null | undefined;
export type NatalChart = { utc?: string; timeKnown?: boolean; sun?: Pos; moon?: Pos; venus?: Pos; mars?: Pos; ascendant?: Pos };
const DAY = 86_400_000;
const COL: Record<Passage["body"], string> = { Jupiter: "#C6A15B", Saturn: "#6F7F99", Mars: "#B4532F", Venus: "#B8718B" };
const at = (d: string) => Date.parse(`${d}T12:00:00Z`);

/** Account › «My sky over time»: twelve months of transits, the Moon's return, the chapters of the progressed Moon. */
export async function SkyLine({ chart, birth, place, together }: { chart: NatalChart | null; /** The birth town: the house of the month needs the rising sign there. */ place: { latitude: number; longitude: number } | null; birth: string | null; together: boolean }) {
  const [t, tb, ta, th, { signs }, fmt] = await Promise.all([getTranslations("SkyLine"), getTranslations("Astrology.bodies"), getTranslations("MyTransits.asp"), getTranslations("Houses.h"), signNames(), getFormatter()]);
  const moon = chart?.moon?.longitude;
  if (!birth || !chart || typeof moon !== "number") return <EmptyBox icon="moon" title={t("empty")} href="/calculator" cta={t("add")} />;

  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 12, 1));
  const span = end.getTime() - start.getTime();
  const pos = (ms: number) => Math.min(100, Math.max(0, ((ms - start.getTime()) / span) * 100));
  const natal: Partial<Record<LinePoint, number>> = { sun: chart.sun?.longitude, venus: chart.venus?.longitude, mars: chart.mars?.longitude, ...(chart.timeKnown ? { ascendant: chart.ascendant?.longitude } : {}) };
  // Without a birth time the Moon can be up to seven degrees away: its transits would have the wrong dates.
  if (chart.timeKnown) natal.moon = moon;
  const line = yearLine(natal, start, Math.round(span / DAY));
  const say = (p: Passage) => t("line", { planet: tb(p.body), aspect: ta(String(p.aspect) as "0"), point: t(`point.${p.point}`) });
  const d = (s: string, y = false) => fmt.dateTime(new Date(at(s)), { day: "numeric", month: "short", ...(y ? { year: "numeric" } : {}), timeZone: "UTC" });

  // The same long meeting can come back two or three times (retrograde): one row, more strips.
  const slow = new Map<string, Passage[]>();
  for (const p of line) if (p.slow && at(p.to) >= now.getTime() - DAY) { const k = `${p.body}${p.aspect}${p.point}`; slow.set(k, [...(slow.get(k) ?? []), p]); }
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1, 12)));
  const quick = line.filter((p) => !p.slow && at(p.to) >= now.getTime() - DAY);

  const born = new Date(chart.utc ?? `${birth}T12:00:00Z`);
  const returns = moonReturns(moon, now, chart.timeKnown ? place : null, 4);
  const life = moonChapters(born, now);
  const when = (iso: string) => fmt.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" });
  const moonSign = signs[(chart.moon!.sign ?? "aries") as keyof typeof signs];
  const h2 = "font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-tight";
  return (
    <div className="space-y-16">
      <nav className="flex flex-wrap gap-2">
        {(["year", "return", "chapters"] as const).map((k) => <a key={k} href={`#sky-${k}`} className="inline-flex min-h-11 items-center rounded-full border border-hairline px-5 text-[13px] hover:border-gold">{t(`jump.${k}`)}</a>)}
      </nav>

      <section id="sky-year" className="scroll-mt-28">
        <h2 className={h2}>{t("year")}</h2>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{t("yearLead")}</p>
        {slow.size === 0 ? <p className="mt-6 text-[15px]">{t("noSlow")}</p> : (
          <div className="mt-6 rounded-3xl border border-hairline p-4 md:p-7">
            <ol aria-hidden className="grid grid-cols-12 border-b border-hairline pb-2 text-center text-[11px] text-muted">
              {months.map((m) => <li key={m.toISOString()}><span className="md:hidden">{fmt.dateTime(m, { month: "narrow", timeZone: "UTC" })}</span><span className="hidden md:inline">{fmt.dateTime(m, { month: "short", timeZone: "UTC" })}</span></li>)}
            </ol>
            <ul>
              {[...slow.values()].map((l) => (
                <li key={`${l[0]!.body}${l[0]!.aspect}${l[0]!.point}`} className="border-b border-hairline py-4 last:border-0 last:pb-1">
                  <p className="text-[15px] leading-snug">{say(l[0]!)}</p>
                  <div aria-hidden className="relative mt-2 h-2.5 rounded-full bg-ink/[0.07]">
                    {l.map((p) => { const a = pos(at(p.from)), b = pos(at(p.to)); return <span key={p.from} className="absolute inset-y-0 rounded-full" style={{ left: `${a}%`, width: `${Math.max(1.6, b - a)}%`, background: COL[p.body] }} />; })}
                    <span className="absolute -inset-y-1 w-0.5 rounded-full bg-ink" style={{ left: `${pos(now.getTime())}%` }} />
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">{l.map((p) => t("span", { from: d(p.from), to: d(p.to), peak: d(p.peak) })).join(" · ")}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul className="mt-6 grid gap-x-8 gap-y-2 text-[14px] text-muted md:grid-cols-2">
          {(["Jupiter", "Saturn", "Mars", "Venus"] as const).map((b) => <li key={b} className="flex gap-3"><span aria-hidden className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COL[b] }} />{t(`planet.${b}`)}</li>)}
        </ul>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {months.map((m, i) => {
            const key = m.toISOString().slice(0, 7);
            const l = quick.filter((p) => p.peak.slice(0, 7) === key);
            return (
              <details key={key} open={i < 3} className="rounded-2xl border border-hairline px-5 py-4">
                <summary className="cursor-pointer font-display text-xl capitalize">{fmt.dateTime(m, { month: "long", year: "numeric", timeZone: "UTC" })}</summary>
                {l.length ? <ul className="mt-3 space-y-2.5">{l.map((p) => <li key={`${p.body}${p.peak}${p.point}${p.aspect}`} className="flex gap-3 text-[14px] leading-snug"><span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: COL[p.body] }} /><span><b className="font-medium">{d(p.peak)}</b> · {say(p)}</span></li>)}</ul> : <p className="mt-3 text-[14px] text-muted">{t("quiet")}</p>}
              </details>
            );
          })}
        </div>
      </section>

      {returns.length > 0 && (
        <section id="sky-return" className="scroll-mt-28">
          <h2 className={h2}>{t("return")}</h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{t("returnLead", { sign: moonSign })}{!chart.timeKnown && ` ${t("noTime")}`}</p>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2">
            {returns.map((r, i) => (
              <li key={r.at} className={cn("rounded-2xl border p-5", i ? "border-hairline" : "border-gold bg-gold/[0.07]")}>
                {i === 0 && <p className="mb-2 text-[13px] text-gold">{t("next")}</p>}
                <p className="font-display text-xl leading-snug first-letter:uppercase">{when(r.at)}</p>
                <p className="mt-1 text-[12px] text-muted">{t("warsaw")}</p>
                {r.house && <p className="mt-3 text-[14px] leading-relaxed">{t("theme", { tag: th(`${r.house}.tag` as "1.tag") })}</p>}
                <p className="mt-1 text-[14px] text-muted">{t("venusThen", { sign: signs[r.venus] })}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section id="sky-chapters" className="scroll-mt-28">
        <h2 className={h2}>{t("chapters")}</h2>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{t("chaptersLead")}{!chart.timeKnown && ` ${t("noTime")}`}</p>
        <ol className="mt-6 space-y-3">
          {life.chapters.map((c) => (
            <li key={c.from} className={cn("grid gap-x-6 gap-y-2 rounded-2xl border p-5 md:grid-cols-[210px_1fr]", c.now ? "border-gold bg-gold/[0.07]" : "border-hairline")}>
              <div>
                {c.now && <p className="mb-1 text-[13px] text-gold">{t("nowIn")}</p>}
                <p className="flex items-center gap-2 font-display text-xl"><Icon name={ZODIAC_ICONS[c.sign]} className="h-5 w-5 shrink-0 text-gold" /> {t("moonIn", { sign: signs[c.sign] })}</p>
                <p className="mt-1 text-[13px] text-muted">{d(c.from, true)} – {d(c.to, true)}</p>
              </div>
              <p className="text-[15px] leading-relaxed">{t(`chapter.${c.sign}`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="border-t border-hairline pt-6">
        {together && <Link href="/astrology/together" className="inline-flex min-h-12 items-center rounded-3xl border border-hairline px-6 py-3 text-[14px] leading-snug hover:border-gold">{t("together")} →</Link>}
        <p className="mt-5 text-[13px] text-muted">{t("note")}</p>
      </div>
    </div>
  );
}
