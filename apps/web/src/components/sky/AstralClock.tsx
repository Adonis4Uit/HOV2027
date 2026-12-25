"use client";
// 3D idea 26 (approved 22/12): a gold table clock. Hours and minutes in the middle, the twelve signs round the edge with the Sun and
// the Moon where they are now; both move as in the sky, a thin hand counts the seconds.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { SIGNS } from "@hov/astro/zodiac";
import { mountStage, studioLight } from "@/lib/stage3d";
import { contactShadow, fitDistance, goldMaterial } from "@/lib/stage3d-kit";

const D = Math.PI / 180, G = "♈♉♊♋♌♍♎♏♐♑♒♓";
type Sky = { sun: number; moon: number; angle: number };

export function AstralClock({ signsIn, first }: { signsIn: Record<string, string>; /** Sun, Moon and phase worked out by the server, until the page has its own. */ first: Sky }) {
  const t = useTranslations("AstralClock");
  const fmt = useFormatter();
  const host = useRef<HTMLDivElement>(null);
  const [sky, setSky] = useState<Sky>(first);
  const [now, setNow] = useState<Date | null>(null);
  const [ok, setOk] = useState(true);
  const live = useRef(sky);
  live.current = sky;
  useEffect(() => {
    let stop = false;
    let read: (() => void) | null = null;
    setNow(new Date());
    void import("@hov/astro").then((a) => { if (stop) return; read = () => { const d = new Date(); setSky({ sun: a.eclipticLongitude("Sun", d), moon: a.eclipticLongitude("Moon", d), angle: a.moonPhase(d).angle }); }; read(); });
    const id = window.setInterval(() => { setNow(new Date()); read?.(); }, 30_000);
    return () => { stop = true; window.clearInterval(id); };
  }, []);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer);
      const g = new THREE.Group(); scene.add(g);
      const key = new THREE.DirectionalLight(0xfff4e0, 1.7); key.position.set(-2, 3, 5); scene.add(key, new THREE.AmbientLight(0xffffff, 0.8));
      const gold = goldMaterial(THREE, env);
      const add = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); g.add(k); return k; };
      const R = 1.62, bright = new THREE.MeshStandardMaterial({ color: 0xf0d08c, metalness: 0.6, roughness: 0.35, envMap: env, emissive: 0x9a7535, emissiveIntensity: 0.7 });
      const back = add(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.34, 96), new THREE.MeshStandardMaterial({ color: 0x5a3b20, roughness: 0.5, metalness: 0.6, envMap: env }), 0, 0, -0.2); back.rotation.x = Math.PI / 2;
      add(new THREE.TorusGeometry(R + 0.04, 0.09, 24, 120), gold, 0, 0, 0.02);
      add(new THREE.TorusGeometry(1.1, 0.02, 12, 100), gold, 0, 0, 0.02);
      const foot = (x: number) => { const k = add(new THREE.CapsuleGeometry(0.09, 0.42, 8, 20), gold, x, -R - 0.16, -0.18); k.rotation.z = x > 0 ? 0.45 : -0.45; }; foot(0.85); foot(-0.85);
      add(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 24), gold, 0, R + 0.18, -0.16); add(new THREE.TorusGeometry(0.17, 0.035, 12, 40), gold, 0, R + 0.4, -0.16);
      // The face, painted: hours inside, signs outside (Aries on the left, turning against the clock, like every chart).
      const c = document.createElement("canvas"); c.width = c.height = 2048; const x = c.getContext("2d")!; x.scale(2, 2); x.translate(512, 512);
      const px = (r: number) => (r / R) * 512;
      const bg = x.createRadialGradient(0, 0, 20, 0, 0, 512); bg.addColorStop(0, "#3A2F73"); bg.addColorStop(0.62, "#1C1642"); bg.addColorStop(1, "#120E2A"); x.fillStyle = bg; x.fillRect(-512, -512, 1024, 1024);
      // Fine rays from the middle, as on engraved dials, and a lighter band under the signs.
      for (let i = 0; i < 180; i++) { x.strokeStyle = `rgba(190,180,255,${i % 2 ? 0.05 : 0.11})`; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(i * 2 * D) * px(1.08), Math.sin(i * 2 * D) * px(1.08)); x.stroke(); }
      x.fillStyle = "rgba(214,176,96,.16)"; x.beginPath(); x.arc(0, 0, 512, 0, 7); x.arc(0, 0, px(1.1), 0, 7, true); x.fill();
      for (let i = 0; i < 60; i++) { const a = i * 6 * D, big = i % 5 === 0; x.strokeStyle = "#F6DFA8"; x.lineWidth = big ? 5 : 2; x.beginPath(); x.moveTo(Math.sin(a) * px(1.07), -Math.cos(a) * px(1.07)); x.lineTo(Math.sin(a) * px(big ? 1.02 : 1.045), -Math.cos(a) * px(big ? 1.02 : 1.045)); x.stroke(); }
      for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 40 + ((i * 53) % 300); x.fillStyle = `rgba(255,255,255,${0.12 + (i % 5) * 0.07})`; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 1 + (i % 3) * 0.6, 0, 7); x.fill(); }
      x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#FFEFC9";
      for (let i = 1; i <= 12; i++) { const a = i * 30 * D; x.font = i % 3 ? "600 44px Georgia, serif" : "700 66px Georgia, serif"; x.fillText(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][i - 1]!, Math.sin(a) * px(0.87), -Math.cos(a) * px(0.87)); }
      x.strokeStyle = "rgba(234,211,160,.55)"; x.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (180 + i * 30) * D; x.beginPath(); x.moveTo(Math.cos(a) * px(1.1), -Math.sin(a) * px(1.1)); x.lineTo(Math.cos(a) * 512, -Math.sin(a) * 512); x.stroke();
        const b = a + 15 * D; x.font = "62px 'HOV Signs', 'Noto Sans Symbols', serif"; x.fillText(G[i] + "\uFE0E", Math.cos(b) * px(1.47), -Math.sin(b) * px(1.47));
      }
      const face = new THREE.CanvasTexture(c); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4;
      add(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5, metalness: 0.1, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.62 }));
      const hand = (len: number, w: number, z: number, m: T.Material) => { const s = new THREE.Shape(); s.moveTo(-w, -0.12); s.lineTo(-w * 1.5, len * 0.62); s.lineTo(0, len); s.lineTo(w * 1.5, len * 0.62); s.lineTo(w, -0.12); s.closePath(); return add(new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), m, 0, 0, z); };
      const hh = hand(0.56, 0.035, 0.06, bright), mh = hand(0.84, 0.026, 0.11, bright), sh = hand(0.9, 0.006, 0.16, new THREE.MeshBasicMaterial({ color: 0xe58aa8 }));
      add(new THREE.SphereGeometry(0.065, 24, 16), gold, 0, 0, 0.17);
      const sun = add(new THREE.SphereGeometry(0.095, 28, 20), new THREE.MeshBasicMaterial({ color: 0xffc94d }), 0, 0, 0.08), halo = add(new THREE.TorusGeometry(0.135, 0.012, 10, 48), gold, 0, 0, 0.08);
      const lit = { a: { value: 0 } };
      const moon = add(new THREE.SphereGeometry(0.085, 28, 20), new THREE.ShaderMaterial({ uniforms: lit, vertexShader: "varying vec3 n; void main(){ n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }", fragmentShader: "uniform float a; varying vec3 n; void main(){ float d = smoothstep(-.08,.12, dot(normalize(n), vec3(sin(a), 0., -cos(a)))); gl_FragColor = vec4(mix(vec3(.22,.23,.33), vec3(.95,.93,.86), d), 1.); }" }), 0, 0, 0.08);
      const on = (m: { position: T.Vector3 }, lon: number) => { const a = (180 + lon) * D; m.position.x = Math.cos(a) * 1.22; m.position.y = Math.sin(a) * 1.22; };
      // The curved glass over the dial: only the light on it is seen.
      const shine = add(new THREE.SphereGeometry(3.4, 64, 24, 0, Math.PI * 2, 0, Math.asin(R / 3.4)), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.02, envMap: env, envMapIntensity: 1.6, clearcoat: 1, depthWrite: false }), 0, 0, 0.27 - Math.sqrt(3.4 * 3.4 - R * R)); shine.rotation.x = Math.PI / 2; shine.renderOrder = 9;
      const table = contactShadow(THREE, 4, 1.4, 0.6); table.position.set(0, -R - 0.42, -0.1); g.add(table);
      let ry = -0.28, rx = 0.06, idle = 0;
      return {
        drag: (dx, dy) => { ry = Math.max(-1.1, Math.min(1.1, ry + dx * 0.008)); rx = Math.max(-0.6, Math.min(0.6, rx + dy * 0.006)); idle = 3; },
        frame: (dt, time) => {
          camera.position.set(0, 0.25, fitDistance(camera, 3.95, 4.6, 1.05)); camera.lookAt(0, 0.1, 0);
          const d = new Date(), s = d.getSeconds() + (reduce ? 0 : d.getMilliseconds() / 1000), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
          hh.rotation.z = -h * 30 * D; mh.rotation.z = -m * 6 * D; sh.rotation.z = -s * 6 * D; sh.visible = !reduce;
          on(sun, live.current.sun); on(halo, live.current.sun); on(moon, live.current.moon); lit.a.value = live.current.angle * D;
          idle = Math.max(0, idle - dt);
          g.rotation.y += ((reduce || idle ? ry : ry + Math.sin(time * 0.4) * 0.16) - g.rotation.y) * Math.min(1, dt * 5); g.rotation.x += (rx - g.rotation.x) * Math.min(1, dt * 5);
        },
        dispose: () => env.dispose(),
      };
    }, { fov: 32, fail: () => setOk(false) });
  }, []);
  const at = (lon: number) => { const s = SIGNS[Math.floor(lon / 30) % 12]!; return `${signsIn[s] ?? s}, ${Math.floor(lon % 30)}°`; };
  return (
    <div className="overflow-hidden rounded-[28px] bg-[radial-gradient(80%_90%_at_30%_30%,#2A1F3E,#0B0911)] text-[#EDE6DA] md:grid md:grid-cols-2 md:items-center">
      {ok && <div ref={host} role="img" aria-label={t("title")} className="aspect-square w-full" />}
      <div className="p-6 md:p-10">
        <h2 className="font-display text-[clamp(1.9rem,3.8vw,3.2rem)] leading-[1]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        <p className="mt-5 min-h-[1.2em] font-display text-4xl text-[#F1D9A3]">{now ? fmt.dateTime(now, { hour: "2-digit", minute: "2-digit", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }) : ""}</p>
        <ul className="mt-3 space-y-1 text-[15px] text-white/85"><li>☉{"\uFE0E"} {t("sun", { at: at(sky.sun) })}</li><li>☽{"\uFE0E"} {t("moon", { at: at(sky.moon) })}</li></ul>
        <p className="mt-5 text-[12px] text-white/50">{t("hint")}</p>
      </div>
    </div>
  );
}
