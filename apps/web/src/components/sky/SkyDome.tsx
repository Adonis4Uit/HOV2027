"use client";
// 3D idea 48 (22/12): the planetarium. Full screen, standing under the dome with the stars of the zodiac and the planets where they are
// now over the visitor's town; the finger turns the head, a voice of the phone tells what is up.
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { ATLAS_CITIES } from "@/lib/atlas-cities";
import { cityName } from "@/lib/city-names";
import { cn } from "@/lib/cn";
import { CONSTELLATIONS } from "@/lib/constellations";
import { mountStage } from "@/lib/stage3d";
import { GLSL_NOISE, nameTag, softDot } from "@/lib/stage3d-kit";
import { altAz } from "@/lib/venus-star";

const D = Math.PI / 180;
const BODIES = [["Sun", "#FFD36B", 0.34], ["Moon", "#F1EEE2", 0.3], ["Mercury", "#B9D6C6", 0.13], ["Venus", "#FFE9C9", 0.2], ["Mars", "#F07A52", 0.15], ["Jupiter", "#F0D3A2", 0.2], ["Saturn", "#E4D5A8", 0.16]] as const;
type Seen = { body: string; alt: number; az: number; sign: Sign };
/** Greenwich sidereal time in degrees. */
const gst = (ms: number) => (((280.46061837 + 360.98564736629 * (ms / 864e5 - 10957.5)) % 360) + 360) % 360;
/** A direction in the sky as a point of the dome (north is −z, east is +x). */
const point = (alt: number, az: number, r: number): [number, number, number] => [Math.sin(az * D) * Math.cos(alt * D) * r, Math.sin(alt * D) * r, -Math.cos(az * D) * Math.cos(alt * D) * r];

export function SkyDomeButton({ signs, className }: { signs: Record<string, string>; className?: string }) {
  const t = useTranslations("SkyDome");
  const [on, setOn] = useState(false);
  return (<>
    <button type="button" onClick={() => setOn(true)} className={className}>{t("open")}</button>
    {on && createPortal(<Dome signs={signs} onClose={() => setOn(false)} />, document.body)}
  </>);
}

