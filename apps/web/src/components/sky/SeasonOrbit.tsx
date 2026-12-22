"use client";
// 3D idea 44 (approved 22/12): the turn of the Earth round the Sun. The tilted globe makes the seasons, the ring behind it holds the
// twelve signs: the Sun «is in» the sign that stands on the other side. Slider and four buttons for solstices and equinoxes.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { SIGNS } from "@hov/astro/zodiac";
import { cn } from "@/lib/cn";
import { mountStage, PLANET_MAPS } from "@/lib/stage3d";

const D = Math.PI / 180, DAY = 864e5, R = 3, RING = 4.35;
const G = "♈♉♊♋♌♍♎♏♐♑♒♓";
/** Longitude of the Sun (low-precision formula of the Astronomical Almanac, good to a hundredth of a degree). */
const sunLon = (ms: number) => { const n = ms / DAY - 10957.5, g = (357.528 + 0.9856003 * n) * D; return (((280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) + 360) % 360; };
const DOORS = [["spring", 0], ["summer", 90], ["autumn", 180], ["winter", 270]] as const;

export function SeasonOrbit({ start, signs, signsIn, colours }: { start: string; signs: Record<string, string>; signsIn: Record<string, string>; colours: string[] }) {
  const t = useTranslations("SeasonOrbit");
  const fmt = useFormatter();
  const t0 = Date.parse(start);
  const [day, setDay] = useState(0);
  const [play, setPlay] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const host = useRef<HTMLDivElement>(null);
  const lon = sunLon(t0 + day * DAY);
  const live = useRef({ lon, day });
  live.current = { lon, day };
  // The four doors of the year that comes, to the day.
  const doors = useMemo(() => DOORS.map(([k, target]) => {
    let d = ((((target - sunLon(t0)) % 360) + 360) % 360) / 0.9856;
    for (let i = 0; i < 8; i++) d += ((((target - sunLon(t0 + d * DAY)) % 360) + 540) % 360 - 180) / 0.9856;
    return { k, d };
  }).sort((a, b) => a.d - b.d), [t0]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera }) => {
      const root = new THREE.Group();
      scene.add(root);
      const glow = document.createElement("canvas"); glow.width = glow.height = 256;
      const cx = glow.getContext("2d")!, gr = cx.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, "#FFFDF0"); gr.addColorStop(0.22, "#FFE9A8"); gr.addColorStop(0.34, "rgba(255,190,90,.6)"); gr.addColorStop(1, "rgba(255,150,50,0)");
      cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
      const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glow), depthWrite: false }));
      sun.scale.setScalar(2.5); root.add(sun);
      const ring = (r: number, c: number, o: number) => { const p = Array.from({ length: 181 }, (_, i) => new THREE.Vector3(Math.cos(i * 2 * D) * r, 0, -Math.sin(i * 2 * D) * r)); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o })); root.add(l); return l; };
      ring(R, 0x7fa6d8, 0.6);
      // The belt of the signs: twelve pieces in the colours of each sign, with its glyph standing up.
      const belts = SIGNS.map((_, i) => {
        const m = new THREE.Mesh(new THREE.RingGeometry(RING, RING + 0.62, 24, 1, i * 30 * D, 29.2 * D), new THREE.MeshBasicMaterial({ color: new THREE.Color(colours[i]), transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
        m.rotation.x = -Math.PI / 2; root.add(m);
        const cv = document.createElement("canvas"); cv.width = cv.height = 96;
        const g = cv.getContext("2d")!; g.font = "64px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#F3ECE0"; g.fillText(G[i] + "\uFE0E", 48, 52);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
        const a = (i * 30 + 15) * D; s.position.set(Math.cos(a) * (RING + 0.31), 0.02, -Math.sin(a) * (RING + 0.31)); s.scale.setScalar(0.6); root.add(s);
        return { m, s };
      });
      // The Earth: axis always towards the same side of the sky (summer solstice in the north when the Sun is at 90°).
      const u = { map: { value: null as unknown }, has: { value: 0 }, sun: { value: new THREE.Vector3() } };
      const earth = new THREE.Mesh(new THREE.SphereGeometry(0.46, 56, 40), new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: "varying vec3 n; varying vec3 w; varying vec2 vu; void main(){ vu = uv; vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }",
        fragmentShader: "uniform sampler2D map; uniform float has; uniform vec3 sun; varying vec3 n; varying vec3 w; varying vec2 vu; void main(){ vec3 c = mix(vec3(.16,.32,.5), texture2D(map, vu).rgb, has); float d = smoothstep(-.1,.3, dot(normalize(n), normalize(sun - w))); gl_FragColor = vec4(pow(c * (d*1.2 + .2), vec3(.82)), 1.); }",
      }));
      const tilt = new THREE.Group();
      tilt.rotation.x = -23.44 * D; // the north leans towards −z: with the Sun at 90° the Earth stands at +z, so the north looks at the Sun (June)
      const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0xe3c27e }));
      tilt.add(earth, axis);
      const place = new THREE.Group(); place.add(tilt); root.add(place);
      const ray = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0xe3c27e, transparent: true, opacity: 0.8, dashSize: 0.12, gapSize: 0.1 }));
      root.add(ray);
      new THREE.TextureLoader().setCrossOrigin("anonymous").load(PLANET_MAPS + "earth.jpg", (x) => { u.map.value = x; u.has.value = 1; });
      let ry = 0.35, rx = 0;
      return {
        drag: (dx, dy) => { ry += dx * 0.006; rx = Math.max(-0.35, Math.min(0.75, rx + dy * 0.004)); },
        frame: (_dt, time) => {
          const far = camera.aspect < 1.2 ? 16.4 : 12.9;
          camera.position.set(0, far * 0.64, far * 0.77); camera.lookAt(0, 0, 0);
          const a = (live.current.lon + 180) * D; // the Earth stands on the other side of the sign of the Sun
          place.position.set(Math.cos(a) * R, 0, -Math.sin(a) * R);
          earth.rotation.y = time * 0.5;
          const cur = Math.floor(live.current.lon / 30);
          belts.forEach((b, i) => { b.m.material.opacity = i === cur ? 1 : 0.45; b.s.scale.setScalar(i === cur ? 0.95 : 0.68); });
          const l = live.current.lon * D, p = ray.geometry.attributes.position!;
          p.setXYZ(0, place.position.x, 0, place.position.z); p.setXYZ(1, Math.cos(l) * RING, 0, -Math.sin(l) * RING); p.needsUpdate = true; ray.geometry.computeBoundingSphere(); ray.computeLineDistances();
          root.rotation.set(rx, ry, 0); root.updateMatrixWorld(true);
          u.sun.value.setFromMatrixPosition(sun.matrixWorld);
        },
      };
    }, { fov: 36, fail: () => setWebgl(false) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!play) return;
    let raf = 0, last = 0;
    const go = (now: number) => { const dt = last ? Math.min(60, now - last) : 16; last = now; const d = live.current.day + dt / 55; if (d >= 365) { setDay(0); setPlay(false); return; } live.current.day = d; setDay(d); raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [play]);

  const date = new Date(t0 + day * DAY), sign = SIGNS[Math.floor(lon / 30)]!;
  const dec = Math.asin(Math.sin(23.44 * D) * Math.sin(lon * D));
  // Hours of light at 52° north (Warsaw), where the house is.
  const light = (Math.acos(Math.max(-1, Math.min(1, (Math.sin(-0.83 * D) - Math.sin(52.23 * D) * Math.sin(dec)) / (Math.cos(52.23 * D) * Math.cos(dec))))) / D) * 2 / 15;
  const season = DOORS[Math.floor(lon / 90)]![0];
  const go = (d: number) => { setPlay(false); setDay(d); };
  return (
    <div className="mt-10 overflow-hidden rounded-[28px] bg-[radial-gradient(90%_80%_at_50%_20%,#181633,#07060E)] text-[#EDE6DA] lg:grid lg:grid-cols-[1.45fr_1fr]">
      {webgl && <div ref={host} role="img" aria-label={t("title")} className="aspect-square w-full sm:aspect-[4/3] lg:aspect-auto lg:min-h-[480px]" />}
      <div className="p-6 md:p-9 lg:self-center">
        <h3 className="font-display text-[clamp(1.8rem,3.4vw,2.8rem)] leading-[1]">{t("title")}</h3>
        <p className="mt-3 text-[14px] leading-relaxed text-white/70">{t("lead")}</p>
        <p aria-live={play ? "off" : "polite"} className="mt-5 font-display text-2xl leading-snug text-[#F1D9A3]">{t("sunIn", { sign: signsIn[sign] ?? signs[sign] ?? sign })}</p>
        <p className="mt-1 text-[15px] text-white/85">{t(`season.${season}`)}. {t("light", { h: Math.floor(light), m: Math.floor((light % 1) * 60) })}</p>
        <p className="mt-4 text-[14px]">{fmt.dateTime(date, { day: "numeric", month: "long", year: "numeric" })}</p>
        <div className="flex items-center gap-3">
          <button type="button" aria-label={play ? t("stop") : t("play")} onClick={() => setPlay((x) => !x)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 hover:border-[#C9A46A]">{play ? "❚❚" : "▶"}</button>
          <input type="range" min={0} max={365} value={Math.round(day)} onChange={(e) => go(Number(e.target.value))} aria-label={t("slider")} className="h-9 min-w-0 flex-1 accent-[#C6A15B]" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {doors.map((x) => <button key={x.k} type="button" onClick={() => go(x.d)} className={cn("min-h-12 rounded-xl border px-3 py-2 text-left text-[13px] leading-tight transition-colors hover:border-[#C9A46A]", Math.abs(day - x.d) < 1 ? "border-[#C9A46A] bg-[#C9A46A]/15" : "border-white/20")}><span className="block">{t(`door.${x.k}`)}</span><span className="block text-white/60">{fmt.dateTime(new Date(t0 + x.d * DAY), { day: "numeric", month: "short", year: "numeric" })}</span></button>)}
        </div>
        <p className="mt-3 text-[12px] text-white/50">{t("note")}</p>
      </div>
    </div>
  );
}
