"use client";
// Idea 44 of N48 (switch «vintageNear»): shops, markets and menders in Poland. The city she chose stays in this browser; the position, if she gives it, is only used here to find the nearest city.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, lineOf } from "@/components/mine/kit";
import { SiteLink } from "@/components/hovapp/SiteLink";
import { cn } from "@/lib/cn";
import { useFeature } from "@/components/ui/SiteUi";
import { type L3, nearestCity, nextDay, V_CITIES, V_KINDS, type VPlace } from "@/lib/vintage-places";

const KEY = "hov.vintage.city", link = "inline-flex min-h-11 items-center text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]";
export function VintageGuide({ places: every, img, app, checked, story }: { places: VPlace[]; img?: string | null; app?: boolean; checked: string; /** The article on markets, when it is published. */ story?: { slug: string; title: string } | null }) {
  const repairs = useFeature("repairPlaces"), places = useMemo(() => (repairs ? every : every.filter((p) => p.kind !== "repair")), [every, repairs]);
  const t = useTranslations("VintageNear"), fmt = useFormatter(), lang = useLocale() as keyof L3, line = lineOf(app);
  const [city, setCity] = useState(""), [today, setToday] = useState<Date | null>(null), [near, setNear] = useState(""), [asking, setAsking] = useState(false);
  const say = (x?: Partial<L3>) => x?.[lang] || x?.en || Object.values(x ?? {})[0] || "", cityName = (id: string) => { const c = V_CITIES.find((x) => x.id === id); return c ? c.name[lang] : id; };
  const cities = useMemo(() => { const ids = [...new Set(places.map((p) => p.city))]; return [...V_CITIES.filter((c) => ids.includes(c.id)).map((c) => c.id), ...ids.filter((i) => !V_CITIES.some((c) => c.id === i)).sort((a, b) => a.localeCompare(b, "pl"))]; }, [places]);
  useEffect(() => { setToday(new Date()); try { const c = localStorage.getItem(KEY); if (c && cities.includes(c)) setCity(c); } catch { /* storage blocked */ } }, [cities]);
  const choose = (c: string) => { setCity(c); setNear(""); try { if (c) localStorage.setItem(KEY, c); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } };
  const locate = () => {
    if (!navigator.geolocation) return setNear(t("noPlace"));
    setAsking(true); setNear("");
    navigator.geolocation.getCurrentPosition((p) => {
      setAsking(false); const c = nearestCity(p.coords.latitude, p.coords.longitude, cities); if (!c) return;
      choose(c.id); setNear(c.km > 40 ? t("far", { city: cityName(c.id), km: fmt.number(Math.round(c.km)) }) : t("found", { city: cityName(c.id) }));
    }, () => { setAsking(false); setNear(t("noPlace")); }, { maximumAge: 600_000, timeout: 12_000 });
  };
  const next = useMemo(() => (today ? places.filter((p) => p.kind === "market" && p.when).map((p) => ({ p, d: nextDay(p.when, today) })).filter((x): x is { p: VPlace; d: Date } => !!x.d).sort((a, b) => +a.d - +b.d) : []), [places, today]);
  const day = (d: Date) => { const n = Math.round((+new Date(d.getFullYear(), d.getMonth(), d.getDate()) - +new Date(today!.getFullYear(), today!.getMonth(), today!.getDate())) / 86_400_000); return n === 0 ? t("today") : n === 1 ? t("tomorrow") : fmt.dateTime(d, { weekday: "long", day: "numeric", month: "long" }); };
  const map = (p: VPlace) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name}, ${p.addr}${/slask/.test(p.city) ? "" : `, ${V_CITIES.find((c) => c.id === p.city)?.name.pl ?? p.city}`}`)}`;
  const Row = ({ p, where }: { p: VPlace; where?: boolean }) => {
    const d = next.find((x) => x.p.id === p.id)?.d;
    return (
      <li className={cn("grid gap-x-10 gap-y-3 border-t py-7 sm:grid-cols-[minmax(0,1fr)_auto]", line)}>
        <div className="min-w-0">
          <h3 className="font-display text-[clamp(1.6rem,4.6vw,2.1rem)] leading-[1.08]">{p.name}</h3>
          <p className="mt-2 text-[16.5px]">{where ? `${cityName(p.city)}, ${p.addr}` : p.addr}</p>
          {say(p.open) && <p className="mt-1 text-[16px] opacity-75">{say(p.open)}</p>}
          {say(p.what) && <p className="mt-3 max-w-xl text-[16.5px] leading-relaxed opacity-85">{say(p.what)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 sm:flex-col sm:items-end sm:gap-y-1.5">
          {d && today && <span className="w-full rounded-full bg-[#C9A46A]/18 px-4 py-2 text-center text-[15.5px] first-letter:uppercase sm:w-auto">{day(d)}</span>}
          <a href={map(p)} target="_blank" rel="noreferrer" className={link}>{t("map")}</a>
          {p.url && <a href={p.url} target="_blank" rel="noreferrer" className={link}>{t("site")}</a>}
        </div>
      </li>
    );
  };
  return (
    <div>
      <section className="relative overflow-hidden rounded-[26px] bg-[#14100D] text-[#F3E9DD]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_28%] opacity-40 md:left-auto md:w-3/5 md:opacity-70 md:[mask-image:linear-gradient(to_left,#000_45%,transparent)]" />}
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,#14100D_4%,transparent_75%)]" />
        <div className="relative p-6 pt-10 sm:p-10 lg:p-14 lg:pt-20">
          <h1 className="max-w-3xl font-display text-[clamp(2.7rem,8.5vw,5rem)] leading-[0.95] text-balance">{t("title")}</h1>
          <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/85">{t("lead")}</p>
          <button type="button" disabled={asking} onClick={locate} className={cn(GOLD_BTN, "mt-8")}>{t(asking ? "asking" : "locate")}</button>
          <p className="mt-4 max-w-lg text-[15.5px] text-white/70" role="status">{near || t("private")}</p>
        </div>
      </section>
      <div role="group" aria-label={t("cities")} className="mt-8 flex flex-wrap gap-x-7 gap-y-1 md:mt-10">
        {["", ...cities].map((c) => <button key={c || "all"} type="button" aria-pressed={city === c} onClick={() => choose(c)} className={cn("min-h-12 border-b-2 font-display text-[clamp(1.5rem,4.4vw,2rem)] leading-tight transition-colors", city === c ? "border-[#C9A46A]" : "border-transparent opacity-60 hover:opacity-100")}>{c ? cityName(c) : t("all")}</button>)}
      </div>
      {!city ? (
        <section className="pt-10 md:pt-14">
          <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1.02]">{t("next")}</h2>
          <p className="mt-3 max-w-xl text-[16.5px] leading-relaxed opacity-80">{t("nextLead")}</p>
          <ul className={cn("mt-7 border-b", line)}>{next.slice(0, 6).map((x) => <Row key={x.p.id} p={x.p} where />)}</ul>
        </section>
      ) : (
        <div key={city} className="hov-rise space-y-14 pt-10 md:space-y-20 md:pt-14">
          {V_KINDS.filter((k) => k !== "repair" || repairs).map((k) => { const list = places.filter((p) => p.city === city && p.kind === k); return (list.length > 0 || k === "repair") && (
            <section key={k} className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
              <div className="lg:sticky lg:top-28 lg:self-start"><h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1.02]">{t(k)}</h2>{k === "repair" && <p className="mt-3 max-w-sm text-[16.5px] leading-relaxed opacity-80">{t(list.length ? "repairLead" : "noRepair")}</p>}</div>
              {list.length > 0 && <ul className={cn("border-b", line)}>{list.map((p) => <Row key={p.id} p={p} />)}</ul>}
              {!list.length && <ol className={cn("border-b", line)}>{(t.raw("ask") as string[]).map((q, i) => <li key={q} className={cn("flex gap-5 border-t py-5 text-[17px] leading-relaxed", line)}><span className="font-display text-[24px] leading-none text-gold tabular-nums">{i + 1}</span><span>{q}</span></li>)}</ol>}
            </section>
          ); })}
        </div>
      )}
      <section className={cn("mt-16 grid gap-x-14 gap-y-8 border-t pt-10 md:mt-24 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]", line)}>
        <h2 className="font-display text-[clamp(1.9rem,5vw,2.7rem)] leading-[1.05]">{t("knowTitle")}</h2>
        <div className="max-w-2xl space-y-5 text-[17px] leading-relaxed">
          <p>{t("know", { date: fmt.dateTime(new Date(`${checked}T12:00:00Z`), { month: "long", year: "numeric" }) })}</p>
          <p>{t("free")}</p>
          <p className="flex flex-wrap gap-x-7 gap-y-1">
            {story && <SiteLink href={`/journal/${story.slug}`} className={link}>{story.title}</SiteLink>}
            <SiteLink href="/help" className={cn(link, "gap-2")}>{t("tell")}<Icon name="arrow" className="h-3.5 w-3.5" /></SiteLink>
          </p>
        </div>
      </section>
    </div>
  );
}
