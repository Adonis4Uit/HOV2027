"use client";
// 3D idea 14 (approved 22/12): the real Moon with today's phase, and a slider to go through the month. The light comes from the
// true angle between the Sun and the Moon; the face with the seas always looks at us, as it does in the sky.
import { planetMap } from "@/lib/light-img";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DirectionalLight, Group } from "three";
import { mountStage, PLANET_MAPS } from "@/lib/stage3d";
import { PlayMark } from "@/components/ui/PlayMark";
import { cn } from "@/lib/cn";

const DAY = 86_400_000;
type Labels = { title: string; lead: string; slider: string; today: string; next: string; lit: string; play: string; stop: string; hint: string; credit: string; moonIn: string };

export function Moon3D({ labels: t, phases, signs, className }: { labels: Labels; phases: string[]; signs: Record<string, string>; className?: string }) {
  const locale = useLocale();
  const host = useRef<HTMLDivElement>(null);
  const light = useRef<{ l: DirectionalLight; g: Group } | null>(null);
  const [base, setBase] = useState<number | null>(null);
  const [shift, setShift] = useState(0);
  const [play, setPlay] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [astro, setAstro] = useState<typeof import("@hov/astro") | null>(null);
  useEffect(() => { setBase(Date.now()); void import("@hov/astro").then((m) => setAstro(m)); }, []);
  const when = base === null ? null : new Date(base + shift * DAY);
  const sky = useMemo(() => {
    if (!astro || base === null) return null;
    const at = (ms: number) => { const d = new Date(ms); const moon = astro.eclipticLongitude("Moon", d); return { moon, angle: (moon - astro.eclipticLongitude("Sun", d) + 360) % 360 }; };
    const s = at(base + shift * DAY);
    return { ...s, sign: astro.toZodiac(s.moon).sign as string, lit: Math.round(((1 - Math.cos((s.angle * Math.PI) / 180)) / 2) * 100) };
  }, [astro, base, shift]);
  /** The next moment of each main phase, in days from now. */
  const marks = useMemo(() => {
    if (!astro || base === null) return [];
    const ang = (d: number) => { const x = new Date(base + d * DAY); return (astro.eclipticLongitude("Moon", x) - astro.eclipticLongitude("Sun", x) + 360) % 360; };
    return [0, 90, 180, 270].map((goal, i) => {
      for (let d = 0; d < 30.5; d += 0.25) {
        const a = ((ang(d) - goal + 540) % 360) - 180, b = ((ang(d + 0.25) - goal + 540) % 360) - 180;
        if (a <= 0 && b > 0 && b - a < 90) return { i: i * 2, d: Math.round((d + (0.25 * -a) / (b - a)) * 10) / 10 };
      }
      return null;
    }).filter((x): x is { i: number; d: number } => !!x).sort((a, b) => a.d - b.d);
  }, [astro, base]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera }) => {
      camera.position.z = 4.3;
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0x8d8b90, roughness: 1 });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat);
      ball.rotation.y = -Math.PI / 2; // the middle of the map (the near side) towards us
      g.add(ball); scene.add(g);
      new THREE.TextureLoader().setCrossOrigin("anonymous").load(planetMap(PLANET_MAPS + "moon.jpg", true), (tx) => {
        tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
        mat.map = tx; mat.bumpMap = tx; mat.bumpScale = 1.4; mat.color.set(0xffffff); mat.needsUpdate = true;
      });
      const l = new THREE.DirectionalLight(0xfff6e6, 3.1);
      scene.add(l, new THREE.AmbientLight(0x8fa3c8, 0.09)); // the ashen light of the dark side
      light.current = { l, g };
      let ry = 0, rx = 0, hold = false;
      return {
        drag: (dx, dy) => { hold = true; ry += dx * 0.008; rx = Math.max(-0.9, Math.min(0.9, rx + dy * 0.006)); },
        release: () => { hold = false; },
        // Let go and it comes back to the face we always see.
        frame: (dt) => { if (!hold) { ry -= ry * Math.min(1, dt * 1.6); rx -= rx * Math.min(1, dt * 1.6); } g.rotation.set(rx, ry, 0.05); },
        dispose: () => { light.current = null; },
      };
    }, { fail: () => setWebgl(false) });
  }, []);
  useEffect(() => {
    if (!sky) return;
    let n = 0;
    const id = window.setInterval(() => { // the scene may start a little later than the numbers
      const x = light.current;
      if (x) { const a = (sky.angle * Math.PI) / 180; x.l.position.set(Math.sin(a) * 6, 0.35, -Math.cos(a) * 6); }
      if (x || ++n > 40) window.clearInterval(id);
    }, 60);
    const x = light.current;
    if (x) { const a = (sky.angle * Math.PI) / 180; x.l.position.set(Math.sin(a) * 6, 0.35, -Math.cos(a) * 6); }
    return () => window.clearInterval(id);
  }, [sky]);
  useEffect(() => {
    if (!play) return;
    const id = window.setInterval(() => setShift((s) => (s >= 29.5 ? 0 : Math.round((s + 0.1) * 100) / 100)), 40);
    return () => window.clearInterval(id);
  }, [play]);

  const fmt = (d: Date) => d.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
  const pill = "min-h-10 rounded-full border px-4 text-xs transition-colors";
  return (
    <section id="moon3d" aria-label={t.title} className={cn("relative overflow-hidden rounded-[28px] bg-[#06070C] text-[#EDE6DA]", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(1px_1px_at_14%_24%,#fff,transparent),radial-gradient(1px_1px_at_82%_16%,#E3C98F,transparent),radial-gradient(1.3px_1.3px_at_64%_78%,#fff,transparent),radial-gradient(1px_1px_at_30%_88%,#9FC0FF,transparent)]" />
      <div className="relative grid items-center gap-6 p-6 md:p-10 lg:grid-cols-2">
        <div className="mx-auto w-full max-w-[460px]">
          {webgl ? <div ref={host} role="img" aria-label={sky ? `${phases[Math.round(sky.angle / 45) % 8]} · ${sky.lit}%` : t.title} className="aspect-square w-full" /> : <div className="mx-auto aspect-square w-3/4 rounded-full bg-[radial-gradient(circle_at_40%_35%,#D9D6DC,#6E6B73)]" />}
          <p className="text-center text-[10px] text-white/45">{t.hint} · <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer" className="hover:underline">{t.credit}</a></p>
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] leading-[1]">{t.title}</h3>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-white/70">{t.lead}</p>
          <div className="mt-6 min-h-[6.5rem]">
            {sky && when && (
              <>
                <p className="text-sm text-[#E3C98F] first-letter:uppercase">{fmt(when)}</p>
                <p className="mt-1 font-display text-3xl">{phases[Math.round(sky.angle / 45) % 8]}</p>
                <p className="mt-1 text-sm text-white/70">{t.lit.replace("{n}", String(sky.lit))} · {t.moonIn} {signs[sky.sign] ?? sky.sign}</p>
              </>
            )}
          </div>
          <input type="range" min={-15} max={30} step={0.1} value={shift} aria-label={t.slider} onChange={(e) => { setPlay(false); setShift(Number(e.target.value)); }} className="mt-3 h-9 w-full accent-[#C6A15B]" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setPlay(false); setShift(0); }} className={cn(pill, shift === 0 ? "border-[#C6A15B] text-[#E3C98F]" : "border-white/20 hover:border-[#C6A15B]")}>{t.today}</button>
            <button type="button" onClick={() => setPlay((p) => !p)} className={cn(pill, "border-white/20 hover:border-[#C6A15B]")}><span className="inline-flex items-center gap-2"><PlayMark on={play} className="h-3.5 w-3.5" />{play ? t.stop : t.play}</span></button>
          </div>
          {base !== null && marks.length > 0 && (
            <div className="mt-5 border-t border-white/12 pt-4">
              <p className="text-xs text-white/55">{t.next}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {marks.map((m) => <button key={m.i} type="button" onClick={() => { setPlay(false); setShift(m.d); }} className={cn(pill, Math.abs(shift - m.d) < 0.06 ? "border-[#C6A15B] text-[#E3C98F]" : "border-white/20 hover:border-[#C6A15B]")}>{phases[m.i]} · {new Date(base + m.d * DAY).toLocaleDateString(locale, { day: "numeric", month: "short" })}</button>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
