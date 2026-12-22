"use client";
// The four peaks as a map in relief at night: gold contour lines, a path that climbs from one top to the next, a lamp where you are.
import { useEffect, useRef, useState } from "react";
import { mountStage } from "@/lib/stage3d";
import { nameTag, stars } from "@/lib/stage3d-kit";

/** Where the tops stand (x, z), how high and how wide. The third is the highest, as in most lives. */
const TOPS = [[-2.45, 0.35, 1.05, 0.62], [-0.95, -0.45, 1.5, 0.66], [0.75, 0.2, 1.95, 0.72], [2.4, -0.3, 1.6, 0.8]] as const;
const grain = (x: number, z: number) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x: number, z: number) => { const a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (grain(a, b) * (1 - p) + grain(a + 1, b) * p) * (1 - q) + (grain(a, b + 1) * (1 - p) + grain(a + 1, b + 1) * p) * q; };
/** Rocky crests: folded noise, so the ground breaks in ridges and not in waves. */
const rock = (x: number, z: number) => { let s = 0, k = 0.5, f = 1.7; for (let i = 0; i < 4; i++) { s += (1 - Math.abs(noise(x * f + 7, z * f + 3) * 2 - 1)) * k; k *= 0.5; f *= 2.1; } return s; };
function height(x: number, z: number) {
  let h = 0;
  for (const [a, b, t, w] of TOPS) { const r = Math.hypot(x - a, (z - b) * 1.15) / w; h += t * 0.94 * Math.exp(-Math.pow(r, 1.3)); }
  const edge = Math.min(1, Math.max(0, (3.9 - Math.abs(x)) / 0.9)) * Math.min(1, Math.max(0, (1.9 - Math.abs(z)) / 0.7));
  return (h * (0.74 + 0.36 * rock(x, z)) + rock(x + 5, z) * 0.13) * edge;
}

