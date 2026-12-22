"use client";
// Idea 3D n. 2 (approved 21/12): every planet page shows its planet as a real 3D globe.
// - The surface is painted in code (no image files): bands for the giants, craters for the rocky ones, clouds for Venus.
// - The Sun lights it from the right side for today's date (phase as seen from the Earth, worked out on the page).
// - Drag sideways to turn it (the page still scrolls up and down with a finger), + / − to zoom, it turns by itself
//   unless the visitor asked for reduced motion; it stops when off screen. Without WebGL the page's picture shows instead.
import { planetMap } from "@/lib/light-img";
import { useEffect, useRef, useState } from "react";
import { glSeat } from "@/lib/gl-budget";
import type * as T from "three";
import { cn } from "@/lib/cn";
import type { PlanetSlug } from "@/lib/planets";

type Props = {
  planet: PlanetSlug;
  colours: [string, string, string];
  /** Phase angle in degrees: 0 = fully lit, 180 = dark (new). Ignored for the Sun. */
  phase: number;
  /** The planet is east of the Sun (evening sky): its lit side is on the right. */
  east: boolean;
  fallback?: React.ReactNode;
  labels: { zoomIn: string; zoomOut: string; hint: string };
  className?: string;
};

// --- painting the surface ---------------------------------------------------------------------------------------
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
/** Value noise that wraps left-right (the texture goes all round the sphere). */
function noise(seed: number, gw: number, gh: number) {
  const r = rng(seed);
  const g = Array.from({ length: gw * gh }, () => r());
  const at = (x: number, y: number) => g[((y % gh) + gh) % gh * gw + (((x % gw) + gw) % gw)]!;
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = u * gw, y = v * (gh - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = sm(x - x0), fy = sm(y - y0);
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
function fbm(seed: number) {
  const o = [noise(seed, 8, 5), noise(seed + 1, 16, 9), noise(seed + 2, 32, 17), noise(seed + 3, 64, 33)];
  return (u: number, v: number) => o[0]!(u, v) * 0.5 + o[1]!(u, v) * 0.25 + o[2]!(u, v) * 0.15 + o[3]!(u, v) * 0.1;
}
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] as const;
const mix = (a: readonly number[], b: readonly number[], t: number) => a.map((x, i) => x + (b[i]! - x) * t);

const LOOK: Record<PlanetSlug, { kind: "sun" | "rock" | "gas" | "venus"; base: string[] }> = {
  sun: { kind: "sun", base: ["#FFF2B8", "#F7B733", "#E0701C"] },
  moon: { kind: "rock", base: ["#CFCCD2", "#9A979F", "#6E6B73"] },
  mercury: { kind: "rock", base: ["#BFB2A2", "#8F8274", "#5E544B"] },
  venus: { kind: "venus", base: ["#F4E2B5", "#E2C27E", "#B98F4E"] },
  mars: { kind: "rock", base: ["#E08A5A", "#B8532F", "#7A2E1C"] },
  jupiter: { kind: "gas", base: ["#F1E3C8", "#C99A6B", "#8E5B3C"] },
  saturn: { kind: "gas", base: ["#F3E6C4", "#D9BD86", "#A98957"] },
};

export function paint(planet: PlanetSlug, W = 1024, H = 512) {
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const img = ctx.createImageData(W, H);
  const { kind, base } = LOOK[planet];
  const [c0, c1, c2] = base.map(hex) as unknown as [readonly number[], readonly number[], readonly number[]];
  const n = fbm(planet.length * 97 + 13);
  const n2 = fbm(planet.length * 31 + 7);
  const latN = noise(planet.length * 53 + 5, 1, 10);
  const lat = (v: number) => latN(0, Math.min(1, Math.max(0, v)));
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      let col: number[];
      if (kind === "gas") {
        // Bands across the latitude, bent by turbulence.
        // Bands of uneven width (noise along the latitude only), softly bent by a gentle turbulence.
        const t = v * (planet === "jupiter" ? 7 : 9) + lat(v) * 1.6 + n(u, v) * 0.55;
        const band = 0.5 + 0.5 * Math.sin(t * Math.PI);
        const belt = Math.max(0, band - 0.72) / 0.28;
        col = mix(mix(c0, c1, band), c2, Math.min(0.8, belt * 0.9 + Math.max(0, n2(u * 2, v * 2) - 0.62)));
      } else if (kind === "venus") {
        const t = v * 7 + n(u, v) * 3.2 + Math.sin(u * Math.PI * 4) * 0.25;
        col = mix(c0, c1, 0.5 + 0.5 * Math.sin(t * Math.PI));
      } else if (kind === "sun") {
        const g = n(u * 3, v * 3);
        col = mix(c0, c1, Math.min(1, g * 1.4));
        col = mix(col, c2, Math.max(0, n2(u * 6, v * 6) - 0.6) * 1.8);
      } else {
        const g = n(u, v);
        col = mix(mix(c0, c1, g), c2, Math.max(0, n2(u * 2, v * 2) - 0.5) * 1.4);
        if (planet === "mars" && (v < 0.07 || v > 0.93)) col = mix(col, [245, 240, 236], 0.85); // polar caps
      }
      const i = (y * W + x) * 4;
      img.data[i] = col[0]!; img.data[i + 1] = col[1]!; img.data[i + 2] = col[2]!; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (kind === "rock") {
    // Craters: a darker floor and a lighter rim.
    const r = rng(planet.length * 7 + 3);
    const count = planet === "mars" ? 40 : planet === "moon" ? 90 : 130;
    for (let k = 0; k < count; k++) {
      const x = r() * W, y = H * (0.1 + r() * 0.8), rad = (2 + Math.pow(r(), 4) * (planet === "moon" ? 26 : 20)) * (W / 1024);
      ctx.beginPath(); ctx.ellipse(x, y, rad, rad * 0.9, 0, 0, Math.PI * 2);
      const cg = ctx.createRadialGradient(x - rad * 0.2, y - rad * 0.2, rad * 0.1, x, y, rad);
      cg.addColorStop(0, "rgba(0,0,0,.22)"); cg.addColorStop(0.85, "rgba(0,0,0,.10)"); cg.addColorStop(1, "rgba(255,255,255,.14)");
      ctx.fillStyle = cg; ctx.fill();
    }
    if (planet === "moon") {
      // The dark «seas».
      for (let k = 0; k < 9; k++) {
        const x = r() * W, y = H * (0.25 + r() * 0.5), rad = (30 + r() * 70) * (W / 1024);
        const sg = ctx.createRadialGradient(x, y, 0, x, y, rad * 1.3);
        sg.addColorStop(0, "rgba(60,60,72,.30)"); sg.addColorStop(1, "rgba(60,60,72,0)");
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, y, rad * 1.3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (planet === "jupiter") {
    // The Great Red Spot.
    ctx.save();
    ctx.translate(W * 0.62, H * 0.64);
    ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, W * 0.06);
    g.addColorStop(0, "rgba(176,72,44,.9)"); g.addColorStop(0.6, "rgba(196,110,70,.55)"); g.addColorStop(1, "rgba(196,110,70,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, W * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  return cv;
}

function clouds(W = 1024, H = 512) {
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const img = ctx.createImageData(W, H);
  const n = fbm(901);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = Math.max(0, n(x / W * 2, y / H) - 0.45) * 2.2;
    const i = (y * W + x) * 4;
    img.data[i] = 255; img.data[i + 1] = 246; img.data[i + 2] = 226; img.data[i + 3] = Math.min(255, a * 255);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// --- the scene --------------------------------------------------------------------------------------------------
/**
 * Real surface maps (Solar System Scope, CC BY 4.0, based on NASA imagery), copied to Storage media/gen/planets/ by
 * hov-import (session 38). The painted surface shows at once; the real map replaces it when it has loaded.
 */
const MAPS_BASE = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/planets/";
const MAP: Record<PlanetSlug, string> = { sun: "sun.jpg", moon: "moon.jpg", mercury: "mercury.jpg", venus: "venus_atmosphere.jpg", mars: "mars.jpg", jupiter: "jupiter.jpg", saturn: "saturn.jpg" };
/** The thin glow of the atmosphere seen from space (colour, strength); none for the airless bodies. */
const AIR: Partial<Record<PlanetSlug, [number, number]>> = { mars: [0xff9a6a, 0.45], jupiter: [0xd9c7a8, 0.35], saturn: [0xe8d6a8, 0.3] };

export function PlanetGlobe({ planet, colours, phase, east, fallback, labels, className, zoomable = false, real = true }: Props & { zoomable?: boolean; /** Real maps (default) or the surfaces painted in code (Admin › Features › «3D planets: painted»). */ real?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  // Far enough that the whole globe always shows (radius 1, field 32°: never closer than 3.9).
  const zoomRef = useRef(4.4);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let stop = false;
    let cleanup = () => {};
    (async () => {
      let THREE: typeof T;
      try { THREE = await import("three"); } catch { setFailed(true); return; }
      if (stop) return;
      let renderer: T.WebGLRenderer;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { setFailed(true); return; }
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.touchAction = "none"; // the finger turns the globe in every direction
      renderer.domElement.className = "block h-full w-full";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0, zoomRef.current);
      const sun = planet === "sun";
      const tex = new THREE.CanvasTexture(paint(planet));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const geo = new THREE.SphereGeometry(1, 96, 64);
      const mat = sun ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 });
      const ball = new THREE.Mesh(geo, mat);
      // The real map: swap it in when it arrives (the painted one stays if it fails).
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      if (real) loader.load(planetMap(MAPS_BASE + MAP[planet], true), (real) => {
        if (stop) { real.dispose(); return; }
        real.colorSpace = THREE.SRGBColorSpace;
        real.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        (mat as T.MeshStandardMaterial).map = real;
        // Craters and mountains get a little relief from the map itself.
        if (!sun && (planet === "moon" || planet === "mercury" || planet === "mars")) {
          const m = mat as T.MeshStandardMaterial;
          m.bumpMap = real;
          m.bumpScale = planet === "mars" ? 0.6 : 1.1;
          m.roughness = 1;
        }
        mat.needsUpdate = true;
        tex.dispose();
        // The painted cloud shell sits a little outside the globe: with the real map it showed as a ring round the edge.
        if (cloud) cloud.visible = false;
      });
      // A soft rim of atmosphere (brighter at the edge, like a real photo from space).
      const air = AIR[planet];
      if (air) {
        const rim = new THREE.Mesh(new THREE.SphereGeometry(1.028, 64, 48), new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
          uniforms: { c: { value: new THREE.Color(air[0]) }, k: { value: air[1] } },
          vertexShader: "varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.0); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
          fragmentShader: "uniform vec3 c; uniform float k; varying vec3 n; varying vec3 v; void main(){ float f = pow(1.0 - abs(dot(n, v)), 4.0); gl_FragColor = vec4(c, f * k * 0.7); }",
        }));
        scene.add(rim);
      }
      const spin = new THREE.Group();
      spin.add(ball);
      spin.rotation.z = planet === "saturn" ? -0.47 : planet === "jupiter" ? -0.05 : planet === "mars" ? -0.44 : -0.2;
      // Saturn leans towards us a little, so the rings open (seen exactly side-on they disappear).
      if (planet === "saturn") spin.rotation.x = 0.38;
      // Turning sideways by hand moves this outer group (for Saturn the rings turn with the globe).
      const turn = new THREE.Group();
      turn.add(spin);
      scene.add(turn);

      let cloud: T.Mesh | null = null;
      if (planet === "venus") {
        const ct = new THREE.CanvasTexture(clouds());
        ct.colorSpace = THREE.SRGBColorSpace;
        cloud = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 64), new THREE.MeshStandardMaterial({ map: ct, transparent: true, depthWrite: false, roughness: 1 }));
        spin.add(cloud);
      }
      if (planet === "saturn") {
        // The rings: a gradient strip mapped across the ring's width.
        const rc = document.createElement("canvas");
        rc.width = 512; rc.height = 8;
        const rx = rc.getContext("2d")!;
        const g = rx.createLinearGradient(0, 0, 512, 0);
        [[0, "rgba(210,190,150,0)"], [0.08, "rgba(210,190,150,.55)"], [0.35, "rgba(232,214,174,.9)"], [0.5, "rgba(120,100,70,.25)"], [0.56, "rgba(226,206,164,.85)"], [0.9, "rgba(200,178,136,.5)"], [1, "rgba(200,178,136,0)"]].forEach(([o, c]) => g.addColorStop(o as number, c as string));
        rx.fillStyle = g; rx.fillRect(0, 0, 512, 8);
        const rt = new THREE.CanvasTexture(rc);
        const rg = new THREE.RingGeometry(1.25, 2.25, 128, 1);
        const pos = rg.attributes.position!, uv = rg.attributes.uv!;
        const v3 = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) { v3.fromBufferAttribute(pos, i); uv.setXY(i, (v3.length() - 1.25) / 1, 0.5); }
        const ringMat = new THREE.MeshStandardMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, roughness: 1, depthWrite: false });
        const ring = new THREE.Mesh(rg, ringMat);
        if (real) loader.load(MAPS_BASE + "saturn_ring_alpha.png", (rr) => {
          if (stop) { rr.dispose(); return; }
          rr.colorSpace = THREE.SRGBColorSpace;
          ringMat.map = rr;
          ringMat.needsUpdate = true;
          rt.dispose();
        });
        ring.rotation.x = Math.PI / 2;
        spin.add(ring);
        zoomRef.current = 8.6; // the whole rings in view
        camera.position.z = zoomRef.current;
      }

      if (sun) {
        // A soft glow round the Sun.
        const gc = document.createElement("canvas");
        gc.width = gc.height = 256;
        const gx = gc.getContext("2d")!;
        const gg = gx.createRadialGradient(128, 128, 40, 128, 128, 128);
        gg.addColorStop(0, "rgba(255,210,120,.6)"); gg.addColorStop(0.7, "rgba(255,170,70,.12)"); gg.addColorStop(1, "rgba(255,160,60,0)");
        gx.fillStyle = gg; gx.fillRect(0, 0, 256, 256);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false }));
        glow.scale.set(2.6, 2.6, 1); // smaller than the view: no square edge
        zoomRef.current = 5.2; camera.position.z = 5.2;
        scene.add(glow);
      } else {
        // Light from the Sun for today's phase: 0° = from behind the viewer, 180° = from behind the planet.
        const a = (Math.max(0, Math.min(179, phase)) * Math.PI) / 180;
        const light = new THREE.DirectionalLight(0xfff4e0, 2.6);
        light.position.set(Math.sin(a) * (east ? 1 : -1) * 5, 0.6, Math.cos(a) * 5);
        scene.add(light);
        scene.add(new THREE.AmbientLight(new THREE.Color(colours[1]), 0.28));
      }

      const fit = () => {
        const w = el.clientWidth || 300, h = el.clientHeight || 300;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(el);

      // Turning by hand: sideways drags turn it, up/down tilts a little; vertical swipes keep scrolling the page.
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let dragging = false, lx = 0, ly = 0, vel = reduce ? 0 : 0.0025, tilt = planet === "saturn" ? 0.38 : 0, dir = 1;
      const down = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY; };
      const move = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lx, dy = e.clientY - ly;
        lx = e.clientX; ly = e.clientY;
        if (planet === "saturn") turn.rotation.y += dx * 0.008; else ball.rotation.y += dx * 0.008;
        if (Math.abs(dx) > 1) dir = Math.sign(dx);
        vel = reduce ? 0 : Math.max(-0.05, Math.min(0.05, dx * 0.0008)) || vel;
        tilt += dy * 0.008; // all the way round, also up and down
      };
      // After a drag it keeps turning the way the finger went (both ways, all round).
      const up = () => { dragging = false; if (!reduce && Math.abs(vel) < 0.001) vel = 0.0025 * dir; };
      const minZ = planet === "saturn" ? 7.4 : 3.9;
      const wheel = (e: WheelEvent) => { if (!zoomable || !e.ctrlKey) return; e.preventDefault(); zoomRef.current = Math.max(minZ, Math.min(10, zoomRef.current + e.deltaY * 0.004)); };
      renderer.domElement.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      renderer.domElement.addEventListener("wheel", wheel, { passive: false });

      let visible = true;
      const io = new IntersectionObserver(([en]) => { visible = !!en?.isIntersecting; });
      io.observe(el);
      const seat = glSeat(renderer, scene), near = new IntersectionObserver(([en]) => seat.see(!!en?.isIntersecting), { rootMargin: "350px" });
      near.observe(el);
      let raf = 0;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!visible) return;
        if (!dragging) { ball.rotation.y += vel; vel += (Math.sign(vel || dir) * 0.0025 - vel) * 0.02 * (reduce ? 0 : 1); }
        if (cloud) cloud.rotation.y += reduce ? 0 : 0.0012;
        spin.rotation.x += (tilt - spin.rotation.x) * 0.15;
        camera.position.z += (zoomRef.current - camera.position.z) * 0.12;
        renderer.render(scene, camera);
      };
      loop();
      setReady(true);
      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect(); io.disconnect();
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        renderer.dispose(); geo.dispose(); tex.dispose(); near.disconnect(); seat.drop(); renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    })();
    return () => { stop = true; cleanup(); };
  }, [planet, phase, east, colours, zoomable, real]);

  if (failed) return <>{fallback}</>;
  const zoom = (d: number) => { zoomRef.current = Math.max(planet === "saturn" ? 7.4 : 3.9, Math.min(11, zoomRef.current + d)); };
  return (
    <div className={cn("relative mb-16", className)}>
      <div ref={box} className="absolute inset-0" />
      {!ready && <div aria-hidden className="absolute inset-[18%] animate-pulse rounded-full" style={{ background: `radial-gradient(circle at 35% 35%, ${colours[1]}, ${colours[2]})` }} />}
      {zoomable && <div className="absolute right-0 bottom-0 flex gap-1.5">
        <button type="button" aria-label={labels.zoomOut} onClick={() => zoom(0.8)} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/40 text-white/85 backdrop-blur hover:border-[#C6A15B]">−</button>
        <button type="button" aria-label={labels.zoomIn} onClick={() => zoom(-0.8)} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/40 text-white/85 backdrop-blur hover:border-[#C6A15B]">+</button>
      </div>}
      {/* Under the globe, never over its edge. */}
      <div className="absolute inset-x-0 top-full -mx-6 mt-2 text-center">
        <p className="text-[13px] leading-snug text-white/65">{labels.hint}</p>
        {real && <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer" className="mt-1 inline-block py-1 text-[12px] text-white/45 hover:text-white/75">Texture: Solar System Scope · CC BY 4.0</a>}
      </div>
    </div>
  );
}
