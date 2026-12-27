"use client";
import { NumInput } from "@/components/ui/NumInput";
import Image, { type StaticImageData } from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ELEMENT_OF, type Element, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { PlayBar, usePlayer } from "@/components/ui/Player";
import { cn } from "@/lib/cn";
import { FABRIC_NOTE, noteForFabric, SCENT, SOUND } from "@/lib/lab";
import { SEASON_PALETTE, SEASONS, type Season } from "@/lib/season";
import { PALETTES } from "@/lib/style";
import { useLabChart } from "./useLabChart";
import { useAuth } from "@/components/auth/AuthProvider";
import { readScan } from "@/lib/scan-store";

const ELEMENTS: Element[] = ["fire", "earth", "air", "water"];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dist = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!, p[2]! - q[2]!); };

/** Olfactory astrology: the perfume pyramid of a Venus sign, and the note each vintage fabric wears like. */
export function ScentBar({ signs }: { signs: Record<string, string> }) {
  const t = useTranslations("Lab");
  const { pts, ready } = useLabChart();
  const notes = SCENT[pts.venus];
  return (
    <section id="scent" data-sign-wait={ready ? undefined : ""} className="grid gap-10 lg:grid-cols-2">
      <div>
        <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("scent.kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[0.98]">{t("scent.title", { sign: signs[pts.venus]! })}</h2>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{t("scent.lead")}</p>
        <ol className="mt-8 space-y-3">
          {(["top", "heart", "base"] as const).map((k, i) => (
            <li key={k} className="flex items-center gap-4 rounded-full border border-hairline py-2 pr-6 pl-2" style={{ marginLeft: `${i * 6}%`, animation: `hov-card .6s ${i * 120}ms both` }}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[11px] tracking-[0.08em] text-[#17151A] uppercase" style={{ background: PALETTES[pts.venus][i] }}>{i + 1}</span>
              <span>
                <span className="block text-[11px] tracking-[0.18em] text-muted uppercase">{t(`scent.${k}`)}</span>
                <span className="block font-display text-2xl leading-tight">{t(`notes.${notes[i]}`)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="rounded-[28px] border border-hairline p-6 md:p-8">
        <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("scent.fabricKicker")}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("scent.fabricLead")}</p>
        <ul className="mt-5 divide-y divide-hairline">
          {FABRIC_NOTE.map((f) => (
            <li key={f.fabric} className={cn("flex items-center justify-between gap-4 py-3 text-sm", notes.includes(f.note) && "text-gold")}>
              <span>{t(`fabrics.${f.fabric}`)}</span>
              <span className="flex items-center gap-2"><span className="h-px w-8 bg-current opacity-40" />{t(`notes.${f.note}`)}{notes.includes(f.note) && <Icon name="star" className="h-3.5 w-3.5" />}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** One line for a product page: "this fabric wears like …". */
export function FabricScent({ fabric }: { fabric: string | null | undefined }) {
  const t = useTranslations("Lab");
  const hit = noteForFabric(fabric);
  if (!hit) return null;
  return <p className="flex items-center gap-2 text-sm text-muted"><Icon name="star" className="h-4 w-4 text-gold" />{t("scent.onPiece", { note: t(`notes.${hit.note}`) })}</p>;
}

/** Astro-armocromia: the colour season of the face (from the self scan, or chosen) met with the element of Venus. */
export function AstroPalette({ signs, shop }: { signs: Record<string, string>; shop: boolean }) {
  const t = useTranslations("Lab");
  const { pts, ready } = useLabChart();
  const { user } = useAuth();
  const [season, setSeason] = useState<Season>("autumn");
  const [scanned, setScanned] = useState(false);
  useEffect(() => {
    try {
      const r = user ? readScan<{ season?: Season }>("hov.app.self", user.id) : null;
      if (r?.season && SEASONS.includes(r.season)) { setSeason(r.season); setScanned(true); }
    } catch { /* storage blocked */ }
  }, [user]);
  const pal = SEASON_PALETTE[season];
  const venus = PALETTES[pts.venus];
  const both = useMemo(() => [...pal.colors].sort((a, b) => Math.min(...venus.map((v) => dist(a, v))) - Math.min(...venus.map((v) => dist(b, v)))), [pal, venus]);
  const clash = venus.filter((v) => pal.avoid.some((a) => dist(a, v) < 90));
  const el = ELEMENT_OF[pts.venus];
  return (
    <section id="palette" data-sign-wait={ready ? undefined : ""} className="rounded-[28px] bg-[#170b16] p-7 text-[#F3ECE0] md:p-12">
      <p className="text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{t("palette.kicker")}</p>
      <h2 className="mt-3 max-w-2xl font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[0.98]">{t("palette.title", { season: t(`palette.season.${season}`), sign: signs[pts.venus]! })}</h2>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {SEASONS.map((s) => (
          <button key={s} type="button" aria-pressed={season === s} onClick={() => { setSeason(s); setScanned(false); }} className={cn("h-10 rounded-full border px-4 text-[11px] tracking-[0.16em] uppercase transition", season === s ? "border-[#C6A15B] bg-[#C6A15B] text-[#17151A]" : "border-white/20")}>{t(`palette.season.${s}`)}</button>
        ))}
        <Link href="/hovapp/self" className="ml-1 inline-flex h-10 items-center gap-2 border-b border-current text-[11px] tracking-[0.16em] text-[#C6A15B] uppercase">{scanned ? t("palette.scanned") : t("palette.scan")} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <p className="text-[11px] tracking-[0.18em] text-white/55 uppercase">{t("palette.both")}</p>
          <div className="mt-3 grid grid-cols-6 gap-2">
            {both.slice(0, 6).map((c, i) => <span key={c} className="aspect-square rounded-2xl ring-1 ring-white/10" style={{ background: c, animation: `hov-card .5s ${i * 60}ms both` }} title={c} />)}
          </div>
          <p className="mt-6 text-[11px] tracking-[0.18em] text-white/55 uppercase">{t("palette.face")}</p>
          <div className="mt-3 flex flex-wrap gap-2">{both.slice(6).map((c) => <span key={c} className="h-9 w-9 rounded-full ring-1 ring-white/10" style={{ background: c }} title={c} />)}</div>
        </div>
        <div className="space-y-5 text-sm leading-relaxed">
          <div>
            <p className="text-[11px] tracking-[0.18em] text-white/55 uppercase">{t("palette.venus")}</p>
            <div className="mt-2 flex gap-2">{venus.map((c) => <span key={c} className={cn("h-10 w-10 rounded-full ring-1 ring-white/10", clash.includes(c) && "opacity-50")} style={{ background: c }} />)}</div>
            <p className="mt-2 text-white/70">{clash.length ? t("palette.clash") : t("palette.agree")}</p>
          </div>
          <p className="text-white/70">{t(`palette.metal.${pal.metal}`)}</p>
          {shop && <Link href={`/shop?el=${el}`} className="inline-flex h-11 items-center gap-2 bg-[#C6A15B] px-5 text-[11px] tracking-[0.2em] text-[#17151A] uppercase">{t("palette.shop")} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>}
        </div>
      </div>
    </section>
  );
}

/** A small generated atmosphere for the element of Venus: nothing is downloaded, the browser plays it. */
export function ElementSound({ signs }: { signs: Record<string, string> }) {
  const t = useTranslations("Lab");
  const { pts, ready } = useLabChart();
  const [el, setEl] = useState<Element>(ELEMENT_OF[pts.venus]);
  const [on, setOn] = useState(false);
  const [vol, setVol] = useState(0.5);
  const audio = useRef<{ ctx: AudioContext; out: GainNode; stop: () => void } | null>(null);
  useLayoutEffect(() => setEl(ELEMENT_OF[pts.venus]), [pts.venus]);
  const stop = () => {
    const a = audio.current;
    if (!a) return;
    a.out.gain.linearRampToValueAtTime(0, a.ctx.currentTime + 0.6);
    setTimeout(() => { a.stop(); void a.ctx.close(); }, 700);
    audio.current = null;
  };
  const start = (e: Element) => {
    stop();
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const cfg = SOUND[e];
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(vol * 0.5, ctx.currentTime + 1.5);
    out.connect(ctx.destination);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = e === "air" ? 2400 : e === "fire" ? 1100 : 700;
    lp.connect(out);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = cfg.breathe;
    lfoGain.gain.value = lp.frequency.value * 0.45;
    lfo.connect(lfoGain).connect(lp.frequency);
    lfo.start();
    const nodes: AudioScheduledSourceNode[] = [lfo];
    cfg.chord.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = cfg.wave;
      o.frequency.value = f;
      o.detune.value = (i % 2 ? 1 : -1) * 6;
      g.gain.value = (cfg.wave === "sawtooth" ? 0.05 : 0.12) / (1 + i * 0.35);
      o.connect(g).connect(lp);
      o.start();
      nodes.push(o);
    });
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = cfg.noise === "high" ? "highpass" : cfg.noise === "band" ? "bandpass" : "lowpass";
    nf.frequency.value = cfg.noise === "high" ? 3200 : cfg.noise === "band" ? 900 : 380;
    const ng = ctx.createGain();
    ng.gain.value = e === "water" ? 0.22 : e === "fire" ? 0.07 : 0.05;
    const nl = ctx.createOscillator();
    const nlg = ctx.createGain();
    nl.frequency.value = cfg.breathe * 0.7;
    nlg.gain.value = ng.gain.value * 0.8;
    nl.connect(nlg).connect(ng.gain);
    nl.start();
    noise.connect(nf).connect(ng).connect(out);
    noise.start();
    nodes.push(noise, nl);
    audio.current = { ctx, out, stop: () => nodes.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } }) };
  };
  useEffect(() => () => stop(), []);
  useEffect(() => {
    const a = audio.current;
    if (a) a.out.gain.linearRampToValueAtTime(vol * 0.5, a.ctx.currentTime + 0.2);
  }, [vol]);
  const toggle = () => {
    if (on) { stop(); setOn(false); } else { start(el); setOn(true); }
  };
  const pick = (e: Element) => {
    setEl(e);
    if (on) start(e);
  };
  return (
    <section id="sound" data-sign-wait={ready ? undefined : ""} className="relative overflow-hidden rounded-[28px] border border-hairline p-7 md:p-12">
      <div aria-hidden className="absolute inset-0 opacity-20 transition-colors duration-1000" style={{ background: `radial-gradient(80% 120% at 85% 20%, ${SOUND[el].colour}, transparent 65%)` }} />
      <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
        <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? t("sound.stop") : t("sound.play")} className="relative mx-auto flex h-32 w-32 items-center justify-center rounded-full border border-gold text-gold transition hover:scale-105">
          {on && <span aria-hidden className="absolute inset-0 animate-ping rounded-full border border-gold/60 [animation-duration:2.4s]" />}
          {on ? <span className="flex h-8 items-end gap-1.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="w-1.5 origin-bottom animate-[hov-eq_1s_ease-in-out_infinite] rounded-full bg-gold" style={{ height: "100%", animationDelay: `${i * 120}ms` }} />)}</span> : <svg viewBox="0 0 24 24" className="ml-1 h-10 w-10" fill="currentColor"><path d="M7 4.5v15l13-7.5Z" /></svg>}
        </button>
        <div>
          <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("sound.kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.2rem)] leading-[0.98]">{t(`sound.el.${el}.title`)}</h2>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{t(`sound.el.${el}.text`)} {t("sound.yours", { sign: signs[pts.venus]!, el: t(`sound.el.${ELEMENT_OF[pts.venus]}.name`) })}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {ELEMENTS.map((e) => (
              <button key={e} type="button" aria-pressed={el === e} onClick={() => pick(e)} className={cn("flex h-10 items-center gap-2 rounded-full border px-4 text-[11px] tracking-[0.16em] uppercase transition", el === e ? "border-gold bg-gold text-[#17151A]" : "border-hairline")}><Icon name={e} className="h-3.5 w-3.5" /> {t(`sound.el.${e}.name`)}</button>
            ))}
            <label className="ml-2 flex items-center gap-2 text-[11px] tracking-[0.13em] text-muted uppercase">{t("sound.volume")}<NumInput type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(Number(e.target.value))} className="w-28 accent-[#C6A15B]" /></label>
          </div>
        </div>
      </div>
    </section>
  );
}

const SHEEN: Record<string, number> = { silk: 0.6, velvet: 0.18, lace: 0.3, leather: 0.5, lame: 0.8, wool: 0.08, cashmere: 0.12, linen: 0.1 };
export type LightPiece = { slug: string; title: string; fabric: string; image: StaticImageData | string };

/** Day and evening light on a piece: how silk, velvet and lace answer the light, with a highlight that follows the finger. */
export function LightSim({ pieces }: { pieces: LightPiece[] }) {
  const t = useTranslations("Lab");
  const [i, setI] = useState(0);
  const [light, setLight] = useState(20);
  const p2 = usePlayer({ at: light, set: setLight, min: 0, max: 100, secs: 12, step: 1 });
  const [spot, setSpot] = useState({ x: 40, y: 30 });
  const p = pieces[i];
  if (!p) return null;
  const e = light / 100;
  const kind = noteForFabric(p.fabric)?.fabric ?? "wool";
  const sheen = SHEEN[kind] ?? 0.15;
  const filter = `brightness(${(1.06 - e * (kind === "velvet" ? 0.36 : 0.26)).toFixed(2)}) saturate(${(1 + e * 0.22).toFixed(2)}) sepia(${(e * 0.28).toFixed(2)}) contrast(${(1 + e * 0.1).toFixed(2)})`;
  const move = (ev: React.PointerEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    setSpot({ x: ((ev.clientX - r.left) / r.width) * 100, y: ((ev.clientY - r.top) / r.height) * 100 });
  };
  return (
    <section id="light" className="grid items-center gap-10 lg:grid-cols-[minmax(0,460px)_1fr]">
      <div onPointerMove={move} className="relative mx-auto aspect-[4/5] w-full max-w-[460px] touch-pan-y overflow-hidden rounded-[28px] bg-[#0C0B0D]">
        <Image key={p.slug} src={p.image} alt={p.title} fill sizes="460px" className="object-cover transition-[filter] duration-500" style={{ filter }} />
        <span aria-hidden className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-opacity duration-500" style={{ background: `radial-gradient(60% 50% at ${spot.x}% ${spot.y}%, rgba(255,${Math.round(245 - e * 60)},${Math.round(230 - e * 140)},${(sheen * (0.7 + e * 0.6)).toFixed(2)}), transparent 70%)` }} />
        <span aria-hidden className="pointer-events-none absolute inset-0 transition-opacity duration-700" style={{ opacity: e * 0.55, background: "radial-gradient(90% 70% at 50% 110%, rgba(255,150,60,.5), transparent 60%), linear-gradient(180deg, rgba(20,8,30,.55), transparent 55%)" }} />
        <span className="absolute top-4 left-4 rounded-full bg-black/45 px-3 py-1 text-[11px] tracking-[0.16em] text-white uppercase backdrop-blur">{e < 0.35 ? t("light.day") : e < 0.7 ? t("light.dusk") : t("light.evening")}</span>
      </div>
      <div>
        <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("light.kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[0.98]">{t("light.title")}</h2>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{t(`light.fabric.${kind in SHEEN && ["silk", "velvet", "lace", "leather", "lame"].includes(kind) ? kind : "other"}`)}</p>
        <label className="mt-7 block">
          <span className="flex justify-between text-[11px] tracking-[0.18em] text-muted uppercase"><span>☀ {t("light.day")}</span><span>{t("light.evening")} ☾</span></span>
          <input type="range" min={0} max={100} value={light} onChange={(ev) => { p2.stop(); setLight(Number(ev.target.value)); }} className="mt-2 w-full accent-[#C6A15B]" aria-label={t("light.title")} />
        </label>
        <PlayBar p={p2} dark={false} className="mt-3" />
        <div className="mt-6 flex gap-3 overflow-x-auto pb-2" data-lenis-prevent>
          {pieces.map((x, n) => (
            <button key={x.slug} type="button" aria-pressed={n === i} onClick={() => setI(n)} className={cn("relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition", n === i ? "border-gold" : "border-transparent opacity-70")} title={x.title}>
              <Image src={x.image} alt={x.title} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm">{p.title} <span className="text-muted">· {p.fabric}</span></p>
        <Link href={`/shop/${p.slug}`} className="mt-3 inline-flex h-10 items-center gap-2 border-b border-current text-[11px] tracking-[0.18em] uppercase hover:text-gold">{t("light.open")} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>
      </div>
    </section>
  );
}

/** Small mark used by the Lab index. */
export function SignMark({ sign, className }: { sign: Sign; className?: string }) {
  return <Icon name={ZODIAC_ICONS[sign]} className={className} />;
}
