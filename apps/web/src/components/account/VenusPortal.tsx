"use client";
// 3D idea 50 (22/12): the first time in the account a gate in the shape of Venus's symbol opens and lets the member in. Shown only in
// the first hour of the account and once per visit; a button skips it, and it never shows to who asked for less motion.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { mountStage, studioLight } from "@/lib/stage3d";
import { fitDistance, GLSL_NOISE, goldMaterial, softDot, stars } from "@/lib/stage3d-kit";

let shown = false;

export function VenusPortal({ created, force, labels: t }: { created: string | null; force?: boolean; labels: { hello: string; text: string; enter: string; skip: string } }) {
  const [on, setOn] = useState(false);
  const [go, setGo] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const enter = useRef<HTMLButtonElement>(null);
  const live = useRef(false);
  live.current = go;
  useEffect(() => {
    if (shown && !force) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (force || (created && Date.now() - Date.parse(created) < 3_600_000)) { shown = true; setOn(true); }
  }, [created, force]);
  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOn(false); };
    const before = document.body.style.overflow; document.body.style.overflow = "hidden"; addEventListener("keydown", key); enter.current?.focus();
    const el = host.current, end = el ? mountStage(el, ({ THREE, scene, camera, renderer }) => {
      const env = studioLight(THREE, renderer), g = new THREE.Group(); scene.add(g);
      scene.add(new THREE.AmbientLight(0xffffff, 0.8)); const key = new THREE.DirectionalLight(0xfff0d0, 2); key.position.set(2, 4, 5); scene.add(key);
      const gold = goldMaterial(THREE, env, 0.18), dot = softDot(THREE); scene.add(stars(THREE, 460, 34, 0.5));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 32, 140), gold));
      const bar = (w: number, h: number, y: number) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, Math.max(w, h), 10, 24), gold); m.position.y = y; if (w > h) m.rotation.z = Math.PI / 2; g.add(m); };
      bar(0, 1.25, -1.95); bar(0.95, 0, -1.95);
      const u = { t: { value: 0 }, k: { value: 0 } };
      const veil = new THREE.Mesh(new THREE.CircleGeometry(1.12, 90), new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `uniform float t, k; varying vec2 p; ${GLSL_NOISE} void main(){ float r = length(p)/1.12, a = atan(p.y,p.x) + r*2.6 - t*.16; vec2 q = vec2(cos(a), sin(a))*r; float f = fb(vec3(q*2.4, t*.13)); float g = fb(vec3(q*4.2 + f*2.4, t*.09 + 3.)); vec3 c = mix(vec3(.24,.05,.17), vec3(.78,.24,.44), smoothstep(.25,.6,f)); c = mix(c, vec3(1.,.8,.56), smoothstep(.46,.74,g)); c = mix(c, vec3(1.,.96,.88), smoothstep(.62,0.,r)*(.5+k)); c += vec3(1.,.72,.42)*smoothstep(.8,1.,r)*.5; gl_FragColor = vec4(c, .97); }` }));
      g.add(veil);
      // Twelve small pearls round the ring, one for each sign, and the light behind it.
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, m = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xfff4ec, roughness: 0.18, clearcoat: 1, envMap: env })); m.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.125); g.add(m); }
      const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xff9a72, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); aura.scale.setScalar(5.6); aura.position.z = -0.7; scene.add(aura);
      const pos: number[] = []; for (let i = 0; i < 500; i++) { const a = Math.random() * 6.283, r = 1.4 + Math.random() * 5; pos.push(Math.cos(a) * r, Math.sin(a) * r, -Math.random() * 9 + 2); }
      const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), new THREE.PointsMaterial({ map: dot, color: 0xffdfa6, size: 0.12, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dust);
      let ry = 0, z = 0;
      return {
        drag: (dx) => { ry = Math.max(-0.6, Math.min(0.6, ry + dx * 0.005)); },
        frame: (dt, t) => {
          u.t.value = t; dust.rotation.z = t * 0.02;
          const base = fitDistance(camera, 3.3, 4.6, 1.05);
          if (live.current) { z = Math.min(1, z + dt / 1.5); u.k.value = z * 2; }
          const e = z * z * (3 - 2 * z);
          camera.position.set(0, -0.72 * (1 - e), base + (0.12 - base) * e); camera.lookAt(0, -0.72 * (1 - e), -1);
          g.rotation.y += ((live.current ? 0 : ry + Math.sin(t * 0.6) * 0.3) - g.rotation.y) * Math.min(1, dt * 4);
        },
        dispose: () => env.dispose(),
      };
    }, { fov: 40, fail: () => setOn(false) }) : null;
    return () => { document.body.style.overflow = before; removeEventListener("keydown", key); end?.(); };
  }, [on]);
  useEffect(() => { if (!go) return; const id = window.setTimeout(() => setOn(false), 1750); return () => window.clearTimeout(id); }, [go]);
  if (!on) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t.hello} className="fixed inset-0 z-[130] flex flex-col bg-[radial-gradient(80%_60%_at_50%_40%,#331A2C,#08060D)] text-[#EDE6DA]">
      <div ref={host} className="min-h-0 flex-1" />
      <div className={`px-6 pb-[max(2rem,env(safe-area-inset-bottom))] text-center transition-opacity duration-500 ${go ? "opacity-0" : ""}`}>
        <p className="font-display text-3xl leading-tight">{t.hello}</p>
        <p className="mx-auto mt-2 max-w-sm text-[15px] text-white/75">{t.text}</p>
        <button ref={enter} type="button" onClick={() => setGo(true)} className="mt-5 min-h-12 rounded-full bg-[#C9A46A] px-8 text-[15px] text-[#120C10]">{t.enter}</button>
        <button type="button" onClick={() => setOn(false)} className="mx-auto mt-2 block min-h-11 px-4 text-[14px] text-white/70 underline underline-offset-4">{t.skip}</button>
      </div>
      <span aria-hidden className={`pointer-events-none absolute inset-0 bg-[#FFF3DC] transition-opacity duration-500 ${go ? "opacity-100 delay-[1150ms]" : "opacity-0"}`} />
    </div>, document.body);
}
