/**
 * The common base of the 3D scenes of 22/12 (Moon, eclipses, stones, fabrics): it starts three.js only when the scene is about
 * to be seen, sizes it, stops it when it is off screen, turns it with the finger and cleans up. `reduce` = the visitor asked
 * for less motion: scenes then move only when touched.
 */
import type * as T from "three";
import { glSeat, keepRoom } from "./gl-budget";

export type Stage = { THREE: typeof T; scene: T.Scene; camera: T.PerspectiveCamera; renderer: T.WebGLRenderer; el: HTMLElement; reduce: boolean };
export type StageParts = {
  /** Called at every frame while the scene is on screen (seconds since the last one, seconds in all). */
  frame?: (dt: number, t: number) => void;
  /** A finger or the mouse moving while pressed, in CSS pixels. */
  drag?: (dx: number, dy: number) => void;
  /** Pointer position in −1…1 (also without pressing, with a mouse). */
  point?: (x: number, y: number, down: boolean) => void;
  release?: () => void;
  dispose?: () => void;
};
export const PLANET_MAPS = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/planets/";

type Job = { el: HTMLElement; since: number; run: () => Promise<void> };
const jobs = new Set<Job>();
let moved = -1e9, busy = false, timer = 0;
if (typeof window !== "undefined") addEventListener("scroll", () => { moved = performance.now(); }, { passive: true, capture: true });
/** Starts the waiting scene closest to the middle of the screen, when the page is still (or it has waited long enough). */
function next() {
  if (busy || !jobs.size) return;
  window.clearTimeout(timer);
  const now = performance.now(), mid = innerHeight / 2, far = (j: Job) => { const b = j.el.getBoundingClientRect(); return Math.max(0, b.top - mid, mid - b.bottom); };
  const j = [...jobs].sort((a, b) => far(a) - far(b))[0]!;
  if (now - moved < 110 && now - j.since < 700) { timer = window.setTimeout(next, 60); return; }
  jobs.delete(j); busy = true;
  void j.run().catch(() => {}).finally(() => { busy = false; timer = window.setTimeout(next, 40); });
}

export function mountStage(el: HTMLElement, build: (s: Stage) => StageParts, o: { fov?: number; z?: number; touch?: "pan-y" | "none"; fail?: () => void } = {}): () => void {
  let stop = false, clean = () => {};
  el.classList.add("hov-3dwait"); // a small turning ring until the first picture is there
  const start = async () => {
    let THREE: typeof T, renderer: T.WebGLRenderer;
    try {
      THREE = await import("three");
      if (stop) return;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch { el.classList.remove("hov-3dwait"); o.fail?.(); return; }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const dom = renderer.domElement;
    dom.className = "hov-3dcanvas block h-full w-full cursor-grab active:cursor-grabbing";
    dom.style.touchAction = o.touch ?? "pan-y";
    el.appendChild(dom);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov ?? 32, 1, 0.1, 100);
    camera.position.z = o.z ?? 4;
    const parts = build({ THREE, scene, camera, renderer, el, reduce });
    const fit = () => {
      const w = el.clientWidth || 300, h = el.clientHeight || 300;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    let down = false, x0 = 0, y0 = 0;
    const at = (e: PointerEvent) => { const b = dom.getBoundingClientRect(); parts.point?.(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2, down); };
    const press = (e: PointerEvent) => { down = true; x0 = e.clientX; y0 = e.clientY; at(e); };
    const move = (e: PointerEvent) => {
      if (!down) { if (e.pointerType === "mouse" && e.target === dom) at(e); return; }
      parts.drag?.(e.clientX - x0, e.clientY - y0);
      x0 = e.clientX; y0 = e.clientY;
      at(e);
    };
    const up = () => { if (!down) return; down = false; parts.release?.(); };
    dom.addEventListener("pointerdown", press);
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    let vis = true, raf = 0, last = 0, total = 0, shown = false, look = 0;
    const loop = (now: number) => {
      raf = vis ? requestAnimationFrame(loop) : 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now; total += dt;
      parts.frame?.(dt, total);
      renderer.render(scene, camera);
      if (!shown) { shown = true; el.classList.remove("hov-3dwait"); dom.classList.add("is-on"); }
      if (now - look > 900) { look = now; seat.check(); }
    };
    const io = new IntersectionObserver(([e]) => { vis = !!e?.isIntersecting; if (vis && !raf) { last = 0; raf = requestAnimationFrame(loop); } });
    io.observe(el);
    // Awake a little before it is seen, so it is never caught empty. If the card cannot be had back, the scene is built again.
    const seat = glSeat(renderer, scene, () => { if (stop) return; clean(); clean = () => {}; el.classList.add("hov-3dwait"); wait(); });
    raf = requestAnimationFrame(loop);
    const near = new IntersectionObserver(([e]) => seat.see(!!e?.isIntersecting), { rootMargin: "350px" });
    near.observe(el);
    clean = () => {
      near.disconnect(); seat.drop();
      cancelAnimationFrame(raf); vis = false; ro.disconnect(); io.disconnect();
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      parts.dispose?.();
      scene.traverse((x) => {
        const m = x as T.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((k) => { for (const v of Object.values(k)) if (v && (v as T.Texture).isTexture) (v as T.Texture).dispose(); k.dispose(); });
      });
      renderer.dispose();
      renderer.forceContextLoss();
      dom.remove();
    };
  };
  // Its turn: scenes start one at a time, not while the page is running under the finger, and only if they are still near.
  let job: Job | null = null, first: IntersectionObserver | null = null;
  const wait = () => {
    first = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { job ??= { el, since: performance.now(), run: () => { job = null; first?.disconnect(); first = null; return stop ? Promise.resolve() : start(); } }; jobs.add(job); next(); }
      else if (job) { jobs.delete(job); job = null; }
    }, { rootMargin: "250px" });
    first.observe(el);
  };
  wait();
  return () => { stop = true; if (job) jobs.delete(job); first?.disconnect(); el.classList.remove("hov-3dwait"); clean(); };
}

/** A small studio of lights to reflect in stones and metals. */
export const studioLight = (THREE: typeof T, renderer: T.WebGLRenderer): T.Texture => keepRoom(renderer, () => drawStudio(THREE, renderer));
function drawStudio(THREE: typeof T, renderer: T.WebGLRenderer): T.Texture {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x0b0a10);
  const lamp = (x: number, y: number, z: number, w: number, h: number, c: number, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  lamp(0, 5, 1, 4, 2, 0xffffff, 9); lamp(-5, 1.5, 2, 1.2, 4, 0xfff0d0, 7); lamp(5, 0.5, 2.5, 0.8, 3.4, 0xe8efff, 8);
  lamp(1.5, -4, 3, 3, 0.8, 0xffd9a0, 4); lamp(-2, 2.5, -5, 2, 1, 0xffffff, 5); lamp(2.6, 3, 4, 0.7, 0.7, 0xffffff, 14);
  const gen = new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(room, 0.02).texture;
  gen.dispose();
  return tex;
}
