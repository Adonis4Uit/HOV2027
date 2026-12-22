"use client";
// Idea 3D n. 1 (approved 21/12): «Venus's solar system» on the Home — the Sun, Mercury, Venus and the Earth where they
// really are today (mean orbits + the equation of the centre: within a degree or two). Since 22/12 a true 3D scene with the
// real maps: drag to turn it, play lets the days run, «Today» comes back. Tap a planet: its card (sign of today, retrograde
// or direct, link to its page). Still for «reduced motion» (no running time unless asked).
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import type * as T from "three";
import { PlayMark } from "@/components/ui/PlayMark";
import { mountStage, studioLight } from "@/lib/stage3d";
import { burningSun, fitDistance, goldMaterial, litPlanet, softDot, stars } from "@/lib/stage3d-kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Key = "mercury" | "venus" | "earth";
type Today = Partial<Record<Key | "sun", { sign: string; retro?: boolean }>>;
type Labels = {
  title: string; lead: string; play: string; pause: string; today: string; hint: string;
  names: Record<Key | "sun", string>; now: string; retro: string; direct: string; open: string; here: string; close: string;
};

// Mean elements (J2000): L0 mean longitude, n degrees a day, ϖ perihelion, e eccentricity, a in AU.
const EL: Record<Key, { L0: number; n: number; w: number; e: number; a: number; col: [string, string]; r: number }> = {
  mercury: { L0: 252.25, n: 4.092339, w: 77.46, e: 0.2056, a: 0.387, col: ["#E7E1D6", "#6F6960"], r: 8 },
  venus: { L0: 181.98, n: 1.602131, w: 131.53, e: 0.0068, a: 0.723, col: ["#FFF1C8", "#C79A4E"], r: 15 },
  earth: { L0: 100.46, n: 0.985609, w: 102.94, e: 0.0167, a: 1, col: ["#BFE3F2", "#2C6B8F"], r: 13 },
};
/** Real surface maps (Solar System Scope, CC BY 4.0) in Storage, as on the 3D planet pages. */
const MAPS = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/planets/";
const SURF: Record<Key | "sun", string> = { mercury: "mercury.jpg", venus: "venus_atmosphere.jpg", earth: "earth.jpg", sun: "sun.jpg"
};
const J2000 = Date.UTC(2000, 0, 1, 12);
/** Drawn sizes, not to scale. */
const SIZE: Record<Key, number> = { mercury: 0.17, venus: 0.34, earth: 0.32 };
const rad = (d: number) => (d * Math.PI) / 180;
/** Heliocentric ecliptic longitude (deg) and distance (AU) on a date. */
export function helio(k: Key, t: number) {
  const { L0, n, w, e, a } = EL[k];
  const d = (t - J2000) / 86_400_000;
  const M = rad(L0 + n * d - w);
  const nu = M + 2 * e * Math.sin(M) + 1.25 * e * e * Math.sin(2 * M);
  return { lon: (((nu * 180) / Math.PI + w) % 360 + 360) % 360, r: (a * (1 - e * e)) / (1 + e * Math.cos(nu)) };
}

