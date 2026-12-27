"use client";
// 3D idea 44 (approved 22/12): the turn of the Earth round the Sun. The tilted globe makes the seasons, the ring behind it holds the
// twelve signs: the Sun «is in» the sign that stands on the other side. Slider and four buttons for solstices and equinoxes.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { SIGNS } from "@hov/astro/zodiac";
import { PlayMark } from "@/components/ui/PlayMark";
import { type Pace, PaceButtons, RATE } from "@/components/ui/Player";
import { cn } from "@/lib/cn";
import { mountStage, PLANET_MAPS, studioLight } from "@/lib/stage3d";
import { burningSun, fitDistance, glyphCoin, goldMaterial, litPlanet, stars } from "@/lib/stage3d-kit";

const D = Math.PI / 180, DAY = 864e5, R = 3, RING = 4.3;
const G = [..."♈♉♊♋♌♍♎♏♐♑♒♓"];
/** Longitude of the Sun (low-precision formula of the Astronomical Almanac, good to a hundredth of a degree). */
const sunLon = (ms: number) => { const n = ms / DAY - 10957.5, g = (357.528 + 0.9856003 * n) * D; return (((280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) + 360) % 360; };
const DOORS = [["spring", 0], ["summer", 90], ["autumn", 180], ["winter", 270]] as const;

export function SeasonOrbit({ start, signs, signsIn, colours }: { start: string; signs: Record<string, string>; signsIn: Record<string, string>; colours: string[] }) {
  const t = useTranslations("SeasonOrbit");
  const fmt = useFormatter();
  const t0 = Date.parse(start);
  const [day, setDay] = useState(0);
  const [play, setPlay] = useState(false), [pace, setPace] = useState<Pace>(1);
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
    return mountStage(el, ({ THREE, scene, camera, renderer }) => {
      const env = studioLight(THREE, renderer), root = new THREE.Group();
      scene.add(root, stars(THREE, 420, 34, 0.5), new THREE.AmbientLight(0xffffff, 0.9));
      const key = new THREE.DirectionalLight(0xfff0d6, 1.5); key.position.set(-4, 9, 6); scene.add(key);
      const lamp = new THREE.PointLight(0xffc877, 60, 14); root.add(lamp);
      const gold = goldMaterial(THREE, env);
      const sun = burningSun(THREE, 0.62, 3.6); root.add(sun.group);
      // The belt: twelve enamel pieces between two gold rims. The coin with the glyph stands over its piece on a thin stem, so nothing
      // can hide it; the sign of the Sun rises and lights up.
      const rim = (r: number, w: number) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 14, 180), gold); m.rotation.x = Math.PI / 2; root.add(m); };
      rim(RING, 0.035); rim(RING + 0.72, 0.045);
      const belts = SIGNS.map((_, i) => {
        const sh = new THREE.Shape(), a0 = (i * 30 + 0.9) * D, a1 = (i * 30 + 29.1) * D;
        sh.absarc(0, 0, RING + 0.68, a0, a1, false); sh.absarc(0, 0, RING + 0.05, a1, a0, true);
        const c = new THREE.Color(colours[i]), hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl); c.setHSL(hsl.h, Math.min(0.85, hsl.s), Math.max(0.24, Math.min(0.6, hsl.l)));
        const mat = new THREE.MeshPhysicalMaterial({ color: c.clone().multiplyScalar(0.5), emissive: c, emissiveIntensity: 0.12, metalness: 0.35, roughness: 0.32, clearcoat: 1, envMap: env, envMapIntensity: 0.8 });
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 20 }), mat);
        m.rotation.x = -Math.PI / 2; m.position.y = -0.08; root.add(m);
        const a = (i * 30 + 15) * D, x = Math.cos(a) * (RING + 0.36), z = -Math.sin(a) * (RING + 0.36), coin = glyphCoin(THREE, G[i]!, 0.98), stand = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.5, 8), gold); stem.position.y = 0.25; coin.sprite.position.y = 0.72; stand.add(stem, coin.sprite); stand.position.set(x, 0.04, z); root.add(stand);
        return { m, mat, stand, coin, up: 0, on: false };
      });
      // The road of the Earth with a gold bead at each solstice and equinox.
      const road = new THREE.Mesh(new THREE.TorusGeometry(R, 0.013, 8, 200), new THREE.MeshBasicMaterial({ color: 0x86b4ee, transparent: true, opacity: 0.75 })); road.rotation.x = Math.PI / 2; root.add(road);
      for (const q of [0, 90, 180, 270]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 12), gold); b.position.set(Math.cos(q * D) * R, 0, -Math.sin(q * D) * R); root.add(b); }
      const earth = litPlanet(THREE, 0.5, PLANET_MAPS + "earth.jpg", { air: 0x5fa0ff, night: 0.34 }); earth.mesh.renderOrder = 7;
      const tilt = new THREE.Group();
      tilt.rotation.x = -23.44 * D; // the north leans towards −z: with the Sun at 90° the Earth stands at +z, so the north looks at the Sun (June)
      const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 10), gold), pole = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), gold); pole.position.y = 0.76;
      tilt.add(earth.group, axis, pole);
      const place = new THREE.Group(); place.add(tilt); root.add(place);
      // The line of sight: from the Earth through the Sun to the sign.
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); root.add(ray);
      const from = new THREE.Vector3(), to = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      let ry = 0.35, rx = 0;
      return {
        drag: (dx, dy) => { ry += dx * 0.006; rx = Math.max(-0.3, Math.min(0.6, rx + dy * 0.004)); },
        frame: (dt, time) => {
          // A phone looks more from above, so the ring fills the square; a wide screen looks from the side.
          const tall = camera.aspect < 1.2, far = fitDistance(camera, 10.9, tall ? 9.4 : 8.6, 1.08), h = tall ? 0.76 : 0.6;
          camera.position.set(0, far * h, far * Math.sqrt(1 - h * h)); camera.lookAt(0, 0.2, tall ? 0.15 : 0.35);
          sun.tick(time);
          const a = (live.current.lon + 180) * D; // the Earth stands on the other side of the sign of the Sun
          place.position.set(Math.cos(a) * R, 0, -Math.sin(a) * R);
          earth.mesh.rotation.y = time * 0.5;
          const cur = Math.floor(live.current.lon / 30) % 12;
          belts.forEach((b, i) => {
            const on = i === cur; b.up += ((on ? 1 : 0) - b.up) * Math.min(1, dt * 7);
            if (on !== b.on) { b.on = on; b.coin.light(on); }
            b.m.position.y = -0.08 + b.up * 0.16; b.mat.emissiveIntensity = 0.12 + b.up * 0.75; b.stand.position.y = 0.04 + b.up * 0.22; b.coin.sprite.scale.setScalar(0.98 + b.up * 0.5); b.coin.sprite.renderOrder = on ? 9 : 6;
          });
          const l = live.current.lon * D; from.copy(place.position); to.set(Math.cos(l) * RING, 0.02, -Math.sin(l) * RING);
          ray.position.copy(from).add(to).multiplyScalar(0.5); ray.scale.y = from.distanceTo(to); ray.quaternion.setFromUnitVectors(up, to.sub(from).normalize());
          root.rotation.set(rx, ry, 0); root.updateMatrixWorld(true);
          earth.sun.setFromMatrixPosition(sun.group.matrixWorld);
        },
        dispose: () => env.dispose(),
      };
    }, { fov: 30, fail: () => setWebgl(false) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!play) return;
    let raf = 0, last = 0;
    const go = (now: number) => { const dt = last ? Math.min(60, now - last) : 16; last = now; const d = live.current.day + (dt / 55) * RATE[pace]; if (d >= 365) { setDay(0); setPlay(false); return; } live.current.day = d; setDay(d); raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [play, pace]);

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
          <button type="button" aria-label={play ? t("stop") : t("play")} onClick={() => setPlay((x) => !x)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 hover:border-[#C9A46A]"><PlayMark on={play} /></button>
          <input type="range" min={0} max={365} value={Math.round(day)} onChange={(e) => go(Number(e.target.value))} aria-label={t("slider")} className="h-9 min-w-0 flex-1 accent-[#C6A15B]" />
        </div>
        <PaceButtons pace={pace} setPace={setPace} className="mt-2" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          {doors.map((x) => <button key={x.k} type="button" onClick={() => go(x.d)} className={cn("min-h-12 rounded-xl border px-3 py-2 text-left text-[13px] leading-tight transition-colors hover:border-[#C9A46A]", Math.abs(day - x.d) < 1 ? "border-[#C9A46A] bg-[#C9A46A]/15" : "border-white/20")}><span className="block">{t(`door.${x.k}`)}</span><span className="block text-white/60">{fmt.dateTime(new Date(t0 + x.d * DAY), { day: "numeric", month: "short", year: "numeric" })}</span></button>)}
        </div>
        <p className="mt-3 text-[12px] text-white/50">{t("note")}</p>
      </div>
    </div>
  );
}