function Dome({ signs, onClose }: { signs: Record<string, string>; onClose: () => void }) {
  const t = useTranslations("SkyDome");
  const tb = useTranslations("Astrology.bodies");
  const tin = useTranslations("SignsIn");
  const locale = useLocale();
  const host = useRef<HTMLDivElement>(null);
  const shut = useRef<HTMLButtonElement>(null);
  const [city, setCity] = useState(0);
  const [list, setList] = useState<Seen[]>([]);
  const [talk, setTalk] = useState(false);
  const [voice, setVoice] = useState(false);
  const [ok, setOk] = useState(true);
  const look = useRef<((az: number, alt: number) => void) | null>(null);
  const set = useRef<((lat: number, lon: number, seen: Seen[]) => void) | null>(null);
  const close = useCallback(() => { window.speechSynthesis?.cancel(); onClose(); }, [onClose]);
  useEffect(() => {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone?.split("/").pop()?.replace(/_/g, " "), i = ATLAS_CITIES.findIndex(([n]) => n === z);
    if (i > 0) setCity(i);
    setVoice("speechSynthesis" in window);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const before = document.body.style.overflow, from = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden"; addEventListener("keydown", key); shut.current?.focus();
    return () => { document.body.style.overflow = before; removeEventListener("keydown", key); window.speechSynthesis?.cancel(); from?.focus?.(); };
  }, [close]);
  const [name, , lat, lon] = ATLAS_CITIES[city]!;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, reduce }) => {
      const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { sun: { value: -20 } }, vertexShader: "varying float h; varying vec3 q; void main(){ q = position; h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `uniform float sun; varying float h; varying vec3 q; ${GLSL_NOISE} void main(){ float d = smoothstep(-14., 6., sun); vec3 top = mix(vec3(.012,.012,.05), vec3(.13,.26,.5), d), low = mix(vec3(.07,.05,.14), vec3(.86,.58,.45), d); vec3 o = mix(low, top, pow(clamp(h,0.,1.), .45)); vec3 u = normalize(q); float band = exp(-pow(dot(u, normalize(vec3(.62,.38,.68)))*3.4, 2.)); float dust = fb(u*5.), fine = fb(u*17.); o += (1.-d)*band*(.05 + .34*smoothstep(.35,.8,dust)*fine)*vec3(.78,.8,1.); o -= (1.-d)*band*.05*smoothstep(.5,.75,fb(u*8.+4.)); gl_FragColor = vec4(max(o, 0.), 1.); }` }));
      scene.add(sky);
      const label = (text: string, colour: string, size: number) => nameTag(THREE, text, size, colour);
      const spark = softDot(THREE);
      // The quiet stars of the background, the same for everybody.
      const far: number[] = []; let q = 11; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 1100; i++) { const u = rnd() * 2 - 1, a = rnd() * 360 * D, k = Math.sqrt(1 - u * u); far.push(k * Math.cos(a) * 36, u * 36, k * Math.sin(a) * 36); }
      const back = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(far, 3)), new THREE.PointsMaterial({ map: spark, color: 0xcfd6ff, size: 0.34, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(back);
      const live = new THREE.Group(); scene.add(live);
      // The ground: dark roofs all round, and the four directions.
      const roof: number[] = []; for (let i = 0; i < 180; i++) { const h = 0.5 + rnd() * 1.7, a0 = i * 2 * D, a1 = (i + 1) * 2 * D, r = 24; const A = [Math.sin(a0) * r, -14, -Math.cos(a0) * r], B = [Math.sin(a1) * r, -14, -Math.cos(a1) * r]; roof.push(...A, ...B, B[0]!, h, B[2]!, ...A, B[0]!, h, B[2]!, A[0]!, h, A[2]!); }
      const lamps: number[] = []; for (let i = 0; i < 130; i++) { const a = rnd() * 6.283; lamps.push(Math.sin(a) * 23.6, -2.6 + rnd() * 2.7, -Math.cos(a) * 23.6); }
      scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lamps, 3)), new THREE.PointsMaterial({ map: spark, color: 0xffc46a, size: 0.42, transparent: true, opacity: 0.85, depthWrite: false })));
      scene.add(new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(roof, 3)), new THREE.MeshBasicMaterial({ color: 0x07050c, side: THREE.DoubleSide })));
      (["N", "E", "S", "W"] as const).forEach((k, i) => { const s = label(t(`dir.${k}`), "#F1D08C", 1.5); s.position.set(...point(-1.5, i * 90, 20)); scene.add(s); });
      let yaw = 180, pitch = 24, toY: number | null = null, toP = 24;
      look.current = (az, alt) => { toY = az; toP = Math.max(4, Math.min(78, alt)); };
      set.current = (la, lo, seen) => {
        live.traverse((o) => { const m = o as T3; m.geometry?.dispose?.(); if (m.material) { const k = m.material as { map?: { dispose(): void } | null; dispose(): void }; if (k.map && k.map !== spark) k.map.dispose(); k.dispose(); } });
        live.clear();
        const lst = gst(Date.now()) + lo, at = (ra: number, dec: number, r: number) => { const p = altAz(la, dec, lst - ra); return point(p.alt, p.az, r); };
        for (const s of SIGNS) {
          const { stars, lines } = CONSTELLATIONS[s], p = stars.map((x) => at(x[0], x[1], 34));
          live.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lines.flatMap(([a, b]) => [...p[a]!, ...p[b]!]), 3)), new THREE.LineBasicMaterial({ color: 0xe3c27e, transparent: true, opacity: 0.62 })));
          stars.forEach((x, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, transparent: true, depthWrite: false })); m.position.set(...p[i]!); m.scale.setScalar(Math.max(0.7, 2.7 - x[2] * 0.42)); live.add(m); });
          const mid = p.reduce((m, v) => [m[0]! + v[0], m[1]! + v[1], m[2]! + v[2]], [0, 0, 0]).map((v) => v / p.length); const l = label(signs[s] ?? s, "#F0DDAE", 1.5); l.position.set(mid[0]!, mid[1]! - 1.6, mid[2]!); live.add(l);
        }
        for (const v of seen) {
          const b = BODIES.find((x) => x[0] === v.body)!, m = new THREE.Mesh(new THREE.SphereGeometry(b[2] * 1.5, 24, 16), new THREE.MeshBasicMaterial({ color: b[1] })); m.position.set(...point(v.alt, v.az, 26)); live.add(m);
          if (v.body === "Saturn") { const ring = new THREE.Mesh(new THREE.RingGeometry(b[2] * 2, b[2] * 3.3, 48), new THREE.MeshBasicMaterial({ color: 0xf0dfae, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })); ring.position.copy(m.position); ring.lookAt(0, 0, 0); ring.rotateX(1.2); live.add(ring); }
          const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, color: b[1], transparent: true, opacity: 0.6, depthWrite: false })); g.position.copy(m.position); g.scale.setScalar(b[2] * 15); live.add(g);
          const l = label(tb(v.body as "Sun"), "#FFFFFF", 1.7); l.position.set(...point(v.alt - 3.6, v.az, 26)); live.add(l);
        }
        const sun = seen.find((x) => x.body === "Sun"); (sky.material as unknown as { uniforms: { sun: { value: number } } }).uniforms.sun.value = sun ? sun.alt : -20;
        const day = sun ? Math.max(0, Math.min(1, (sun.alt + 14) / 20)) : 0; (back.material as { opacity: number }).opacity = 0.55 * (1 - day * 0.85);
      };
      return {
        drag: (x, y) => { toY = null; yaw -= x * 0.16; pitch = Math.max(-4, Math.min(86, pitch + y * 0.13)); },
        frame: (dt) => {
          if (toY !== null) { const d = ((toY - yaw + 540) % 360) - 180; const k = reduce ? 1 : Math.min(1, dt * 1.8); yaw += d * k; pitch += (toP - pitch) * k; if (Math.abs(d) < 0.3 && Math.abs(toP - pitch) < 0.3) toY = null; }
          const p = point(pitch, yaw, 10); camera.position.set(0, 0, 0); camera.lookAt(p[0], p[1], p[2]);
          if (!reduce) (back.material as { size: number }).size = 0.34 + Math.sin(performance.now() / 900) * 0.03;
        },
        dispose: () => { set.current = null; look.current = null; },
      };
    }, { fov: 62, touch: "none", fail: () => setOk(false) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let stop = false;
    const go = async () => {
      const a = await import("@hov/astro"); if (stop) return;
      const now = new Date();
      const seen = BODIES.map(([body]) => { const s = a.subPoint(body, now), p = altAz(lat, s.lat, lon - s.lon); return { body: body as string, ...p, sign: a.toZodiac(a.eclipticLongitude(body, now)).sign as Sign }; });
      setList(seen);
      const put = (n: number) => { if (stop) return; if (set.current) { set.current(lat, lon, seen); const best = seen.filter((x) => x.alt > 6 && x.body !== "Sun").sort((x, y) => y.alt - x.alt)[0]; if (best) look.current?.(best.az, best.alt); } else if (n < 40) window.setTimeout(() => put(n + 1), 150); };
      put(0);
    };
    void go();
    const id = window.setInterval(() => void go(), 120_000);
    return () => { stop = true; window.clearInterval(id); };
  }, [lat, lon]);

  const up = list.filter((x) => x.alt > 0).sort((a, b) => b.alt - a.alt), night = (list.find((x) => x.body === "Sun")?.alt ?? 0) < -6;
  const wind = (az: number) => t(`dir.${(["N", "E", "S", "W"] as const)[Math.round(az / 90) % 4]!}`);
  const tell = () => {
    const sy = window.speechSynthesis;
    if (talk) { sy.cancel(); setTalk(false); return; }
    setTalk(true); sy.cancel();
    const say = (text: string, go?: Seen) => { const u = new SpeechSynthesisUtterance(text); u.lang = locale === "pl" ? "pl-PL" : locale === "it" ? "it-IT" : "en-GB"; u.rate = 0.92; if (go) u.onstart = () => look.current?.(go.az, go.alt); return u; };
    const lines = [say(t(night ? "introNight" : "introDay", { town: cityName(name, locale) })), ...up.filter((x) => x.body !== "Sun" || !night).map((x) => say(t("line", { body: tb(x.body as "Sun"), dir: wind(x.az), sign: tin(x.sign), tip: t(`tip.${x.body}`) }), x)), ...(up.length ? [] : [say(t("none"))])];
    lines[lines.length - 1]!.onend = () => setTalk(false);
    lines.forEach((u) => sy.speak(u));
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={t("title")} className="fixed inset-0 z-[120] bg-[#05040C] text-[#EDE6DA]">
      <div ref={host} className="absolute inset-0" />
      {!ok && <p className="absolute inset-0 grid place-items-center p-8 text-center">{t("noGl")}</p>}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-black/60 to-transparent p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="min-w-0"><p className="font-display text-2xl leading-tight">{t("title")}</p><p className="text-[13px] text-white/75">{night ? t("night") : t("day")}</p></div>
        <button ref={shut} type="button" onClick={close} className="pointer-events-auto min-h-11 shrink-0 rounded-full border border-white/35 bg-black/40 px-5 text-[14px]">{t("close")}</button>
      </div>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
          {up.map((x) => <button key={x.body} type="button" onClick={() => look.current?.(x.az, x.alt)} className="min-h-11 shrink-0 rounded-full border border-white/30 bg-black/40 px-4 text-[14px]">{tb(x.body as "Sun")} <span className="text-white/60">{Math.round(x.alt)}°</span></button>)}
          {list.length > 0 && !up.length && <span className="py-2 text-[14px] text-white/75">{t("none")}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {voice && <button type="button" onClick={tell} aria-pressed={talk} className={cn("min-h-12 rounded-full px-6 text-[14px]", talk ? "border border-[#E3C27E]" : "bg-[#C9A46A] text-[#120C10]")}>{talk ? t("quiet") : t("tell")}</button>}
          <select aria-label={t("town")} value={city} onChange={(e) => setCity(Number(e.target.value))} className="min-h-12 min-w-0 flex-1 rounded-full border border-white/30 bg-[#14111D] px-4 text-[14px] sm:max-w-xs">{ATLAS_CITIES.map(([n, c], i) => <option key={`${n}${c}`} value={i}>{cityName(n, locale)}, {c}</option>)}</select>
        </div>
        <p className="mt-2 text-[12px] text-white/55">{t("hint")}</p>
      </div>
    </div>
  );
}
type T3 = { geometry?: { dispose?: () => void }; material?: unknown };
