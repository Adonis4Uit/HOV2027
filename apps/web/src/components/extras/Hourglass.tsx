"use client";
// New idea 52 (22/12): a golden hourglass that keeps the real time of an auction or a drop. The sand above is what is left; in the last
// ten minutes it glows. Only a picture of the countdown written beside it.
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { mountStage, studioLight } from "@/lib/stage3d";
import { fitDistance, softDot } from "@/lib/stage3d-kit";

/** The inner radius of the glass at a height (−1…1). */
const glass = (y: number) => 0.055 + 0.5 * Math.pow(Math.sin((Math.min(1, Math.abs(y) / 0.98) * Math.PI) / 2), 1.7) * (Math.abs(y) > 0.9 ? 1 - Math.pow((Math.abs(y) - 0.9) / 0.1, 2) * 0.35 : 1);

export function Hourglass({ from, to, className }: { from: string | number; to: string | number; className?: string }) {
  const on = useFeature("hourglass");
  const box = useRef<HTMLDivElement>(null);
  const [off, setOff] = useState(false);
  const a = new Date(from).getTime(), b = new Date(to).getTime();
  useEffect(() => {
    const el = box.current;
    if (!el || !on || !(b > a)) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer), all = new THREE.Group(); scene.add(all);
      const gold = new THREE.MeshStandardMaterial({ color: 0xd8a856, metalness: 1, roughness: 0.2, envMap: env });
      const lathe = (p: [number, number][], m: T.Material) => { const x = new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 64), m); all.add(x); return x; };
      for (const s of [1, -1]) lathe([[0, 1.02 * s], [0.62, 1.02 * s], [0.68, 1.05 * s], [0.68, 1.1 * s], [0.6, 1.14 * s], [0.5, 1.15 * s], [0.46, 1.2 * s], [0, 1.22 * s]], gold);
      for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2 + 0.4, c = new THREE.Group(); const p: [number, number][] = []; for (let k = 0; k <= 40; k++) { const y = -1.04 + (k / 40) * 2.08; p.push([0.022 + 0.018 * Math.pow(Math.cos(y * 7.2), 2) + (Math.abs(y) < 0.07 ? 0.022 : 0), y]); } c.add(new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 16), gold)); c.position.set(Math.cos(t) * 0.6, 0, Math.sin(t) * 0.6); all.add(c); }
      const wall: [number, number][] = Array.from({ length: 81 }, (_, i) => { const y = -1 + i / 40; return [glass(y) + 0.02, y]; });
      const skin = lathe(wall, new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.03, envMap: env, envMapIntensity: 1.5, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 })); skin.renderOrder = 4;
      const sand = new THREE.MeshStandardMaterial({ color: 0xffd78a, roughness: 0.8, metalness: 0.1, envMap: env, envMapIntensity: 1.1, emissive: 0xffa53a, emissiveIntensity: 0.14, side: THREE.DoubleSide });
      const N = 34, heap = () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), sand); all.add(m); return m; }, top = heap(), low = heap();
      const shape = (m: T.Mesh, p: [number, number][]) => { m.geometry.dispose(); m.geometry = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), 56); };
      // The volume of a bulb up to a height, so that the sand goes down at the right pace.
      const vol = [0]; for (let i = 1; i <= 100; i++) vol.push(vol[i - 1]! + Math.pow(glass((i / 100) * 0.9), 2)); const V = vol[100]!;
      const levelOf = (v: number) => { let i = 0; while (i < 100 && vol[i]! < v * V) i++; return (i / 100) * 0.9; };
      const pour = (left: number) => {
        const full = 0.82, h = levelOf(left * full), dip = Math.min(h * 0.4, 0.13);
        shape(top, h < 0.012 ? [[0, 0], [0, 0.001]] : [...Array.from({ length: N + 1 }, (_, i): [number, number] => { const y = (i / N) * h; return [glass(y) - 0.006, y]; }), [glass(h) * 0.5, h - dip * 0.42], [0.02, h - dip], [0, h - dip]]);
        // Below, a hill: the same sand measured from the bottom of the bulb.
        const done = 1 - left; let y = -0.96, v = 0; while (y < -0.05 && v < done * full * V) { v += Math.pow(glass(y), 2); y += 0.009; }
        const cone = Math.min(0.26, 0.07 + done * 0.2);
        shape(low, done < 0.004 ? [[0, -0.97], [0, -0.969]] : [[0, -0.975], ...Array.from({ length: N + 1 }, (_, i): [number, number] => { const k = -0.97 + (i / N) * (y - cone * 0.35 + 0.97); return [glass(k) - 0.006, k]; }), [glass(y) * 0.45, y + cone * 0.28], [0, y + cone * 0.6]]);
        return y + cone * 0.6;
      };
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 1, 10), sand); all.add(jet);
      const G = 46, grains = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(G * 3), 3)), new THREE.PointsMaterial({ map: softDot(THREE), size: 0.05, color: 0xffd98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); all.add(grains);
      let last = -1, hill = -0.9, turn = 0, push = 0;
      return {
        frame(dt, t) {
          const now = Date.now(), left = Math.min(1, Math.max(0, (b - now) / (b - a)));
          if (Math.abs(left - last) > 0.0015 || last < 0) { last = left; hill = pour(left); }
          const run = left > 0 && now >= a, hot = left > 0 && b - now < 600_000;
          jet.visible = grains.visible = run; jet.scale.y = Math.max(0.01, 0.02 - hill); jet.position.y = (0.02 + hill) / 2;
          const p = grains.geometry.attributes.position!; for (let i = 0; i < G; i++) { const u = (t * 0.9 + i * 0.618) % 1, s = Math.sin(i * 12.9) * 0.5; p.setXYZ(i, s * (0.02 + u * 0.05), 0.02 - u * u * (0.02 - hill) + (u > 0.93 ? (u - 0.93) * 0.9 : 0), Math.cos(i * 7.7) * (0.02 + u * 0.05)); } p.needsUpdate = true;
          sand.emissiveIntensity = hot ? 0.6 + Math.sin(t * 3) * 0.25 : 0.14;
          push *= 0.94; turn += push + (reduce ? 0 : dt * 0.22); all.rotation.y = turn;
          const d = fitDistance(camera, 1.55, 2.6); camera.position.set(0, d * 0.13, d); camera.lookAt(0, 0, 0);
        },
        drag(dx) { push = dx * 0.004; },
        dispose() { env.dispose(); },
      };
    }, { fov: 26, z: 7, fail: () => setOff(true) });
  }, [on, a, b]);
  if (!on || off || !(b > a)) return null;
  return <div aria-hidden className={cn("relative", className)}><div ref={box} className="absolute inset-0" /></div>;
}
