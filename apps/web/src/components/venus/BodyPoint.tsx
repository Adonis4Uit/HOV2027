"use client";
// Idea V10 (approved 24/12/2026): the point of the body each Venus likes to show, lit on the house mannequin. The figure is the one of the fitting room; the light is
// worked out from its real measures (neck, waist, hips, knees…), so it falls in the right place on any body.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PART, smooth01 as step, type BodyMap } from "@/lib/fit/body";
import { mountStage, studioLight } from "@/lib/stage3d";
import { bodyMap, sourceOf, type Source } from "../fitting/engine";

const band = (y: number, a: number, b: number, s = 0.035) => step(a - s, a + s * 0.4, y) * (1 - step(b - s * 0.4, b + s, y));
/** How much each point of the body belongs to a sign, 0…1. */
function light(m: BodyMap, s: Sign, x: number, y: number, z: number, part: number): number {
  const torso = part === PART.torso, leg = part === PART.legP || part === PART.legN, back = step(0.02, -0.04, z), front = step(-0.05, 0.02, z);
  switch (s) {
    case "aries": return step(m.neckMin + 0.03, m.neckMin + 0.09, y);
    case "taurus": return part === PART.head || torso ? band(y, m.neckBase - 0.025, m.neckMin + 0.045, 0.03) : 0;
    case "gemini": return part === PART.armP || part === PART.armN ? 1 : 0;
    case "cancer": return torso ? band(y, m.bust + 0.05, m.neckBase - 0.045, 0.06) * front * (1 - step(0.09, 0.17, Math.abs(x))) : 0;
    case "leo": return torso ? Math.max(band(y, m.bust - 0.12, m.neckBase - 0.04, 0.05) * back, Math.exp(-((x - 0.045) ** 2 + (y - m.bust - 0.06) ** 2) / 0.0022) * front) : 0;
    case "virgo": return torso ? band(y, m.waist - 0.075, m.waist + 0.06, 0.04) : 0;
    case "libra": return torso ? band(y, m.waist - 0.14, m.waist + 0.08, 0.05) * back : 0;
    case "scorpio": return torso || leg ? band(y, m.hipY - 0.07, m.waist - 0.05, 0.07) * step(0.06, 0.15, Math.abs(x)) : 0;
    case "sagittarius": return leg ? band(y, m.knee + 0.09, m.crotch - 0.03, 0.06) : 0;
    case "capricorn": return leg ? band(y, m.knee - 0.07, m.knee + 0.075, 0.04) : 0;
    case "aquarius": return leg ? band(y, m.ankle - 0.01, m.ankle + 0.15, 0.05) : 0;
    case "pisces": return leg ? 1 - step(m.ankle - 0.02, m.ankle + 0.04, y) : 0;
  }
}
const BEHIND: Sign[] = ["leo", "libra"];
/** The height the camera looks at, for each sign. */
const eye = (m: BodyMap, s: Sign) => ({ aries: m.neckMin + 0.12, taurus: m.neckBase, gemini: m.waist, cancer: m.bust, leo: m.bust, virgo: m.waist, libra: m.waist, scorpio: m.hipY, sagittarius: (m.knee + m.crotch) / 2, capricorn: m.knee, aquarius: m.ankle + 0.1, pisces: m.ankle })[s];

