"use client";
// 3D idea 18 (22/12, redone the same day after the owner's notes): the scent of the sign in a heavy glass bottle on a lit table. The
// three notes fill it one over the other; a tap lifts the cap and sprays. The framing leaves room for the lifted cap on any screen.
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import type { Sign } from "@hov/astro/zodiac";
import { mountStage, studioLight } from "@/lib/stage3d";
import { contactShadow, fitDistance, GLSL_NOISE, goldMaterial, paint, softDot } from "@/lib/stage3d-kit";
import { cn } from "@/lib/cn";

/** The colour of each of the three notes, from the bottom of the bottle to the top. */
const NOTES: Record<Sign, [string, string, string]> = {
  aries: ["#E8A93A", "#8A4526", "#F0788C"], taurus: ["#D9A062", "#A98BE0", "#F07F9E"], gemini: ["#FBE9B8", "#4FC79A", "#E8D437"], cancer: ["#F7DFBC", "#D8C3A6", "#9C7FE0"],
  leo: ["#FBDDC0", "#F0601F", "#F2A52C"], virgo: ["#C98A4E", "#DDE59A", "#A48FEA"], libra: ["#F6E6DC", "#F7DC86", "#F07FA8"], scorpio: ["#8A1238", "#6B4A28", "#B0562C"],
  sagittarius: ["#B08A66", "#6FA04A", "#D9CF5E"], capricorn: ["#6F8040", "#D69A66", "#A394E6"], aquarius: ["#8FB4C8", "#FFF3CF", "#8FE0F6"], pisces: ["#F0BE7E", "#8F9DF0", "#F5A9CB"],
};
const G: Record<Sign, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
/** The bottle stands on y = 0. */
const W = 1.66, H = 1.86, DEEP = 0.62, FLOOR = 0.24, FULL = 1.32;

