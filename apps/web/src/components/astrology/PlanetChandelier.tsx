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
import { fitDistance, goldMaterial, softDot } from "@/lib/stage3d-kit";

const BODY = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const, GL = ["☉", "☽", "☿", "♀", "♂", "♃", "♄"], TINT = ["#FFC23D", "#DCE8FF", "#5FE0BE", "#FF6E9C", "#FF4A33", "#A86BFF", "#D0A85C"], LEN = [0.62, 0.5, 0.4, 0.72, 0.46, 0.66, 0.56];

/** Drops that would touch each other are moved apart a little (the text below keeps the true degree). */
function apart(lon: number[], gap = 17): number[] { const o = lon.map((l, i) => ({ i, a: l })); for (let k = 0; k < 60; k++) { let moved = false; o.sort((x, y) => x.a - y.a); for (let j = 0; j < o.length; j++) { const p = o[j]!, q = o[(j + 1) % o.length]!, d = (((q.a - p.a) % 360) + 360) % 360; if (d < gap - 0.05) { const m = (gap - d) / 2; p.a -= m; q.a += m; moved = true; } } if (!moved) break; } const out = [...lon]; for (const x of o) out[x.i] = x.a; return out; }

export function PlanetChandelier() {
  const t = useTranslations("PlanetChandelier"), tb = useTranslations("Astrology.bodies"), ts = useTranslations("Signs"), tp = useTranslations("Planets");
  const { chart } = useMyChart();
  const [mine, setMine] = useState(true), [lon, setLon] = useState<number[] | null>(null), [pick, setPick] = useState(3), [off, setOff] = useState(false), own = !!chart && mine;
  useEffect(() => { let stop = false; void import("@hov/astro").then((A) => { if (stop) return; const now = new Date(), c = own ? (chart as unknown as Record<string, { longitude: number } | undefined>) : null; setLon(BODY.map((b) => c?.[b.toLowerCase()]?.longitude ?? A.eclipticLongitude(b, now))); }); return () => { stop = true; }; }, [chart, own]);
  const box = useRef<HTMLDivElement>(null), live = useRef({ lon: [0, 50, 100, 150, 200, 250, 300], pick }); if (lon) live.current.lon = apart(lon); live.current.pick = pick;
  const ready = !!lon;
  useEffect(() => {
    const el = box.current; if (!el || !ready) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer), gold = goldMaterial(THREE, env, 0.2), all = new THREE.Group(), dot = softDot(THREE), FLOOR = -1.5; scene.environment = env; scene.add(all);
      const l = new THREE.PointLight("#ffdca6", 12, 9), lamp = new THREE.PointLight("#ffffff", 0, 3.4); l.position.set(0, 0.7, 0.4); scene.add(l, lamp, new THREE.HemisphereLight("#cfd6ff", "#2b1420", 0.6));
      const lathe = (p: number[][], m: T.Material, n = 48) => new THREE.Mesh(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a!, b!)), n), m);
      all.add(lathe([[0, 2.4], [0.018, 2.4], [0.018, 1.36], [0.07, 1.3], [0.11, 1.2], [0.05, 1.1], [0.05, 1], [0.16, 0.9], [0.2, 0.78], [0.12, 0.64], [0.05, 0.55], [0.05, 0.36], [0.13, 0.26], [0.16, 0.14], [0.09, 0.02], [0.03, -0.06], [0, -0.1]], gold));
      const R = 1.32, ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.034, 18, 160), gold); ring.rotation.x = Math.PI / 2; ring.position.y = 0.36; const ring2 = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 10, 160), gold); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.27; const up = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.02, 14, 90), gold); up.rotation.x = Math.PI / 2; up.position.y = 0.92; all.add(ring, ring2, up);
      const glass = (c: string, o: number) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.03, envMap: env, envMapIntensity: 2.6, transparent: true, opacity: o, flatShading: true, clearcoat: 1, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.18 }), white = glass("#f3f6ff", 0.62), bead = new THREE.OctahedronGeometry(0.036, 0);
      // Chains of clear crystals: from the small ring to the big one, and little drops all around.
      const pts: [number, number, number, number][] = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.2832; for (let j = 1; j < 15; j++) { const u = j / 15, r = 0.56 + (R - 0.56) * u; pts.push([Math.cos(a) * r, 0.92 - 0.56 * u - Math.sin(u * Math.PI) * 0.2, Math.sin(a) * r, 0.75]); } } for (let k = 0; k < 72; k++) { const a = (k / 72) * 6.2832; pts.push([Math.cos(a) * R, 0.2, Math.sin(a) * R, 1.15]); if (k % 2) pts.push([Math.cos(a) * R, 0.12, Math.sin(a) * R, 0.8]); }
      const inst = new THREE.InstancedMesh(bead, white, pts.length), o = new THREE.Object3D(); pts.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.set(p[3], p[3] * 1.35, p[3]); o.rotation.y = i * 1.3; o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); all.add(inst);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.2832, x = Math.cos(a) * R, z = Math.sin(a) * R, c = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.17, 20), new THREE.MeshStandardMaterial({ color: "#fff3dc", emissive: "#ffcf8a", emissiveIntensity: 0.35, roughness: 0.6 })); c.position.set(x, 0.49, z); const cup = lathe([[0, 0], [0.03, 0], [0.065, 0.045], [0.055, 0.045], [0.02, 0.012]], gold, 24); cup.position.set(x, 0.38, z); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: "#ffc878", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.scale.set(0.2, 0.3, 1); f.position.set(x, 0.63, z); f.userData.k = k; all.add(c, cup, f); }
      // The coloured crystals: cut glass drawn by hand (facets, a bright edge, sparks), so that it can really be lit from inside.
      const cut = (c: string) => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(c) }, lit: { value: 0 }, t: { value: 0 } }, vertexShader: "varying vec3 n, w, o, k; void main(){ o = position; n = normalize(mat3(modelMatrix)*normal); vec4 p = modelMatrix*vec4(position, 1.); w = p.xyz; k = normal; gl_Position = projectionMatrix*viewMatrix*p; }",
        fragmentShader: `varying vec3 n, w, o, k; uniform vec3 c; uniform float lit, t;
          float hh(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.7)))*43758.5); }
          void main(){ vec3 N = normalize(n), V = normalize(cameraPosition-w), F = floor(k*7.+.5); float f = hh(F), nv = max(dot(N, V), 0.), rim = pow(1.-nv, 2.4);
            // What is seen through a facet: another facet, darker or lighter, that changes as the drop turns.
            float in1 = .5+.5*sin(dot(N, vec3(9.1, 5.3, 7.7))+f*6.3), in2 = .5+.5*sin(dot(reflect(-V, N), vec3(6., 11., 4.))+o.y*9.);
            vec3 deep = c*c*.34, col = mix(deep, c*.92, in1*.62+in2*.3); col = mix(col, c*1.15+.10, smoothstep(.80, 1., in2)*.55); col += vec3(1.)*rim*.34;
            float s1 = pow(max(dot(reflect(-normalize(vec3(.5, .9, .7)), N), V), 0.), 26.), s2 = pow(max(dot(reflect(-normalize(vec3(-.8, .3, .6)), N), V), 0.), 40.); col += vec3(1., .96, .9)*(s1*.62+s2*.45);
            float core = exp(-dot(o*vec3(5.2, 3.1, 5.2), o*vec3(5.2, 3.1, 5.2))); float beat = .86+.14*sin(t*3.2);
            col = mix(col*.82, col*1.25+c*(.55+1.15*core)*beat+vec3(1., .97, .92)*core*.62*beat, lit); gl_FragColor = vec4(pow(clamp(col, 0., 1.), vec3(.74)), 1.); }` });
      const drops = BODY.map((_, i) => {
        const g = new THREE.Group(), b = new THREE.LatheGeometry([[0, 0.34], [0.035, 0.285], [0.08, 0.17], [0.135, 0.02], [0.148, -0.07], [0.112, -0.17], [0.05, -0.25], [0, -0.285]].map(([x, y]) => new THREE.Vector2(x, y)), 10).toNonIndexed(); b.computeVertexNormals();
        const mt = cut(TINT[i]!), m = new THREE.Mesh(b, mt), L = LEN[i]!, big = i === 3 ? 1.18 : 1; m.position.y = -L; const w = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, L - 0.32), gold), cap = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), gold); w.position.y = -(L - 0.32) / 2; cap.position.y = -L + 0.35 * big;
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: TINT[i], transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.y = -L; s.scale.setScalar(0.7);
        // The cone of light that falls from the crystal to the floor.
        const bh = 0.34 - L - FLOOR, cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.44, bh, 40, 1, true), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(TINT[i]) }, o: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: "varying float y; varying vec3 n, v; void main(){ y = uv.y; vec4 p = modelViewMatrix*vec4(position, 1.); n = normalMatrix*normal; v = -p.xyz; gl_Position = projectionMatrix*p; }", fragmentShader: "varying float y; varying vec3 n, v; uniform vec3 c; uniform float o; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 1.6); gl_FragColor = vec4(c, o*e*(.10+.50*y*y)); }" })); cone.position.y = -L - bh / 2;
        g.add(m, w, cap, s, cone); g.userData = { i, m, mt, s, cone, big, a: null, lit: 0, flash: 0 }; all.add(g); return g; });
      // The floor: dark polish, and under every crystal its own light, broken as light through cut glass is.
      const floor = new THREE.Mesh(new THREE.CircleGeometry(2.3, 90), new THREE.MeshBasicMaterial({ map: softDot(THREE, [[0, "rgba(96,64,84,.75)"], [0.55, "rgba(52,32,48,.5)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR - 0.01; scene.add(floor);
      const pools = BODY.map((_, i) => { const m = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(TINT[i]) }, o: { value: 0.4 }, t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
        fragmentShader: "varying vec2 u; uniform vec3 c; uniform float o, t; void main(){ float r = length(u), a = atan(u.y, u.x); float ray = .55+.45*sin(a*10.+t*.5)*sin(a*3.-t*.3), k = smoothstep(1., .05, r); float ring = exp(-pow((r-.34-.05*sin(a*5.+t))/.07, 2.)); gl_FragColor = vec4(mix(c, vec3(1.), .25*k*k*o), o*(k*k*(.45+.55*ray)+ring*.45*k)); }" }), p = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), m); p.rotation.x = -Math.PI / 2; p.position.y = FLOOR; scene.add(p); return p; });
      const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let spin = 0.12, moved = 0, was = 0, last = -1, bring = 0;
      return {
        frame: (dt, now) => {
          // Everything stays in the picture: the hook above, the lights on the floor below, the ring at the sides.
          if (camera.aspect !== was) { was = camera.aspect; const d = fitDistance(camera, 3.35, 3.5, 1.08) + 0.6; camera.position.set(0, d * 0.1, d); camera.lookAt(0, -0.1, 0); }
          const cur = live.current.pick; if (cur !== last) { if (last >= 0) { drops[cur]!.userData.flash = 1; bring = 1.6; } last = cur; }
          // The chosen crystal comes to the front.
          if (bring > 0 && drops[cur]!.userData.a !== null) { bring -= dt; let d = (drops[cur]!.userData.a as number) - Math.PI / 2 - all.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); all.rotation.y += d * Math.min(1, dt * (reduce ? 20 : 3.4)); spin = 0; } else if (!reduce) all.rotation.y += spin * dt; spin += ((reduce ? 0 : 0.1) - spin) * Math.min(1, dt * 0.9);
          for (const c of all.children) if (c.userData.k !== undefined && c.type === "Sprite") { const f = reduce ? 1 : 0.92 + Math.sin(now * 9 + (c.userData.k as number) * 2.1) * 0.05 + Math.sin(now * 17 + (c.userData.k as number)) * 0.04; c.scale.set(0.2 * f, 0.3 * f, 1); }
          drops.forEach((g, i) => {
            const to = (-live.current.lon[i]! * Math.PI) / 180, u = g.userData; if (u.a === null) u.a = to; let d = to - u.a; d = Math.atan2(Math.sin(d), Math.cos(d)); u.a += d * Math.min(1, dt * 2.5); g.position.set(Math.cos(u.a) * R, 0.34, Math.sin(u.a) * R);
            const on = cur === i; u.lit += ((on ? 1 : 0) - u.lit) * Math.min(1, dt * 5); u.flash = Math.max(0, u.flash - dt * 0.75); const blink = u.flash > 0 && !reduce ? 0.5 + 0.5 * Math.cos(u.flash * 25) : 1, lit = u.lit * (u.flash > 0 ? 0.35 + 0.9 * blink : 1), beat = reduce ? 1 : 0.9 + 0.1 * Math.sin(now * 3.2);
            const mt = u.mt as T.ShaderMaterial; mt.uniforms.lit!.value = lit; mt.uniforms.t!.value = now; const m = u.m as T.Mesh; m.rotation.y += dt * (on ? 1.1 : 0.25); m.scale.setScalar(u.big * (1 + 0.16 * u.lit)); const sp = u.s as T.Sprite; sp.material.opacity = 0.14 + 0.86 * lit * beat; sp.scale.setScalar(0.62 + 0.95 * lit); (u.cone as T.Mesh<T.BufferGeometry, T.ShaderMaterial>).material.uniforms.o!.value = lit * beat; g.rotation.z = reduce ? 0 : Math.sin(now * 0.9 + i) * 0.03;
            const w = all.rotation.y, x = Math.cos(u.a - w) * R, z = Math.sin(u.a - w) * R, p = pools[i]!, pm = p.material; p.position.set(x, FLOOR + i * 0.001, z); p.scale.setScalar(0.72 + 0.75 * u.lit); pm.uniforms.o!.value = 0.3 + 1.0 * lit * beat; pm.uniforms.t!.value = reduce ? 0 : now;
            if (on) { lamp.color.set(TINT[i]!); lamp.position.set(x, 0.34 - LEN[i]!, z + 0.12); lamp.intensity = 7 * lit * beat; }
          }); l.intensity += ((bring > 0 ? 6 : 11) - l.intensity) * Math.min(1, dt * 3); },
        drag: (dx) => { all.rotation.y += dx * 0.007; spin = dx * 0.25; bring = 0; moved += Math.abs(dx); },
        point: (x, y, down) => { if (down) v.set(x, y); },
        release: () => { if (moved < 7) { ray.setFromCamera(v, camera); const hit = ray.intersectObjects(drops, true).find((h) => h.object.type === "Mesh"); let u: T.Object3D | null = hit?.object ?? null; while (u && u.userData.i === undefined) u = u.parent; if (u) setPick(u.userData.i as number); } moved = 0; },
      };
    }, { fov: 36, z: 5.4, fail: () => setOff(true) });
  }, [ready]);
  const z = lon ? toZodiac(lon[pick]!) : null, b = BODY[pick]!;
  return (
    <div className="grid items-center overflow-hidden rounded-[22px] bg-[radial-gradient(70%_60%_at_40%_30%,#3a2233,#0B070C)] text-[#F6EBDD] md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      {!off && <div ref={box} role="img" aria-label={t("title")} className="h-[460px] sm:h-[520px] md:h-[640px]" />}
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
