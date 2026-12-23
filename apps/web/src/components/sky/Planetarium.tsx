"use client";
// The planetarium (3D idea 48, made again on 23/12): full screen, under the real sky of a town at any moment. The finger turns the
// head all the way round, two fingers or + and − bring things closer; stars, planets and constellations answer to a tap; time can
// run; the phone can be held up to the sky. The scene itself is in lib/planetarium-scene.ts.
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Link, usePathname } from "@/i18n/navigation";
import { ATLAS_CITIES } from "@/lib/atlas-cities";
import { FIGURES, STAR_FACTS } from "@/lib/bright-stars";
import { cityName } from "@/lib/city-names";
import { cn } from "@/lib/cn";
import { CONSTELLATIONS } from "@/lib/constellations";
import { BODIES, buildSky, D, gst, LAYERS, type Body, type Layers, type SkyHands, type Target } from "@/lib/planetarium-scene";
import { mountStage } from "@/lib/stage3d";
import { PlayMark } from "@/components/ui/PlayMark";

const GLYPH: Record<Body, string> = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄" }, V = "\uFE0E";
const WINDS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const, SPEED = [60, 600, 3600] as const, H = 3_600_000, PX = 3.4;
type Astro = typeof import("@hov/astro");
type Row = { body: Body; alt: number; az: number; sign: Sign };

