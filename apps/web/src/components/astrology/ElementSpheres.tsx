"use client";
// 3D idea 24 (approved 22/12): the four elements of a chart as four living spheres. The size is the weight each one has in the
// chart, so the biggest is the dominant element. Fire burns, earth has veins, air drifts, water ripples.
import { useRef, useEffect, useState } from "react";
import type { Element } from "@hov/astro/zodiac";
import { mountStage } from "@/lib/stage3d";
import { softDot, stars } from "@/lib/stage3d-kit";
import { cn } from "@/lib/cn";

const ORDER: Element[] = ["fire", "earth", "air", "water"];
const KIND = { fire: 0, earth: 1, air: 2, water: 3 } as const;
const LOOK: Record<Element, [string, string, string]> = { fire: ["#3A0A05", "#E0531C", "#FFD27A"], earth: ["#5A3D22", "#B48B4E", "#C9DA86"], air: ["#7FA6D6", "#D9E3EE", "#FFFFFF"], water: ["#06233F", "#1F6F9E", "#A9E4EA"] };
const GLOW: Record<Element, string> = { fire: "#FF6A22", earth: "#A8A04A", air: "#9CC4FF", water: "#3FB0E8" };
const NOISE = "float h(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); } float fb(vec3 p){ return ns(p)*.5+ns(p*2.03)*.27+ns(p*4.1)*.15+ns(p*8.2)*.08; }";

