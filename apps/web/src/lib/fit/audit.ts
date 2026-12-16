/**
 * The fit audit: the dressed body drawn in software from several sides, to measure what the eye would see.
 * For every piece: how much skin shows through the cloth where the cloth should cover it ("poke"), and how far the
 * cloth stands off the body ("clear"). Pure numbers and a picture in letters; no WebGL, so it runs on the server too.
 */
import { PART, ringC, trunkC, type BodyMap } from "./body";
import { dress, type Cut } from "./garments";
import { RIGID } from "./skin";

/** Families that may hide one another legitimately: 0 trunk and legs, 1 head, 2 and 3 the arms. */
const BONE_FAMILY = [0, 0, 0, 1, 2, 2, 2, 3, 3, 3, 0, 0, 0, 0, 0, 0];
const family = (part: number) => (part >= RIGID ? (BONE_FAMILY[part - RIGID] ?? 0) : part === PART.head ? 1 : part === PART.armP ? 2 : part === PART.armN ? 3 : 0);
const VIEWS = [0, 45, 90, 135, 180, 270];
const LETTER: Record<string, string> = { dress: "D", top: "T", jacket: "J", coat: "C", trousers: "P", skirt: "S", shoes: "O", hat: "H", jewelry: "N" };
const BODY_LETTER = ["t", "h", "a", "a"];

type Buf = { d: Float32Array; f: Int8Array };
function raster(b: Buf, pos: ArrayLike<number>, idx: ArrayLike<number>, part: ArrayLike<number>, cs: number, sn: number, W: number, Hp: number, S: number, top: number) {
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t]!, bb = idx[t + 1]!, c = idx[t + 2]!;
    const ax = (pos[a * 3]! * cs - pos[a * 3 + 2]! * sn) * S + W / 2, ay = (top - pos[a * 3 + 1]!) * S, ad = pos[a * 3]! * sn + pos[a * 3 + 2]! * cs;
    const bx = (pos[bb * 3]! * cs - pos[bb * 3 + 2]! * sn) * S + W / 2, by = (top - pos[bb * 3 + 1]!) * S, bd = pos[bb * 3]! * sn + pos[bb * 3 + 2]! * cs;
    const cx = (pos[c * 3]! * cs - pos[c * 3 + 2]! * sn) * S + W / 2, cy = (top - pos[c * 3 + 1]!) * S, cd = pos[c * 3]! * sn + pos[c * 3 + 2]! * cs;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(Hp - 1, Math.ceil(Math.max(ay, by, cy)));
    const fam = family(part[a]!);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, w2 = 1 - w0 - w1;
      if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue;
      const d = w0 * ad + w1 * bd + w2 * cd, k = y * W + x;
      if (d > b.d[k]!) { b.d[k] = d; b.f[k] = fam; }
    }
  }
}

export type WearIn = { category: string; shape?: string | null; cut?: Cut | null; slug?: string };
/** `fit`: the stand-off in millimetres on the body's centre lines, per band, seen from the front, the side and the back (null where the piece is not there or an arm hides it). */
export type PieceAudit = { piece: string; category: string; verts: number; top: number; hem: number; halfW: number; poke: number[]; pokeMax: number; clearMm: number; clearP90Mm: number; fit: Record<string, (number | null)[]>;
  /** Share of the bust (front view, apex ±) the piece covers, in percent; null when it is not a piece for the trunk. */
  bustCover: number | null;
  /** How far the piece lies from the skin, vertex by vertex, in millimetres: nearest, median, farthest 5%. A floating or sunken piece shows here. */
  near: [number, number, number];
  /** How even the cloth is: the angle between neighbouring facets in degrees, typical and the worst 5%. Smooth cloth stays in single figures; a crumpled piece does not. */
  crease: [number, number] };

/**
 * Measure a look on a body. `poke` is, per view (0° front, 45°, 90° side, 135°, 180° back, 270°), the share in percent of
 * the piece's picture where the body it should cover shows in front of it; `clearMm` the median stand-off in millimetres.
 */
