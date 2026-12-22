"use client";
// 3D idea 30 (22/12): the hall of mirrors of two people. Two gowns in the colours of the two Venuses, as near as their score is high;
// the mirrors behind and the floor repeat them.
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { mountStage, studioLight } from "@/lib/stage3d";
import { fitDistance, goldMaterial, softDot } from "@/lib/stage3d-kit";

type Who = { name: string; colours: readonly string[] };

export function MirrorRoom({ a, b, score, label }: { a: Who; b: Who; score: number; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer);
      scene.add(new THREE.AmbientLight(0xffffff, 0.75)); const rear = new THREE.DirectionalLight(0xffc9e0, 1.6); rear.position.set(3, 3, -4); scene.add(rear);
      const key = new THREE.DirectionalLight(0xfff0d8, 1.8); key.position.set(-2, 4, 5); scene.add(key);
      const root = new THREE.Group(); scene.add(root);
      // The outline of a gown with a bust, turned round its axis; folds in the skirt.
      const line = [[0.02, -1.5], [0.86, -1.5], [0.8, -1.3], [0.62, -0.8], [0.44, -0.3], [0.27, 0.08], [0.21, 0.24], [0.27, 0.42], [0.33, 0.62], [0.3, 0.78], [0.2, 0.86], [0.08, 0.9], [0.07, 1.04]].map(([x, y]) => new THREE.Vector2(x!, y!));
      const gown = (who: Who) => {
        const g = new THREE.LatheGeometry(new THREE.SplineCurve(line).getPoints(70), 96), p = g.attributes.position!, col = new Float32Array(p.count * 3);
        /* Very dark colours are lifted a little, or the gown is lost in the room. */
        const c = who.colours.map((x) => { const k = new THREE.Color(x), h = { h: 0, s: 0, l: 0 }; k.getHSL(h); return k.setHSL(h.h, h.s, Math.max(0.2, h.l)); }), top = c[0] ?? new THREE.Color("#C9A46A"), mid = c[1] ?? top, hem = c[2] ?? mid, k = new THREE.Color();
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(z, x), low = Math.max(0, (0.05 - y) / 1.55), f = 1 + Math.sin(an * 14) * 0.075 * low;
          p.setXYZ(i, x * f, y, z * f);
          if (y > 0.05) k.copy(top); else k.copy(top).lerp(mid, Math.min(1, low * 2)).lerp(hem, Math.max(0, low * 2 - 1));
          col.set([k.r, k.g, k.b], i * 3);
        }
        g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
        return g;
      };
      const mat = (o: number, dim = 1) => new THREE.MeshPhysicalMaterial({ vertexColors: true, color: new THREE.Color(dim, dim, dim), roughness: 0.38, metalness: 0.05, envMap: env, envMapIntensity: 0.55, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(0xfff0e0), transparent: o < 1, opacity: o, side: THREE.DoubleSide });
      const gold = goldMaterial(THREE, env);
      const figures = [a, b].map((who, i) => {
        const geo = gown(who), g = new THREE.Group();
        const make = (m: T.Material, sy = 1) => { const q = new THREE.Mesh(geo, m); q.scale.y = sy; return q; };
        const real = make(mat(1)); g.add(real);
        const floor = make(mat(0.22, 0.6), -1); floor.position.y = -3.02; g.add(floor);
        const back = make(mat(0.5, 0.65)); back.position.z = -2.9; g.add(back);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), gold); knob.position.y = 1.08; g.add(knob);
        const belt = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.02, 12, 60), gold); belt.rotation.x = Math.PI / 2; belt.position.y = 0.25; g.add(belt);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.08, 0.07, 72), gold); foot.position.y = -1.55; g.add(foot);
        root.add(g);
        return { g, real, back, floor, s: i ? 1 : -1 };
      });
      // Three tall mirrors.
      for (const [x, r] of [[-2.2, 0.42], [0, 0], [2.2, -0.42]] as const) {
        const m = new THREE.Group();
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 3.9), new THREE.MeshBasicMaterial({ color: 0x8c86b8, transparent: true, opacity: 0.13, depthWrite: false })); m.add(pane);
        for (const [w, h, px, py] of [[1.96, 0.06, 0, 1.97], [1.96, 0.06, 0, -1.97], [0.06, 3.96, 0.95, 0], [0.06, 3.96, -0.95, 0]] as const) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), gold); e.position.set(px, py, 0); m.add(e); }
        m.position.set(x, 0.42, -1.45 + Math.abs(x) * 0.2); m.rotation.y = r; root.add(m);
      }
      const link = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: "varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }", fragmentShader: "uniform float k; varying vec3 n; varying vec3 v; void main(){ float f = pow(max(dot(n,v),0.), 2.6); gl_FragColor = vec4(1., .82, .5, f*k); }" }));
      link.position.set(0, 0.35, 0.1); root.add(link);
      const near = Math.max(0, Math.min(1, (score - 30) / 65)), goal = 1.95 - near * 1.05; // half the distance between the two
      const dot = softDot(THREE), pool = new THREE.Mesh(new THREE.PlaneGeometry(7, 3), new THREE.MeshBasicMaterial({ map: dot, color: 0xb98cff, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.y = -1.58; root.add(pool);
      let x = reduce ? goal : 2.6, ry = 0, spin = 0;
      return {
        drag: (dx) => { ry = Math.max(-0.7, Math.min(0.7, ry + dx * 0.005)); spin += dx * 0.01; },
        frame: (dt, t) => {
          camera.position.set(0, 0.7, fitDistance(camera, 6.1, 4.3, 1.04) ); camera.lookAt(0, 0.05, 0);
          x += (goal - x) * Math.min(1, dt * 0.9);
          figures.forEach((f) => { f.g.position.x = f.s * x; const turn = spin + (reduce ? 0 : Math.sin(t * 0.6 + f.s) * 0.35); f.real.rotation.y = turn; f.floor.rotation.y = turn; f.back.rotation.y = -turn; f.g.rotation.z = reduce ? 0 : -f.s * Math.sin(t * 0.8) * 0.012; });
          (link.material as T.ShaderMaterial).uniforms.k!.value = near * (0.3 + (reduce ? 0.1 : 0.12 * Math.sin(t * 2)));
          root.rotation.y += (ry - root.rotation.y) * Math.min(1, dt * 6);
        },
        dispose: () => env.dispose(),
      };
    }, { fov: 34, fail: () => setOk(false) });
  }, [a.name, b.name, score]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ok) return null;
  return (
    <figure className="relative mb-10 overflow-hidden rounded-[28px] bg-[radial-gradient(80%_80%_at_50%_30%,#322642,#0B0911)] text-[#EDE6DA]">
      <div ref={host} role="img" aria-label={`${label}: ${a.name}, ${b.name}, ${score}`} className="aspect-square w-full sm:aspect-[16/8]" />
      <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/60 to-transparent px-5 pt-10 pb-4 font-display text-xl"><span className="min-w-0 truncate">{a.name}</span><span className="shrink-0 pb-0.5 font-sans text-[13px] text-white/75">{label}</span><span className="min-w-0 truncate text-right">{b.name}</span></figcaption>
    </figure>
  );
}
