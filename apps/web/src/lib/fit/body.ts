/**
 * The fit engine, part 1: read a body (any humanoid mesh standing with its arms a little away from the sides)
 * into the measures a tailor works from: where the waist, the crotch and the armpits are, and how far the
 * surface lies from the body's axis at every height and in every direction. Pure numbers, no three.js.
 */
export type Vec3 = [number, number, number];
/** Part of the body a point belongs to. Sides: P is +x (the figure's left when it faces +z), N is -x. */
export const PART = { torso: 0, head: 1, armP: 2, armN: 3, legP: 4, legN: 5 } as const;
/** Rings stacked along y: for each row a centre and, per direction, the distance to the surface. Direction 0 faces +z (the front). */
export type Rings = { rows: number; cols: number; y0: number; dy: number; cx: Float32Array; cz: Float32Array; r: Float32Array };
/** Rings along an arm, from the shoulder cap (t = 0) to the fingertips (t = 1). */
export type Arm = { side: 1 | -1; A: Vec3; d: Vec3; len: number; u: Vec3; v: Vec3; rows: number; cols: number; r: Float32Array; tWrist: number; tElbow: number };
/** Rings along a foot, from the heel to the toes; direction 0 faces the floor. */
export type Foot = { z0: number; dz: number; rows: number; cols: number; cx: Float32Array; cy: Float32Array; r: Float32Array };
export type BodyMap = {
  H: number;
  pos: Float32Array;
  index: Uint32Array;
  part: Uint8Array;
  crotch: number; hipJ: number; waist: number; hipY: number; bust: number; neckBase: number; neckMin: number; knee: number; ankle: number;
  /** Per side (P, N): armpit height and where the sleeve seam crosses it. */
  armpit: [number, number]; cutX: [number, number];
  col: Rings; hull: Rings; legs: [Rings, Rings]; arms: [Arm, Arm]; feet: [Foot, Foot];
  flipped: boolean;
  /** What the scan held besides the figure, and what was removed before reading it (a plate under the feet). */
  note?: string;
};

const DY = 0.01;
const TAU = Math.PI * 2;
const median = (a: number[]) => (a.length ? [...a].sort((p, q) => p - q)[a.length >> 1]! : 0);
const sstep = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a || 1e-9))); return t * t * (3 - 2 * t); };
export const smooth01 = sstep;

/** Distance to the surface at a height and a direction (radians, 0 = front, towards +x). */
export function ringR(R: Rings, y: number, th: number): number {
  const fr = Math.min(R.rows - 1, Math.max(0, (y - R.y0) / R.dy)), i0 = Math.floor(fr), i1 = Math.min(R.rows - 1, i0 + 1), a = fr - i0;
  let fc = ((th / TAU) % 1) * R.cols;
  if (fc < 0) fc += R.cols;
  const j0 = Math.floor(fc) % R.cols, j1 = (j0 + 1) % R.cols, b = fc - Math.floor(fc);
  const g = (i: number, j: number) => R.r[i * R.cols + j]!;
  return (g(i0, j0) * (1 - b) + g(i0, j1) * b) * (1 - a) + (g(i1, j0) * (1 - b) + g(i1, j1) * b) * a;
}
export function ringC(R: Rings, y: number): [number, number] {
  const fr = Math.min(R.rows - 1, Math.max(0, (y - R.y0) / R.dy)), i0 = Math.floor(fr), i1 = Math.min(R.rows - 1, i0 + 1), a = fr - i0;
  return [R.cx[i0]! * (1 - a) + R.cx[i1]! * a, R.cz[i0]! * (1 - a) + R.cz[i1]! * a];
}
/** The same for an arm: t along it (0..1), th round it. */
export function armR(A: Arm, t: number, th: number): number {
  const fr = Math.min(A.rows - 1, Math.max(0, t * (A.rows - 1))), i0 = Math.floor(fr), i1 = Math.min(A.rows - 1, i0 + 1), a = fr - i0;
  let fc = ((th / TAU) % 1) * A.cols;
  if (fc < 0) fc += A.cols;
  const j0 = Math.floor(fc) % A.cols, j1 = (j0 + 1) % A.cols, b = fc - Math.floor(fc);
  const g = (i: number, j: number) => A.r[i * A.cols + j]!;
  return (g(i0, j0) * (1 - b) + g(i0, j1) * b) * (1 - a) + (g(i1, j0) * (1 - b) + g(i1, j1) * b) * a;
}
/** A point on (or off) an arm: t along it, th round it, r from its axis. */
export function armPoint(A: Arm, t: number, th: number, r: number): Vec3 {
  const c = Math.cos(th) * r, s = Math.sin(th) * r, l = t * A.len;
  return [A.A[0] + A.d[0] * l + A.u[0] * c + A.v[0] * s, A.A[1] + A.d[1] * l + A.u[1] * c + A.v[1] * s, A.A[2] + A.d[2] * l + A.u[2] * c + A.v[2] * s];
}
export function armT(A: Arm, x: number, y: number, z: number): number {
  return ((x - A.A[0]) * A.d[0] + (y - A.A[1]) * A.d[1] + (z - A.A[2]) * A.d[2]) / A.len;
}