export function ElementSpheres({ scores, names, label, className }: { scores: Record<Element, number>; names: Record<string, string>; label: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [ok, setOk] = useState(true);
  const live = useRef(scores);
  live.current = scores;
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, reduce }) => {
      camera.position.set(0, 0, 9);
      const dot = softDot(THREE);
      scene.add(stars(THREE, 300, 30, 0.4));
      let ry = 0, rx = 0;
      const balls = ORDER.map((e, i) => {
        const c = LOOK[e].map((x) => new THREE.Color(x));
        const u = { t: { value: i * 7 }, k: { value: KIND[e] }, a: { value: c[0] }, b: { value: c[1] }, c: { value: c[2] } };
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 54), new THREE.ShaderMaterial({
          uniforms: u,
          vertexShader: `uniform float t, k; varying vec3 vp; varying vec3 vn; ${NOISE} void main(){ vp = position; float w = k > 2.5 ? (ns(position*2.6 + vec3(0., t*.7, 0.)) - .5)*.09 : k < .5 ? (ns(position*3. - vec3(0., t*1.1, 0.)) - .5)*.1 : 0.; vn = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position*(1.+w), 1.); }`,
          fragmentShader: `uniform float t, k; uniform vec3 a, b, c; varying vec3 vp; varying vec3 vn; ${NOISE} void main(){ vec3 n = normalize(vn); float l = clamp(dot(n, normalize(vec3(-.45,.6,.75))), 0., 1.), rim = pow(1. - max(n.z, 0.), 3.), f; vec3 o; if (k < .5) { f = fb(vp*2.4 - vec3(0., t*.55, 0.)); o = mix(a, b, smoothstep(.3,.55,f)); o = mix(o, c, smoothstep(.55,.75,f)); o += rim*vec3(1.,.42,.1)*.9; } else if (k < 1.5) { f = fb(vp*2.2); float v = abs(fb(vp*3.1+4.) - .5); o = mix(a, b, smoothstep(.3,.6,f)); o = mix(o, c, smoothstep(.56,.72,f)*.8); o = mix(o, vec3(.95,.76,.4), (1.-smoothstep(.0,.022,v))*.75); o *= .42 + l*1.05; o += rim*vec3(.75,.62,.3)*.5; } else if (k < 2.5) { f = fb(vec3(vp.x*1.4 + t*.12, vp.y*4.2 + sin(vp.x*2.+t*.2)*.35, vp.z*1.4)); o = mix(a, c, smoothstep(.32,.66,f)); o *= .5 + l*.62; o += rim*vec3(.75,.85,1.)*.6; } else { f = fb(vp*2.6 + vec3(t*.12, t*.2, 0.)); o = mix(a, b, smoothstep(.25,.65,f)); float g = 1.-smoothstep(.0,.05,abs(fb(vp*3.4 + vec3(0., t*.25, t*.1)) - .5)); o += g*c*.32; o *= .45 + l*.8; o += pow(l, 26.)*.8 + rim*c*.5; } gl_FragColor = vec4(o, 1.); }`,
        }));
        scene.add(m);
        // Each element shines on the dark round it.
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: GLOW[e], transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.renderOrder = -1; scene.add(halo);
        const n = 26, p: number[] = []; for (let k = 0; k < n; k++) { const a = k * 2.4, y = ((k * 0.618) % 1) * 2 - 1, q = Math.sqrt(1 - y * y), d = 1.22 + ((k * 7) % 5) * 0.07; p.push(Math.cos(a) * q * d, y * d, Math.sin(a) * q * d); }
        const sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3)), new THREE.PointsMaterial({ map: dot, color: GLOW[e], size: 0.13, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(sparks);
        return { m, u, e, r: 0, halo, sparks };
      });
      return {
        drag: (dx, dy) => { ry += dx * 0.01; rx = Math.max(-0.9, Math.min(0.9, rx + dy * 0.01)); },
        frame: (dt, t) => {
          const narrow = camera.aspect < 1.4;
          const s = live.current, top = Math.max(1, ...ORDER.map((e) => s[e]));
          // How wide the picture is at the spheres; four side by side, or two and two on a phone.
          const h = 2 * Math.tan((camera.fov / 2) * (Math.PI / 180)) * 9, w = h * camera.aspect;
          const cw = narrow ? w / 2 : w / 4, ch = narrow ? h / 2 : h, max = Math.min(cw, ch * 0.8) * 0.38;
          balls.forEach((b, i) => {
            const want = max * (0.42 + 0.58 * Math.sqrt(s[b.e] / top));
            b.r = reduce ? want : b.r + (want - b.r) * Math.min(1, dt * 2.6);
            const col = narrow ? i % 2 : i, row = narrow ? (i < 2 ? 0 : 1) : 0;
            b.m.position.set((col - (narrow ? 0.5 : 1.5)) * cw, (narrow ? (0.5 - row) * ch : 0) + ch * 0.07 + (reduce ? 0 : Math.sin(t * 0.8 + i * 1.6) * 0.05), 0);
            b.m.scale.setScalar(Math.max(0.001, b.r)); b.halo.position.copy(b.m.position); b.halo.position.z = -0.6; b.halo.scale.setScalar(b.r * 3.7); b.sparks.position.copy(b.m.position); b.sparks.scale.setScalar(Math.max(0.001, b.r)); if (!reduce) b.sparks.rotation.set(0.3, t * (0.25 + i * 0.05), 0.2);
            if (!reduce) { b.u.t.value += dt; b.m.rotation.y = ry + t * 0.12; } else b.m.rotation.y = ry;
            b.m.rotation.x = rx;
          });
        },
      };
    }, { fov: 30, fail: () => setOk(false) });
  }, []);
  if (!ok) return null;
  const top = Math.max(...ORDER.map((e) => scores[e]));
  return (
    <div className={cn("relative overflow-hidden rounded-[28px] bg-[radial-gradient(90%_120%_at_50%_0%,#241A2C,#0C0A11)]", className)}>
      <div ref={host} role="img" aria-label={`${label}: ${ORDER.map((e) => `${names[e]} ${scores[e]}`).join(", ")}`} className="aspect-square w-full sm:aspect-[16/6]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-2 sm:grid-cols-4 sm:grid-rows-1">
        {ORDER.map((e) => <p key={e} className={cn("flex items-baseline justify-center gap-2 self-end pb-3 font-display text-lg sm:pb-5 sm:text-xl", scores[e] === top ? "text-[#F1D9A3]" : "text-white/75")}>{names[e]} <span className="font-mono text-[12px] text-white/55">{scores[e]}</span></p>)}
      </div>
    </div>
  );
}
