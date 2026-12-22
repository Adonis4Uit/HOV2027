"use client";
// 3D idea 18 (approved 22/12): the scent of the sign as a glass bottle that fills up with the colours of its notes, one layer
// each. It fills when it is seen; a tap empties and fills it again.
import { useEffect, useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { mountStage, studioLight } from "@/lib/stage3d";
import { cn } from "@/lib/cn";

/** The colour of each of the three notes, from the bottom of the bottle to the top. */
const NOTES: Record<Sign, [string, string, string]> = {
  aries: ["#E0B050", "#6B3A22", "#E58A97"],
  taurus: ["#C79A6A", "#9C8CD0", "#E38AA0"],
  gemini: ["#F6EFD8", "#6FBF9B", "#D9C93A"],
  cancer: ["#EFE3CF", "#C9C2B4", "#8E79C2"],
  leo: ["#F5E4D2", "#D8541E", "#D9932B"],
  virgo: ["#A9794B", "#E4E3C0", "#9C8CD0"],
  libra: ["#EDE8E2", "#F4E3A8", "#E07FA0"],
  scorpio: ["#5A1026", "#4A3A24", "#7A3E22"],
  sagittarius: ["#8C7A6B", "#5E7D4A", "#B5B26A"],
  capricorn: ["#55603A", "#B08A66", "#8D84B8"],
  aquarius: ["#8FA3AE", "#F4F1E6", "#A9DCEB"],
  pisces: ["#D9B88A", "#8E9BD6", "#E9B3CC"],
};
const BOTTOM = -0.86, FULL = 1.38, W = 0.74;

export function PerfumeBottle({ sign, notes, label, className }: { sign: Sign; notes: string[]; label: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const again = useRef<(() => void) | null>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      camera.position.set(0, 0.25, 6.4); camera.lookAt(0, 0.1, 0);
      const env = studioLight(THREE, renderer);
      const g = new THREE.Group(); scene.add(g);
      const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 4); scene.add(key, new THREE.AmbientLight(0xffffff, 0.6));
      const box = (w: number, h: number, d: number, r: number) => {
        const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r;
        s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
        const q = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 12 });
        q.rotateX(-Math.PI / 2); return q;
      };
      // The scent: one body, coloured by height, cut at the level of the liquid; its surface moves a little when the bottle turns.
      const cols = NOTES[sign].map((c) => new THREE.Color(c));
      const u = { level: { value: reduce ? FULL : 0 }, tilt: { value: 0 }, t: { value: 0 }, a: { value: cols[0] }, b: { value: cols[1] }, c: { value: cols[2] } };
      const liquid = new THREE.Mesh(box(W * 2 - 0.16, 1.55, 0.72, 0.16), new THREE.ShaderMaterial({
        uniforms: u, side: THREE.DoubleSide,
        vertexShader: "varying vec3 p; varying vec3 n; void main(){ p = position; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader: "uniform float level, tilt, t; uniform vec3 a, b, c; varying vec3 p; varying vec3 n; void main(){ float top = level + tilt * p.x + sin(p.x*5. + t*2.4)*.012*min(1., level*4.); if (p.y > top) discard; float w = sin(p.x*3.4 + t*.7)*.05 + sin(p.z*5. - t*.5)*.03; float h = p.y + w; vec3 o = mix(a, b, smoothstep(.36,.62,h)); o = mix(o, c, smoothstep(.86,1.12,h)); float l = .62 + .5*max(dot(normalize(n), normalize(vec3(-.4,.6,.7))), 0.); o *= l; o += smoothstep(.05, 0., top - p.y)*.35; if (!gl_FrontFacing) o = mix(c, vec3(1.), .25); gl_FragColor = vec4(pow(o, vec3(.9)), 1.); }",
      }));
      liquid.position.y = BOTTOM + 0.12; g.add(liquid);
      const glassGeo = box(W * 2, 1.92, 0.9, 0.2);
      const glass = (side: 0 | 1, o: number) => { const m = new THREE.Mesh(glassGeo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: o, roughness: 0.03, metalness: 0, envMap: env, envMapIntensity: 1.5, clearcoat: 1, side: side ? THREE.FrontSide : THREE.BackSide, depthWrite: false })); m.position.y = BOTTOM; m.renderOrder = side ? 3 : 1; g.add(m); };
      glass(0, 0.16); glass(1, 0.24);
      const gold = new THREE.MeshStandardMaterial({ color: 0xe3bd74, metalness: 0.85, roughness: 0.3, envMap: env, envMapIntensity: 1.3, emissive: 0x7a5a26, emissiveIntensity: 0.55 });
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.2, 40), gold); neck.position.y = 1.22; g.add(neck);
      const cap = new THREE.Mesh(box(0.62, 0.5, 0.52, 0.12), gold); cap.position.y = 1.38; g.add(cap);
      const line = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 12, 60), gold); line.rotation.x = Math.PI / 2; line.position.y = 1.14; g.add(line);
      let ry = -0.35, vel = 0, touched = 0, wait = 0.5;
      again.current = () => { u.level.value = 0; wait = 0.15; };
      return {
        drag: (dx) => { ry += dx * 0.011; vel = dx * 0.011; touched = 2; },
        frame: (dt, t) => {
          if (!reduce) u.t.value = t;
          touched = Math.max(0, touched - dt); vel *= 0.94;
          const swing = reduce || touched ? 0 : Math.sin(t * 0.55) * 0.42;
          g.rotation.y += ((touched ? ry : ry + swing) - g.rotation.y) * Math.min(1, dt * 5);
          u.tilt.value += (-vel * 1.2 - u.tilt.value) * Math.min(1, dt * 4);
          wait -= dt;
          if (wait < 0 && u.level.value < FULL) u.level.value = Math.min(FULL, u.level.value + dt * 0.62);
        },
        dispose: () => { again.current = null; env.dispose(); },
      };
    }, { fov: 30, fail: () => setOk(false) });
  }, [sign]);
  if (!ok) return null;
  return (
    <figure className={cn("flex flex-col items-center", className)}>
      <div ref={host} role="img" aria-label={`${label}: ${notes.join(", ")}`} onDoubleClick={() => again.current?.()} className="aspect-[4/5] w-full max-w-[280px] overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_45%,#4A3547,#150F19)]" />
      <figcaption className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[14px]">
        {notes.slice(0, 3).map((n, i) => <span key={n} className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full border border-black/10" style={{ background: NOTES[sign][2 - i] }} />{n}</span>)}
      </figcaption>
    </figure>
  );
}