export function PeaksStage({ numbers, current, along, picked, onPick, label }: { numbers: number[]; current: number; /** 0…1 inside the current peak */ along: number; picked: number; onPick: (i: number) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null), pick = useRef(picked), cb = useRef(onPick);
  const [off, setOff] = useState(false);
  pick.current = picked; cb.current = onPick;
  const key = `${numbers.join("-")}|${current}|${along.toFixed(2)}`;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const world = new THREE.Group(); scene.add(world);
      const sky = stars(THREE, 260, 26, 0.3); scene.add(sky);
      const geo = new THREE.PlaneGeometry(7.8, 3.8, 260, 128); geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position!;
      for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
      geo.computeVertexNormals();
      const u = { lit: { value: new THREE.Vector3(0, 0, 0) }, k: { value: 1 } };
      const land = new THREE.Mesh(geo, new THREE.ShaderMaterial({
        uniforms: u, transparent: true, side: THREE.DoubleSide,
        vertexShader: "varying vec3 w; varying vec3 n; void main(){ w = position; n = normalize(normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `uniform vec3 lit; varying vec3 w; varying vec3 n;
          void main(){
            float h = w.y, l = max(0., dot(normalize(n), normalize(vec3(-.55,.62,.5))));
            vec3 c = mix(vec3(.022,.014,.04), vec3(.15,.062,.125), smoothstep(0.,1.9,h));
            c = c*(.22 + 1.5*l) + vec3(.95,.72,.42)*pow(l,4.)*.13*smoothstep(.2,1.4,h);
            float f = h*9., d = fwidth(f), line = 1. - smoothstep(0., 1.5, abs(fract(f-.5)-.5)/max(d,.0001));
            float big = 1. - smoothstep(0., 1.5, abs(fract(f/5.-.5)-.5)/max(d/5.,.0001));
            line *= smoothstep(.05,.16,h)*(1.-smoothstep(.5,1.,d));
            c = mix(c, vec3(.88,.68,.38), clamp(line*.3 + big*.4*smoothstep(.05,.16,h), 0., .8));
            float near = exp(-pow(length(w.xz-lit.xz)/.62,2.));
            c += vec3(1.,.76,.42)*near*(.035 + line*.4);
            float a = smoothstep(3.9,3.1,abs(w.x))*smoothstep(1.9,1.35,abs(w.z));
            gl_FragColor = vec4(pow(c, vec3(.4545*1.05)), a);
          }`,
      }));
      world.add(land);
      // The path: over the four tops, a hair above the ground.
      const stops = [[-3.35, 0.95], ...TOPS.map(([x, z]) => [x, z]), [3.35, 0.35]];
      const curve = new THREE.CatmullRomCurve3(stops.map(([x, z]) => new THREE.Vector3(x, 0, z)));
      const N = 240, pts = Array.from({ length: N + 1 }, (_, i) => { const v = curve.getPoint(i / N); v.y = height(v.x, v.z) + 0.035; return v; });
      const nearest = TOPS.map(([x, z]) => pts.reduce((b, v, i) => (Math.hypot(v.x - x, v.z - z) < Math.hypot(pts[b]!.x - x, pts[b]!.z - z) ? i : b), 0));
      const starts = [0, ...nearest.slice(0, 3).map((a, i) => Math.round((a + nearest[i + 1]!) / 2)), N];
      const here = Math.round(starts[current]! + (starts[current + 1]! - starts[current]!) * Math.min(1, along));
      const tube = (a: number, b: number, r: number, c: number, o: number) => {
        if (b - a < 2) return;
        const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(a, b + 1)), (b - a) * 2, r, 8), new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o }));
        m.renderOrder = 2; world.add(m);
      };
      tube(0, here, 0.022, 0xffe0a0, 1); tube(here, N, 0.011, 0xc6a15b, 0.6);
      const lamp = new THREE.Group();
      lamp.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 16), new THREE.MeshBasicMaterial({ color: 0xfff4d6 })));
      const glowMap = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,226,160,1)"); g.addColorStop(0.3, "rgba(255,190,100,.4)"); g.addColorStop(1, "rgba(255,170,80,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      lamp.add(glow); lamp.position.copy(pts[here]!).add(new THREE.Vector3(0, 0.07, 0)); world.add(lamp);
      // A flag with the number on every top.
      const flags = TOPS.map(([x, z], i) => {
        const g = new THREE.Group(); g.position.set(x, height(x, z), z);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 8), new THREE.MeshBasicMaterial({ color: 0xc6a15b })); pole.position.y = 0.14; g.add(pole);
        const tag = nameTag(THREE, String(numbers[i]), 0.34, "#FFE9B8"); tag.position.y = 0.44; g.add(tag);
        world.add(g); return { g, tag };
      });
      let spin = 0, push = 0, sx = 0, moved = 0, look = NaN;
      const ray = new THREE.Raycaster(), at = new THREE.Vector2();
      u.lit.value.set(TOPS[pick.current]![0], 0, TOPS[pick.current]![1]);
      return {
        frame(dt, t) {
          push *= 0.93; sx = Math.max(-0.75, Math.min(0.75, sx + push));
          if (!reduce) spin = Math.sin(t * 0.16) * 0.13;
          world.rotation.y = spin + sx; sky.rotation.y = t * 0.004;
          const [x, z] = TOPS[pick.current]!, a = camera.aspect, narrow = a < 1.5, far = narrow ? 7.9 : 7.6;
          // A phone does not hold the whole range: the view walks to the chosen top.
          const to = narrow ? x * 0.62 : 0; look = Number.isNaN(look) || reduce ? to : look + (to - look) * Math.min(1, dt * 3);
          camera.position.set(look, 1.2 + far * 0.3, far); camera.lookAt(look, 1.02, 0);
          u.lit.value.x += (x - u.lit.value.x) * Math.min(1, dt * 5); u.lit.value.z += (z - u.lit.value.z) * Math.min(1, dt * 5);
          glow.scale.setScalar(0.72 + (reduce ? 0 : Math.sin(t * 2.4) * 0.1));
          flags.forEach((f, i) => { const s = i === pick.current ? 1.35 : 0.92; f.g.scale.y += (s - f.g.scale.y) * 0.1; f.tag.material.opacity = i === pick.current ? 1 : 0.72; f.tag.scale.set(0.34 * 6.4 * (s > 1 ? 1.25 : 0.95), (0.34 * (s > 1 ? 1.25 : 0.95)) / f.g.scale.y, 1); });
        },
        drag(dx) { push = dx * 0.0016; moved += Math.abs(dx); },
        point(x, y, down) { at.set(x, y); if (!down) return; },
        release() {
          if (moved < 6) {
            ray.setFromCamera(at, camera);
            const hit = ray.intersectObject(land)[0];
            if (hit) { const q = world.worldToLocal(hit.point.clone()); const i = TOPS.reduce((b, [x, z], k) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(q.x - TOPS[b]![0], q.z - TOPS[b]![1]) ? k : b), 0); cb.current(i); }
          }
          moved = 0;
        },
        dispose() { void renderer; },
      };
    }, { fov: 30, z: 7, fail: () => setOff(true) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (off) return null;
  return <div ref={box} role="img" aria-label={label} className="absolute inset-0" />;
}