export function VenusSystem({ today, labels, className }: { today: Today; labels: Labels; className?: string }) {
  const locale = useLocale();
  // «Reduced motion»: the surfaces do not turn.
  const [still, setStill] = useState(false);
  useEffect(() => setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  const [t, setT] = useState(() => Date.now());
  const [run, setRun] = useState(false);
  const [sel, setSel] = useState<Key | "sun" | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const tags = useRef<Partial<Record<Key | "sun", HTMLButtonElement | null>>>({});
  const [webgl, setWebgl] = useState(true);
  const now0 = useRef(Date.now());

  useEffect(() => {
    if (!run) return;
    let raf = 0, last = performance.now();
    const loop = (ms: number) => { const dt = ms - last; last = ms; setT((x) => x + dt * 86_400_000 * 0.012); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [run]);

  const live = useRef({ t, still }); live.current = { t, still };
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer }) => {
      const env = studioLight(THREE, renderer), gold = goldMaterial(THREE, env), root = new THREE.Group();
      scene.add(root, stars(THREE, 620, 40, 0.55), new THREE.AmbientLight(0xffffff, 0.8));
      const sun = burningSun(THREE, 0.74, 3.5); root.add(sun.group);
      // Orbits by the square root of the real distance, so that Mercury is not lost next to the Sun; planets are drawn larger.
      const far = (a: number) => 0.55 + Math.sqrt(a) * 3.5;
      const dot = softDot(THREE), list = (Object.keys(EL) as Key[]).map((k) => {
        const me = k === "venus", path = new THREE.Mesh(new THREE.TorusGeometry(far(EL[k].a), me ? 0.022 : 0.011, 8, 220), me ? gold : new THREE.MeshBasicMaterial({ color: 0x9fb4e6, transparent: true, opacity: 0.5 })); path.rotation.x = Math.PI / 2; root.add(path);
        const p = litPlanet(THREE, SIZE[k], MAPS + SURF[k], { air: k === "earth" ? 0x5fa0ff : k === "venus" ? 0xffd9a0 : undefined, base: k === "earth" ? 0x2a5180 : 0xb09a7a, night: k === "mercury" ? 0.55 : 0.26 }); root.add(p.group);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: me ? 0xffd9a0 : 0x7fb0ff, transparent: true, opacity: me ? 0.42 : k === "earth" ? 0.26 : 0, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(SIZE[k] * 5); halo.renderOrder = -1; p.group.add(halo);
        // Where it has just been: a fading tail along its road.
        const n = 46, tail = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)).setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, q) => { const f = Math.pow(1 - q / n, 1.6); return [f, f * 0.84, f * 0.55]; }).flat(), 3)), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); tail.frustumCulled = false; root.add(tail);
        return { k, p, tail, n, at: new THREE.Vector3() };
      });
      const put = (k: Key, t: number, v: T.Vector3) => { const h = helio(k, t), a = rad(h.lon), r = far(h.r); return v.set(Math.cos(a) * r, 0, -Math.sin(a) * r); };
      const v = new THREE.Vector3(), up = new THREE.Vector3();
      let ry = 0.5, rx = 0;
      return {
        drag: (dx, dy) => { ry += dx * 0.006; rx = Math.max(-0.35, Math.min(0.6, rx + dy * 0.004)); },
        frame: (dt, time) => {
          const tall = camera.aspect < 1.25, d = fitDistance(camera, 9.4, tall ? 7.4 : 5.4, 1.05), h = tall ? 0.62 : 0.4;
          camera.position.set(0, d * h, d * Math.sqrt(1 - h * h)); camera.lookAt(0, -0.1, 0);
          sun.tick(live.current.still ? 0 : time);
          root.rotation.set(rx, ry, 0); root.updateMatrixWorld(true);
          list.forEach((b) => {
            put(b.k, live.current.t, b.p.group.position);
            if (!live.current.still) b.p.mesh.rotation.y += dt * (b.k === "venus" ? 0.12 : 0.32);
            b.p.sun.setFromMatrixPosition(sun.group.matrixWorld);
            const pos = b.tail.geometry.attributes.position!; for (let q = 0; q < b.n; q++) { put(b.k, live.current.t - q * 86_400_000 * (EL.earth.n / EL[b.k].n) * 1.9, v); pos.setXYZ(q, v.x, 0, v.z); } pos.needsUpdate = true;
          });
          // The names are real buttons laid over the picture: easy to tap, and readable by a screen reader.
          const w = el.clientWidth, hh = el.clientHeight;
          for (const k of ["sun", "mercury", "venus", "earth"] as const) {
            const tag = tags.current[k]; if (!tag) continue;
            const o = k === "sun" ? sun.group : list.find((b) => b.k === k)!.p.group, r = k === "sun" ? 0.74 : SIZE[k];
            o.getWorldPosition(v); up.copy(v); up.y -= r * 1.3; v.project(camera); up.project(camera);
            tag.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * hh}px)`;
            tag.style.setProperty("--drop", `${Math.max(9, Math.abs(((v.y - up.y) / 2) * hh))}px`);
          }
        },
        dispose: () => env.dispose(),
      };
    }, { fov: 32, fail: () => setWebgl(false) });
  }, []);
  const isToday = Math.abs(t - now0.current) < 86_400_000 / 2;
  const day = new Date(t);

  const card = sel && (
    <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-[#C6A15B]/40 bg-[#0C0B0D]/90 p-4 text-sm backdrop-blur sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-72">
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-2xl leading-none">{labels.names[sel]}</p>
        <button type="button" onClick={() => setSel(null)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-white/70 hover:border-[#C6A15B]" aria-label={labels.close}>×</button>
      </div>
      {sel === "earth" ? <p className="mt-2 text-white/70">{labels.here}</p> : (
        <>
          {today[sel] && isToday && <p className="mt-2 text-white/80">{labels.now} <b className="font-medium text-[#E6CB91]">{today[sel]!.sign}</b></p>}
          {sel !== "sun" && today[sel] && isToday && (
            <span className={cn("mt-2 inline-block rounded-full px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase", today[sel]!.retro ? "bg-[#B4442F] text-white" : "bg-white/10 text-white/70")}>{today[sel]!.retro ? labels.retro : labels.direct}</span>
          )}
          <Link href={`/astrology/planets/${sel}`} className="mt-3 flex min-h-10 items-center justify-center rounded-full border border-[#C6A15B]/60 text-[10px] tracking-[0.22em] text-[#E6CB91] uppercase hover:bg-[#C6A15B] hover:text-[#0C0B0D]">{labels.open} →</Link>
        </>
      )}
    </div>
  );

  return (
    <section className={cn("relative overflow-hidden rounded-[28px] bg-[#07060A] text-[#F3ECE0]", className)} aria-label={labels.title}>
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 px-5 pt-6 sm:px-8 sm:pt-8">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.3em] text-[#C6A15B] uppercase">{labels.title}</p>
          <p className="mt-2 max-w-md font-display text-xl leading-snug text-white/85 sm:text-2xl">{labels.lead}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-full font-mono text-[13px] text-white/70 sm:w-auto">{day.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Warsaw" })}</span>
          <button type="button" onClick={() => setRun((r) => !r)} className="min-h-11 rounded-full border border-white/25 px-4 text-[13px] hover:border-[#C6A15B]"><span className="inline-flex items-center gap-2"><PlayMark on={run} className="h-3 w-3" />{run ? labels.pause : labels.play}</span></button>
          <button type="button" disabled={isToday && !run} onClick={() => { setRun(false); setT(now0.current); }} className="min-h-11 rounded-full border border-white/25 px-4 text-[13px] hover:border-[#C6A15B] disabled:opacity-40">{labels.today}</button>
        </div>
      </div>
      <div className="relative">
        {webgl && <div ref={host} className="aspect-square w-full sm:aspect-[2/1]" />}
        {(["sun", "mercury", "venus", "earth"] as const).map((k) => (
          <button key={k} type="button" ref={(n) => { tags.current[k] = n; }} onClick={() => setSel(sel === k ? null : k)} aria-pressed={sel === k} className={cn("group", webgl ? "pointer-events-none absolute top-0 left-0 h-0 w-0" : "m-2 min-h-11 rounded-full border border-white/25 px-4")}>
            {webgl && <span aria-hidden className={cn("pointer-events-auto absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-colors", sel === k ? "border-[#E6CB91]" : "border-transparent group-focus-visible:border-white")} />}
            <span className={cn(webgl && "absolute top-[calc(var(--drop,12px)+3px)] left-0 -translate-x-1/2 text-[13px] whitespace-nowrap [text-shadow:0_1px_6px_#000,0_0_2px_#000]", k === "venus" ? "text-[#F1D9A3]" : "text-white/85")}>{labels.names[k]}</span>
          </button>
        ))}
      </div>
      <p className="pointer-events-none px-5 pb-5 text-[13px] text-white/55 sm:px-8">{labels.hint}</p>
      {card}
    </section>
  );
}
