"use client";
// 3D idea 70 (23/12): the ways of the fabrics. A globe with the places where the great fabrics come from and the road of each one to Warsaw.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { cn } from "@/lib/cn";
import { mountStage, PLANET_MAPS } from "@/lib/stage3d";
import { litPlanet, softDot } from "@/lib/stage3d-kit";

const WAY = [["silk", 31.3, 120.6, "#F4D9A6"], ["cashmere", 47.9, 106.9, "#EAD9C5"], ["wool", -36.8, 148, "#F1EFE6"], ["cotton", 30.8, 31, "#FFFFFF"], ["linen", 49.2, 0.4, "#D8C79B"], ["lace", 49.6, 18.9, "#FBE7EE"], ["velvet", 45.4, 12.3, "#C2375A"], ["leather", 43.7, 10.7, "#B77640"], ["tweed", 57.9, -6.8, "#8FA27A"]] as const;
type K = (typeof WAY)[number][0];
const HOME = [52.23, 21.01] as const;

export function FabricGlobe() {
  const t = useTranslations("FabricGlobe"), [pick, setPick] = useState<K>("silk"), [off, setOff] = useState(false), box = useRef<HTMLDivElement>(null), live = useRef<K>(pick); live.current = pick;
  useEffect(() => {
    const el = box.current; if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, reduce }) => {
      const P = (lat: number, lon: number, r = 1) => { const f = ((90 - lat) * Math.PI) / 180, a = ((lon + 180) * Math.PI) / 180; return new THREE.Vector3(-r * Math.sin(f) * Math.cos(a), r * Math.cos(f), r * Math.sin(f) * Math.sin(a)); };
      const g = new THREE.Group(), dot = softDot(THREE), earth = litPlanet(THREE, 1, `${PLANET_MAPS}earth.jpg`, { air: 0x6fb0ff, night: 0.42 }); g.add(earth.group); scene.add(g); earth.sun.set(3, 2, 5);
      const home = P(HOME[0], HOME[1], 1.004), mark = (p: T.Vector3, c: string, s: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 14), new THREE.MeshBasicMaterial({ color: c })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.setScalar(s * 9); m.position.copy(p); m.add(h); g.add(m); return m; }; mark(home, "#FFD27A", 0.02);
      const ways = WAY.map(([k, la, lo, c]) => { const a = P(la, lo, 1.004), an = a.angleTo(home), pts = Array.from({ length: 41 }, (_, i) => { const u = i / 40; return a.clone().multiplyScalar(Math.sin((1 - u) * an) / Math.sin(an)).add(home.clone().multiplyScalar(Math.sin(u * an) / Math.sin(an))).normalize().multiplyScalar(1.004 + Math.sin(u * Math.PI) * (0.05 + an * 0.17)); }); const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, 90, 0.0065, 8), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35 })); g.add(m); const pin = mark(a, c, 0.017); pin.userData.k = k;
        const bob = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); bob.scale.setScalar(0.12); g.add(bob); return { k, a, geo, m, pin, bob, curve, all: geo.index!.count }; });
      let ry = 0, rx = 0.35, free = 0, moved = 0, seen = "", s0 = 0; const v = new THREE.Vector2(), ray = new THREE.Raycaster();
      return {
        frame: (dt, now) => { camera.position.z = Math.max(4.1, 3.5 / Math.max(0.6, camera.aspect)); const w = ways.find((x) => x.k === live.current)!; if (seen !== w.k) { seen = w.k; free = 0; s0 = now; }
          // The middle of the road comes in front.
          if (free <= 0) { const c = w.curve.getPointAt(0.5).normalize(), ty = -Math.atan2(c.x, c.z), tx = Math.asin(c.y) * 0.85; let d = ty - ry; d = Math.atan2(Math.sin(d), Math.cos(d)); const e = Math.min(1, dt * (reduce ? 20 : 2.2)); ry += d * e; rx += (tx - rx) * e; } else free -= dt; g.rotation.set(rx, ry, 0);
          for (const x of ways) { const on = x.k === w.k, m = x.m.material as T.MeshBasicMaterial; m.opacity += ((on ? 1 : 0.16) - m.opacity) * Math.min(1, dt * 5); const u = on ? (reduce ? 1 : Math.min(1, (now - s0) / 1.7)) : 1; x.geo.setDrawRange(0, Math.floor((u * x.all) / 48) * 48); x.pin.scale.setScalar(on ? 1.5 + (reduce ? 0 : Math.sin(now * 3) * 0.18) : 1); const q = ((now - s0) * 0.28) % 1; x.bob.position.copy(x.curve.getPointAt(q)); x.bob.material.opacity = on && u >= 1 && !reduce ? 0.95 * Math.sin(q * Math.PI) ** 0.5 : 0; } },
        drag: (dx, dy) => { ry += dx * 0.006; rx = Math.max(-1.2, Math.min(1.2, rx + dy * 0.004)); free = 6; moved += Math.abs(dx) + Math.abs(dy); },
        point: (x, y, down) => { if (down) v.set(x, y); },
        release: () => { if (moved < 7) { ray.setFromCamera(v, camera); let b: K | null = null, d = 0.11; const p = new THREE.Vector3(), o = new THREE.Vector3(); g.updateMatrixWorld(); for (const x of ways) { p.copy(x.a).applyMatrix4(g.matrixWorld); if (p.z < 0.1) continue; ray.ray.closestPointToPoint(p, o); const e = o.distanceTo(p); if (e < d) { d = e; b = x.k; } } if (b) setPick(b); } moved = 0; },
      };
    }, { fov: 32, z: 4, fail: () => setOff(true) });
  }, []);
  return (
    <div className="grid items-center overflow-hidden rounded-[22px] bg-[radial-gradient(70%_70%_at_30%_40%,#1b2947,#070912)] text-[#F1F0F8] md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      {!off && <div ref={box} role="img" aria-label={t("title")} className="h-[380px] md:h-[600px]" />}
      <div className="p-6 md:p-10">
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        <div role="group" aria-label={t("pick")} className="mt-5 flex max-w-md flex-wrap gap-2">{WAY.map(([k, , , c]) => <button key={k} type="button" aria-pressed={pick === k} onClick={() => setPick(k)} className={cn("flex min-h-11 items-center gap-2 rounded-full border px-4 text-[14px]", pick === k ? "border-white bg-white/15" : "border-white/20")}><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{t(`w.${k}.n`)}</button>)}</div>
        <div key={pick} aria-live="polite" className="mt-6 min-h-36 max-w-md animate-[hov-fade-in_.5s_both]"><p className="font-display text-2xl leading-tight">{t(`w.${pick}.p`)}</p><p className="mt-2 text-[16px] leading-relaxed text-white/85">{t(`w.${pick}.d`)}</p></div>
      </div>
    </div>
  );
}
