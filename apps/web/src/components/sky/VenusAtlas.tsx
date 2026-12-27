"use client";
// 3D idea 31, «Atlas of the Venuses»: the Earth with the line where Venus is rising (gold) and setting (rose) right now,
// the place that has her overhead, and the cities where she is on the horizon. The slider moves the hours; drag to turn.
import { planetMap } from "@/lib/light-img";
import { useEffect, useMemo, useRef, useState } from "react";
import { glSeat } from "@/lib/gl-budget";
import type * as T from "three";
import { ATLAS_CITIES } from "@/lib/atlas-cities";
import { cityName } from "@/lib/city-names";
import { PlayBar, usePlayer } from "@/components/ui/Player";
import { cn } from "@/lib/cn";

const EARTH = "/gen/planets/earth.jpg";
const D = Math.PI / 180;
type Labels = { title: string; lead: string; rising: string; setting: string; overhead: string; none: string; now: string; hours: string; hint: string; high: string; credit: string };
type City = { name: string; country: string; lat: number; lon: number; alt: number; up: boolean };

const vec = (lat: number, lon: number, r = 1): [number, number, number] => [r * Math.cos(lat * D) * Math.cos(lon * D), r * Math.sin(lat * D), -r * Math.cos(lat * D) * Math.sin(lon * D)];
/** Height of the body over the horizon of a place, and whether it is still climbing (east of the meridian). */
function height(lat: number, lon: number, s: { lat: number; lon: number }) {
  const H = (((lon - s.lon + 540) % 360) - 180) * D;
  return { alt: Math.asin(Math.sin(lat * D) * Math.sin(s.lat * D) + Math.cos(lat * D) * Math.cos(s.lat * D) * Math.cos(H)) / D, up: H < 0 };
}

