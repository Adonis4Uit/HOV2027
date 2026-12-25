"use client";
// Shared by «Mars, how you get angry» and «Mercury, how you write» (C18, C19): whose sign is shown, where the planet is today, the twelve links.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter } from "next-intl";
import { useEffect, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useChart } from "./chart";
import { PlanetDot } from "./HousesRing";
import { lineOf, useBorn } from "./kit";

export type InSignData = { signs: Record<Sign, string>; signsIn: Record<Sign, string>; app?: boolean; /** On the page of one sign: that sign, without the birth form. */ fixed?: Sign };
export const signAt = (lon: number): Sign => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)]!;
/** Her own planet when the birth date is known; before that, the sign where the planet is at home. */
export function useInSign(body: "Mars" | "Mercury", home: Sign, fixed?: Sign) {
  const b = useBorn(), c = useChart(b.born), mine = c ? signAt(c.lon[body]) : undefined, [q, pick] = useState<Sign | null>(null);
  return { b, mine, pick, sign: fixed ?? q ?? mine ?? home };
}
export type SkyNow = { sign: Sign; until: Date; rx: boolean };
export function useSkyNow(body: "Mars" | "Mercury"): SkyNow | null {
  const [n, setN] = useState<SkyNow | null>(null);
  useEffect(() => {
    let off = false;
    void import("@hov/astro/skies").then(({ stays, backwards }) => {
      if (off) return;
      const now = new Date(), s = stays(body, now, new Date(now.getTime() + (body === "Mars" ? 240 : 80) * 864e5))[0]!, r = backwards(body, now, new Date(now.getTime() + 2 * 864e5))[0];
      setN({ sign: SIGNS[s.sign]!, until: s.to, rx: !!r && r.from.getTime() <= now.getTime() });
    });
    return () => { off = true; };
  }, [body]);
  return n;
}
/** «Mars today»: one line with the sign, until when, and a word when it is retrograde or in her own sign. */
export function SkyLine({ body, now, title, text, extra, app, children }: { body: "Mars" | "Mercury"; now: SkyNow | null; title: string; text: (date: string) => string; extra?: string; app?: boolean; children?: React.ReactNode }) {
  const f = useFormatter();
  return (
    <section className={cn("flex items-start gap-5 border-y py-8", lineOf(app))}>
      <PlanetDot body={body} className="h-14 w-14 text-[27px]" />
      <div className="min-w-0"><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.4rem)] leading-tight">{title}</h2><p className="mt-2 min-h-[1.7em] text-[18px] leading-relaxed">{now && <>{text(f.dateTime(now.until, { day: "numeric", month: "long", year: "numeric" }))}{extra && ` ${extra}`}</>}</p>{children}</div>
    </section>
  );
}
/** The twelve signs with one line each: links to their pages on the site, buttons in the app. */
export function TwelveLines({ sign, name, line, href, pick, app }: { sign: Sign; name: (s: Sign) => string; line: (s: Sign) => string; href: string; pick: (s: Sign) => void; app?: boolean }) {
  const cls = "group grid h-full w-full grid-cols-[2rem_minmax(0,1fr)_1rem] items-start gap-4 py-5 text-left", body = (s: Sign) => <><SignGlyph sign={s} variant="line" className="mt-1 h-7 w-7 text-gold" /><span className="min-w-0"><span className="block font-display text-2xl leading-tight transition-colors group-hover:text-gold">{name(s)}</span><span className="mt-1 block text-[16.5px] leading-relaxed opacity-80">{line(s)}</span></span><span aria-hidden className="mt-2 opacity-50 transition-transform group-hover:translate-x-1">→</span></>;
  return <ul className={cn("grid gap-x-12 border-b md:grid-cols-2", lineOf(app))}>{SIGNS.map((s) => <li key={s} className={cn("border-t", lineOf(app))}>{app ? <button type="button" aria-pressed={s === sign} onClick={() => { pick(s); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} className={cls}>{body(s)}</button> : <Link href={`${href}/${s}`} aria-current={s === sign ? "true" : undefined} className={cls}>{body(s)}</Link>}</li>)}</ul>;
}