export function fitAudit(m: BodyMap, wear: WearIn[], cols = 46, rows = 60): { pieces: PieceAudit[]; front: string; side: string } {
  const S = 220, W = Math.ceil(1.3 * S), top = m.H + 0.16, Hp = Math.ceil((top + 0.02) * S), N = W * Hp;
  const worn = dress(m, wear);
  const out: PieceAudit[] = worn.map(({ g, built }) => {
    let hi = -Infinity, lo = Infinity, hw = 0, verts = 0;
    for (const p of built.pieces) { verts += p.pos.length / 3; for (let i = 0; i < p.pos.length; i += 3) { hi = Math.max(hi, p.pos[i + 1]!); lo = Math.min(lo, p.pos[i + 1]!); hw = Math.max(hw, Math.abs(p.pos[i]!)); } }
    const r = (v: number) => Math.round((v / m.H) * 1000) / 1000;
    return { piece: g.slug ?? g.category, category: g.category, verts, top: r(hi), hem: r(lo), halfW: r(hw), poke: [], pokeMax: 0, clearMm: 0, clearP90Mm: 0, fit: {}, bustCover: null, near: [0, 0, 0], crease: [0, 0] };
  });
  const bands = [
    { name: "bust", y: m.bust, leg: false }, { name: "waist", y: m.waist, leg: false }, { name: "hip", y: m.hipY, leg: false },
    { name: "thigh", y: m.crotch - 0.1 * m.H, leg: true }, { name: "calf", y: m.knee - 0.1 * m.H, leg: true },
  ];
  // The skin as a grid of points, to find how far any point of a piece lies from it.
  const CELL = 0.03, cells = new Map<number, number[]>(), keyOf = (x: number, y: number, z: number) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 64) * 1024 + (Math.floor(z / CELL) + 512);
  for (let i = 0; i < m.pos.length; i += 3) { const k = keyOf(m.pos[i]!, m.pos[i + 1]!, m.pos[i + 2]!); let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push(i); }
  const nearest = (x: number, y: number, z: number) => {
    let best = 0.09 * 0.09;
    for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) {
      const a = cells.get(keyOf(x + dx * CELL, y + dy * CELL, z + dz * CELL));
      if (a) for (const i of a) { const d = (m.pos[i]! - x) ** 2 + (m.pos[i + 1]! - y) ** 2 + (m.pos[i + 2]! - z) ** 2; if (d < best) best = d; }
    }
    return Math.sqrt(best);
  };
  worn.forEach(({ built }, gi) => {
    const d: number[] = [];
    for (const p of built.pieces) { const step = Math.max(1, Math.floor(p.pos.length / 3 / 700)) * 3; for (let i = 0; i < p.pos.length; i += step) d.push(nearest(p.pos[i]!, p.pos[i + 1]!, p.pos[i + 2]!)); }
    d.sort((a, b) => a - b);
    if (d.length) out[gi]!.near = [Math.round(d[0]! * 1000), Math.round(d[d.length >> 1]! * 1000), Math.round(d[Math.floor(d.length * 0.95)]! * 1000)];
  });
  worn.forEach(({ built }, gi) => {
    const ang: number[] = [];
    for (const p of built.pieces) {
      const nt = p.idx.length / 3, nx = new Float32Array(nt), ny = new Float32Array(nt), nz = new Float32Array(nt), edge = new Map<number, number>(), nv = p.pos.length / 3;
      for (let t = 0; t < nt; t++) {
        const a = p.idx[t * 3]! * 3, b = p.idx[t * 3 + 1]! * 3, c = p.idx[t * 3 + 2]! * 3;
        const ux = p.pos[b]! - p.pos[a]!, uy = p.pos[b + 1]! - p.pos[a + 1]!, uz = p.pos[b + 2]! - p.pos[a + 2]!, vx = p.pos[c]! - p.pos[a]!, vy = p.pos[c + 1]! - p.pos[a + 1]!, vz = p.pos[c + 2]! - p.pos[a + 2]!;
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
        if (l < 1e-10) { nx[t] = 2; continue; }
        nx[t] = x / l; ny[t] = y / l; nz[t] = z / l;
        for (let e = 0; e < 3; e++) {
          const i = p.idx[t * 3 + e]!, j = p.idx[t * 3 + ((e + 1) % 3)]!, key = Math.min(i, j) * nv + Math.max(i, j), o = edge.get(key);
          if (o === undefined) edge.set(key, t);
          else if (nx[o]! <= 1) ang.push((Math.acos(Math.min(1, Math.abs(nx[o]! * nx[t]! + ny[o]! * ny[t]! + nz[o]! * nz[t]!))) * 180) / Math.PI);
        }
      }
    }
    ang.sort((a, b) => a - b);
    if (ang.length) out[gi]!.crease = [Math.round(ang[ang.length >> 1]! * 10) / 10, Math.round(ang[Math.floor(ang.length * 0.95)]! * 10) / 10];
  });
  const hist = worn.map(() => new Uint32Array(151));
  const pics: string[] = [];
  const body: Buf = { d: new Float32Array(N), f: new Int8Array(N) }, cloth: Buf = { d: new Float32Array(N), f: new Int8Array(N) };
  const comp = new Float32Array(N), ch = new Uint8Array(N);
  for (const deg of VIEWS) {
    const a = (deg * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a), picture = deg === 0 || deg === 90;
    body.d.fill(-Infinity);
    raster(body, m.pos, m.index, m.part, cs, sn, W, Hp, S, top);
    if (picture) for (let k = 0; k < N; k++) { comp[k] = body.d[k]!; ch[k] = body.d[k]! > -Infinity ? BODY_LETTER[body.f[k]!]!.charCodeAt(0) : 32; }
    worn.forEach(({ g, built }, gi) => {
      cloth.d.fill(-Infinity);
      for (const p of built.pieces) if (p.idx.length) raster(cloth, p.pos, p.idx, p.part, cs, sn, W, Hp, S, top);
      let px = 0, poke = 0;
      const letter = (LETTER[g.category] ?? "?").charCodeAt(0), measured = g.category !== "jewelry" && g.category !== "hat";
      for (let k = 0; k < N; k++) {
        const cd = cloth.d[k]!;
        if (cd === -Infinity) continue;
        px++;
        const bd = body.d[k]!;
        let bad = false;
        if (measured && bd > -Infinity && body.f[k] === cloth.f[k]) {
          const gap = cd - bd;
          if (gap < -0.003 && gap > -0.03) { poke++; bad = true; }
          else if (gap >= 0 && gap < 0.15) hist[gi]![Math.round(gap * 1000)]!++;
        }
        if (picture) { if (bad) ch[k] = 33; else if (cd > comp[k]!) { comp[k] = cd; if (ch[k] !== 33) ch[k] = letter; } }
      }
      out[gi]!.poke.push(px ? Math.round((poke / px) * 1000) / 10 : 0);
      if (deg === 0 && (g.category === "dress" || g.category === "top" || g.category === "jacket" || g.category === "coat")) {
        // The bust: from 5 cm under the apex to 2 cm over it, 8 cm either side of the centre line.
        const c = trunkC(m, m.bust), x0 = Math.floor((c[0] - 0.08) * S + W / 2), x1 = Math.ceil((c[0] + 0.08) * S + W / 2), r0 = Math.floor((top - m.bust - 0.02) * S), r1 = Math.ceil((top - m.bust + 0.05) * S);
        let all = 0, covered = 0;
        for (let y = Math.max(0, r0); y <= Math.min(Hp - 1, r1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) { const k = y * W + x; if (body.d[k]! > -Infinity && body.f[k] === 0) { all++; if (cloth.d[k]! >= body.d[k]! - 0.003) covered++; } }
        out[gi]!.bustCover = all ? Math.round((covered / all) * 100) : null;
      }
      if (measured && g.category !== "shoes" && (deg === 0 || deg === 90 || deg === 180)) for (const band of bands) {
        if (band.leg && deg === 180) continue;
        const c = band.leg ? ringC(m.legs[0], band.y) : trunkC(m, band.y), xc = (c[0] * cs - c[1] * sn) * S + W / 2, hw = (band.leg ? 0.02 : 0.035) * S;
        const r0 = Math.max(0, Math.floor((top - band.y - 0.02) * S)), r1 = Math.min(Hp - 1, Math.ceil((top - band.y + 0.02) * S));
        const gaps: number[] = [];
        for (let y = r0; y <= r1; y++) for (let x = Math.max(0, Math.floor(xc - hw)); x <= Math.min(W - 1, Math.ceil(xc + hw)); x++) {
          const k = y * W + x, cd = cloth.d[k]!, bd = body.d[k]!;
          if (cd === -Infinity || bd === -Infinity || body.f[k] !== 0 || cloth.f[k] !== 0) continue;
          const gap = cd - bd;
          if (gap > -0.06 && gap < 0.25) gaps.push(gap);
        }
        gaps.sort((p, q) => p - q);
        (out[gi]!.fit[band.name] ??= []).push(gaps.length > 6 ? Math.round(gaps[gaps.length >> 1]! * 1000) : null);
      }
    });
    if (picture) {
      const lines: string[] = [];
      for (let r = 0; r < rows; r++) {
        let line = "";
        for (let c = 0; c < cols; c++) {
          const x0 = Math.floor((c / cols) * W), x1 = Math.floor(((c + 1) / cols) * W), y0 = Math.floor((r / rows) * Hp), y1 = Math.floor(((r + 1) / rows) * Hp);
          const count = new Map<number, number>();
          let bang = 0, n = 0;
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const v = ch[y * W + x]!; n++; if (v === 33) bang++; if (v !== 32) count.set(v, (count.get(v) ?? 0) + 1); }
          let best = 32, bn = n * 0.3;
          for (const [v, q] of count) if (q > bn) { bn = q; best = v; }
          line += bang > n * 0.08 ? "!" : String.fromCharCode(best);
        }
        lines.push(line.replace(/\s+$/, ""));
      }
      pics.push(lines.join("\n"));
    }
  }
  out.forEach((o, gi) => {
    o.pokeMax = Math.max(0, ...o.poke);
    const h = hist[gi]!; let total = 0; for (const v of h) total += v;
    let acc = 0, med = 0, p90 = 0, gotM = false;
    for (let i = 0; i < h.length; i++) { acc += h[i]!; if (!gotM && acc >= total * 0.5) { med = i; gotM = true; } if (acc >= total * 0.9) { p90 = i; break; } }
    o.clearMm = med; o.clearP90Mm = p90;
  });
  return { pieces: out, front: pics[0] ?? "", side: pics[1] ?? "" };
}