export function VenusAtlas({ locale, labels: t, place, className }: { locale: string; labels: Labels; place?: { name: string; lat: number; lon: number } | null; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const [tick, setTick] = useState(0);
  const [sub, setSub] = useState<{ lat: number; lon: number } | null>(null);
  const [webgl, setWebgl] = useState(true);
  const p = usePlayer({ at: shift, set: setShift, min: -12, max: 12, secs: 26, step: 0.05, box: host });
  const draw = useRef<((s: { lat: number; lon: number }) => void) | null>(null);
  const face = useRef<((lat: number, lon: number) => void) | null>(null);
  const astro = useRef<typeof import("@hov/astro") | null>(null);
  const when = useMemo(() => new Date(Date.now() + shift * 3_600_000), [shift, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void import("@hov/astro").then((m) => { astro.current = m; setTick((x) => x + 1); }); const id = window.setInterval(() => setTick((x) => x + 1), 60_000); return () => window.clearInterval(id); }, []);
  useEffect(() => { if (astro.current) setSub(astro.current.subPoint("Venus", when)); }, [when]);
  useEffect(() => { if (sub) draw.current?.(sub); }, [sub]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = false, clean = () => {};
    const io0 = new IntersectionObserver(([en]) => { if (!en?.isIntersecting) return; io0.disconnect(); void start(); }, { rootMargin: "300px" });
    io0.observe(el);
    const start = async () => {
      const THREE = await import("three");
      if (stop) return;
      let renderer: T.WebGLRenderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { setWebgl(false); return; }
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      el.appendChild(renderer.domElement);
      renderer.domElement.className = "block h-full w-full cursor-grab active:cursor-grabbing";
      renderer.domElement.style.touchAction = "pan-y";
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
      cam.position.z = 4.1;
      const globe = new THREE.Group();
      scene.add(globe);
      const mat = new THREE.MeshStandardMaterial({ color: 0x24425e, roughness: 0.95 });
      globe.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat));
      new THREE.TextureLoader().setCrossOrigin("anonymous").load(planetMap(EARTH, true), (tx) => { if (stop) return tx.dispose(); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; mat.map = tx; mat.color.set(0xffffff); mat.needsUpdate = true; });
      const rim = new THREE.Mesh(new THREE.SphereGeometry(1.03, 64, 48), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
        vertexShader: "varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.0); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
        fragmentShader: "varying vec3 n; varying vec3 v; void main(){ float f = pow(1.0 - abs(dot(n, v)), 4.0); gl_FragColor = vec4(0.55, 0.72, 1.0, f * 0.7); }",
      }));
      scene.add(rim, new THREE.AmbientLight(0xffffff, 1.5));
      const key = new THREE.DirectionalLight(0xfff4e0, 1.9); key.position.set(-2, 2, 5); scene.add(key);
      // The two halves of the horizon circle, the overhead star and the cities.
      const line = (c: number) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: c })); globe.add(m); return m; };
      const rise = line(0xf3cf7a), set = line(0xe58aa8);
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.062, 40), new THREE.MeshBasicMaterial({ color: 0xffe2a8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
      globe.add(star, halo);
      const dots = ATLAS_CITIES.map(([, , la, lo]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.position.set(...vec(la, lo, 1.004)); globe.add(m); return m; });
      if (place) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9fe8c5 })); m.position.set(...vec(place.lat, place.lon, 1.006)); globe.add(m); }
      let ry = 0, rx = 0.35, vel = 0, target: [number, number] | null = null;
      face.current = (la, lo) => { target = [la * D, -Math.PI / 2 - lo * D]; };
      let firstDraw = true;
      draw.current = (s) => {
        const c = new THREE.Vector3(...vec(s.lat, s.lon));
        const north = new THREE.Vector3(0, 1, 0);
        const e = new THREE.Vector3().crossVectors(north, c).normalize(), n = new THREE.Vector3().crossVectors(c, e).normalize();
        const half = (west: boolean) => new THREE.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * Math.PI - Math.PI / 2; return new THREE.Vector3().addScaledVector(e, Math.cos(a) * (west ? -1 : 1)).addScaledVector(n, Math.sin(a)).multiplyScalar(1.006); }));
        // She rises for the places west of the overhead point, and sets for those to the east.
        rise.geometry.dispose(); rise.geometry = new THREE.TubeGeometry(half(true), 96, 0.0055, 6);
        set.geometry.dispose(); set.geometry = new THREE.TubeGeometry(half(false), 96, 0.0055, 6);
        star.position.copy(c).multiplyScalar(1.03);
        halo.position.copy(c).multiplyScalar(1.012); halo.lookAt(halo.position.clone().multiplyScalar(2).applyMatrix4(globe.matrixWorld)); halo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), c);
        ATLAS_CITIES.forEach(([, , la, lo], i) => { const h = height(la, lo, s); const near = Math.abs(h.alt) < 5; const m = dots[i]!; (m.material as T.MeshBasicMaterial).color.set(near ? (h.up ? 0xffe2a8 : 0xffa9c2) : h.alt > 0 ? 0xffffff : 0x8a93a5); m.scale.setScalar(near ? 2.1 : 1); });
        if (firstDraw) { firstDraw = false; const la = place?.lat ?? 30, lo = place?.lon ?? 15; rx = la * D * 0.7; ry = -Math.PI / 2 - lo * D; }
      };
      if (astro.current) draw.current(astro.current.subPoint("Venus", new Date()));
      const fit = () => { const w = el.clientWidth || 300, h = el.clientHeight || 300; renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w < h ? 4.1 * Math.min(1.3, h / w) : 4.1; cam.updateProjectionMatrix(); };
      fit();
      const ro = new ResizeObserver(fit); ro.observe(el);
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let drag = false, x0 = 0, y0 = 0;
      const down = (e: PointerEvent) => { drag = true; target = null; x0 = e.clientX; y0 = e.clientY; };
      const move = (e: PointerEvent) => { if (!drag) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = e.clientX; y0 = e.clientY; ry += dx * 0.007; vel = dx * 0.007; if (e.pointerType === "mouse") rx = Math.max(-1.3, Math.min(1.3, rx + dy * 0.007)); };
      const up = () => { drag = false; };
      renderer.domElement.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
      let vis = true, raf = 0;
      const io = new IntersectionObserver(([en]) => { vis = !!en?.isIntersecting; }); io.observe(el);
      const seat = glSeat(renderer, scene), near = new IntersectionObserver(([en]) => seat.see(!!en?.isIntersecting), { rootMargin: "350px" });
      near.observe(el);
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!vis) return;
        if (target) { const d = ((target[1] - ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI; rx += (target[0] - rx) * 0.09; ry += d * 0.09; if (Math.abs(d) + Math.abs(target[0] - rx) < 0.004) target = null; }
        else if (!drag && !calm) { ry += vel; vel *= 0.94; }
        globe.rotation.set(rx, ry, 0, "XYZ");
        renderer.render(scene, cam);
      };
      loop();
      clean = () => { cancelAnimationFrame(raf); near.disconnect(); seat.drop(); ro.disconnect(); io.disconnect(); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); draw.current = null; face.current = null; scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose?.(); (m.material as T.Material | undefined)?.dispose?.(); }); renderer.dispose(); renderer.domElement.remove(); };
    };
    return () => { stop = true; io0.disconnect(); clean(); };
  }, [place]);

  const cities = useMemo<City[]>(() => (sub ? ATLAS_CITIES.map(([name, country, lat, lon]) => ({ name: cityName(name, locale), country, lat, lon, ...height(lat, lon, sub) })) : []), [sub, locale]);
  const near = (up: boolean) => cities.filter((c) => c.up === up && Math.abs(c.alt) < 5).sort((a, b) => Math.abs(a.alt) - Math.abs(b.alt)).slice(0, 6);
  const top = [...cities].sort((a, b) => b.alt - a.alt)[0];
  const region = useMemo(() => { try { return new Intl.DisplayNames([locale], { type: "region" }); } catch { return null; } }, [locale]);
  const chips = (list: City[], tone: string) => (list.length ? <ul className="mt-2 flex flex-wrap gap-2">{list.map((c) => <li key={c.name}><button type="button" onClick={() => face.current?.(c.lat, c.lon)} className="min-h-9 rounded-full border border-white/20 px-3 text-left text-[12px] transition hover:border-white/60"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: tone }} />{c.name} <span className="text-white/45">{region?.of(c.country)}</span></button></li>)}</ul> : <p className="mt-2 text-xs text-white/50">{t.none}</p>);
  const mine = place && sub ? height(place.lat, place.lon, sub) : null;

  return (
    <section className={cn("relative overflow-hidden rounded-[28px] bg-[#070A12] text-[#EDE6DA]", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70 [background:radial-gradient(1px_1px_at_12%_22%,#fff,transparent),radial-gradient(1px_1px_at_72%_12%,#E3C98F,transparent),radial-gradient(1.4px_1.4px_at_88%_64%,#fff,transparent),radial-gradient(1px_1px_at_38%_84%,#E3C98F,transparent)]" />
      <div className="relative grid gap-6 p-6 md:p-10 lg:grid-cols-[1.1fr_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div className="order-2 self-center lg:order-1 lg:row-span-2">
          {webgl && <div ref={host} className="mx-auto aspect-square w-full max-w-[560px]" role="img" aria-label={t.title} />}
          <p className="mt-1 text-center text-[11px] tracking-[0.10em] text-white/45">{t.hint} · <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">{t.credit}</a></p>
        </div>
        <div className="order-1 min-w-0 self-end lg:order-2">
          <h2 className="font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.98]">{t.title}</h2>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/70">{t.lead}</p>
        </div>
        <div className="order-3 min-w-0">
          <label className="block text-xs text-white/70">
            <span className="flex items-center justify-between gap-3"><span suppressHydrationWarning>{sub ? new Intl.DateTimeFormat(locale, { weekday: "long", hour: "2-digit", minute: "2-digit" }).format(when) : "…"}</span>{shift !== 0 && <button type="button" onClick={() => { p.stop(); setShift(0); }} className="rounded-full border border-white/25 px-3 py-1">{t.now}</button>}</span>
            <input type="range" min={-12} max={12} step={0.25} value={shift} onChange={(e) => { p.stop(); setShift(Number(e.target.value)); }} aria-label={t.hours} className="mt-2 w-full accent-[#C6A15B]" />
          </label>
          <PlayBar p={p} className="mt-2" />
          {mine && place && <p className="mt-4 border-l-2 border-[#9fe8c5] pl-3 text-sm">{place.name}: <span className="font-mono">{Math.round(mine.alt)}°</span> · {mine.alt > 5 ? t.high : mine.alt < -5 ? t.none : mine.up ? t.rising : t.setting}</p>}
          <p className="mt-6 text-sm font-medium text-[#F3CF7A]">{t.rising}</p>{chips(near(true), "#F3CF7A")}
          <p className="mt-5 text-sm font-medium text-[#E58AA8]">{t.setting}</p>{chips(near(false), "#E58AA8")}
          {top && top.alt > 20 && <><p className="mt-5 text-sm font-medium">{t.overhead}</p>{chips([top], "#fff")}</>}
        </div>
      </div>
    </section>
  );
}