export function PerfumeBottle({ sign, notes, label, className }: { sign: Sign; notes: string[]; label: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
      renderer.transmissionResolutionScale = 0.75;
      const cols = NOTES[sign].map((c) => new THREE.Color(c));
      const env = studioLight(THREE, renderer), [low, mid, top] = NOTES[sign];
      // The room: a dark wall with the light of the three notes on it.
      const wall = paint(THREE, 512, 640, (x) => {
        x.fillStyle = "#2A1D2E"; x.fillRect(0, 0, 512, 640);
        const spot = (cx: number, cy: number, r: number, c: string, o: number) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)"); x.globalAlpha = o; x.fillStyle = g; x.fillRect(0, 0, 512, 640); x.globalAlpha = 1; };
        spot(256, 300, 360, "#C9A3B8", 0.8); spot(110, 200, 240, top!, 0.36); spot(420, 330, 230, mid!, 0.3); spot(256, 520, 260, low!, 0.22);
        for (let i = 0; i < 16; i++) spot((i * 173) % 512, 40 + ((i * 97) % 330), 12 + (i % 4) * 11, i % 2 ? "#FFE2AE" : top!, 0.2);
        const f = x.createLinearGradient(0, 430, 0, 640); f.addColorStop(0, "rgba(10,6,12,0)"); f.addColorStop(1, "rgba(10,6,12,.92)"); x.fillStyle = f; x.fillRect(0, 0, 512, 640);
      });
      scene.background = wall;
      const key = new THREE.DirectionalLight(0xfff2dc, 2.2); key.position.set(-2.5, 4, 4); const back = new THREE.DirectionalLight(cols[2], 1.6); back.position.set(3, 2, -3);
      scene.add(key, back, new THREE.AmbientLight(0xffffff, 0.7));
      const g = new THREE.Group(); scene.add(g);
      const gold = goldMaterial(THREE, env, 0.2);
      /** A slab with round corners and polished edges, standing on y = 0 and centred in depth. */
      const slab = (w: number, h: number, d: number, r: number, bevel: number) => {
        const s = new THREE.Shape(), x = w / 2 - bevel, y0 = bevel, y1 = h - bevel;
        s.moveTo(-x + r, y0); s.lineTo(x - r, y0); s.quadraticCurveTo(x, y0, x, y0 + r); s.lineTo(x, y1 - r * 1.8); s.quadraticCurveTo(x, y1, x - r * 1.8, y1); s.lineTo(-x + r * 1.8, y1); s.quadraticCurveTo(-x, y1, -x, y1 - r * 1.8); s.lineTo(-x, y0 + r); s.quadraticCurveTo(-x, y0, -x + r, y0);
        const q = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 6, curveSegments: 14 });
        q.translate(0, 0, -(d - bevel * 2) / 2); q.computeVertexNormals(); return q;
      };
      // The scent inside: light goes through it, the notes melt into each other, a bright line where it meets the air.
      const u = { level: { value: reduce ? FULL : 0 }, tilt: { value: 0 }, t: { value: 0 }, a: { value: cols[0] }, b: { value: cols[1] }, c: { value: cols[2] } };
      const liquid = new THREE.Mesh(slab(W - 0.3, H - FLOOR - 0.16, DEEP - 0.24, 0.1, 0.05), new THREE.ShaderMaterial({
        uniforms: u, side: THREE.DoubleSide,
        vertexShader: "varying vec3 p; varying vec3 n; varying vec3 v; void main(){ p = position; n = normalize(normalMatrix*normal); vec4 q = modelViewMatrix*vec4(position,1.); v = normalize(-q.xyz); gl_Position = projectionMatrix*q; }",
        fragmentShader: `uniform float level, tilt, t; uniform vec3 a, b, c; varying vec3 p; varying vec3 n; varying vec3 v; ${GLSL_NOISE} void main(){ float top = level + tilt*p.x + sin(p.x*5. + t*2.2)*.01*min(1., level*4.); if (p.y > top) discard; float w = (fb(vec3(p.x*1.5, p.y*1.3 - t*.05, p.z*1.4 + t*.06)) - .48)*.55; float h = p.y + w; vec3 o = mix(a, b, smoothstep(.3,.62,h)); o = mix(o, c, smoothstep(.76,1.08,h)); float side = 1. - abs(p.x)/.7; float l = .7 + .42*smoothstep(0., .9, side) + .3*pow(max(dot(normalize(n), normalize(vec3(-.45,.5,.75))), 0.), 2.); float wisps = fb(vec3(p.x*3.2 + w*3., p.y*2.1 + t*.09, p.z*2.)); o *= l*(.86 + wisps*.34); o += pow(o, vec3(.6))*.12; float line = smoothstep(.035, 0., top - p.y); o = mix(o, mix(c, vec3(1.), .72), line*.8); if (!gl_FrontFacing) o = mix(c, vec3(1.), .42)*(.85 + .2*side); gl_FragColor = vec4(o, 1.); }`,
      }));
      liquid.position.y = FLOOR; g.add(liquid);
      // Thick glass over everything: it bends what is behind it and catches the studio lights on its polished edges.
      const glass = new THREE.Mesh(slab(W, H, DEEP, 0.2, 0.085), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.32, ior: 1.4, roughness: 0.015, metalness: 0, envMap: env, envMapIntensity: 1.25, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02 }));
      g.add(glass);
      // The print on the front: the sign and the name of the house, in gold.
      const print = paint(THREE, 512, 384, (x) => {
        const l = x.createLinearGradient(0, 0, 512, 384); l.addColorStop(0, "#FFF0C4"); l.addColorStop(0.5, "#D9AE62"); l.addColorStop(1, "#A8792F"); x.fillStyle = l; x.strokeStyle = l; x.textAlign = "center";
        x.beginPath(); x.roundRect(6, 6, 500, 372, 26); x.fill(); const e = x.createLinearGradient(0, 0, 0, 384); e.addColorStop(0, "#3B1429"); e.addColorStop(1, "#1E0915"); x.fillStyle = e; x.beginPath(); x.roundRect(16, 16, 480, 352, 20); x.fill(); x.fillStyle = l; x.lineWidth = 2; x.beginPath(); x.roundRect(28, 28, 456, 328, 14); x.stroke();
        x.font = "150px 'Noto Sans Symbols', 'Segoe UI Symbol', serif"; x.textBaseline = "middle"; x.fillText(G[sign] + "\uFE0E", 256, 122);
        x.font = "500 46px 'Playfair Display', Georgia, serif"; x.fillText("HOUSE OF VENUS", 256, 258); x.font = "italic 30px Georgia, serif"; x.fillText("eau de Vénus", 256, 314);
      });
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.615), new THREE.MeshBasicMaterial({ map: print, transparent: true, depthWrite: false, toneMapped: false })); tag.position.set(0, 0.86, DEEP / 2 + 0.006); tag.renderOrder = 4; g.add(tag);
      // Neck, collar, spray head and the cap that lifts.
      const cyl = (r0: number, r1: number, h: number, y: number, m: T.Material, to: T.Object3D = g) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 56), m); k.position.y = y; to.add(k); return k; };
      cyl(0.25, 0.27, 0.1, H + 0.03, gold); cyl(0.29, 0.29, 0.035, H + 0.1, gold);
      cyl(0.15, 0.17, 0.2, H + 0.2, gold); cyl(0.17, 0.17, 0.07, H + 0.33, gold);
      const cap = new THREE.Group(); g.add(cap);
      const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x2a0f1e, metalness: 0.25, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, envMap: env, envMapIntensity: 1.35 });
      const block = new THREE.Mesh(slab(0.74, 0.56, 0.52, 0.07, 0.05), lacquer); block.position.y = H + 0.17; cap.add(block);
      const band = new THREE.Mesh(slab(0.78, 0.09, 0.56, 0.02, 0.02), gold); band.position.y = H + 0.12; cap.add(band);
      const venus = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: paint(THREE, 256, 256, (x) => { x.strokeStyle = "#EBC67E"; x.lineWidth = 15; x.lineCap = "round"; x.beginPath(); x.arc(128, 88, 50, 0, 7); x.moveTo(128, 140); x.lineTo(128, 226); x.moveTo(90, 186); x.lineTo(166, 186); x.stroke(); }) }));
      venus.position.set(0, H + 0.47, 0.267); venus.renderOrder = 5; cap.add(venus);
      // The table: a soft shade and the coloured light that comes out of the scent.
      const shade = contactShadow(THREE, 3, 1.5, 0.75); shade.position.y = 0.002; g.add(shade);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.7), new THREE.MeshBasicMaterial({ map: softDot(THREE), color: cols[1], transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.set(0.3, 0.004, 0.55); g.add(pool);
      // The mist of a spray.
      const N = 260, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel: number[][] = [];
      for (let i = 0; i < N; i++) { const c = cols[i % 3]!; col.set([c.r * 0.6 + 0.4, c.g * 0.6 + 0.4, c.b * 0.6 + 0.4], i * 3); vel.push([0, 0, 0]); pos[i * 3 + 1] = -9; }
      const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); mg.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const mist = new THREE.Points(mg, new THREE.PointsMaterial({ map: softDot(THREE), size: 0.14, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); mist.frustumCulled = false; mist.renderOrder = 7; g.add(mist);
      let ry = -0.38, spin = 0, idle = 0, wait = 0.45, act = 99, sprayed = true, moved = 0;
      const spray = () => { if (act < 3.2) return; act = 0; sprayed = false; };
      const press = () => { moved = 0; }, tap = () => { if (moved < 8) spray(); };
      renderer.domElement.addEventListener("pointerdown", press); renderer.domElement.addEventListener("click", tap);
      const ease = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
      return {
        drag: (dx, dy) => { moved += Math.abs(dx) + Math.abs(dy); ry += dx * 0.011; spin = dx * 0.011; idle = 2.5; },
        frame: (dt, t) => {
          // From the table to the lifted cap, with air all round.
          const d = fitDistance(camera, 2.5, 3.45, 1.04); camera.position.set(0, 1.75, d); camera.lookAt(0, 1.42, 0);
          if (!reduce) u.t.value = t;
          idle = Math.max(0, idle - dt); spin *= 0.94;
          const sway = reduce || idle ? 0 : Math.sin(t * 0.5) * 0.4;
          g.rotation.y += (ry + sway - g.rotation.y) * Math.min(1, dt * 5);
          u.tilt.value += (-spin * 1.1 - u.tilt.value) * Math.min(1, dt * 4);
          wait -= dt; if (wait < 0 && u.level.value < FULL) u.level.value = Math.min(FULL, u.level.value + dt * 0.55);
          act += dt;
          const up = ease(act / 0.6) - ease((act - 2.5) / 0.7); cap.position.y = up * 0.5; cap.position.x = up * 0.06; cap.rotation.z = -up * 0.14;
          if (act > 0.75 && !sprayed) { sprayed = true; for (let i = 0; i < N; i++) { pos.set([0.12, H + 0.33, 0.1], i * 3); const a = (Math.random() - 0.5) * 1.1, b = (Math.random() - 0.35) * 0.9, s = 0.5 + Math.random() * 1.5; vel[i] = [Math.cos(a) * s * 0.85, b * s, Math.sin(a) * s + 0.5]; } }
          const age = act - 0.75; const mm = mist.material as T.PointsMaterial; mm.opacity = age > 0 && age < 2.6 ? 0.85 * Math.min(1, age * 6) * (1 - age / 2.6) : 0; mm.size = 0.1 + Math.max(0, age) * 0.11;
          if (age > 0 && age < 2.6) { for (let i = 0; i < N; i++) { const v = vel[i]!; for (let k = 0; k < 3; k++) { pos[i * 3 + k]! += v[k]! * dt; v[k]! *= 1 - dt * 1.7; } } mg.attributes.position!.needsUpdate = true; }
        },
        dispose: () => { renderer.domElement.removeEventListener("pointerdown", press); renderer.domElement.removeEventListener("click", tap); env.dispose(); wall.dispose(); },
      };
    }, { fov: 28, fail: () => setOk(false) });
  }, [sign]);
  if (!ok) return null;
  return (
    <figure className={cn("flex flex-col items-center", className)}>
      <div ref={host} role="img" aria-label={`${label}: ${notes.join(", ")}`} className="aspect-[4/5] w-full max-w-[380px] overflow-hidden rounded-3xl bg-[#17101C]" />
      <figcaption className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[14px]">
        {notes.slice(0, 3).map((n, i) => <span key={n} className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full border border-black/10" style={{ background: NOTES[sign][2 - i] }} />{n}</span>)}
      </figcaption>
    </figure>
  );
}
