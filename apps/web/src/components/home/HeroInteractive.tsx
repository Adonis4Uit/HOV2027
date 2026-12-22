"use client";
import type { Sign } from "@hov/astro/zodiac";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { StaticImageData } from "next/image";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { rememberBirth, useBirth } from "@/components/auth/useBirth";
import { cn } from "@/lib/cn";
import { EclipticWheel } from "./EclipticWheel";

type T = {
  kicker: string;
  title1: string;
  title2: string;
  lead: string;
  cta: string;
  secondary: string;
  finderLabel: string;
  finderSubmit: string;
  resultKicker: string;
  resultTitle: string; // contains {sign}
  resultCta: string;
  resultPassport: string;
  reset: string;
  skyNow: string; // contains {sign}
};

export function HeroInteractive({
  image,
  t,
  more,
  labels,
  inLabels,
  dna,
  now,
}: {
  t: T;
  /** Optional time and place panel that opens under the date once Venus is revealed. */
  image: { src: StaticImageData | string; alt: string; video?: string; focus?: string };
  more: { title: string; lead: string; time: string; city: string; open: string; later: string; placeholder: string; none: string; hint: string };
  labels: Record<Sign, string>;
  /** Sign names as they read inside a sentence (Polish genitive). */
  inLabels: Record<Sign, string>;
  dna: Record<Sign, string>;
  now: { longitude: number; sign: Sign; degree: number; minutes: number };
}) {
  const [lon, setLon] = useState(now.longitude);
  const [result, setResult] = useState<{ sign: Sign; degree: number } | null>(null);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [time, setTime] = useState("");
  const [city, setCity] = useState<CityOption | null>(null);
  const [later, setLater] = useState(false);
  const birth = useBirth();
  const filled = useRef(false);
  // Known birth data (account or this browser) fills the finder once; nothing is revealed until asked.
  useEffect(() => {
    if (filled.current || !birth.ready || !birth.date) return;
    filled.current = true;
    setDate((d) => d || birth.date);
    if (birth.time) setTime((x) => x || birth.time);
    if (birth.city) setCity((c) => c ?? birth.city);
  }, [birth.ready, birth.date, birth.time, birth.city]);
  const stage = useRef<HTMLDivElement>(null);

  // Quiet parallax: the wheel leans toward the pointer.
  useEffect(() => {
    const el = stage.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      el.style.transform = `translate3d(${x * -24}px, ${y * -18}px, 0)`;
    };
    addEventListener("pointermove", onMove);
    return () => removeEventListener("pointermove", onMove);
  }, []);

  async function reveal(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return;
    setBusy(true);
    // The astronomy engine loads only when someone asks for it.
    const { eclipticLongitude, toZodiac } = await import("@hov/astro");
    const l = eclipticLongitude("Venus", new Date(`${date}T12:00:00Z`));
    const z = toZodiac(l);
    // Spin forward at least one full turn for drama, landing on the birth Venus.
    setLon((prev) => prev + 360 + ((l - (prev % 360) + 360) % 360));
    setResult({ sign: z.sign, degree: Math.floor(z.degree) });
    rememberBirth({ date, time: time || undefined, city: city ?? undefined });
    setBusy(false);
  }

  function resetSky() {
    setResult(null);
    setDate("");
    setTime("");
    setCity(null);
    setLater(false);
    setLon((prev) => prev + ((now.longitude - (prev % 360) + 360) % 360));
  }

  const passportHref = (() => {
    const q = new URLSearchParams({ d: date });
    if (city) q.set("c", String(city.id));
    if (city && time) q.set("t", time);
    q.set("me", "1");
    return `/calculator?${q}`;
  })();
  const panelOpen = !!result && !later;

  const fill = (s: string, sign: Sign) => s.replace("{sign}", inLabels[sign]);

  return (
    <section className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
      <div className="absolute inset-y-0 right-0 w-full md:w-[56%]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_35%,#6b4a5f_0%,#2a1d26_45%,#0C0B0D_80%)]" />
        <Image
          src={image.src}
          alt={image.alt}
          fill
          preload
          sizes="(min-width: 768px) 56vw, 100vw"
          quality={85}
          placeholder={typeof image.src === "string" ? "empty" : "blur"}
          className="hov-hero-photo object-cover object-[62%_18%]"
          style={image.focus ? { objectPosition: image.focus } : undefined}
        />
        {image.video && <HeroVideo src={image.video} focus={image.focus} />}
        <div className="hov-grain absolute inset-0 opacity-[0.07]" />
        {/* Left fade blends the photo into the type column; bottom fade keeps the form legible on mobile. */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/40 to-transparent md:via-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/70 to-transparent md:inset-x-0 md:top-auto md:h-1/3 md:via-[#0C0B0D]/30" />
        <div ref={stage} className="absolute inset-0 transition-transform duration-700 ease-out">
          <EclipticWheel
            venusLongitude={lon}
            activeSign={result?.sign ?? now.sign}
            labels={labels}
            className="absolute top-1/2 left-1/2 w-[120%] max-w-none -translate-x-1/2 -translate-y-1/2 text-[#EDE6DA]/30 mix-blend-screen md:w-[95%] md:text-[#EDE6DA]/55"
          />
        </div>
        <p className="absolute right-6 bottom-6 hidden font-mono text-[10px] tracking-widest text-[#EDE6DA]/50 uppercase md:block">
          {fill(t.skyNow, now.sign)} {now.degree}°{String(now.minutes).padStart(2, "0")}′
        </p>
      </div>

      <div className="relative mx-auto flex min-h-[calc(100svh-var(--hov-header-h)-36px)] max-w-[1440px] flex-col justify-end hov-x pt-24 pb-14 md:pb-20">
        {!result ? (
          <div key="intro">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#EDE6DA]/60 uppercase">{t.kicker}</p>
            <h1 className="mt-6 max-w-[11ch] font-display text-[clamp(3.6rem,10.5vw,10.5rem)] leading-[0.86] tracking-[-0.035em]">
              <span className="hov-mask"><span>{t.title1}</span></span>{" "}
              <span className="hov-mask [--d:180ms]"><em className="font-normal text-[#C9A46A] italic">{t.title2}</em></span>
            </h1>
          </div>
        ) : (
          <div key={result.sign} aria-live="polite">
            <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t.resultKicker}</p>
            <h1 className="mt-6 max-w-[12ch] font-display text-[clamp(3.2rem,9vw,9rem)] leading-[0.88] tracking-[-0.03em]">
              <span className="hov-mask"><span>{fill(t.resultTitle, result.sign).split(inLabels[result.sign])[0]?.trim()}</span></span>{" "}
              <span className="hov-mask [--d:160ms]">
                <em className="font-normal text-[#C9A46A] italic">{inLabels[result.sign]}</em>
              </span>
              <span className="hov-mask ml-4 align-top font-mono text-base tracking-normal text-[#EDE6DA]/60 not-italic [--d:300ms]">
                <span>{result.degree}°</span>
              </span>
            </h1>
            <p className="hov-rise mt-6 text-[11px] tracking-[0.28em] text-[#EDE6DA]/70 uppercase [animation-delay:400ms]">
              {dna[result.sign]}
            </p>
          </div>
        )}

        <div className="hov-rise mt-12 grid gap-10 border-t border-[#EDE6DA]/20 pt-8 [animation-delay:260ms] md:grid-cols-12">
          <form onSubmit={reveal} className="md:col-span-6">
            <label htmlFor="hero-birth-date" className="block text-[11px] tracking-[0.28em] text-[#EDE6DA]/60 uppercase">
              {t.finderLabel}
            </label>
            <div className="mt-3 flex max-w-md items-end border-b border-[#EDE6DA]/50 focus-within:border-[#C9A46A]">
              <input
                id="hero-birth-date"
                type="date"
                required
                min="1920-01-01"
                max="2015-12-31"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-12 flex-1 bg-transparent font-mono text-base text-[#EDE6DA] [color-scheme:dark] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="h-12 px-2 text-[11px] tracking-[0.28em] uppercase transition-colors hover:text-[#C9A46A] disabled:opacity-50"
              >
                {t.finderSubmit} →
              </button>
            </div>
            {result ? (
              <button type="button" onClick={resetSky} className="mt-4 text-xs text-[#EDE6DA]/60 underline-offset-4 hover:underline">
                {t.reset}
              </button>
            ) : (
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#EDE6DA]/70">{t.lead}</p>
            )}

            {/* Opens under the date once Venus is revealed: time and city are optional, now or later. */}
            <div
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-700 ease-[var(--hov-ease)]",
                panelOpen ? "mt-8 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
              aria-hidden={!panelOpen}
            >
              <div className="overflow-hidden">
                <div className="max-w-md border border-[#EDE6DA]/15 bg-[#0C0B0D]/70 p-5 backdrop-blur-sm">
                  <p className="font-display text-2xl italic">{more.title}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#EDE6DA]/60">{more.lead}</p>
                  <div className="mt-5 grid gap-6 sm:grid-cols-[8rem_1fr]">
                    <div>
                      <label htmlFor="hero-time" className="block text-[11px] tracking-[0.28em] text-[#EDE6DA]/60 uppercase">{more.time}</label>
                      <input
                        id="hero-time"
                        type="time"
                        tabIndex={panelOpen ? 0 : -1}
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="mt-3 h-12 w-full border-b border-[#EDE6DA]/40 bg-transparent font-mono text-base text-[#EDE6DA] [color-scheme:dark] focus:border-[#C9A46A] focus:outline-none"
                      />
                    </div>
                    <CityField
                      label={more.city}
                      hint={more.hint}
                      placeholder={more.placeholder}
                      emptyText={more.none}
                      value={city}
                      onChange={setCity}
                    />
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-6">
                    <Button href={passportHref} variant="pearl" className="min-h-11">
                      {more.open}
                    </Button>
                    <button type="button" onClick={() => setLater(true)} className="text-[11px] tracking-[0.28em] text-[#EDE6DA]/60 uppercase hover:text-[#EDE6DA]">
                      {more.later}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>
          <div className="flex flex-wrap items-center gap-8 md:col-span-6 md:justify-end">
            <Button href={result ? passportHref : "/calculator"} variant="pearl">
              {result ? t.resultPassport : t.cta}
            </Button>
            <Button href={result ? `/shop?venus=${result.sign}` : "/shop"} variant="link" className="border-[#C9A46A] text-[#EDE6DA]">
              {result ? fill(t.resultCta, result.sign) : t.secondary} <span aria-hidden>→</span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * The photo comes alive: a short ping-pong loop of the same shot fades in over it once it can play.
 * Skipped when the visitor prefers reduced motion or saves data.
 */
function HeroVideo({ src, focus }: { src: string; focus?: string }) {
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setAllowed(!reduce && !saveData);
  }, []);
  if (!allowed) return null;
  return (
    <video
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      onCanPlay={() => setTimeout(() => setReady(true), 1400)}
      style={focus ? { objectPosition: focus } : undefined}
      className={`absolute inset-0 h-full w-full object-cover object-[62%_18%] transition-opacity duration-[1600ms] ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
