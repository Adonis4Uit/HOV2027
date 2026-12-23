"use client";
// 3D idea 67 (23/12): a crystal chandelier with one drop per planet. The ring is the zodiac: every drop hangs at the degree of your chart (or of today's sky)
// and throws its colour on the floor.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { toZodiac, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { cn } from "@/lib/cn";
import { mountStage, studioLight } from "@/lib/stage3d";
import { goldMaterial, softDot } from "@/lib/stage3d-kit";

const BODY = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const, GL = ["☉", "☽", "☿", "♀", "♂", "♃", "♄"], TINT = ["#FFC23D", "#DCE8FF", "#5FE0BE", "#FF6E9C", "#FF4A33", "#A86BFF", "#D0A85C"], LEN = [0.62, 0.5, 0.4, 0.72, 0.46, 0.66, 0.56];

export function PlanetChandelier() {
  const t = useTranslations("PlanetChandelier"), tb = useTranslations("Astrology.bodies"), ts = useTranslations("Signs"), tp = useTranslations("Planets");
  const { chart } = useMyChart();
  const [mine, setMine] = useState(true), [lon, setLon] = useState<number[] | null>(null), [pick, setPick] = useState(3), [off, setOff] = useState(false), own = !!chart && mine;
  useEffect(() => { let stop = false; void import("@hov/astro").then((A) => { if (stop) return; const now = new Date(), c = own ? (chart as unknown as Record<string, { longitude: number } | undefined>) : null; setLon(BODY.map((b) => c?.[b.toLowerCase()]?.longitude ?? A.eclipticLongitude(b, now))); }); return () => { stop = true; }; }, [chart, own]);
  const box = useRef<HTMLDivElement>(null), live = useRef({ lon: [0, 50, 100, 150, 200, 250, 300], pick }); if (lon) live.current.lon = lon; live.current.pick = pick;
  const ready = !!lon;
  useEffect(() => {
    const el = box.current; if (!el || !ready) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer), gold = goldMaterial(THREE, env, 0.2), all = new THREE.Group(), dot = softDot(THREE); scene.environment = env; scene.add(all); camera.position.set(0, 0.1, 5.4); camera.lookAt(0, -0.12, 0);
      const l = new THREE.PointLight("#ffdca6", 14, 9); l.position.set(0, 0.7, 0.4); scene.add(l, new THREE.HemisphereLight("#cfd6ff", "#2b1420", 0.6));
      const lathe = (p: number[][], m: T.Material, n = 48) => new THREE.Mesh(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a!, b!)), n), m);
      all.add(lathe([[0, 2.4], [0.018, 2.4], [0.018, 1.36], [0.07, 1.3], [0.11, 1.2], [0.05, 1.1], [0.05, 1], [0.16, 0.9], [0.2, 0.78], [0.12, 0.64], [0.05, 0.55], [0.05, 0.36], [0.13, 0.26], [0.16, 0.14], [0.09, 0.02], [0.03, -0.06], [0, -0.1]], gold));
      const R = 1.32, ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.034, 18, 160), gold); ring.rotation.x = Math.PI / 2; ring.position.y = 0.36; const ring2 = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 10, 160), gold); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.27; const up = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 14, 90), gold); up.rotation.x = Math.PI / 2; up.position.y = 0.92; all.add(ring, ring2, up);
      const glass = (c: string, o: number) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.03, envMap: env, envMapIntensity: 2.6, transparent: true, opacity: o, flatShading: true, clearcoat: 1, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.18 }), white = glass("#f3f6ff", 0.62), bead = new THREE.OctahedronGeometry(0.036, 0);
      // Chains of clear crystals: from the small ring to the big one, and little drops all around.
      const pts: [number, number, number, number][] = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.2832; for (let j = 1; j < 15; j++) { const u = j / 15, r = 0.56 + (R - 0.56) * u; pts.push([Math.cos(a) * r, 0.92 - 0.56 * u - Math.sin(u * Math.PI) * 0.2, Math.sin(a) * r, 0.75]); } } for (let k = 0; k < 72; k++) { const a = (k / 72) * 6.2832; pts.push([Math.cos(a) * R, 0.2, Math.sin(a) * R, 1.15]); if (k % 2) pts.push([Math.cos(a) * R, 0.12, Math.sin(a) * R, 0.8]); }
      const inst = new THREE.InstancedMesh(bead, white, pts.length), o = new THREE.Object3D(); pts.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.set(p[3], p[3] * 1.35, p[3]); o.rotation.y = i * 1.3; o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); all.add(inst);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832, x = Math.cos(a) * R, z = Math.sin(a) * R, c = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.17, 20), new THREE.MeshStandardMaterial({ color: "#fff3dc", emissive: "#ffcf8a", emissiveIntensity: 0.35, roughness: 0.6 })); c.position.set(x, 0.49, z); const cup = lathe([[0, 0], [0.03, 0], [0.065, 0.045], [0.055, 0.045], [0.02, 0.012]], gold, 24); cup.position.set(x, 0.38, z); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: "#ffc878", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.scale.set(0.2, 0.3, 1); f.position.set(x, 0.63, z); f.userData.k = k; all.add(c, cup, f); }
      const drops = BODY.map((_, i) => { const g = new THREE.Group(), b = new THREE.LatheGeometry([[0, 0.34], [0.03, 0.29], [0.075, 0.18], [0.135, 0.02], [0.15, -0.07], [0.115, -0.17], [0.05, -0.25], [0, -0.285]].map(([x, y]) => new THREE.Vector2(x, y)), 9).toNonIndexed(); b.computeVertexNormals(); const m = new THREE.Mesh(b, glass(TINT[i]!, 0.86)); const L = LEN[i]!; m.position.y = -L; m.scale.setScalar(i === 3 ? 1.18 : 1); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, L - 0.32), gold); w.position.y = -(L - 0.32) / 2; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: TINT[i], transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.y = -L; s.scale.setScalar(0.8); g.add(m, w, s); g.userData = { i, m, s, a: null }; all.add(g); return g; });
      const pools = BODY.map((_, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: dot, color: TINT[i], transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); p.rotation.x = -Math.PI / 2; p.position.y = -1.42; scene.add(p); return p; });
      const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let spin = 0.12, moved = 0, was = 0, far = 5.4;
      return {
        frame: (dt, now) => { if (camera.aspect !== was) { was = camera.aspect; far = Math.max(5.1, 4.7 / Math.max(0.6, was)); camera.position.z = far; }
          if (!reduce) all.rotation.y += spin * dt; spin += ((reduce ? 0 : 0.12) - spin) * Math.min(1, dt * 0.9);
          for (const c of all.children) if (c.userData.k !== undefined && c.type === "Sprite") { const f = reduce ? 1 : 0.92 + Math.sin(now * 9 + (c.userData.k as number) * 2.1) * 0.05 + Math.sin(now * 17 + (c.userData.k as number)) * 0.04; c.scale.set(0.2 * f, 0.3 * f, 1); }
          drops.forEach((g, i) => { const to = (-live.current.lon[i]! * Math.PI) / 180, u = g.userData; if (u.a === null) u.a = to; let d = to - u.a; d = Math.atan2(Math.sin(d), Math.cos(d)); u.a += d * Math.min(1, dt * 2.5); g.position.set(Math.cos(u.a) * R, 0.34, Math.sin(u.a) * R); const on = live.current.pick === i; (u.m as T.Mesh).rotation.y += dt * (on ? 0.9 : 0.25); const sm = (u.s as T.Sprite).material; sm.opacity += ((on ? 0.95 : 0.32) - sm.opacity) * Math.min(1, dt * 6); g.rotation.z = reduce ? 0 : Math.sin(now * 0.9 + i) * 0.03;
            const w = all.rotation.y, x = Math.cos(u.a - w) * R * 1.12, z = Math.sin(u.a - w) * R * 1.12, p = pools[i]!, s = 1 + 0.08 * Math.sin(now * 1.7 + i * 2); p.position.set(x, -1.42, z); p.scale.set(s * (on ? 1.35 : 1), s * (on ? 1.35 : 1), 1); (p.material as T.MeshBasicMaterial).opacity = on ? 0.75 : 0.36; }); },
        drag: (dx) => { all.rotation.y += dx * 0.007; spin = dx * 0.25; moved += Math.abs(dx); },
        point: (x, y, down) => { if (down) v.set(x, y); },
        release: () => { if (moved < 7) { ray.setFromCamera(v, camera); const hit = ray.intersectObjects(drops, true).find((h) => h.object.type === "Mesh"); let u: T.Object3D | null = hit?.object ?? null; while (u && u.userData.i === undefined) u = u.parent; if (u) setPick(u.userData.i as number); } moved = 0; },
      };
    }, { fov: 36, z: 5.4, fail: () => setOff(true) });
  }, [ready]);
  const z = lon ? toZodiac(lon[pick]!) : null, b = BODY[pick]!;
  return (
    <div className="grid items-center overflow-hidden rounded-[22px] bg-[radial-gradient(70%_60%_at_40%_30%,#3a2233,#0B070C)] text-[#F6EBDD] md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      {!off && <div ref={box} role="img" aria-label={t("title")} className="h-[420px] md:h-[620px]" />}
      <div className="p-6 md:p-10">
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t(own ? "mine" : "today")}</p>
        {chart && <div role="group" className="mt-4 flex gap-2">{[true, false].map((k) => <button key={String(k)} type="button" aria-pressed={mine === k} onClick={() => setMine(k)} className={cn("min-h-11 rounded-full border px-5 text-[14px]", mine === k ? "border-[#E8C27A] text-[#E8C27A]" : "border-white/25")}>{t(k ? "bMine" : "bToday")}</button>)}</div>}
        <div role="group" aria-label={t("pick")} className="mt-5 grid max-w-md grid-cols-7 gap-1.5">{BODY.map((x, i) => <button key={x} type="button" aria-pressed={pick === i} aria-label={tb(x)} onClick={() => setPick(i)} className={cn("grid aspect-square min-h-11 place-items-center rounded-full border text-[18px]", pick === i ? "bg-white/15" : "border-white/20")} style={{ color: TINT[i], borderColor: pick === i ? TINT[i] : undefined }}>{GL[i]}{"\uFE0E"}</button>)}</div>
        {z && <div key={`${pick}${own}`} aria-live="polite" className="mt-6 min-h-32 animate-[hov-fade-in_.4s_both]"><p className="font-display text-2xl leading-tight">{tb(b)} · {ts(z.sign as Sign)}</p><p className="mt-1 text-[14px]" style={{ color: TINT[pick] }}>{t("at", { n: Math.floor(lon![pick]! % 30) })}</p><p className="mt-2 max-w-md text-[16px] leading-relaxed text-white/85">{tp(`${b}.tag` as "Sun.tag")}</p></div>}
      </div>
    </div>
  );
}
