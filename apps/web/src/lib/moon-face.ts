import { planetMap } from "./light-img";
import { PLANET_MAPS } from "./stage3d";

/** The real face of the Moon in a square canvas, lit for its phase (0 new, 90 first quarter, 180 full, 270 last quarter). null when the map cannot be read. */
export function moonFace(size: number, angle: number): Promise<HTMLCanvasElement | null> {
  return new Promise((done) => {
    const im = new Image(); im.crossOrigin = "anonymous"; im.onerror = () => done(null);
    im.onload = () => {
      const M = document.createElement("canvas"); M.width = 1024; M.height = 512;
      const m = M.getContext("2d", { willReadFrequently: true });
      if (!m) return done(null);
      m.drawImage(im, 0, 0, 1024, 512);
      let src: Uint8ClampedArray; try { src = m.getImageData(0, 0, 1024, 512).data; } catch { return done(null); }
      const c = document.createElement("canvas"); c.width = c.height = size;
      const g = c.getContext("2d")!, out = g.createImageData(size, size), H = size / 2, a = (angle * Math.PI) / 180, lx = Math.sin(a), lz = -Math.cos(a);
      for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
        const u = (px + 0.5 - H) / H, v = (H - py - 0.5) / H, rr = u * u + v * v;
        if (rr > 1) continue;
        const z = Math.sqrt(1 - rr), k = (Math.min(511, Math.floor((0.5 - Math.asin(v) / Math.PI) * 512)) * 1024 + (Math.floor((0.5 + Math.atan2(u, z) / 6.28318) * 1024) & 1023)) * 4;
        const lit = Math.max(0, Math.min(1, (u * lx + z * lz) * 2.2 + 0.08)), l = 0.05 + 1.12 * lit, i = (py * size + px) * 4;
        out.data[i] = Math.min(255, (24 + src[k]! * 1.2) * l); out.data[i + 1] = Math.min(255, (24 + src[k + 1]! * 1.19) * l); out.data[i + 2] = Math.min(255, (26 + src[k + 2]! * 1.17) * l + 5); out.data[i + 3] = Math.min(255, (1 - Math.sqrt(rr)) * H * 180);
      }
      g.putImageData(out, 0, 0); done(c);
    };
    im.src = planetMap(`${PLANET_MAPS}moon.jpg`);
  });
}
