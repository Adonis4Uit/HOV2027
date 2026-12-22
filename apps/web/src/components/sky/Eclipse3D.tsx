"use client";
// 3D idea 15 (approved 22/12): an eclipse seen from space. The Moon crosses the line between the Sun and the Earth (or the shadow
// of the Earth), the shadow travels over the globe, and a small window shows what we see from the ground. Sizes and
// distances are drawn closer than they are: the scene says so.
import { useEffect, useRef, useState } from "react";
import { mountStage, PLANET_MAPS } from "@/lib/stage3d";
import type { EclipseKind } from "@/lib/eclipses";
import { cn } from "@/lib/cn";

type Labels = { play: string; stop: string; slider: string; sun: string; earth: string; moon: string; seen: string; scale: string; hint: string };
/** How far from the perfect line the Moon passes (scene units), so that each kind of eclipse looks like itself. */
const OFF: Record<EclipseKind, number> = { "total-solar": 0.12, "annular-solar": 0.1, "hybrid-solar": 0.06, "partial-solar": 0.86, "total-lunar": 0.08, "partial-lunar": 0.52, "penumbral-lunar": 0.84 };
const EARTH_R = 0.72, MOON_R = 0.24, DIST = 2.1;

export function Eclipse3D({ kind, labels: t, className }: { kind: EclipseKind; labels: Labels; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0.5);
  const [play, setPlay] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const st = useRef({ p: 0.5, kind });
  st.current.kind = kind;
  st.current.p = p;
  const solar = kind.endsWith("solar");

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera }) => {
      camera.position.set(0, 2.6, 7.2); camera.lookAt(0, 0.12, 0);
      const root = new THREE.Group();
      scene.add(root);
      // The Sun, to the left.
      const cv = document.createElement("canvas"); cv.width = cv.height = 256;
      const cx = cv.getContext("2d")!, gr = cx.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, "#FFFDF0"); gr.addColorStop(0.3, "#FFE9A8"); gr.addColorStop(0.42, "rgba(255,190,90,.65)"); gr.addColorStop(1, "rgba(255,150,50,0)");
      cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
      const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthWrite: false }));
      sun.scale.set(2.9, 2.9, 1); sun.position.set(-3.5, 0, 0); root.add(sun);
      const vs = "varying vec3 vn; varying vec3 vp; varying vec2 vu; void main(){ vu = uv; vec4 w = modelMatrix * vec4(position,1.0); vp = (inverse(rootM) * w).xyz; vn = normalize(mat3(inverse(rootM)) * mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }".replace("varying vec3 vn;", "uniform mat4 rootM; varying vec3 vn;");
      const rootM = { value: root.matrixWorld };
      // Sunlight comes along +x. `c` is the body that casts the shadow; its core (umbra) and soft edge (penumbra) are round the line behind it.
      const earthU = { rootM, map: { value: null as unknown }, has: { value: 0 }, c: { value: new THREE.Vector3(9, 9, 9) }, on: { value: 1 }, core: { value: 0.07 }, soft: { value: 0.42 }, deep: { value: 0.97 } };
      const earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R, 72, 48), new THREE.ShaderMaterial({
        uniforms: earthU, vertexShader: vs,
        fragmentShader: "uniform sampler2D map; uniform float has, on, core, soft, deep; uniform vec3 c; varying vec3 vn; varying vec3 vp; varying vec2 vu; void main(){ vec3 col = mix(vec3(.10,.24,.42), texture2D(map, vu).rgb, has); float d = dot(normalize(vn), vec3(-1.,0.,0.)); float day = smoothstep(-.12,.3,d); float r = length(vp.yz - c.yz); float sh = on * (vp.x > c.x ? 1. : 0.) * (deep * (1. - smoothstep(core, core + .035, r)) + (1. - deep) * 0. + .55 * (1. - smoothstep(core, soft, r))); vec3 o = col * (day * 1.35 * (1. - min(.985, sh)) + .05); float rim = pow(1. - abs(d), 3.) * .10; gl_FragColor = vec4(pow(o, vec3(.82)) + rim * vec3(.4,.6,1.) * day, 1.); }",
      }));
      const spin = new THREE.Group(); spin.rotation.z = -0.41; spin.add(earth); root.add(spin);
      const moonU = { rootM, map: { value: null as unknown }, has: { value: 0 }, red: { value: 1 } };
      const moon = new THREE.Mesh(new THREE.SphereGeometry(MOON_R, 48, 32), new THREE.ShaderMaterial({
        uniforms: moonU, vertexShader: vs,
        fragmentShader: "uniform sampler2D map; uniform float has, red; varying vec3 vn; varying vec3 vp; varying vec2 vu; void main(){ vec3 col = mix(vec3(.62,.61,.64), texture2D(map, vu).rgb, has); float d = dot(normalize(vn), vec3(-1.,0.,0.)); float day = smoothstep(-.1,.25,d); float r = length(vp.yz); float um = red * (1. - smoothstep(.44,.50,r)); float pe = red * (1. - smoothstep(.48,.86,r)); vec3 lit = col * (day * 1.12 * (1. - .55*pe) + .05); vec3 cop = col * vec3(1.05,.34,.16) * (day * .85 + .07); gl_FragColor = vec4(mix(lit, cop, um), 1.); }",
      }));
      root.add(moon);
      const tl = new THREE.TextureLoader().setCrossOrigin("anonymous");
      tl.load(PLANET_MAPS + "earth.jpg", (x) => { earthU.map.value = x; earthU.has.value = 1; });
      tl.load(PLANET_MAPS + "moon.jpg", (x) => { moonU.map.value = x; moonU.has.value = 1; });
      // The path of the Moon and the shadow in space.
      const pts: InstanceType<typeof THREE.Vector3>[] = [];
      for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * DIST, 0, Math.sin(a) * DIST)); }
      const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xc6a15b, transparent: true, opacity: 0.35 }));
      root.add(path);
      const cone = (r0: number, r1: number, len: number, op: number) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }));
        m.rotation.z = -Math.PI / 2; root.add(m); return m;
      };
      const umbra = cone(MOON_R, 0.06, 1, 0.42), halfS = cone(MOON_R, 0.4, 1, 0.16), eUmbra = cone(EARTH_R * 0.98, 0.46, 2.7, 0.4);
      let ry = 0.72, rx = 0;
      return {
        drag: (dx, dy) => { ry += dx * 0.006; rx = Math.max(-0.6, Math.min(0.7, rx + dy * 0.004)); },
        frame: () => {
          const far = camera.aspect < 1.2 ? 1.42 : 1.08; // a narrow phone stands further back, so all three fit
          camera.position.set(0, 2.6 * far, 7.2 * far); camera.lookAt(0, -0.05, 0);
          const s = st.current, sol = s.kind.endsWith("solar"), a = (s.p - 0.5) * 0.95;
          const mx = sol ? -Math.cos(a) * DIST : Math.cos(a) * DIST, mz = Math.sin(a) * DIST * (sol ? 1 : -1), my = OFF[s.kind];
          moon.position.set(mx, my, mz); path.position.y = my;
          earthU.c.value.copy(moon.position); earthU.on.value = sol ? 1 : 0; moonU.red.value = sol ? 0 : 1;
          earthU.core.value = s.kind === "annular-solar" ? 0.1 : s.kind === "partial-solar" ? 0 : 0.075;
          earthU.deep.value = s.kind === "annular-solar" ? 0.55 : s.kind === "partial-solar" ? 0 : 0.97;
          umbra.visible = halfS.visible = sol; eUmbra.visible = !sol;
          if (sol) { const L = -mx - 0.45; umbra.scale.y = halfS.scale.y = L; umbra.position.set(mx + L / 2, my, mz); halfS.position.copy(umbra.position); } else eUmbra.position.set(1.35, 0, 0);
          earth.rotation.y = 1.2 + s.p * 0.7;
          root.rotation.set(rx, ry, 0); root.updateMatrixWorld(true);
        },
      };
    }, { fail: () => setWebgl(false), fov: 30 });
  }, []);
  // It plays once when it comes into view for a new eclipse.
  useEffect(() => {
    const el = host.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) { setP(0.5); return; }
    setP(0);
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { io.disconnect(); setPlay(true); } }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [kind]);
  useEffect(() => {
    if (!play) return;
    let raf = 0, last = 0;
    const go = (now: number) => {
      const dt = last ? now - last : 16; last = now;
      const n = Math.min(1, st.current.p + dt / 9000);
      st.current.p = n; setP(n);
      if (n < 1) raf = requestAnimationFrame(go); else setPlay(false);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [play]);

  // From the ground: the disc that covers (Sun) or the shadow that crosses (Moon).
  const x = (p - 0.5) * 3.4;
  // How far the shadow of the Earth passes from the middle of the Moon, as seen from the ground.
  const miss = kind === "penumbral-lunar" ? 84 : kind === "partial-lunar" ? 50 : 6;
  const R = 30, mr = kind === "annular-solar" ? 27 : 31, my = kind === "partial-solar" ? -24 : 0;
  const cover = Math.max(0, 1 - Math.hypot(x * 34, my) / 60);
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-white/10 bg-[#05060B]", className)}>
      <div className="relative">
        {webgl && <div ref={host} role="img" aria-label={`${t.sun} · ${t.moon} · ${t.earth}`} className="aspect-square w-full sm:aspect-[4/3]" />}
        <figure className="absolute right-3 bottom-3 w-[84px] rounded-xl border border-white/15 bg-black/60 p-2 text-center backdrop-blur">
          <svg viewBox="-50 -50 100 100" className="w-full rounded-lg" style={{ background: solar ? `rgb(${[58, 96, 138].map((c) => Math.round(c * (1 - cover * (kind === "total-solar" || kind === "hybrid-solar" ? 0.95 : 0.55)))).join(",")})` : "#070912" }} aria-hidden>
            {solar ? (
              <>
                {(kind === "total-solar" || kind === "hybrid-solar") && <circle r={R + 13} fill="#fff" opacity={Math.max(0, cover - 0.88) * 5} style={{ filter: "blur(5px)" }} />}
                <circle r={R} fill="#FFE08A" />
                <circle cx={x * 34} cy={my} r={mr} fill={cover > 0.6 ? "#05060B" : "#1c2f47"} />
              </>
            ) : (
              <>
                <defs><clipPath id="hov-ecl-moon"><circle r="26" /></clipPath></defs>
                <circle r="26" fill="#E9E6DD" />
                <g clipPath="url(#hov-ecl-moon)">
                  <circle cx={-x * 58} cy={-miss} r="98" fill="#000" opacity=".34" />
                  <circle cx={-x * 58} cy={-miss} r="52" fill="#7A2A14" opacity=".88" />
                </g>
              </>
            )}
          </svg>
          <figcaption className="mt-1 text-[9px] leading-tight text-white/70">{t.seen}</figcaption>
        </figure>
      </div>
      <div className="flex items-center gap-3 px-4 pt-2">
        <button type="button" onClick={() => { if (!play && p >= 1) { st.current.p = 0; setP(0); } setPlay((v) => !v); }} aria-label={play ? t.stop : t.play} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/20 hover:border-[#C9A46A]">{play ? "❚❚" : "▶"}</button>
        <input type="range" min={0} max={1000} value={Math.round(p * 1000)} aria-label={t.slider} onChange={(e) => { setPlay(false); setP(Number(e.target.value) / 1000); }} className="h-9 min-w-0 flex-1 accent-[#C6A15B]" />
      </div>
      <p className="px-4 pt-1 pb-3 text-[10px] leading-snug text-white/45">{t.hint} · {t.scale}</p>
    </div>
  );
}