/** Fill the directions nothing was measured in, then soften: rows × cols of distances. */
function finish(r: Float32Array, rows: number, cols: number, passes = 2) {
  let last = -1;
  for (let i = 0; i < rows; i++) {
    const o = i * cols;
    let any = -1;
    for (let j = 0; j < cols; j++) if (r[o + j]! > 0) { any = j; break; }
    if (any < 0) continue;
    for (let j = 0; j < cols; j++) {
      if (r[o + j]! > 0) continue;
      let a = 1, b = 1;
      while (!(r[o + ((j - a + cols * 4) % cols)]! > 0)) a++;
      while (!(r[o + ((j + b) % cols)]! > 0)) b++;
      const ra = r[o + ((j - a + cols * 4) % cols)]!, rb = r[o + ((j + b) % cols)]!;
      r[o + j] = -((ra * b + rb * a) / (a + b)); // negative marks "filled", so it is not used as a source
    }
    for (let j = 0; j < cols; j++) r[o + j] = Math.abs(r[o + j]!);
    last = i;
  }
  // Rows with nothing at all take their nearest measured neighbour.
  const has = (i: number) => r[i * cols]! > 0;
  for (let i = 0; i < rows; i++) {
    if (has(i)) continue;
    let a = i - 1, b = i + 1;
    while (a >= 0 && !has(a)) a--;
    while (b < rows && !has(b)) b++;
    const src = a >= 0 && (b >= rows || i - a <= b - i) ? a : b < rows ? b : last;
    if (src < 0) continue;
    for (let j = 0; j < cols; j++) r[i * cols + j] = r[src * cols + j]!;
  }
  const t = new Float32Array(r.length);
  // The measure is grainy (few samples per direction, a rough scanned skin): take the outer envelope, then smooth it.
  // What is cut on these rings must lie outside the skin, and cloth is smoother than what it covers.
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    let v = 0;
    for (let a = -1; a <= 1; a++) { const ii = Math.min(rows - 1, Math.max(0, i + a)) * cols; v = Math.max(v, r[ii + ((j + cols - 1) % cols)]!, r[ii + j]!, r[ii + ((j + 1) % cols)]!); }
    t[i * cols + j] = v;
  }
  r.set(t);
  for (let p = 0; p < passes; p++) {
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) t[i * cols + j] = (r[i * cols + ((j + cols - 1) % cols)]! + 2 * r[i * cols + j]! + r[i * cols + ((j + 1) % cols)]!) / 4;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) r[i * cols + j] = (t[Math.max(0, i - 1) * cols + j]! + 2 * t[i * cols + j]! + t[Math.min(rows - 1, i + 1) * cols + j]!) / 4;
  }
}
function soften(a: Float32Array, k = 2) {
  const t = new Float32Array(a.length);
  for (let p = 0; p < k; p++) {
    for (let i = 0; i < a.length; i++) t[i] = (a[Math.max(0, i - 1)]! + 2 * a[i]! + a[Math.min(a.length - 1, i + 1)]!) / 4;
    a.set(t);
  }
}
/** Stretch a ring over its hollows, the way cloth bridges them (0 = as measured, 1 = fully convex). */
export function convexRing(r: ArrayLike<number>, cols: number, amount = 1): Float32Array {
  const px: number[] = [], pz: number[] = [];
  for (let j = 0; j < cols; j++) { const th = (j / cols) * TAU; px.push(r[j]! * Math.sin(th)); pz.push(r[j]! * Math.cos(th)); }
  const id = px.map((_, i) => i).sort((a, b) => px[a]! - px[b]! || pz[a]! - pz[b]!);
  const cross = (o: number, a: number, b: number) => (px[a]! - px[o]!) * (pz[b]! - pz[o]!) - (pz[a]! - pz[o]!) * (px[b]! - px[o]!);
  const lo: number[] = [], up: number[] = [];
  for (const i of id) { while (lo.length >= 2 && cross(lo[lo.length - 2]!, lo[lo.length - 1]!, i) <= 0) lo.pop(); lo.push(i); }
  for (let k = id.length - 1; k >= 0; k--) { const i = id[k]!; while (up.length >= 2 && cross(up[up.length - 2]!, up[up.length - 1]!, i) <= 0) up.pop(); up.push(i); }
  const hull = lo.slice(0, -1).concat(up.slice(0, -1));
  const out = new Float32Array(cols);
  for (let j = 0; j < cols; j++) {
    const th = (j / cols) * TAU, dx = Math.sin(th), dz = Math.cos(th);
    let best = r[j]!;
    for (let k = 0; k < hull.length; k++) {
      const a = hull[k]!, b = hull[(k + 1) % hull.length]!;
      const ex = px[b]! - px[a]!, ez = pz[b]! - pz[a]!, den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (px[a]! * ez - pz[a]! * ex) / den, s = (px[a]! * dz - pz[a]! * dx) / den;
      if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t);
    }
    out[j] = r[j]! + (best - r[j]!) * amount;
  }
  return out;
}

