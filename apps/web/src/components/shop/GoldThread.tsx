"use client";
// 3D idea 68 (23/12): the life of a piece as a gold thread in space. Every knot is a stop of its story (Admin › Products › the story of the piece); the last one is you.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { cn } from "@/lib/cn";
import { mountStage, studioLight } from "@/lib/stage3d";
import { goldMaterial, softDot } from "@/lib/stage3d-kit";

export function GoldThread({ stops }: { stops: { year?: string; text: string }[] }) {
  const t = useTranslations("GoldThread");
  const list = [...stops.filter((s) => s.text.trim()), { year: t("now"), text: t("you") }], n = list.length;
  const [i, setI] = useState(0), [off, setOff] = useState(false), box = useRef<HTMLDivElement>(null), at = useRef(0); at.current = i;
  useEffect(() => {
    const el = box.current; if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer), gold = goldMaterial(THREE, env, 0.22), dot = softDot(THREE), step = 1.7, l = new THREE.DirectionalLight("#fff0d2", 2); l.position.set(2, 3, 4); scene.environment = env; scene.add(l, new THREE.AmbientLight("#8f7bb0", 0.6));
      const knot = (k: number) => new THREE.Vector3(k * step, Math.sin(k * 1.9 + 0.6) * 0.42, Math.cos(k * 1.3) * 0.5), pts: T.Vector3[] = [new THREE.Vector3(-1.9, 0.9, -1.4)];
      for (let k = 0; k < n; k++) { const p = knot(k); pts.push(p); if (k < n - 1) pts.push(p.clone().lerp(knot(k + 1), 0.5).add(new THREE.Vector3(0, (k % 2 ? -1 : 1) * 0.34, 0.24))); } pts.push(knot(n - 1).add(new THREE.Vector3(1.7, 0.7, -1.1)));
      const curve = new THREE.CatmullRomCurve3(pts), seg = 90 * n, tube = new THREE.TubeGeometry(curve, seg, 0.017, 10), thread = new THREE.Mesh(tube, gold), thin = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, 0.0055, 5), new THREE.MeshBasicMaterial({ color: "#e8c98c", transparent: true, opacity: 0.35 })); scene.add(thread, thin);
      const beads = list.map((_, k) => { const g = new THREE.Group(), last = k === n - 1, b = new THREE.Mesh(last ? new THREE.TorusKnotGeometry(0.1, 0.027, 120, 14, 2, 3) : new THREE.SphereGeometry(0.095, 40, 28), last ? gold : new THREE.MeshPhysicalMaterial({ color: ["#8E1B35", "#2F5E57", "#5A3E86", "#B4712E", "#2F4F86"][k % 5], roughness: 0.12, metalness: 0.1, envMap: env, envMapIntensity: 1.6, clearcoat: 1 })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: "#FFD48A", transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })), c = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 12, 48), gold); h.scale.setScalar(0.95); g.add(b, h); if (!last) g.add(c); g.position.copy(knot(k)); g.userData = { k, b, h }; scene.add(g); return g; });
      let q = 9; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647), dust = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, k) => (k % 3 === 0 ? rnd() * (n * step + 5) - 2.5 : k % 3 === 1 ? (rnd() - 0.5) * 4 : (rnd() - 0.6) * 4)), 3)), new THREE.PointsMaterial({ map: dot, size: 0.035, color: "#E9C987", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dust);
      // Where every knot is along the curve, to draw the thread up to it.
      const near = list.map((_, k) => { const p = knot(k); let b = 0, d = 9; for (let j = 0; j <= 600; j++) { const e = curve.getPointAt(j / 600).distanceTo(p); if (e < d) { d = e; b = j / 600; } } return b; }), idx = tube.index!.count;
      let x = 0, drawn = 0, pull = 0, moved = 0; const v = new THREE.Vector2(), ray = new THREE.Raycaster();
      return {
        frame: (dt, now) => { const k = at.current, e = Math.min(1, dt * (reduce ? 20 : 2.4)); x += (k - x) * e; drawn += (near[k]! - drawn) * Math.min(1, dt * (reduce ? 20 : 1.8)); tube.setDrawRange(0, Math.floor((drawn * idx) / 60) * 60); const a = Math.floor(x), f = x - a, p = knot(a).lerp(knot(Math.min(n - 1, a + 1)), f), sway = reduce ? 0 : Math.sin(now * 0.35) * 0.12; camera.position.set(p.x - pull + sway, p.y * 0.6 + 0.22, p.z + Math.max(2.5, 2.35 / Math.max(0.6, camera.aspect))); camera.lookAt(p.x - pull, p.y * 0.75, p.z);
          for (const g of beads) { const on = g.userData.k === k, s = g.scale.x + ((on ? 1.45 : 0.9) - g.scale.x) * Math.min(1, dt * 5); g.scale.setScalar(s); if (!reduce) g.rotation.y += dt * (on ? 0.7 : 0.2); const m = (g.userData.h as T.Sprite).material; m.opacity += ((on ? 0.8 : 0.16) - m.opacity) * Math.min(1, dt * 5); } if (!reduce) dust.rotation.x = Math.sin(now * 0.1) * 0.06; pull *= 1 - Math.min(1, dt * (moved ? 0 : 5)); },
        drag: (dx) => { moved += Math.abs(dx); pull += dx * 0.006; },
        point: (px, py, down) => { if (down) v.set(px, py); },
        release: () => { if (moved < 7) { ray.setFromCamera(v, camera); const hit = ray.intersectObjects(beads, true).find((h) => h.object.type === "Mesh"); let u: T.Object3D | null = hit?.object ?? null; while (u && u.userData.k === undefined) u = u.parent; if (u) setI(u.userData.k as number); } else if (Math.abs(pull) > 0.28) { const d = pull < 0 ? 1 : -1; setI((c) => Math.max(0, Math.min(n - 1, c + d))); } moved = 0; },
      };
    }, { fov: 34, z: 3, fail: () => setOff(true) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  const s = list[i]!;
  return (
    <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(70%_70%_at_50%_40%,#2e1c35,#0B0810)] text-[#F6EBD2]">
      {!off && <div ref={box} role="img" aria-label={t("title")} className="h-[300px] md:h-[420px]" />}
      <div className="p-6 md:px-12 md:pt-2 md:pb-10">
        <div key={i} aria-live="polite" className="min-h-[6.5rem] max-w-2xl animate-[hov-fade-in_.6s_both]">{s.year && <p className="font-display text-2xl text-[#E8C27A]">{s.year}</p>}<p className="mt-1 text-[17px] leading-relaxed">{s.text}</p></div>
        <div className="mt-5 flex items-center gap-3"><button type="button" disabled={i === 0} onClick={() => setI(i - 1)} aria-label={t("prev")} className="grid h-12 w-12 place-items-center rounded-full border border-white/30 disabled:opacity-30">←</button><button type="button" disabled={i === n - 1} onClick={() => setI(i + 1)} aria-label={t("next")} className="grid h-12 w-12 place-items-center rounded-full border border-white/30 disabled:opacity-30">→</button><div className="ml-2 flex flex-wrap gap-1.5">{list.map((_, k) => <button key={k} type="button" onClick={() => setI(k)} aria-label={t("stop", { n: k + 1 })} aria-current={k === i} className="grid h-8 w-6 place-items-center"><span className={cn("h-2 w-2 rounded-full", k === i ? "bg-[#E8C27A]" : "bg-white/30")} /></button>)}</div></div>
      </div>
    </div>
  );
}
