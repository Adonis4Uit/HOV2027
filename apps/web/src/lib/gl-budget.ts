/**
 * How many 3D scenes may hold the graphics card at once. A phone allows about eight; after that the browser empties the oldest
 * one, and going back up the page one found a black square. Here the scenes that are off screen are put to sleep before that
 * happens (the card is freed, the scene stays in memory) and wake up when they are about to be seen again.
 */
import type * as T from "three";

type Item = { renderer: T.WebGLRenderer; seen: boolean; /** Should hold the card. */ want: boolean; /** The card was taken away (by us, or by the browser). */ lost: boolean; tries: number; at: number; remake?: () => void };
const items = new Set<Item>();
const limit = () => (matchMedia("(pointer: coarse)").matches ? 4 : 8);
/** Things drawn by the card itself (the room reflected by stones and metals) are lost while asleep: how to make them again. */
const rooms = new WeakMap<T.WebGLRenderer, { tex: T.Texture; make: () => T.Texture }[]>();

/** Makes a reflected room and remembers how, for when the scene wakes up. */
export function keepRoom(renderer: T.WebGLRenderer, make: () => T.Texture): T.Texture {
  const tex = make();
  rooms.set(renderer, [...(rooms.get(renderer) ?? []), { tex, make }]);
  return tex;
}

/** Who sleeps: only scenes off screen, the ones seen longest ago first. */
function trim() {
  const awake = [...items].filter((x) => x.want), idle = awake.filter((x) => !x.seen).sort((a, b) => a.at - b.at);
  for (let n = awake.length - limit(); n > 0 && idle.length; n--) idle.shift()!.want = false;
  items.forEach(settle);
}
/** Brings one scene to the state it should have. The browser answers with an event a moment later, never at once. */
function settle(x: Item) {
  if (!items.has(x)) return;
  if (!x.want && !x.lost) x.renderer.forceContextLoss();
  if (x.want && x.lost) wake(x);
}
/**
 * Asking for the card back can fail (asked too early, or the browser had taken it): it is asked again, and after three times the
 * scene is built anew. Without this a scene met while scrolling fast stayed stuck on its first moments.
 */
function wake(x: Item) {
  try { x.renderer.forceContextRestore(); } catch { /* asked too early */ }
  const n = ++x.tries;
  window.setTimeout(() => {
    if (!items.has(x) || !x.want || !x.lost || x.tries !== n) return;
    if (n < 4) wake(x); else { x.tries = 0; x.remake?.(); }
  }, 140 + n * 160);
}

/** `see(true)` just before the scene comes into view, `see(false)` when it has left; `drop()` when it is removed; `remake` builds it again from nothing. */
export function glSeat(renderer: T.WebGLRenderer, scene: T.Scene, remake?: () => void) {
  const me: Item = { renderer, seen: true, want: true, lost: false, tries: 0, at: performance.now(), remake }, dom = renderer.domElement;
  items.add(me);
  const gone = (e: Event) => { e.preventDefault(); me.lost = true; if (me.want) window.setTimeout(() => settle(me), 80); };
  const back = () => {
    me.lost = false; me.tries = 0;
    const list = rooms.get(renderer);
    if (list) rooms.set(renderer, list.map(({ tex, make }) => {
      const fresh = make();
      if (scene.environment === tex) scene.environment = fresh;
      scene.traverse((o) => { const m = (o as T.Mesh).material; for (const k of Array.isArray(m) ? m : m ? [m] : []) { const s = k as T.MeshStandardMaterial; if (s.envMap === tex) { s.envMap = fresh; s.needsUpdate = true; } } });
      tex.dispose();
      return { tex: fresh, make };
    }));
    if (!me.want) window.setTimeout(() => settle(me), 80);
  };
  dom.addEventListener("webglcontextlost", gone);
  dom.addEventListener("webglcontextrestored", back);
  trim();
  return {
    see(on: boolean) {
      me.seen = on;
      me.at = performance.now();
      if (on) me.want = true;
      trim();
    },
    /** On screen and without the card: ask for it now (called from time to time by the scene itself). */
    check() { if (me.seen && (me.lost || renderer.getContext().isContextLost())) { me.lost = true; if (!me.tries) wake(me); } },
    drop() { items.delete(me); dom.removeEventListener("webglcontextlost", gone); dom.removeEventListener("webglcontextrestored", back); rooms.delete(renderer); },
  };
}