/** Read a body. `src` holds x,y,z triples in any unit and placement; `targetH` is the height it is scaled to (metres). */
/**
 * A scan often stands on a plate or a patch of floor. It is not part of the body: measured as feet it gives shoes the
 * size of the plate. Loose pieces lying on the floor are dropped; a plate fused to the soles is cut off at its thickness.
 * Returns the faces to keep, the points left without a face, and a note for the probe.
 */
function dropBase(src: ArrayLike<number>, index: Uint32Array): { index: Uint32Array; dead: Uint8Array; note: string } {
  const n = Math.floor(src.length / 3), dead = new Uint8Array(n);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) { const y = src[i * 3 + 1]!; if (y < lo) lo = y; if (y > hi) hi = y; }
  const h = Math.max(1e-9, hi - lo), q = 1e4 / h;
  // Points at the same place are one point (scans repeat points along the seams of their picture).
  const weld = new Map<string, number>(), root = new Int32Array(n), par = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${Math.round(src[i * 3]! * q)},${Math.round(src[i * 3 + 1]! * q)},${Math.round(src[i * 3 + 2]! * q)}`; const w = weld.get(k); if (w === undefined) { weld.set(k, i); root[i] = i; } else root[i] = w; par[i] = i; }
  const find = (a: number): number => { while (par[a] !== a) { par[a] = par[par[a]!]!; a = par[a]!; } return a; };
  for (let t = 0; t + 2 < index.length; t += 3) { const a = find(root[index[t]!]!), b = find(root[index[t + 1]!]!), c = find(root[index[t + 2]!]!); if (a !== b) par[b] = a; const a2 = find(a); if (a2 !== c) par[c] = a2; }
  const box = new Map<number, number[]>();
  for (let i = 0; i < n; i++) { const r = find(root[i]!), x = src[i * 3]!, y = src[i * 3 + 1]!, z = src[i * 3 + 2]!, b = box.get(r); if (!b) box.set(r, [y, y, 1, x, x, z, z]); else { if (y < b[0]!) b[0] = y; if (y > b[1]!) b[1] = y; b[2] = b[2]! + 1; if (x < b[3]!) b[3] = x; if (x > b[4]!) b[4] = x; if (z < b[5]!) b[5] = z; if (z > b[6]!) b[6] = z; } }
  let main = -1, tall = -1;
  for (const [r, b] of box) if (b[1]! - b[0]! > tall) { tall = b[1]! - b[0]!; main = r; }
  // A piece that is not the figure, lies on the floor (its top under 5% of the height) and is wider and deeper than
  // any pair of feet, or is a thin wide sheet, is a plate, a shadow or a stand. (Feet made as pieces of their own stay.)
  const flat = new Set<number>();
  for (const [r, b] of box) { const ex = b[4]! - b[3]!, ez = b[6]! - b[5]!; if (r !== main && b[1]! < lo + 0.05 * h && ((ex > 0.2 * h && ez > 0.2 * h) || (b[1]! - b[0]! < 0.012 * h && Math.max(ex, ez) > 0.2 * h))) flat.add(r); }
  let faces: number[] = [];
  for (let t = 0; t + 2 < index.length; t += 3) if (!flat.has(find(root[index[t]!]!))) faces.push(index[t]!, index[t + 1]!, index[t + 2]!);
  let note = `${box.size} piece(s)` + (flat.size ? `, loose base removed: ${flat.size}` : "");
  // A plate fused to the soles: the lowest slab is wider than the feet just above it.
  const used = new Uint8Array(n);
  for (const v of faces) used[v] = 1;
  const ext = (y0: number, y1: number) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, c = 0; for (let i = 0; i < n; i++) { if (!used[i]) continue; const y = src[i * 3 + 1]! - lo; if (y < y0 || y >= y1) continue; const x = src[i * 3]!, z = src[i * 3 + 2]!; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; c++; } return c > 8 ? [x1 - x0, z1 - z0] : null; };
  let floor = Infinity;
  for (let i = 0; i < n; i++) if (used[i] && src[i * 3 + 1]! < floor) floor = src[i * 3 + 1]!;
  const off = floor - lo, feet = ext(off + 0.022 * h, off + 0.04 * h), low = ext(off, off + 0.006 * h), wide = (e: number[] | null) => !!e && !!feet && (e[0]! > feet[0]! * 1.2 + 0.02 * h || e[1]! > feet[1]! * 1.2 + 0.02 * h);
  const pc = (v: number) => Math.round((v / h) * 1000) / 10;
  if (feet && low) note += `, floor slab ${pc(low[0]!)}x${pc(low[1]!)}% vs feet ${pc(feet[0]!)}x${pc(feet[1]!)}%`;
  if (feet && wide(low)) {
    let t = 0.006 * h;
    while (t < 0.04 * h && wide(ext(off + t, off + t + 0.003 * h))) t += 0.003 * h;
    const cutY = floor + t + 0.001 * h, keep: number[] = [];
    for (let f = 0; f + 2 < faces.length; f += 3) { const under = (src[faces[f]! * 3 + 1]! < cutY ? 1 : 0) + (src[faces[f + 1]! * 3 + 1]! < cutY ? 1 : 0) + (src[faces[f + 2]! * 3 + 1]! < cutY ? 1 : 0); if (under < 2) keep.push(faces[f]!, faces[f + 1]!, faces[f + 2]!); }
    note += `, fused plate cut at ${pc(t)}%`;
    faces = keep;
  }
  used.fill(0);
  for (const v of faces) used[v] = 1;
  for (let i = 0; i < n; i++) if (!used[i]) dead[i] = 1;
  return { index: Uint32Array.from(faces), dead, note };
}

export function readBody(src: ArrayLike<number>, idx: ArrayLike<number> | null, targetH: number): BodyMap {
  const n = Math.floor(src.length / 3);
  const pos = new Float32Array(n * 3);
  const index0 = new Uint32Array(idx ? idx.length : n);
  if (idx) for (let i = 0; i < idx.length; i++) index0[i] = idx[i]!; else for (let i = 0; i < n; i++) index0[i] = i;
  const base = dropBase(src, index0), dead = base.dead;
  let minY = Infinity, maxY = -Infinity, anchor = 0;
  for (let i = 0; i < n; i++) { if (dead[i]) continue; const y = src[i * 3 + 1]!; if (y < minY) minY = y; if (y > maxY) { maxY = y; anchor = i; } }
  const k = targetH / Math.max(1e-9, maxY - minY), H = targetH;
  for (let i = 0; i < n; i++) { pos[i * 3] = src[i * 3]! * k; pos[i * 3 + 1] = (src[i * 3 + 1]! - minY) * k; pos[i * 3 + 2] = src[i * 3 + 2]! * k; }
  // Stand it on the axis: the trunk's middle goes to x = 0, z = 0.
  const bx: number[] = [], bz: number[] = [];
  // Points that belonged to the plate go to a point of the figure, where they are harmless (they carry no face).
  for (let i = 0; i < n; i++) if (dead[i]) { pos[i * 3] = pos[anchor * 3]!; pos[i * 3 + 1] = pos[anchor * 3 + 1]!; pos[i * 3 + 2] = pos[anchor * 3 + 2]!; }
  for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1]!; if (!dead[i] && y > 0.5 * H && y < 0.62 * H) { bx.push(pos[i * 3]!); bz.push(pos[i * 3 + 2]!); } }
  const mx = median(bx), mz = median(bz);
  // Which way does it face? The toes tell: they reach further forward than the ankles.
  let zf = 0, nf = 0, za = 0, na = 0;
  for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]! - mz; if (y < 0.025 * H) { zf += z; nf++; } else if (y > 0.07 * H && y < 0.12 * H) { za += z; na++; } }
  const flipped = nf > 0 && na > 0 && zf / nf < za / na - 0.008 * H;
  const sg = flipped ? -1 : 1;
  for (let i = 0; i < n; i++) { pos[i * 3] = (pos[i * 3]! - mx) * sg; pos[i * 3 + 2] = (pos[i * 3 + 2]! - mz) * sg; }
  const index = base.index;

  // Points spread evenly over the surface (about every 4 mm): everything below is measured on them.
  const sx: number[] = [], sy: number[] = [], sz: number[] = [];
  const P = (i: number, c: number) => pos[i * 3 + c]!;
  for (let t = 0; t + 2 < index.length; t += 3) {
    const a = index[t]!, b = index[t + 1]!, c = index[t + 2]!;
    const e = Math.max(Math.hypot(P(a, 0) - P(b, 0), P(a, 1) - P(b, 1), P(a, 2) - P(b, 2)), Math.hypot(P(b, 0) - P(c, 0), P(b, 1) - P(c, 1), P(b, 2) - P(c, 2)), Math.hypot(P(c, 0) - P(a, 0), P(c, 1) - P(a, 1), P(c, 2) - P(a, 2)));
    const m = Math.min(40, Math.max(1, Math.ceil(e / 0.006)));
    const put = (u: number, v: number) => { const w = 1 - u - v; sx.push(P(a, 0) * w + P(b, 0) * u + P(c, 0) * v); sy.push(P(a, 1) * w + P(b, 1) * u + P(c, 1) * v); sz.push(P(a, 2) * w + P(b, 2) * u + P(c, 2) * v); };
    for (let i = 0; i < m; i++) for (let j = 0; j < m - i; j++) { put((i + 1 / 3) / m, (j + 1 / 3) / m); if (i + j < m - 1) put((i + 2 / 3) / m, (j + 2 / 3) / m); }
  }
  const S = sx.length, nS = Math.ceil(H / DY) + 2;
  const slab = (y: number) => Math.min(nS - 1, Math.max(0, Math.floor(y / DY)));
  const start = new Int32Array(nS + 1), order = new Int32Array(S);
  for (let i = 0; i < S; i++) start[slab(sy[i]!) + 1]!++;
  for (let i = 0; i < nS; i++) start[i + 1] = start[i + 1]! + start[i]!;
  { const fill = start.slice(0, nS); for (let i = 0; i < S; i++) { const s = slab(sy[i]!); order[fill[s]!] = i; fill[s] = fill[s]! + 1; } }
  const each = (i: number, f: (s: number) => void) => { for (let q = start[i]!; q < start[i + 1]!; q++) f(order[q]!); };

  // The crotch: the highest level where the legs stand apart.
  const gapAt = (i: number) => {
    const xs: number[] = [];
    each(i, (s) => { if (Math.abs(sx[s]!) < 0.1 * H) xs.push(sx[s]!); });
    if (xs.length < 8) return 0;
    xs.sort((a, b) => a - b);
    let best = 0;
    for (let q = 0; q + 1 < xs.length; q++) { const g = xs[q + 1]! - xs[q]!; if (g > best && xs[q]! < 0.03 * H && xs[q + 1]! > -0.03 * H) best = g; }
    return best;
  };
  let crotch = 0.47 * H;
  for (let i = slab(0.53 * H); i >= slab(0.41 * H); i--) if (gapAt(i) > 0.005 * H && gapAt(i - 2) > 0.005 * H && gapAt(i - 4) > 0.005 * H) { crotch = (i + 1) * DY; break; }

  // The arms: at each level, the gap between the trunk (or thigh) and the arm beside it.
  const bound: [Float32Array, Float32Array] = [new Float32Array(nS).fill(NaN), new Float32Array(nS).fill(NaN)];
  const armpit: [number, number] = [0.74 * H, 0.74 * H], cutX: [number, number] = [0.11 * H, 0.11 * H], low: [number, number] = [nS, nS];
  for (let side = 0; side < 2; side++) {
    const sgn = side ? -1 : 1, b = bound[side]!;
    for (let i = slab(0.3 * H); i <= slab(0.86 * H); i++) {
      const xs: number[] = [];
      each(i, (s) => { const v = sx[s]! * sgn; if (v > 0) xs.push(v); });
      xs.sort((p, q) => p - q);
      for (let q = 0; q + 1 < xs.length; q++) if (xs[q]! >= 0.045 * H && xs[q + 1]! - xs[q]! >= 0.007 * H) { b[i] = (xs[q]! + xs[q + 1]!) / 2; break; }
    }
    let top = -1;
    for (let i = slab(0.86 * H); i >= slab(0.5 * H); i--) {
      let ok = true;
      for (let q = 0; q < 6; q++) if (Number.isNaN(b[i - q]!)) ok = false;
      if (ok) { top = i; break; }
    }
    if (top < 0) continue;
    let lo = top;
    while (lo > 1 && (!Number.isNaN(b[lo - 1]!) || !Number.isNaN(b[lo - 2]!) || !Number.isNaN(b[lo - 3]!))) lo--;
    for (let i = lo; i <= top; i++) if (Number.isNaN(b[i]!)) { let a = i - 1, c = i + 1; while (Number.isNaN(b[a]!)) a--; while (Number.isNaN(b[c]!)) c++; b[i] = b[a]! + ((b[c]! - b[a]!) * (i - a)) / (c - a); }
    armpit[side] = (top + 1) * DY;
    cutX[side] = b[top]!;
    low[side] = lo;
  }
  const partOf = (x: number, y: number): number => {
    const side = x >= 0 ? 0 : 1, ax = Math.abs(x), ap = armpit[side]!;
    if (y >= ap) { if (y < ap + 0.1 * H && ax > cutX[side]! + 0.35 * (y - ap)) return 2 + side; }
    else { const i = slab(y); if (i >= low[side]! && ax > bound[side]![i]!) return 2 + side; }
    return y < crotch ? 4 + side : 0;
  };
  const sp = new Uint8Array(S);
  for (let i = 0; i < S; i++) sp[i] = partOf(sx[i]!, sy[i]!);

  // Neck, waist, hips, bust: read off the trunk's width and depth, level by level.
  const wT = new Float32Array(nS), fT = new Float32Array(nS).fill(-1);
  for (let i = 0; i < nS; i++) each(i, (s) => { if (sp[s] === 0) { wT[i] = Math.max(wT[i]!, Math.abs(sx[s]!)); fT[i] = Math.max(fT[i]!, sz[s]!); } });
  const argBy = (a: number, b: number, f: (i: number) => number) => { let bi = slab(a), bv = -Infinity; for (let i = slab(a); i <= slab(b); i++) { const v = f(i); if (v > bv) { bv = v; bi = i; } } return bi; };
  const iNeck = argBy(0.8 * H, 0.93 * H, (i) => (wT[i]! > 0 ? -wT[i]! : -Infinity));
  const neckMin = (iNeck + 0.5) * DY;
  let iNb = iNeck;
  while (iNb > slab(Math.max(armpit[0], armpit[1]) + 0.03 * H) && wT[iNb]! < 1.8 * wT[iNeck]!) iNb--;
  const neckBase = (iNb + 1) * DY;
  const apLow = Math.min(armpit[0], armpit[1]);
  const waist = (argBy(crotch + 0.09 * H, apLow - 0.05 * H, (i) => -wT[i]!) + 0.5) * DY;
  const hipY = (argBy(crotch, waist - 0.03 * H, (i) => wT[i]!) + 0.5) * DY;
  const bust = (argBy(waist + 0.05 * H, apLow + 0.02 * H, (i) => fT[i]!) + 0.5) * DY;

  // Rings round the trunk and head.
  const rings = (y0: number, y1: number, cols: number, use: (s: number) => boolean, centreX: boolean): Rings => {
    const rows = Math.max(2, Math.round((y1 - y0) / DY) + 1);
    const R: Rings = { rows, cols, y0, dy: DY, cx: new Float32Array(rows), cz: new Float32Array(rows), r: new Float32Array(rows * cols) };
    const cnt = new Float32Array(rows);
    const rowOf = (y: number) => Math.round((y - y0) / DY);
    for (let s = 0; s < S; s++) { if (!use(s)) continue; const i = rowOf(sy[s]!); if (i < 0 || i >= rows) continue; R.cx[i] = R.cx[i]! + sx[s]!; R.cz[i] = R.cz[i]! + sz[s]!; cnt[i] = cnt[i]! + 1; }
    let lastX = 0, lastZ = 0;
    for (let i = 0; i < rows; i++) { if (cnt[i]! > 0) { lastX = R.cx[i]! / cnt[i]!; lastZ = R.cz[i]! / cnt[i]!; } R.cx[i] = centreX ? 0 : lastX; R.cz[i] = lastZ; }
    for (let i = rows - 2; i >= 0; i--) if (!(cnt[i]! > 0)) { R.cx[i] = R.cx[i + 1]!; R.cz[i] = R.cz[i + 1]!; }
    soften(R.cx, 14); soften(R.cz, 14);
    for (let s = 0; s < S; s++) {
      if (!use(s)) continue;
      const i = rowOf(sy[s]!);
      if (i < 0 || i >= rows) continue;
      const dx = sx[s]! - R.cx[i]!, dz = sz[s]! - R.cz[i]!, rr = Math.hypot(dx, dz);
      let j = Math.round((Math.atan2(dx, dz) / TAU) * cols) % cols;
      if (j < 0) j += cols;
      if (rr > R.r[i * cols + j]!) R.r[i * cols + j] = rr;
    }
    finish(R.r, rows, cols);
    return R;
  };
  const col = rings(crotch - 0.03, H, 72, (s) => sp[s] === 0, false);
  const hull = rings(0, crotch + 0.03, 72, (s) => sp[s]! >= 4 || (sp[s] === 0 && sy[s]! < crotch + 0.04), true);
  for (let i = 0; i < hull.rows; i++) hull.r.set(convexRing(hull.r.subarray(i * hull.cols, (i + 1) * hull.cols), hull.cols), i * hull.cols);
  { const t = new Float32Array(hull.r.length); for (let p = 0; p < 2; p++) { for (let i = 0; i < hull.rows; i++) for (let j = 0; j < hull.cols; j++) t[i * hull.cols + j] = (hull.r[Math.max(0, i - 1) * hull.cols + j]! + 2 * hull.r[i * hull.cols + j]! + hull.r[Math.min(hull.rows - 1, i + 1) * hull.cols + j]!) / 4; hull.r.set(t); } }
  const legs: [Rings, Rings] = [rings(0, crotch + 0.02, 40, (s) => sp[s] === 4 || (sp[s] === 0 && sx[s]! > 0.012 * H && sy[s]! < crotch + 0.03), false), rings(0, crotch + 0.02, 40, (s) => sp[s] === 5 || (sp[s] === 0 && sx[s]! < -0.012 * H && sy[s]! < crotch + 0.03), false)];
  // The ankle joint. The leg is thinnest a hand above it, which is no use as a landmark (hems would sit at mid-shin and
  // the foot would hinge there), so the joint is placed by proportion: 3.9% of the height, where the ankle bones are.
  const ankle = 0.039 * H;
  const knee = crotch * 0.6;

  // The arms: an axis through each, then rings along it.
  const arm = (side: number): Arm => {
    const sgn = side ? -1 : 1;
    let cxm = 0, cym = 0, czm = 0, c = 0;
    for (let s = 0; s < S; s++) if (sp[s] === 2 + side) { cxm += sx[s]!; cym += sy[s]!; czm += sz[s]!; c++; }
    const rows = 64, cols = 32, r = new Float32Array(rows * cols);
    if (c < 50) {
      // No arm found (an unusual stance): a thin stand-in beside the trunk, so nothing downstream breaks.
      const A: Vec3 = [sgn * 0.13 * H, 0.8 * H, 0], d: Vec3 = [sgn * 0.26, -0.966, 0];
      r.fill(0.03);
      return { side: sgn as 1 | -1, A, d, len: 0.38 * H, u: [0, 0, 1], v: [d[1], -d[0], 0], rows, cols, r, tWrist: 0.8, tElbow: 0.42 };
    }
    cxm /= c; cym /= c; czm /= c;
    let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
    for (let s = 0; s < S; s++) if (sp[s] === 2 + side) { const a = sx[s]! - cxm, b = sy[s]! - cym, e = sz[s]! - czm; xx += a * a; xy += a * b; xz += a * e; yy += b * b; yz += b * e; zz += e * e; }
    let d: Vec3 = [sgn * 0.3, -0.95, 0];
    for (let it = 0; it < 40; it++) { const v: Vec3 = [xx * d[0] + xy * d[1] + xz * d[2], xy * d[0] + yy * d[1] + yz * d[2], xz * d[0] + yz * d[1] + zz * d[2]]; const l = Math.hypot(v[0], v[1], v[2]) || 1; d = [v[0] / l, v[1] / l, v[2] / l]; }
    if (d[1] > 0) d = [-d[0], -d[1], -d[2]];
    let t0 = Infinity, t1 = -Infinity;
    for (let s = 0; s < S; s++) if (sp[s] === 2 + side) { const t = (sx[s]! - cxm) * d[0] + (sy[s]! - cym) * d[1] + (sz[s]! - czm) * d[2]; if (t < t0) t0 = t; if (t > t1) t1 = t; }
    const A: Vec3 = [cxm + d[0] * t0, cym + d[1] * t0, czm + d[2] * t0], len = t1 - t0;
    const fd = d[2];
    let u: Vec3 = [-d[0] * fd, -d[1] * fd, 1 - d[2] * fd];
    const ul = Math.hypot(u[0], u[1], u[2]) || 1;
    u = [u[0] / ul, u[1] / ul, u[2] / ul];
    const v: Vec3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    for (let s = 0; s < S; s++) {
      if (sp[s] !== 2 + side) continue;
      const px = sx[s]! - A[0], py = sy[s]! - A[1], pz = sz[s]! - A[2];
      const t = (px * d[0] + py * d[1] + pz * d[2]) / len, i = Math.round(t * (rows - 1));
      if (i < 0 || i >= rows) continue;
      const a = px * u[0] + py * u[1] + pz * u[2], b = px * v[0] + py * v[1] + pz * v[2];
      let j = Math.round((Math.atan2(b, a) / TAU) * cols) % cols;
      if (j < 0) j += cols;
      const rr = Math.hypot(a, b);
      if (rr > r[i * cols + j]!) r[i * cols + j] = rr;
    }
    finish(r, rows, cols);
    let tw = 0.78, bv = Infinity;
    for (let i = Math.round(0.6 * (rows - 1)); i <= Math.round(0.9 * (rows - 1)); i++) { let a = 0; for (let j = 0; j < cols; j++) a += r[i * cols + j]!; if (a < bv) { bv = a; tw = i / (rows - 1); } }
    return { side: sgn as 1 | -1, A, d, len, u, v, rows, cols, r, tWrist: tw, tElbow: tw * 0.53 };
  };
  const arms: [Arm, Arm] = [arm(0), arm(1)];

  // The feet: rings from heel to toe (for shoes).
  const foot = (side: number): Foot => {
    let z0 = Infinity, z1 = -Infinity;
    const top = Math.min(ankle, 0.05 * H);
    for (let s = 0; s < S; s++) if (sp[s] === 4 + side && sy[s]! < top) { if (sz[s]! < z0) z0 = sz[s]!; if (sz[s]! > z1) z1 = sz[s]!; }
    const rows = 30, cols = 28;
    if (!(z1 > z0)) { z0 = -0.06; z1 = 0.16; }
    const dz = (z1 - z0) / (rows - 1);
    const F: Foot = { z0, dz, rows, cols, cx: new Float32Array(rows), cy: new Float32Array(rows), r: new Float32Array(rows * cols) };
    const cnt = new Float32Array(rows);
    for (let s = 0; s < S; s++) if (sp[s] === 4 + side && sy[s]! < top) { const i = Math.round((sz[s]! - z0) / dz); F.cx[i] = F.cx[i]! + sx[s]!; F.cy[i] = F.cy[i]! + sy[s]!; cnt[i] = cnt[i]! + 1; }
    let lx = (side ? -1 : 1) * 0.05 * H, ly = 0.02 * H;
    for (let i = 0; i < rows; i++) { if (cnt[i]! > 0) { lx = F.cx[i]! / cnt[i]!; ly = F.cy[i]! / cnt[i]!; } F.cx[i] = lx; F.cy[i] = ly; }
    soften(F.cx, 5); soften(F.cy, 5);
    for (let s = 0; s < S; s++) if (sp[s] === 4 + side && sy[s]! < top) {
      const i = Math.round((sz[s]! - z0) / dz), dx = sx[s]! - F.cx[i]!, dy = sy[s]! - F.cy[i]!;
      let j = Math.round((Math.atan2(dx, -dy) / TAU) * cols) % cols;
      if (j < 0) j += cols;
      const rr = Math.hypot(dx, dy);
      if (rr > F.r[i * cols + j]!) F.r[i * cols + j] = rr;
    }
    finish(F.r, rows, cols);
    // A shoe is cut on this: every section convex, and smooth from heel to toe.
    for (let i = 0; i < rows; i++) F.r.set(convexRing(F.r.subarray(i * cols, (i + 1) * cols), cols), i * cols);
    { const t = new Float32Array(F.r.length); for (let p = 0; p < 2; p++) { for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) t[i * cols + j] = (F.r[Math.max(0, i - 1) * cols + j]! + 2 * F.r[i * cols + j]! + F.r[Math.min(rows - 1, i + 1) * cols + j]!) / 4; F.r.set(t); } }
    return F;
  };
  const feet: [Foot, Foot] = [foot(0), foot(1)];

  const part = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const p = partOf(pos[i * 3]!, pos[i * 3 + 1]!); part[i] = p === 0 && pos[i * 3 + 1]! > neckMin ? 1 : p; }
  return { H, pos, index, part, crotch, hipJ: crotch + 0.045 * H, waist, hipY, bust, neckBase, neckMin, knee, ankle, armpit, cutX, col, hull, legs, arms, feet, flipped, note: base.note };
}

/** The trunk as cloth meets it: the body above the crotch, the two legs taken together below it. */
export function trunkR(m: BodyMap, y: number, th: number): number {
  const a = y >= m.col.y0 ? ringR(m.col, y, th) : 0, b = y <= m.crotch + 0.03 ? ringR(m.hull, y, th) : 0;
  if (y > m.crotch + 0.03) return a;
  if (y < m.col.y0) return b;
  return Math.max(a, b);
}
export function trunkC(m: BodyMap, y: number): [number, number] {
  if (y >= m.crotch) return ringC(m.col, y);
  const c = ringC(m.col, m.crotch), h = ringC(m.hull, y), k = sstep(m.crotch - 0.08, m.crotch, y);
  return [h[0] * (1 - k) + c[0] * k, h[1] * (1 - k) + c[1] * k];
}

/** A picture in letters of how the body was read, seen from the front (for checking a new scan). */
export function asciiFront(m: BodyMap, w = 46, h = 64): string {
  const g: string[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => " "));
  const ch = ["T", "H", "a", "b", "L", "R"], span = m.H * 0.62;
  for (let i = 0; i < m.pos.length / 3; i++) {
    const c = Math.round(((m.pos[i * 3]! + span / 2) / span) * (w - 1)), r = Math.round((1 - m.pos[i * 3 + 1]! / m.H) * (h - 1));
    if (c >= 0 && c < w && r >= 0 && r < h) g[r]![c] = ch[m.part[i]!] ?? "?";
  }
  return g.map((r) => r.join("").replace(/\s+$/, "")).join("\n");
}
/**
 * Is this reading believable for a standing human? Returns what is wrong, or null. A scan read badly (arms fused to
 * the trunk, legs not found, a lying figure) must never dress the mannequin: the engine then uses its own sculpted body.
 */
export function plausible(m: BodyMap): string | null {
  const r = (v: number) => v / m.H, bad = (name: string, v: number, lo: number, hi: number) => (!(v >= lo && v <= hi) ? `${name} ${Math.round(v * 1000) / 1000}` : null);
  const checks = [
    bad("crotch", r(m.crotch), 0.36, 0.56), bad("waist", r(m.waist), 0.52, 0.72), bad("bust", r(m.bust), 0.62, 0.8),
    bad("armpit0", r(m.armpit[0]), 0.62, 0.84), bad("armpit1", r(m.armpit[1]), 0.62, 0.84), bad("neck", r(m.neckBase), 0.76, 0.92),
    bad("arm0", r(m.arms[0].len), 0.22, 0.5), bad("arm1", r(m.arms[1].len), 0.22, 0.5),
    bad("waistW", r(ringR(m.col, m.waist, Math.PI / 2)), 0.04, 0.16), bad("ankle", r(m.ankle), 0.015, 0.09),
  ].filter(Boolean);
  if (m.waist <= m.crotch || m.bust <= m.waist || m.neckBase <= m.bust) checks.push("order");
  return checks.length ? checks.join(", ") : null;
}

export function summary(m: BodyMap) {
  const f = (v: number) => Math.round((v / m.H) * 1000) / 1000;
  return { H: m.H, base: m.note || "none", faces: m.index.length / 3, footLen: [0, 1].map((s) => Math.round(m.feet[s as 0 | 1].dz * (m.feet[s as 0 | 1].rows - 1) * 1000)), flipped: m.flipped, crotch: f(m.crotch), waist: f(m.waist), hip: f(m.hipY), bust: f(m.bust), armpit: m.armpit.map(f), cutX: m.cutX.map(f), neckBase: f(m.neckBase), neckMin: f(m.neckMin), ankle: f(m.ankle), knee: f(m.knee),
    arms: m.arms.map((a) => ({ A: a.A.map(f), d: a.d.map((v) => Math.round(v * 100) / 100), len: f(a.len), wrist: a.tWrist, angle: Math.round((Math.acos(Math.min(1, -a.d[1])) * 180) / Math.PI) })),
    waistW: f(ringR(m.col, m.waist, Math.PI / 2)), hipW: f(ringR(m.col, m.hipY, Math.PI / 2)), bustF: f(ringR(m.col, m.bust, 0)), verts: m.pos.length / 3 };
}
