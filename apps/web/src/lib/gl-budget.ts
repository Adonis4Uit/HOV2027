/**
 * How many 3D scenes may hold the graphics card at once. A phone allows about eight; after that the browser empties the oldest
 * one, and going back up the page one found a black square. Here the scenes that are off screen are put to sleep before that
 * happens (the card is freed, the scene stays in memory) and wake up when they are about to be seen again.
 */
import type * as T from "three";

type Item = { renderer: T.WebGLRenderer; seen: boolean; asleep: boolean; at: number };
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

function trim() {
  const awake = [...items].filter((x) => !x.asleep);
  const idle = awake.filter((x) => !x.seen).sort((a, b) => a.at - b.at);
  for (let n = awake.length - limit(); n > 0 && idle.length; n--) {
    const x = idle.shift()!;
    x.asleep = true;
    x.renderer.forceContextLoss();
  }
}

/** `see(true)` just before the scene comes into view, `see(false)` when it has left; `drop()` when it is removed. */
export function glSeat(renderer: T.WebGLRenderer, scene: T.Scene) {
  const me: Item = { renderer, seen: true, asleep: false, at: performance.now() };
  items.add(me);
  const back = () => {
    me.asleep = false;
    const list = rooms.get(renderer);
    if (!list) return;
    rooms.set(renderer, list.map(({ tex, make }) => {
      const fresh = make();
      if (scene.environment === tex) scene.environment = fresh;
      scene.traverse((o) => { const m = (o as T.Mesh).material; for (const k of Array.isArray(m) ? m : m ? [m] : []) { const s = k as T.MeshStandardMaterial; if (s.envMap === tex) { s.envMap = fresh; s.needsUpdate = true; } } });
      tex.dispose();
      return { tex: fresh, make };
    }));
  };
  renderer.domElement.addEventListener("webglcontextrestored", back);
  trim();
  return {
    see(on: boolean) {
      me.seen = on;
      me.at = performance.now();
      if (on && me.asleep) renderer.forceContextRestore();
      trim();
    },
    drop() { items.delete(me); renderer.domElement.removeEventListener("webglcontextrestored", back); rooms.delete(renderer); },
  };
}