export function Planetarium({ signs, onClose }: { signs: Record<string, string>; onClose: () => void }) {
  const t = useTranslations("SkyDome"), tb = useTranslations("Astrology.bodies"), tin = useTranslations("SignsIn"), locale = useLocale(), app = usePathname().startsWith("/hovapp");
  const host = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), shut = useRef<HTMLButtonElement>(null), strip = useRef<HTMLDivElement>(null), hands = useRef<SkyHands | null>(null), astro = useRef<Astro | null>(null);
  const [city, setCity] = useState(0), [born, setBorn] = useState(false), [ok, setOk] = useState(true), [live, setLive] = useState(false), [met, setMet] = useState(false);
  const [sel, setSel] = useState<Target | null>(null), [rows, setRows] = useState<Row[]>([]), [panel, setPanel] = useState<"" | "layers" | "time">(""), [layers, setLayers] = useState<Layers>(LAYERS);
  const [shift, setShift] = useState(0), [run, setRun] = useState(false), [speed, setSpeed] = useState(1), [talk, setTalk] = useState(false), [voice, setVoice] = useState(false), [gyro, setGyro] = useState<"" | "on" | "no">("");
  const { birth, chart } = useMyChart();
  const clock = useRef({ shift: 0, base: 0, born: false }), [, redraw] = useState(0);
  const [name, , cLat, cLon] = ATLAS_CITIES[city]!;
  // The birth of the visitor, when it is known: the day, the hour (noon without it) and the town.
  const nativity = useMemo(() => {
    if (!birth.date) return null;
    // The coordinates of the town arrive with the chart and stay on this device (lib/offline/chart.ts).
    let c: { latitude: number; longitude: number; timeZone: string } | null = null;
    try { c = birth.city ? JSON.parse(localStorage.getItem(`hov.city.${birth.city.id}`) ?? "null") : null; } catch { /* storage blocked */ }
    const tz = c?.timeZone ?? birth.city?.timeZone ?? "Europe/Warsaw", utc = Date.parse(`${birth.date}T${birth.time || "12:00"}:00Z`);
    if (!Number.isFinite(utc)) return null;
    // What the clocks of that place showed, brought back to universal time.
    const shown = (ms: number) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(ms).map((x) => [x.type, x.value])); return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`); };
    let ms = utc; try { ms = utc - (shown(utc) - utc); ms -= shown(ms) - utc; } catch { /* unknown time zone */ }
    return { lat: c?.latitude ?? cLat, lon: c?.longitude ?? cLon, ms, tz, town: birth.city?.name ?? "" };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birth.date, birth.time, birth.city, chart]);
  const place = useMemo(() => (born && nativity ? { lat: nativity.lat, lon: nativity.lon } : { lat: cLat, lon: cLon }), [born, nativity, cLat, cLon]);
  const now = () => (clock.current.born && nativity ? nativity.ms : Date.now()) + clock.current.shift;
  const close = useCallback(() => { window.speechSynthesis?.cancel(); onClose(); }, [onClose]);

  useEffect(() => {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone?.split("/").pop()?.replace(/_/g, " "), i = ATLAS_CITIES.findIndex(([n]) => n === z);
    if (i > 0) setCity(i);
    setVoice("speechSynthesis" in window);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); if (e.key === "+" || e.key === "=") hands.current?.zoom(0.7); if (e.key === "-") hands.current?.zoom(1.4); };
    const before = document.body.style.overflow, from = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden"; addEventListener("keydown", key); shut.current?.focus();
    return () => { document.body.style.overflow = before; removeEventListener("keydown", key); window.speechSynthesis?.cancel(); from?.focus?.(); };
  }, [close]);

  useEffect(() => {
    const el = host.current; if (!el) return;
    let stop = () => {}, gone = false;
    void import("@hov/astro").then((a) => {
      if (gone) return; astro.current = a;
      const eq = (b: Body, ms: number) => { const s = a.subPoint(b, new Date(ms)); return { ra: s.lon + gst(ms), dec: s.lat }; };
      stop = mountStage(el, (stage) => {
        const { parts, hands: h } = buildSky(stage, { onPick: (x) => { setSel(x); setPanel(""); }, onTouch: () => setMet(true), eq, names: { body: (b) => tb(b), sign: (s) => signs[s] ?? s, figure: (k) => FIGURES[k]!.name[locale as "it"] ?? FIGURES[k]!.name.en, dir: (i) => t(`wind.${WINDS[i]!}`) } }, tags.current!);
        hands.current = h; setLive(true);
        const end = parts.dispose; return { ...parts, dispose: () => { hands.current = null; end?.(); } };
      }, { fov: 64, touch: "none", fail: () => setOk(false) });
    });
    return () => { gone = true; stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { hands.current?.layers(layers); }, [layers, live]);
  useEffect(() => { hands.current?.lift(sel ? 0.17 : panel ? 0.12 : 0); }, [sel, panel, live]);

  // The clock of the dome: real time, moved by the slider, or running.
  const begun = useRef(false), place0 = useRef(place); place0.current = place;
  useEffect(() => { clock.current.born = born; }, [born]);
  useEffect(() => {
    if (!live) return;
    let raf = 0, last = performance.now(), told = 0;
    const list = () => { const a = astro.current; if (!a) return []; const ms = now(), lst = gst(ms) + place0.current.lon, f = place0.current.lat * D; return BODIES.map((body) => { const s = a.subPoint(body, new Date(ms)), h = (lst - (s.lon + gst(ms))) * D, d = s.lat * D, alt = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h)), az = Math.atan2(-Math.sin(h) * Math.cos(d), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.cos(h) * Math.sin(f)); return { body, alt: alt / D, az: (az / D + 360) % 360, sign: a.toZodiac(a.eclipticLongitude(body, new Date(ms))).sign as Sign }; }); };
    const step = (x: number) => {
      raf = requestAnimationFrame(step); const dt = Math.min(100, x - last); last = x;
      if (run) clock.current.shift = Math.max(-12 * H, Math.min(12 * H, clock.current.shift + dt * SPEED[speed]!));
      hands.current?.time(now(), place0.current);
      if (strip.current && hands.current) strip.current.style.transform = `translate3d(${(-(hands.current.heading().az + 360) * PX).toFixed(1)}px,0,0)`;
      if (x - told > (run ? 180 : 1000)) { told = x; setShift(clock.current.shift); setRows(list()); redraw((n) => n + 1); if (run && clock.current.shift >= 12 * H) setRun(false); if (!begun.current) { begun.current = true; const best = list().filter((r) => r.alt > 8 && r.body !== "Sun").sort((p, q) => q.alt - p.alt)[0]; if (best) hands.current?.look({ kind: "body", id: best.body }), hands.current?.pick(null); } }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, run, speed, born]);

  // The phone held up: the picture follows where its back points.
  useEffect(() => {
    if (gyro !== "on") { hands.current?.gyro(null); return; }
    let seen = false; const kind = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    const on = (ev: Event) => {
      const e = ev as DeviceOrientationEvent & { webkitCompassHeading?: number }; if (e.alpha === null || e.beta === null || e.gamma === null) return; seen = true;
      const turn = ((screen.orientation?.angle ?? 0) * D) / 2, al = ((e.webkitCompassHeading !== undefined ? 360 - e.webkitCompassHeading : e.alpha) * D) / 2, be = (e.beta * D) / 2, ga = (-e.gamma * D) / 2;
      // Euler «YXZ» (beta, alpha, −gamma), then the camera looks out of the back of the phone, then the turn of the screen.
      const [c1, s1, c2, s2, c3, s3] = [Math.cos(be), Math.sin(be), Math.cos(al), Math.sin(al), Math.cos(ga), Math.sin(ga)];
      const mul = (a: number[], b: number[]) => [a[3]! * b[0]! + a[0]! * b[3]! + a[1]! * b[2]! - a[2]! * b[1]!, a[3]! * b[1]! - a[0]! * b[2]! + a[1]! * b[3]! + a[2]! * b[0]!, a[3]! * b[2]! + a[0]! * b[1]! - a[1]! * b[0]! + a[2]! * b[3]!, a[3]! * b[3]! - a[0]! * b[0]! - a[1]! * b[1]! - a[2]! * b[2]!];
      let q = [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3];
      q = mul(q, [-Math.SQRT1_2, 0, 0, Math.SQRT1_2]); q = mul(q, [0, 0, Math.sin(-turn), Math.cos(-turn)]);
      hands.current?.gyro(q as [number, number, number, number]);
    };
    addEventListener(kind, on); const id = window.setTimeout(() => { if (!seen) setGyro("no"); }, 1800);
    return () => { removeEventListener(kind, on); window.clearTimeout(id); hands.current?.gyro(null); };
  }, [gyro]);
  const hold = async () => {
    if (gyro === "on") return setGyro(""); setMet(true);
    const ask = (window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined)?.requestPermission;
    try { if (ask && (await ask()) !== "granted") return setGyro("no"); } catch { return setGyro("no"); }
    setGyro("on");
  };

  const wind = (az: number) => t(`wind.${WINDS[Math.round(az / 45) % 8]!}`), at = (ms: number) => new Date(ms).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", ...(born && nativity ? { timeZone: nativity.tz } : {}) });
  const sunAlt = rows.find((x) => x.body === "Sun")?.alt ?? -20, night = sunAlt < -6, up = rows.filter((x) => x.alt > 0).sort((a, b) => b.alt - a.alt), low = rows.filter((x) => x.alt <= 0);
  const see = (x: Target) => { setSel(x); setPanel(""); setMet(true); hands.current?.look(x); };
  /** When it rises or sets next, from its declination and the turning of the sky. */
  const nextOf = (x: Target): string => {
    const h = hands.current; if (!h) return ""; const w = h.where(x), f = place.lat * D, c = -Math.tan(f) * Math.tan(w.dec * D);
    if (c <= -1) return t("card.never"); if (c >= 1) return t("card.hidden");
    const h0 = Math.acos(c) / D, lst = gst(now()) + place.lon, wait = (g: number) => ((((g - lst) % 360) + 360) % 360) / 15.041;
    return w.alt > 0 ? t("card.sets", { time: at(now() + wait(w.ra + h0) * H) }) : t("card.rises", { time: at(now() + wait(w.ra - h0) * H) });
  };
  const card = (() => {
    if (!sel || !hands.current) return null;
    const w = hands.current.where(sel), spot = w.alt > 0 ? t("card.up", { alt: Math.round(w.alt), dir: wind(w.az) }) : t("card.down");
    if (sel.kind === "body") { const r = rows.find((x) => x.body === sel.id); return { glyph: GLYPH[sel.id] + V, title: tb(sel.id), sub: r ? t("card.in", { sign: tin(r.sign) }) : "", text: t(`tip.${sel.id}`), spot, href: app ? "" : `/astrology/planets/${sel.id.toLowerCase()}`, link: t("card.page"), near: 9 }; }
    const zod = (k: string) => k in CONSTELLATIONS, fig = (k: string) => (zod(k) ? signs[k] ?? k : FIGURES[k]?.name[locale as "it"] ?? "");
    if (sel.kind === "star") { const f = sel.name ? STAR_FACTS[sel.name] : undefined, y = f ? new Date().getFullYear() - f[1] : 0; return { glyph: "✦", title: sel.name ?? t("card.star"), sub: t("card.of", { name: fig(sel.fig) }), text: f ? `${t(`star.${f[0]}`)} ${f[1] < 1900 ? t("card.light", { ly: f[1], year: y }) : t("card.far", { ly: f[1] })}` : t("card.small"), spot, href: "", link: "", near: 22 }; }
    const stars = zod(sel.id) ? CONSTELLATIONS[sel.id as Sign].stars : FIGURES[sel.id]?.stars ?? [], top = [...stars].filter((x) => x[3]).sort((a, b) => a[2] - b[2])[0]?.[3];
    return { glyph: "✧", title: fig(sel.id), sub: zod(sel.id) ? t("card.zodiac") : t("card.figure"), text: top ? t("card.brightest", { star: top }) : t("card.faint"), spot, href: zod(sel.id) ? (app ? `/hovapp/venus/${sel.id}` : `/venus/${sel.id}`) : "", link: zod(sel.id) ? t("card.venus", { sign: tin(sel.id as Sign) }) : "", near: 40 };
  })();
  const tell = () => {
    const sy = window.speechSynthesis;
    if (talk) { sy.cancel(); setTalk(false); return; }
    setTalk(true); setSel(null); sy.cancel();
    const say = (text: string, go?: Row) => { const u = new SpeechSynthesisUtterance(text); u.lang = locale === "pl" ? "pl-PL" : locale === "it" ? "it-IT" : "en-GB"; u.rate = 0.92; if (go) u.onstart = () => { hands.current?.look({ kind: "body", id: go.body }); }; return u; };
    const list = up.filter((x) => x.body !== "Sun" || !night), lines = [say(t(night ? "introNight" : "introDay", { town: born && nativity ? nativity.town : cityName(name, locale) })), ...list.map((x) => say(t("line", { body: tb(x.body), dir: wind(x.az), sign: tin(x.sign), tip: t(`tip.${x.body}`) }), x)), ...(up.length ? [] : [say(t("none"))])];
    lines[lines.length - 1]!.onend = () => setTalk(false);
    lines.forEach((u) => sy.speak(u));
  };
  const reset = () => { clock.current.shift = 0; setShift(0); setRun(false); setBorn(false); hands.current?.reset(); };
  const when = new Date(now()), round = "grid h-13 w-13 place-items-center rounded-full border border-white/35 bg-[#0d0a18]/75 text-[22px] leading-none text-[#F3E6C8] backdrop-blur-sm transition-colors active:bg-white/20", pill = "min-h-11 shrink-0 rounded-full border px-4 text-[15px] whitespace-nowrap";
  return (
    <div role="dialog" aria-modal="true" aria-label={t("title")} data-no-hint="" data-no-arrows="" className="hov-dome fixed inset-0 z-[120] overflow-hidden bg-[#04030a] text-[#EDE6DA] select-none">
      <div ref={host} className="absolute inset-0" />
      <div ref={tags} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" />
      {!ok && <p className="absolute inset-0 grid place-items-center p-8 text-center text-[16px]">{t("noGl")}</p>}

      {/* Title, the moment, and the compass that runs under it. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-[linear-gradient(rgba(4,3,10,.86),rgba(4,3,10,.5)_62%,transparent)] pt-[max(.9rem,env(safe-area-inset-top))] pb-6">
        <div className="flex items-start justify-between gap-3 px-4">
          <div className="min-w-0"><p className="font-display text-[1.7rem] leading-none">{t("title")}</p><p className="mt-1.5 text-[14px] leading-snug text-white/80">{born ? t("bornSky") : cityName(name, locale)} · {when.toLocaleDateString(locale, { day: "numeric", month: "long", ...(born ? { year: "numeric" } : {}) })}, {at(now())}{!night && <> · {t(sunAlt > -0.8 ? "light" : "dusk")}</>}</p></div>
          <button ref={shut} type="button" onClick={close} aria-label={t("close")} className={cn(round, "pointer-events-auto shrink-0")}><svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
        </div>
        <div aria-hidden className="relative mt-3 h-9 overflow-hidden border-y border-white/15 [mask-image:linear-gradient(90deg,transparent,#000_16%_84%,transparent)]">
          <div ref={strip} className="absolute top-0 left-1/2 h-full bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.4)_0_1px,transparent_1px_51px)] bg-[length:51px_7px] bg-repeat-x will-change-transform" style={{ width: 1080 * PX }}>
            {[0, 1, 2].flatMap((k) => WINDS.map((w, i) => <span key={`${k}${w}`} className={cn("absolute top-1.5 -translate-x-1/2 text-[15px]", i % 2 ? "text-white/55" : "font-medium text-[#F1D08C]")} style={{ left: (k * 360 + i * 45) * PX }}>{t(`short.${w}`)}</span>))}
            {rows.filter((r) => r.alt > 0).flatMap((r) => [0, 1, 2].map((k) => <span key={`${r.body}${k}`} className="absolute bottom-0 -translate-x-1/2 text-[13px] leading-none text-[#FFD9E4]" style={{ left: (k * 360 + r.az) * PX }}>{GLYPH[r.body] + V}</span>))}
          </div>
          <span className="absolute top-0 left-1/2 h-full w-0.5 -translate-x-1/2 bg-[#F1D08C]" />
        </div>
      </div>

      {/* Until the first touch: a hand that shows the dome turns all the way round. */}
      {live && !met && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[36%] flex flex-col items-center gap-3 motion-safe:animate-[hov-fade-in_.8s_1s_both]">
          <svg viewBox="0 0 160 90" className="h-24 w-44 drop-shadow-[0_2px_8px_rgba(0,0,0,.8)]" fill="none" stroke="#F6E2B2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M22 30a58 15 0 1 0 116 0" strokeDasharray="4 7" className="hov-dome__ring" /><path d="M22 40V28h12M138 40V28h-12" /><g className="hov-dome__hand"><path d="M74 74V44a5 5 0 0 1 10 0v17l12 3c4 1 6 4 5 8l-2 12H78l-11-13c-3-5 3-8 7-4" fill="#1b1428" /></g></svg>
          <p className="rounded-full bg-black/60 px-5 py-2.5 text-[16px]">{t("turn")}</p>
        </div>
      )}

      <div className="absolute top-[calc(9.4rem+env(safe-area-inset-top))] right-3 flex flex-col gap-2.5">
        <button type="button" aria-label={t("zoomIn")} onClick={() => { setMet(true); hands.current?.zoom(0.66); }} className={round}>+</button>
        <button type="button" aria-label={t("zoomOut")} onClick={() => { setMet(true); hands.current?.zoom(1.5); }} className={round}>−</button>
        <button type="button" aria-label={t("layers")} aria-pressed={panel === "layers"} onClick={() => { setSel(null); setPanel((x) => (x === "layers" ? "" : "layers")); }} className={cn(round, panel === "layers" && "border-[#F1D08C] bg-[#F1D08C]/20")}><svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 4l9 5-9 5-9-5zM4 13l8 4.5L20 13M4 17l8 4 8-4" /></svg></button>
        <button type="button" aria-label={t("hold")} aria-pressed={gyro === "on"} onClick={() => void hold()} className={cn(round, "[@media(pointer:fine)]:hidden", gyro === "on" && "border-[#F1D08C] bg-[#F1D08C]/20")}><svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="8" y="6" width="8" height="14" rx="1.8" /><path d="M4 9c0-4 4-6 8-6M4 9l-2-2M4 9l2.4-1.6M12 17.4h.01" /></svg></button>
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,rgba(4,3,10,.82)_26%,rgba(4,3,10,.95))] px-3 pt-10 pb-[max(.9rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-3xl">
          {gyro === "no" && <p role="status" className="mb-3 rounded-2xl border border-white/20 bg-[#17122a] p-3.5 text-[15px]">{t("holdNo")} <button type="button" onClick={() => setGyro("")} className="underline underline-offset-4">{t("ok")}</button></p>}
          {card && (
            <div aria-live="polite" className="mb-3 rounded-[20px] border border-[#E3C27E]/45 bg-[#120d20]/95 p-4 shadow-[0_18px_50px_rgba(0,0,0,.6)] motion-safe:animate-[hov-app-in_.35s_both]">
              <div className="flex items-start gap-3.5"><span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-[#E3C27E]/60 bg-[radial-gradient(circle_at_35%_30%,#3a2a5c,#120d20)] text-[24px] leading-none text-[#F6E2B2]">{card.glyph}</span>
                <div className="min-w-0 flex-1"><p className="font-display text-[1.6rem] leading-none">{card.title}</p>{card.sub && <p className="mt-1 text-[14px] text-[#E9CF96]">{card.sub}</p>}</div>
                <button type="button" aria-label={t("closeCard")} onClick={() => { setSel(null); hands.current?.pick(null); }} className="-mt-1 -mr-1 grid h-11 w-11 shrink-0 place-items-center text-[22px] text-white/75">×</button></div>
              <p className="mt-3 text-[16px] leading-relaxed">{card.text}</p>
              <p className="mt-2 text-[14px] text-white/75">{card.spot} · {sel ? nextOf(sel) : ""}</p>
              <div className="mt-3.5 flex flex-wrap gap-2"><button type="button" onClick={() => { see(sel!); hands.current?.fov(card.near); }} className={cn(pill, "border-[#E3C27E] bg-[#E3C27E] text-[#170f0a]")}>{t("closer")}</button><button type="button" onClick={() => hands.current?.reset()} className={cn(pill, "border-white/35")}>{t("wide")}</button>{card.href && <Link href={card.href} onClick={close} className={cn(pill, "inline-flex items-center border-white/35")}>{card.link}</Link>}</div>
            </div>
          )}
          {panel === "layers" && (
            <div className="mb-3 rounded-[20px] border border-white/20 bg-[#120d20]/95 p-4">
              <p className="mb-3 text-[15px] text-white/75">{t("layers")}</p>
              <div className="grid grid-cols-2 gap-2">{(Object.keys(LAYERS) as (keyof Layers)[]).map((k) => <button key={k} type="button" aria-pressed={layers[k]} onClick={() => setLayers((l) => ({ ...l, [k]: !l[k] }))} className={cn("flex min-h-12 items-center gap-2.5 rounded-2xl border px-3.5 text-left text-[15px] leading-tight", layers[k] ? "border-[#E3C27E] bg-[#E3C27E]/15" : "border-white/20 text-white/70")}><span aria-hidden className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[12px]", layers[k] ? "border-[#E3C27E] bg-[#E3C27E] text-[#170f0a]" : "border-white/40")}>{layers[k] ? "✓" : ""}</span>{t(`layer.${k}`)}</button>)}<button type="button" onClick={() => setLayers(LAYERS)} className="min-h-12 rounded-2xl border border-white/20 px-3.5 text-[15px] text-white/80 underline-offset-4 hover:underline">{t("asBefore")}</button></div>
            </div>
          )}
          {panel === "time" && (
            <div className="mb-3 rounded-[20px] border border-white/20 bg-[#120d20]/95 p-4">
              <div className="flex items-center justify-between gap-3 text-[15px]"><span className="text-white/75">{t("time")}</span><span className="font-medium text-[#F1D08C]">{shift ? `${shift > 0 ? "+" : "−"}${Math.floor(Math.abs(shift) / H)} h ${String(Math.round((Math.abs(shift) % H) / 60000)).padStart(2, "0")}` : born ? t("birthHour") : t("now")}</span></div>
              <input type="range" min={-12} max={12} step={1 / 60} value={shift / H} aria-label={t("time")} onChange={(e) => { setRun(false); clock.current.shift = Number(e.target.value) * H; setShift(clock.current.shift); }} className="mt-2 h-9 w-full accent-[#E3C27E]" />
              <div className="mt-1 flex flex-wrap items-center gap-2"><button type="button" aria-pressed={run} onClick={() => { if (!run && clock.current.shift >= 12 * H) clock.current.shift = -12 * H; setRun(!run); }} className={cn(pill, "inline-flex items-center gap-2 border-[#E3C27E]", run ? "bg-[#E3C27E]/15" : "bg-[#E3C27E] text-[#170f0a]")}><PlayMark on={run} />{run ? t("pause") : t("play")}</button>{(["slow", "normal", "fast"] as const).map((k, i) => <button key={k} type="button" aria-pressed={speed === i} onClick={() => setSpeed(i)} className={cn(pill, "px-3.5", speed === i ? "border-[#E3C27E] bg-[#E3C27E]/15" : "border-white/25 text-white/75")}>{t(`speed.${k}`)}</button>)}</div>
            </div>
          )}
          <div className="flex gap-2 overflow-x-auto pb-2.5 [scrollbar-width:none]">
            {up.map((x) => <button key={x.body} type="button" onClick={() => see({ kind: "body", id: x.body })} aria-pressed={sel?.kind === "body" && sel.id === x.body} className={cn(pill, "bg-black/45", sel?.kind === "body" && sel.id === x.body ? "border-[#E3C27E]" : "border-white/30")}><span aria-hidden className="mr-1.5 text-[#F1D08C]">{GLYPH[x.body] + V}</span>{tb(x.body)} <span className="text-white/65">{Math.round(x.alt)}°</span></button>)}
            {low.map((x) => <button key={x.body} type="button" onClick={() => see({ kind: "body", id: x.body })} className={cn(pill, "border-white/15 text-white/55")}><span aria-hidden className="mr-1.5">{GLYPH[x.body] + V}</span>{tb(x.body)} ↓</button>)}
          </div>
          <div className="flex items-center gap-2">
            {voice && <button type="button" onClick={tell} aria-pressed={talk} className={cn(pill, "min-h-12", talk ? "border-[#E3C27E]" : "border-[#C9A46A] bg-[#C9A46A] text-[#120C10]")}>{talk ? t("quiet") : t("tell")}</button>}
            <button type="button" aria-pressed={panel === "time"} onClick={() => { setSel(null); setPanel((x) => (x === "time" ? "" : "time")); }} className={cn(pill, "min-h-12", panel === "time" || shift ? "border-[#E3C27E] text-[#F6E2B2]" : "border-white/30")}>{t("timeBtn")}</button>
            <select aria-label={t("town")} value={born ? "born" : city} onChange={(e) => { const v = e.target.value; setSel(null); clock.current.shift = 0; setShift(0); setRun(false); setBorn(v === "born"); if (v !== "born") setCity(Number(v)); }} className="min-h-12 min-w-0 flex-1 rounded-full border border-white/30 bg-[#14111D] px-3.5 text-[15px]">
              {nativity && <option value="born">★ {t("bornSky")}</option>}
              {ATLAS_CITIES.map(([n, c], i) => <option key={`${n}${c}`} value={i}>{cityName(n, locale)}, {c}</option>)}
            </select>
          </div>
          {(shift !== 0 || born) && <button type="button" onClick={reset} className="mt-2 min-h-10 text-[14px] text-[#F1D08C] underline underline-offset-4">{t("back")}</button>}
        </div>
      </div>
    </div>
  );
}
