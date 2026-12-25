"use client";
import { ElementSpheres } from "@/components/astrology/ElementSpheres";
import { HeroBack } from "@/components/ui/HeroBack";
import { useFeature } from "@/components/ui/SiteUi";
import { StyleDossier } from "@/components/calculator/StyleDossier";
import type { AstroChart } from "@hov/astro";
import { SIGNS, type Element, type Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { EclipticWheel } from "@/components/home/EclipticWheel";
import { Button } from "@/components/ui/Button";
import { PairLink } from "@/components/sunrising/Mine";
import { cn } from "@/lib/cn";
import { useScrollToResult } from "@/lib/useScrollToResult";
import type { StaticImageData } from "next/image";
import { VenusTraits } from "@/components/venus/VenusTraits";
import type { LocalTraits } from "@/lib/venus-traits";
import { formatDegree } from "@/lib/style";
import { CityField, type CityOption } from "./CityField";
import { useBirth } from "@/components/auth/useBirth";
import { ForWhomBar, KeepPassport, useForWhom } from "@/components/auth/ForWhom";
import { PassportCard } from "./PassportCard";
import { PrintPassport } from "@/components/account/PassportExtras";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { Orbits } from "@/components/ui/Orbits";
import { PassportImage } from "./PassportImage";
import { PageVideo } from "@/components/ui/PageVideo";
import { Link } from "@/i18n/navigation";

export interface Initial {
  date: string;
  time: string;
  cityId: number | null;
  name: string;
}

type Result = { chart: AstroChart; city: CityOption | null; date: string; time: string; name: string };
const ELEMENTS: Element[] = ["fire", "earth", "air", "water"];
const ELEMENT_HUE: Record<Element, string> = { fire: "#B4472E", earth: "#A8834F", air: "#9DB0C3", water: "#7D5A74" };
const TODAY = new Date().toISOString().slice(0, 10);

export function CalculatorExperience({ initial, initialCity, portraits: VENUS_PORTRAITS, cover, video, traits, shop }: { /** Colours, fabrics and silhouette of every sign (Admin › Venus features). */ traits?: Record<string, LocalTraits>; shop?: boolean; initial: Initial; initialCity: CityOption | null; portraits: Record<string, StaticImageData | string>; cover?: string; video?: { src: string; focus: string; opacity: number } | null }) {
  const t = useTranslations("Calculator");
  const back = useFeature("heroBack");
  const spheres = useFeature("elementSpheres");
  const ts = useTranslations("Signs");
  const tsIn = useTranslations("SignsIn");
  const tStyle = useTranslations("Style");
  const locale = useLocale();
  const signs = Object.fromEntries(SIGNS.map((s) => [s, ts(s)])) as Record<Sign, string>;
  const signsIn = Object.fromEntries(SIGNS.map((s) => [s, tsIn(s)])) as Record<Sign, string>;
  const elements = Object.fromEntries(ELEMENTS.map((e) => [e, t(`elements.${e}`)])) as Record<Element, string>;

  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [timeUnknown, setTimeUnknown] = useState(!initial.time);
  const [city, setCity] = useState<CityOption | null>(initialCity);
  const [name, setName] = useState(initial.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [wheelLon, setWheelLon] = useState(0);
  const [copied, setCopied] = useState(false);
  const [resultRef, scrollToResult] = useScrollToResult<HTMLDivElement>();
  const autoRan = useRef(false);
  const birth = useBirth();
  const fw = useForWhom((p) => {
    setDate(p.date);
    setTime(p.time);
    setTimeUnknown(!p.time);
    setCity(p.city);
    setName(p.name);
    setResult(null);
    setError(null);
  });
  // The page is cached: a shared link or the Home finder (?d=&t=&c=&n=) is read here.
  const fromLink = useRef<{ auto: boolean } | null>(null);
  const [linkReady, setLinkReady] = useState(false);
  const [prefill, setPrefill] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const filled = useRef(!!initial.date);
  const savedLink = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    // ?for=other (from Venus Passports): start on "someone else" with an empty form.
    if (q.get("for") === "other" && !q.get("d")) {
      filled.current = true;
      fw.setMode("other");
      return;
    }
    const d = q.get("d") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    savedLink.current = q.get("s") === "1";
    if (savedLink.current) fw.quietOther();
    filled.current = true;
    const t = /^\d{2}:\d{2}$/.test(q.get("t") ?? "") ? q.get("t")! : "";
    const c = /^\d+$/.test(q.get("c") ?? "") ? Number(q.get("c")) : null;
    setDate(d);
    setName((q.get("n") ?? "").slice(0, 40));
    // ?p=1 (the mini finder on the Venus page): fill the form only, the visitor confirms it here.
    const isP = q.get("p") === "1";
    if (isP) {
      setPrefill(true);
      q.delete("p");
      history.replaceState(null, "", `${location.pathname}?${q}`);
      setTimeout(() => {
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        submitRef.current?.focus({ preventScroll: true });
      }, 500);
    } else fromLink.current = { auto: q.get("me") !== "1" };
    const go = (city: CityOption | null) => {
      setCity(city);
      if (t && (city || isP)) {
        setTime(t);
        setTimeUnknown(false);
      }
      setLinkReady(true);
    };
    if (!c) return go(null);
    fetch(`/api/cities?id=${c}`).then((r) => r.json()).then((j) => go(j.cities?.[0] ?? null)).catch(() => go(null));
  }, []);
  // No shared link: fill the form with the account's (or this browser's) birth data.
  useEffect(() => {
    if (filled.current || !birth.ready || !birth.date) return;
    filled.current = true;
    setDate(birth.date);
    if (birth.time && birth.city) {
      setTime(birth.time);
      setTimeUnknown(false);
    }
    if (birth.city) setCity(birth.city);
    setMineReady(true);
  }, [birth.ready, birth.date, birth.time, birth.city]);
  // Your own data is already known: the passport and the dossier are shown at once, kept up to date.
  const [mineReady, setMineReady] = useState(false);
  useEffect(() => {
    if (!mineReady || autoRan.current) return;
    autoRan.current = true;
    void compute(false).then(() => {
      if (location.hash === "#dossier") setTimeout(() => document.getElementById("dossier")?.scrollIntoView({ behavior: "smooth", block: "start" }), 450);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mineReady]);

  async function compute(scroll: boolean, auto = false) {
    setError(null);
    if (!date || date < "1900-01-01" || date > TODAY) return setError(t("errors.date"));
    const useTime = !timeUnknown && time;
    if (useTime && !/^\d{2}:\d{2}$/.test(time)) return setError(t("errors.time"));
    if (useTime && !city) return setError(t("errors.city"));
    setBusy(true);
    try {
      const res = await fetch("/api/chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, time: useTime ? time : undefined, cityId: city?.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error === "unknown_city" ? t("errors.city") : data.error?.includes("date") ? t("errors.date") : t("errors.generic"));
        return;
      }
      const r: Result = { chart: data.chart, city: data.city, date, time: useTime ? time : "", name: name.trim() };
      setResult(r);
      void fw.after({ date, time: r.time, city: city ?? null, name: r.name }, { auto, direct: scroll }).then(() => {
        if (savedLink.current) fw.known();
      });
      // Sweep Venus round the wheel at least once before it settles on the birth position.
      setWheelLon((prev) => prev + 360 + ((r.chart.venus.longitude - (prev % 360) + 360) % 360));
      const q = new URLSearchParams({ d: date });
      if (r.time) q.set("t", r.time);
      if (city) q.set("c", String(city.id));
      if (r.name) q.set("n", r.name);
      history.replaceState(null, "", `${location.pathname}?${q}`);
      if (scroll) scrollToResult();
    } catch {
      setError(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  }

  // Arriving from the Home finder or a shared link: read the sky straight away.
  useEffect(() => {
    if (autoRan.current || !linkReady || !fromLink.current) return;
    autoRan.current = true;
    // From the Home finder (me=1) the data is the visitor's own; a shared link may be someone else's.
    void compute(false, fromLink.current.auto);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkReady]);

  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard refused: the address bar already holds the link */
    }
  }

  const label = (text: string, optional?: boolean) => (
    <>
      {text}
      {optional && <span className="ml-2 normal-case tracking-normal text-[#EDE6DA]/35">({t("form.optional")})</span>}
    </>
  );
  const fieldLine = "mt-3 flex items-center border-b border-[#EDE6DA]/40 transition-colors focus-within:border-[#C9A46A]";
  const inputCls = "h-12 w-full bg-transparent font-mono text-base text-[#EDE6DA] [color-scheme:dark] placeholder:text-[#EDE6DA]/60 focus:outline-none";
  const labelCls = "block text-[11px] tracking-[0.28em] text-[#EDE6DA]/60 uppercase";

  const chart = result?.chart;
  const venus = chart?.venus.sign;

  return (
    <>
      {/* ——— Intro and form ——— */}
      <section className="relative isolate overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        {cover && (
          <div aria-hidden className="absolute inset-0 -z-10">
            <Image src={cover} alt="" fill preload sizes="100vw" className="hov-kenburns object-cover opacity-35" />
            {video && <PageVideo src={video.src} focus={video.focus} opacity={video.opacity * 0.7} />}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/75 to-[#0C0B0D]/40" />
          </div>
        )}
        <CosmicBackdrop wheel="none" tone="plum" />
        <div className="pointer-events-none absolute bottom-6 left-[-6%] hidden w-[46%] text-[#EDE6DA] opacity-70 lg:block" aria-hidden>
          <Orbits label aspect="aspect-[3/2]" />
        </div>
        <div className="pointer-events-none absolute top-1/2 right-[-30%] w-[110%] -translate-y-1/2 text-[#EDE6DA]/10 md:right-[-12%] md:w-[62%]" aria-hidden>
          <EclipticWheel venusLongitude={wheelLon} activeSign={venus ?? null} labels={signs} className="w-full" />
        </div>
        {back && <HeroBack />}
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-14 hov-x pt-10 pb-20 md:pt-16 md:pb-28">
          <div className="col-span-12 lg:col-span-5">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h1 className="mt-6 font-display hov-h1-cover">
              <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
              <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
            </h1>
            <p className="hov-rise mt-8 max-w-md text-[15px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("lead")}</p>
          </div>

          <form
            ref={formRef}
            onSubmit={(e) => {
              e.preventDefault();
              setPrefill(false);
              void compute(true);
            }}
            noValidate
            data-pf={prefill ? 1 : undefined}
            className="hov-rise col-span-12 border border-[#EDE6DA]/12 transition-shadow duration-700 data-[pf=1]:shadow-[0_0_0_1px_#C9A46A,0_0_60px_-12px_#C9A46A] bg-[#0C0B0D]/70 p-6 backdrop-blur-sm [animation-delay:200ms] md:p-10 lg:col-span-6 lg:col-start-7"
          >
            <ForWhomBar fw={fw} tone="dark" direct className="mb-8 border-b border-[#EDE6DA]/12 pb-6" />
            <div className="grid gap-8 sm:grid-cols-2">
              <div>
                <label htmlFor="calc-date" className={labelCls}>{label(t("form.date"))}</label>
                <div className={fieldLine}>
                  <input id="calc-date" type="date" required min="1900-01-01" max={TODAY} value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label htmlFor="calc-time" className={labelCls}>{label(t("form.time"), true)}</label>
                <div className={cn(fieldLine, timeUnknown && "opacity-40")}>
                  <input
                    id="calc-time"
                    type="time"
                    value={time}
                    disabled={timeUnknown}
                    onChange={(e) => setTime(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <label className="mt-3 flex cursor-pointer items-center gap-3 text-xs text-[#EDE6DA]/60">
                  <input
                    type="checkbox"
                    checked={timeUnknown}
                    onChange={(e) => setTimeUnknown(e.target.checked)}
                    className="h-4 w-4 appearance-none border border-[#EDE6DA]/40 checked:border-[#C9A46A] checked:bg-[#C9A46A]"
                  />
                  {t("form.timeUnknown")}
                </label>
              </div>
            </div>

            <div className="mt-8">
              <CityField
                label={label(t("form.city"), timeUnknown)}
                hint={timeUnknown ? t("form.timeHint") : t("form.cityHint")}
                placeholder={t("form.cityPlaceholder")}
                emptyText={t("form.cityNone")}
                value={city}
                onChange={setCity}
                invalid={!!error && error === t("errors.city")}
              />
            </div>

            <div className="mt-8">
              <label htmlFor="calc-name" className={labelCls}>{label(t("form.name"), true)}</label>
              <div className={fieldLine}>
                <input id="calc-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className={cn(inputCls, "font-display font-normal italic text-lg")} />
              </div>
            </div>

            {prefill && !error && <p role="status" className="mt-6 border-l-2 border-[#C9A46A] pl-3 text-sm text-[#EDE6DA]/80">{t("form.prefill")}</p>}
            {error && <p role="alert" className="mt-6 text-sm text-[#E08A7A]">{error}</p>}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-6">
              <button
                ref={submitRef}
                data-pf={prefill ? 1 : undefined}
                type="submit"
                disabled={busy}
                className="inline-flex min-h-12 max-w-full data-[pf=1]:animate-pulse items-center justify-center bg-[#EDE6DA] px-6 py-3 text-center text-[11px] leading-snug font-medium tracking-[0.2em] text-balance sm:px-8 sm:tracking-[0.28em] text-[#0C0B0D] uppercase transition-colors duration-500 hover:bg-[#C9A46A] disabled:opacity-60"
              >
                {busy ? t("form.computing") : t("form.submit")}
              </button>
              <p className="font-mono text-[11px] tracking-[0.16em] text-[#EDE6DA]/40 uppercase">{fw.signedIn ? t("form.privacyIn") : t("form.privacy")}</p>
            </div>
          </form>
        </div>
      </section>

      {chart && result && venus && (
        <div ref={resultRef} key={`${result.date}-${result.time}-${result.city?.id}`} className="scroll-mt-[var(--hov-header-h)]">
          {/* ——— Passport and positions ——— */}
          <section className="bg-[#0C0B0D] pb-24 text-[#EDE6DA]">
            <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-12 hov-x">
              <div className="hov-rise col-span-12 border-t border-[#EDE6DA]/15 pt-10">
                <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("result.kicker")}</p>
              </div>
              <div className="hov-rise col-span-12 [animation-delay:120ms] lg:col-span-7">
                <PassportCard
                  chart={chart}
                  name={result.name || t("result.anonymous")}
                  date={result.date}
                  time={result.time}
                  city={result.city}
                  signs={signs}
                  signsIn={signsIn}
                  elements={elements}
                  locale={locale}
                  t={{
                    passportTitle: t("result.passportTitle"), holder: t("result.holder"), born: t("result.born"),
                    place: t("result.place"), issued: t("result.issued"), venus: t("result.venus"), sun: t("result.sun"),
                    moon: t("result.moon"), ascendant: t("result.ascendant"), element: t("result.element"),
                    timeUnknown: t("result.timeUnknown"), venusIn: t.raw("result.venusIn") as string,
                  }}
                />
              </div>
              <div className="col-span-12 flex flex-col justify-between gap-10 lg:col-span-4 lg:col-start-9">
                <p className="font-display text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.1] italic">“{tStyle(`${venus}.essence`)}”</p>
                <KeepPassport fw={fw} />
                <div className="flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={share}
                    className="inline-flex min-h-12 max-w-full items-center justify-center border border-[#EDE6DA]/40 px-5 py-3 text-center text-[11px] leading-snug tracking-[0.2em] text-balance uppercase sm:tracking-[0.28em] transition-colors hover:border-[#C9A46A] hover:text-[#C9A46A]"
                  >
                    {copied ? t("result.copied") : t("result.share")}
                  </button>
                  <PassportImage
                    className="inline-flex min-h-12 max-w-full items-center justify-center border border-[#EDE6DA]/40 px-5 py-3 text-center text-[11px] leading-snug tracking-[0.2em] text-balance uppercase sm:tracking-[0.28em] transition-colors hover:border-[#C9A46A] hover:text-[#C9A46A] disabled:opacity-50"
                    data={{
                      kicker: "House of Venus",
                      title: t("result.passportTitle"),
                      venusTitle: t("result.venusIn", { sign: signsIn[venus] }),
                      venusSign: venus,
                      name: result.name || t("result.anonymous"),
                      born: `${t("result.born")} · ${new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${result.date}T12:00:00Z`))}${result.city ? ` · ${result.city.name}` : ""}`,
                      rows: [
                        [t("result.sun"), signs[chart.sun.sign]!],
                        [t("result.moon"), signs[chart.moon.sign]!],
                        [t("result.ascendant"), chart.ascendant ? signs[chart.ascendant.sign]! : "—"],
                      ],
                      quote: tStyle(`${venus}.essence`),
                      file: `venus-passport-${venus}`,
                      label: t("result.png"),
                      done: t("result.pngDone"),
                    }}
                  />
                  <PrintPassport
                    className="min-h-12 rounded-none border-[#EDE6DA]/40 px-5 text-[11px] tracking-[0.2em] hover:border-[#C9A46A] hover:text-[#C9A46A] sm:tracking-[0.28em]"
                    card={{ id: "calc", name: result.name || t("result.anonymous"), relation: "me", date: result.date, time: result.time || null, cityId: result.city?.id ?? null, venus, sun: chart.sun.sign, moon: chart.moon.sign, asc: chart.ascendant?.sign ?? null }}
                    signs={signs}
                    signsIn={signsIn}
                    archetype={tStyle(`${venus}.archetype`)}
                    essence={tStyle(`${venus}.essence`)}
                    full={{
                      place: result.city ? `${result.city.name}, ${result.city.country}` : null,
                      element: elements[chart.dominantElement]!,
                      elementKey: chart.dominantElement,
                      venus: { sign: chart.venus.sign, deg: formatDegree(chart.venus.degree), decan: Math.min(3, Math.floor(chart.venus.degree / 10) + 1) },
                      sun: { sign: chart.sun.sign, deg: formatDegree(chart.sun.degree), decan: Math.min(3, Math.floor(chart.sun.degree / 10) + 1) },
                      moon: { sign: chart.moon.sign, deg: formatDegree(chart.moon.degree), decan: Math.min(3, Math.floor(chart.moon.degree / 10) + 1) },
                      asc: chart.ascendant ? { sign: chart.ascendant.sign, deg: formatDegree(chart.ascendant.degree), decan: Math.min(3, Math.floor(chart.ascendant.degree / 10) + 1) } : null,
                      labels: {
                        passportTitle: t("result.passportTitle"), holder: t("result.holder"), born: t("result.born"), place: t("result.place"), issued: t("result.issued"),
                        venus: t("result.venus"), sun: t("result.sun"), moon: t("result.moon"), asc: t("result.ascendant"), element: t("result.element"), timeUnknown: t("result.timeUnknown"),
                        venusIn: t.raw("result.venusIn") as string, decan: t.raw("result.decan") as string, venusRole: t("result.venusRole"), sunRole: t("result.sunRole"), moonRole: t("result.moonRole"), ascRole: t("result.ascRole"),
                        archetype: t("result.archetype"), palette: t("result.palette"),
                      },
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
                    className="inline-flex h-12 items-center px-2 text-[11px] tracking-[0.28em] text-[#EDE6DA]/60 uppercase hover:text-[#EDE6DA]"
                  >
                    {t("result.edit")}
                  </button>
                </div>
                <Link href="/venus#compat" className="group inline-flex items-center gap-3 text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">
                  <span className="h-px w-8 bg-[#C9A46A] transition-all duration-500 group-hover:w-14" />
                  {t("result.compat")}
                </Link>
              </div>

              <dl className="col-span-12 mt-6 grid grid-cols-2 border-t border-[#EDE6DA]/15 md:grid-cols-4">
                {(
                  [
                    ["venus", chart.venus, t("result.venusRole")],
                    ["sun", chart.sun, t("result.sunRole")],
                    ["moon", chart.moon, t("result.moonRole")],
                    ["ascendant", chart.ascendant, t("result.ascRole")],
                  ] as const
                ).map(([key, p, role], i) => (
                  <div
                    key={key}
                    className={cn(
                      "hov-rise border-b border-[#EDE6DA]/15 py-8 pr-4 md:border-b-0 md:py-10",
                      i % 2 === 1 && "pl-4 md:pl-0",
                      i > 0 && "md:border-l md:pl-6",
                    )}
                    style={{ animationDelay: `${200 + i * 90}ms` }}
                  >
                    <dt className="font-mono text-[11px] tracking-[0.22em] text-[#EDE6DA]/50 uppercase">{t(`result.${key}`)}</dt>
                    <dd>
                      <p className="mt-1 text-xs text-[#EDE6DA]/45">{role}</p>
                      {p ? (
                        <>
                          <p className={cn("mt-4 font-display text-[clamp(1.7rem,8.4vw,2.25rem)] md:text-[clamp(1.9rem,3.6vw,3rem)]", key === "venus" && "text-[#C9A46A] italic")}>{signs[p.sign]}</p>
                          <p className="mt-2 font-mono text-sm text-[#EDE6DA]/70">
                            {formatDegree(p.degree)}
                            <span className="block md:inline"><span className="hidden md:inline"> · </span>{t("result.decan", { n: p.decan })}</span>
                          </p>
                          {key === "moon" && chart.moonUncertain && (
                            <p className="mt-2 text-xs text-[#C9A46A]">{t("result.moonUncertain")}</p>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setTimeUnknown(false);
                            scrollTo({ top: 0, behavior: "smooth" });
                            setTimeout(() => document.getElementById("calc-time")?.focus(), 600);
                          }}
                          className="mt-4 border-b border-[#C9A46A] pb-1 text-left font-display text-2xl text-[#EDE6DA]/80 italic"
                        >
                          {t("result.ascHint")} →
                        </button>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              {chart.ascendant && <PairLink sun={chart.sun.sign} rising={chart.ascendant.sign} className="col-span-12 text-[#EDE6DA] md:px-8 md:py-7" />}
            </div>
          </section>

          {/* ——— Style reading ——— */}
          <section className="bg-bg text-ink">
            <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-16 hov-x py-24 md:py-32">
              <div className="col-span-12 md:col-span-5">
                <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("result.archetype")}</p>
                <h2 className="mt-6 font-display text-[clamp(2.5rem,10vw,6.5rem)] leading-[0.9] tracking-[-0.03em] [overflow-wrap:anywhere]">
                  {tStyle(`${venus}.archetype`)}
                </h2>
                <p className="mt-6 text-[11px] tracking-[0.28em] text-muted uppercase">
                  {t("result.venusIn", { sign: signsIn[venus] })} · {formatDegree(chart.venus.degree)}
                </p>
                {VENUS_PORTRAITS[venus] && (
                  <div className="hov-rise relative mt-10 aspect-[3/4] max-w-sm overflow-hidden bg-[#0C0B0D]">
                    <Image
                      src={VENUS_PORTRAITS[venus]!}
                      alt={tStyle(`${venus}.archetype`)}
                      fill
                      placeholder={typeof VENUS_PORTRAITS[venus] === "string" ? "empty" : "blur"}
                      sizes="(min-width: 768px) 384px, 100vw"
                      className="object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="col-span-12 flex flex-col justify-center gap-10 md:col-span-6 md:col-start-7">
                <p className="font-display text-[clamp(1.6rem,3vw,2.5rem)] leading-snug italic">“{tStyle(`${venus}.essence`)}”</p>
                <div>
                  <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("result.signature")}</p>
                  <p className="mt-3 font-display text-2xl leading-snug">{tStyle(`${venus}.signature`)}</p>
                </div>
              </div>

              {traits?.[venus] && <VenusTraits from={signs[venus]} traits={traits[venus]} anchors className="col-span-12 min-w-0 border-t border-hairline pt-12" />}

              <div className="col-span-12 grid gap-10 border-t border-hairline pt-12 md:grid-cols-12">
                {spheres && <ElementSpheres scores={chart.elementScores} names={elements} label={t("result.elementTitle")} className="md:col-span-12" />}
                <div className="md:col-span-5">
                  <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("result.elementTitle")}</p>
                  <p className="mt-5 font-display text-5xl">{elements[chart.dominantElement]}</p>
                  <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">{t(`elementText.${chart.dominantElement}`)}</p>
                </div>
                <div className="md:col-span-6 md:col-start-7">
                  {ELEMENTS.map((el) => {
                    const max = 8;
                    const v = chart.elementScores[el];
                    return (
                      <div key={el} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-4 border-b border-hairline py-4">
                        <span className={cn("text-[11px] tracking-[0.24em] uppercase", el === chart.dominantElement ? "text-ink" : "text-muted")}>
                          {elements[el]}
                        </span>
                        <span className="h-px bg-hairline">
                          <span
                            className="block h-[3px] -translate-y-px transition-[width] duration-[1400ms] ease-[var(--hov-ease)]"
                            style={{ width: `${(v / max) * 100}%`, background: ELEMENT_HUE[el] }}
                          />
                        </span>
                        <span className="text-right font-mono text-xs text-muted">{v}</span>
                      </div>
                    );
                  })}
                  <p className="mt-4 text-xs text-muted">{t("result.elementLead")}</p>
                </div>
              </div>

              <div id="dossier" className="col-span-12 scroll-mt-[calc(var(--hov-header-h)+16px)]">
                <StyleDossier chart={chart} names={signs} shop={shop} />
              </div>

              <div className="col-span-12 flex flex-wrap items-center gap-8 border-t border-hairline pt-12">
                <Button href={`/shop?venus=${venus}`}>{t("result.ctaShop", { sign: signsIn[venus] })}</Button>
                <Button href={`/venus/${venus}`} variant="link">
                  {t("result.ctaGuide", { sign: signsIn[venus] })} <span aria-hidden>→</span>
                </Button>
              </div>
            </div>
          </section>
        </div>
      )}

      <p className="mx-auto max-w-[1440px] hov-x py-6 text-[11px] text-muted">{t("footnote")}</p>
    </>
  );
}