export function BodyPoint({ sign, body, signs, label, hint, pick, className }: { sign: Sign; /** The mannequin of the fitting room (GLB, Admin › HOV APP); without it the glyph of the sign is shown. */ body?: string; signs: Record<string, string>; label: string; hint: string; /** Twelve buttons to light the other signs. */ pick?: (s: Sign) => void; className?: string }) {
  const host = useRef<HTMLDivElement>(null), show = useRef<((s: Sign) => void) | null>(null), cur = useRef(sign), [ok, setOk] = useState(true);
  cur.current = sign;
  useEffect(() => { show.current?.(sign); }, [sign]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    const off = mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer), g = new THREE.Group(); scene.add(g);
      const key = new THREE.DirectionalLight(0xffe9cf, 1.5); key.position.set(1.6, 2.6, 3); const rim = new THREE.DirectionalLight(0xd98bb4, 1.3); rim.position.set(-2.4, 1.6, -2.6); scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.16));
      const mix = { value: 1 }, pulse = { value: 1 };
      const skin = new THREE.MeshStandardMaterial({ color: 0x2a1c26, roughness: 0.46, metalness: 0.12, envMap: env, envMapIntensity: 0.55 });
      skin.onBeforeCompile = (sh) => {
        sh.uniforms.uMix = mix; sh.uniforms.uPulse = pulse;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aFrom; attribute float aTo; uniform float uMix; varying float vLit;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLit = mix(aFrom, aTo, uMix);");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uPulse; varying float vLit;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.60, 0.26), vLit * 0.8); totalEmissiveRadiance += vec3(1.0, 0.5, 0.22) * vLit * (0.16 + 0.12 * uPulse);");
      };
      let twin = new Uint32Array(0); // points of the mesh that sit in the same place (seams) count as one
      let map: BodyMap | null = null, geo: T.BufferGeometry | null = null, yaw = 0, want = 0, look = 0.9, lookTo = 0.9, hold = false, idle = 0;
      // The edge of the light is smoothed over the neighbours, so it fades like a lamp instead of following the triangles.
      const weigh = (s: Sign) => {
        const m = map!, n = m.pos.length / 3; let a = new Float32Array(n);
        for (let i = 0; i < n; i++) a[i] = light(m, s, m.pos[i * 3]!, m.pos[i * 3 + 1]!, m.pos[i * 3 + 2]!, m.part[i]!);
        for (let r = 0; r < 10; r++) { const sum = a.slice(), num = new Float32Array(n).fill(1); for (let t = 0; t < m.index.length; t += 3) for (let e = 0; e < 3; e++) { const u = twin[m.index[t + e]!]!, w = twin[m.index[t + ((e + 1) % 3)]!]!; sum[u]! += a[w]!; sum[w]! += a[u]!; num[u]!++; num[w]!++; } const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = sum[twin[i]!]! / num[twin[i]!]!; a = out; }
        return a;
      };
      const set = (s: Sign, first?: boolean) => {
        if (!map || !geo) return;
        const to = weigh(s), was = geo.getAttribute("aTo") as T.BufferAttribute | undefined;
        geo.setAttribute("aFrom", new THREE.BufferAttribute(first || !was ? to.slice() : (was.array as Float32Array).slice(), 1)); geo.setAttribute("aTo", new THREE.BufferAttribute(to, 1));
        mix.value = first ? 1 : 0; lookTo = Math.max(0.52, Math.min(map.H - 0.52, eye(map, s))); want = BEHIND.includes(s) ? Math.PI * 0.86 : -0.32;
        // The shortest way round from wherever the finger left her.
        want += Math.round((yaw - want) / (Math.PI * 2)) * Math.PI * 2; idle = 0;
        if (first) { look = lookTo; yaw = want; }
      };
      const place = (src: Source) => {
        const b = bodyMap("female", src); map = b.map;
        twin = new Uint32Array(b.map.pos.length / 3); const seen = new Map<string, number>();
        for (let i = 0; i < twin.length; i++) { const k = `${Math.round(b.map.pos[i * 3]! * 4000)},${Math.round(b.map.pos[i * 3 + 1]! * 4000)},${Math.round(b.map.pos[i * 3 + 2]! * 4000)}`, was = seen.get(k); if (was === undefined) seen.set(k, i); twin[i] = was ?? i; }
        geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(b.map.pos, 3)); geo.setIndex(new THREE.BufferAttribute(b.map.index, 1));
        if (b.normals && b.normals.length === b.map.pos.length) geo.setAttribute("normal", new THREE.BufferAttribute(b.normals, 3)); else geo.computeVertexNormals();
        set(cur.current, true); g.add(new THREE.Mesh(geo, skin));
      };
      if (body) void import("three/examples/jsm/loaders/GLTFLoader.js").then(({ GLTFLoader }) => new GLTFLoader().loadAsync(body)).then((f) => { if (!dead) place(sourceOf(THREE, f.scene)); }).catch(() => { if (!dead) setOk(false); });
      else setOk(false);
      show.current = (s) => set(s);
      const floor = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.31, 96), new THREE.MeshBasicMaterial({ color: 0xc9a46a, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); floor.rotation.x = -Math.PI / 2; g.add(floor);
      return {
        drag: (dx) => { hold = true; yaw += dx * 0.011; idle = 0; },
        release: () => { hold = false; want = yaw; idle = -2; },
        frame: (dt, t) => {
          const k = reduce ? 1 : 1 - Math.exp(-dt * 4);
          mix.value = Math.min(1, mix.value + dt / (reduce ? 0.01 : 0.7)); pulse.value = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.1);
          idle += dt; look += (lookTo - look) * k;
          if (!hold) yaw += (want + (reduce || idle < 0 ? 0 : Math.sin(t * 0.45) * 0.28) - yaw) * k * 0.6;
          g.rotation.y = yaw; camera.position.set(0, look + 0.04, 1.32 / 2 / Math.tan((camera.fov / 2) * (Math.PI / 180))); camera.lookAt(0, look, 0);
        },
        dispose: () => { env.dispose(); show.current = null; },
      };
    }, { fail: () => setOk(false) });
    return () => { dead = true; off(); };
  }, [body]);
  return (
    <div className={className}>
      <div className="relative overflow-hidden rounded-[24px] bg-[radial-gradient(75%_60%_at_50%_42%,#5a1f47_0%,#1d0f1b_62%,#120a11_100%)]">
        {ok ? <div ref={host} role="img" aria-label={label} className={cn("w-full", pick ? "h-[min(56svh,600px)]" : "h-[min(74svh,600px)]")} /> : <div className="grid h-72 place-items-center"><SignGlyph sign={sign} variant="line" className="h-24 w-24 text-[#D9B36A]" /></div>}
        {ok && <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[14px] text-white/55">{hint}</p>}
      </div>
      {pick && <div className="mt-3 grid grid-cols-6 gap-2">{SIGNS.map((s) => <button key={s} type="button" aria-pressed={s === sign} aria-label={signs[s]} title={signs[s]} onClick={() => pick(s)} className={cn("grid min-h-14 place-items-center rounded-2xl border transition-colors", s === sign ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-white/20 hover:border-[#C9A46A]")}><SignGlyph sign={s} variant="line" className="h-6 w-6 text-[#D9B36A]" /></button>)}</div>}
    </div>
  );
}

export type PointWords = Record<Sign, { point: string; focus: string; day: string }>;
/** The page of the twelve points: tap a sign, she lights up, read where Venus likes to be looked at. */
export function BodyPoints({ body, signs, words, t, base, start }: { body?: string; signs: Record<string, string>; words: PointWords; t: { point: string; hint: string; day: string; open: string }; base: string; start?: Sign }) {
  const [s, setS] = useState<Sign>(start ?? "taurus"), w = words[s];
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14">
      <BodyPoint sign={s} body={body} signs={signs} label={t.point.replace("{point}", w.point)} hint={t.hint} pick={setS} />
      <div aria-live="polite" className="min-w-0"><p className="text-[17px] text-[#E8CB8F]">{signs[s]}</p><h2 className="mt-2 font-display text-[clamp(2.3rem,6.5vw,4rem)] leading-[0.98]">{w.point.charAt(0).toUpperCase() + w.point.slice(1)}</h2><p className="mt-5 font-display text-[clamp(1.35rem,3.6vw,1.7rem)] leading-snug text-white/90">{w.focus}</p><p className="mt-4 text-[17px] leading-relaxed text-white/75">{t.day}: {w.day}.</p><Link href={`${base}/${s}/beauty`} className="mt-7 inline-flex min-h-14 items-center rounded-full bg-[#C9A46A] px-7 text-[16.5px] leading-tight text-[#1A0A14] hover:bg-[#d8b67e]">{t.open}</Link></div>
    </div>
  );
}
