/**
 * The fit engine, part 3: clothes cut on the body that was read. Every piece is built from the body's own
 * measures plus an ease, so it sits on any figure without poking through; loose cuts hang from the widest
 * point above, the way cloth does. Pure geometry: lists of points, texture coordinates in metres, triangles.
 */
import { armPoint, armR, convexRing, PART, ringC, ringR, smooth01 as S, trunkC, trunkR, type BodyMap, type Vec3 } from "./body";
import { RIGID } from "./skin";

const TAU = Math.PI * 2;
/** `cut`: per point, how far inside the edge of the piece it lies (metres); what is below zero is not drawn, so the edge is a clean line whatever the mesh under it. */
export type Piece = { pos: number[]; uv: number[]; idx: number[]; part: number[]; mat: 0 | 1; cut?: number[] };
const piece = (mat: 0 | 1 = 0): Piece => ({ pos: [], uv: [], idx: [], part: [], mat });

export const CUT_OPTIONS = {
  fit: ["slim", "regular", "loose", "oversized"],
  length: ["crop", "waist", "hip", "mini", "knee", "midi", "maxi"],
  sleeve: ["none", "short", "elbow", "long"],
  neck: ["crew", "scoop", "v", "turtle", "strapless", "straps", "lapel"],
  leg: ["skinny", "straight", "wide", "flare", "shorts"],
  buttons: ["none", "single", "double"],
} as const;
export type Cut = { fit?: (typeof CUT_OPTIONS.fit)[number]; length?: (typeof CUT_OPTIONS.length)[number]; sleeve?: (typeof CUT_OPTIONS.sleeve)[number]; neck?: (typeof CUT_OPTIONS.neck)[number]; leg?: (typeof CUT_OPTIONS.leg)[number]; buttons?: (typeof CUT_OPTIONS.buttons)[number]; /** How much a skirt opens toward the hem, 0..1. */ flare?: number };
export type Category = "dress" | "top" | "jacket" | "coat" | "trousers" | "skirt" | "hat" | "shoes" | "jewelry";
const DEFAULT: Record<string, Required<Cut>> = {
  dress: { fit: "slim", length: "midi", sleeve: "none", neck: "straps", leg: "straight", buttons: "none", flare: 0.35 },
  top: { fit: "regular", length: "hip", sleeve: "short", neck: "crew", leg: "straight", buttons: "none", flare: 0 },
  jacket: { fit: "regular", length: "hip", sleeve: "long", neck: "lapel", leg: "straight", buttons: "single", flare: 0 },
  coat: { fit: "loose", length: "knee", sleeve: "long", neck: "lapel", leg: "straight", buttons: "double", flare: 0.1 },
  trousers: { fit: "regular", length: "maxi", sleeve: "none", neck: "crew", leg: "straight", buttons: "none", flare: 0 },
  skirt: { fit: "slim", length: "knee", sleeve: "none", neck: "crew", leg: "straight", buttons: "none", flare: 0.25 },
};
export const cutFor = (category: string, cut?: Cut | null): Required<Cut> => ({ ...(DEFAULT[category] ?? DEFAULT.top!), ...Object.fromEntries(Object.entries(cut ?? {}).filter(([, v]) => v !== undefined && v !== null && (v as unknown) !== "")) }) as Required<Cut>;
const EASE = { slim: 0.006, regular: 0.014, loose: 0.028, oversized: 0.046 } as const;

/** A sheet of rows × cols points; f gives each point and its texture coordinate (metres). */
function grid(P: Piece, rows: number, cols: number, f: (i: number, j: number) => [number, number, number, number, number], part: number) {
  const base = P.pos.length / 3;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const [x, y, z, u, v] = f(i, j); P.pos.push(x, y, z); P.uv.push(u, v); P.part.push(part); }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = base + i * cols + j, b = a + 1, c = a + cols, d = c + 1; P.idx.push(a, c, b, b, c, d); }
}
function tube(P: Piece, pts: Vec3[], radius: number, sides: number, closed: boolean, part: number) {
  const n = pts.length;
  grid(P, closed ? n + 1 : n, sides + 1, (i, j) => {
    const p = pts[i % n]!, a = pts[(i - 1 + n) % n]!, b = pts[(i + 1) % n]!;
    const q0 = closed || i > 0 ? a : p, q1 = closed || i < n - 1 ? b : p;
    let tx = q1[0] - q0[0], ty = q1[1] - q0[1], tz = q1[2] - q0[2];
    const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    // Any vector not along the path, made square to it.
    let ux = 0, uy = 1, uz = 0;
    if (Math.abs(ty) > 0.9) { ux = 1; uy = 0; }
    const d = ux * tx + uy * ty + uz * tz; ux -= tx * d; uy -= ty * d; uz -= tz * d;
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
    const th = (j / sides) * TAU, c = Math.cos(th) * radius, s = Math.sin(th) * radius;
    return [p[0] + ux * c + vx * s, p[1] + uy * c + vy * s, p[2] + uz * c + vz * s, j / sides * 0.01, i * 0.004];
  }, part);
}
function ball(P: Piece, c: Vec3, rx: number, ry: number, rz: number, part: number, seg = 8) {
  grid(P, seg + 1, seg * 2 + 1, (i, j) => { const a = (i / seg) * Math.PI, b = (j / (seg * 2)) * TAU; return [c[0] + Math.sin(a) * Math.cos(b) * rx, c[1] + Math.cos(a) * ry, c[2] + Math.sin(a) * Math.sin(b) * rz, j * 0.002, i * 0.002]; }, part);
}
/** A small disc lying on a surface: centre, outward normal, radius. */
function disc(P: Piece, c: Vec3, n: Vec3, r: number, part: number, thick = 0.003) {
  const nl = Math.hypot(n[0], n[1], n[2]) || 1, nx = n[0] / nl, ny = n[1] / nl, nz = n[2] / nl;
  let ux = -nz, uy = 0, uz = nx;
  const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uz /= ul;
  const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
  grid(P, 4, 17, (i, j) => {
    const th = (j / 16) * TAU, rr = i === 0 ? r : i === 1 ? r : i === 2 ? r * 0.6 : 0, h = i === 0 ? 0 : thick;
    return [c[0] + (ux * Math.cos(th) + vx * Math.sin(th)) * rr + nx * h, c[1] + (uy * Math.cos(th) + vy * Math.sin(th)) * rr + ny * h, c[2] + (uz * Math.cos(th) + vz * Math.sin(th)) * rr + nz * h, j * 0.002, i * 0.002];
  }, part);
}

type TrunkOpts = { top: number; hem: number; ease: number; drape?: number; hangFrom?: number; flare?: number; flareFrom?: number; structure?: number; /** A front opening: a V from `bottom` up to the top, `half` metres wide at the neck, lapped below. */ open?: { bottom: number; half: number; overlap: number; /** Metres below `bottom` over which the fronts come to lap (the edge runs on a slant, not a step). */ blend?: number; /** A cutaway: the fronts part again at the hem, to this half angle, from `cutFrom` metres above it. */ cut?: number; cutFrom?: number } | null; dipFront?: number; dipBack?: number; armhole?: boolean; taper?: number;
  /** A waistband: over this many metres below the top the piece follows the body closely (no bridging of the small of the back), then takes its structure. */ cinch?: number;
  /** Over this many metres above the hem the shell draws in under what is worn over its edge (trouser legs over the seat). */ tuck?: number;
  /** A bare neckline: the cloth rises over the bust to `peak` where a strap would hold it (at `x` from the centre), sits at `centre` between, and runs under the arms at `side`. `top` must be the highest of them. */
  cups?: { peak: number; centre: number; side: number; x: number } | null;
  /** What is already worn underneath (its surface from the body's axis): the piece is cut over it, never through it. */ under?: Outer;
  /** Closed underneath (the seat of trousers): no turned hem, a gusset across the bottom instead. */ cap?: boolean;
  /** Soft folds where the cloth hangs free: `n` round the body, `amp` metres deep at the hem, growing from `from` down. */
  folds?: { n: number; amp: number; from: number } | null };
export type Outer = (y: number, th: number) => number;
/** A shell round the trunk between two heights. Returns the piece and how far its surface lies from the axis. */
function trunk(m: BodyMap, o: TrunkOpts): { piece: Piece; outer: Outer; /** The cloth's own coordinate round the piece (metres) for a direction from the body's axis. */ u: (y: number, th: number) => number } {
  const N = 72, nR = Math.max(3, Math.ceil((o.top - o.hem) / 0.0125) + 1), H = m.H;
  const hangFrom = o.hangFrom ?? -1, drape = o.drape ?? 0, flareFrom = o.flareFrom ?? hangFrom, flare = o.flare ?? 0;
  const rows: Float32Array[] = [], hang = new Float32Array(N), yOf = (i: number) => o.top - ((o.top - o.hem) * i) / (nR - 1);
  // Cloth that hangs does so on a plumb line: below the point it hangs from, the piece keeps its own straight axis
  // instead of following the body's (which moves forward and back with the thighs, the knees, the calves).
  const cHang = trunkC(m, Math.max(o.hem, Math.min(o.top, hangFrom)));
  const axis = (y: number): [number, number] => { const c = trunkC(m, y); if (!(drape > 0) || y >= hangFrom) return c; const k = Math.min(1, drape) * S(0, 0.08, hangFrom - y); return [c[0] + (cHang[0] - c[0]) * k, c[1] + (cHang[1] - c[1]) * k]; };
  /** The body's reach from the piece's axis (to first order: the two axes are millimetres to centimetres apart). */
  const reach = (y: number, th: number) => { const c = trunkC(m, y), a = axis(y); return trunkR(m, y, th) + (c[0] - a[0]) * Math.sin(th) + (c[1] - a[1]) * Math.cos(th); };
  // What is worn underneath: the piece takes its own shape from the body and then clears the layer below by a margin
  // (it is not the layer below made bigger: a coat over a full skirt is not twice as full).
  const below = (y: number, th: number) => { if (!o.under) return 0; const c = trunkC(m, y), a = axis(y); return o.under(y, th) + (c[0] - a[0]) * Math.sin(th) + (c[1] - a[1]) * Math.cos(th) + 0.004 + Math.min(0.006, o.ease * 0.5); };
  for (let i = 0; i < nR; i++) {
    const y = yOf(i);
    let base: Float32Array = new Float32Array(N);
    for (let k = 0; k < N; k++) base[k] = reach(y, (k / N) * TAU);
    if (o.structure) base = convexRing(base, N, o.structure * (o.cinch ? S(0, o.cinch, o.top - y) : 1));
    const r = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      let v = base[k]! + o.ease;
      if (y <= hangFrom) { hang[k] = Math.max(hang[k]! * (1 - (o.taper ?? 0) * 0.0125), v); v += (Math.max(v, hang[k]!) - v) * drape; }
      if (y < flareFrom) v += flare * (flareFrom - y);
      r[k] = Math.max(v, below(y, (k / N) * TAU));
    }
    rows.push(r);
  }
  // Iron the cloth: it does not follow every hollow or grain of the body under it, and where it hangs free it is
  // smoother still. It never goes under the skin (the floor).
  const floor = rows.map((_, i) => { const f = new Float32Array(N); for (let k = 0; k < N; k++) f[k] = Math.max(reach(yOf(i), (k / N) * TAU) + o.ease * 0.6, below(yOf(i), (k / N) * TAU) - 0.002); return f; });
  const iron = (from: number, passes: number) => {
    for (let p = 0; p < passes; p++) {
      const prev = rows.map((r) => r.slice());
      for (let i = Math.max(1, from); i < nR - 1; i++) for (let k = 0; k < N; k++) {
        const v = (prev[i - 1]![k]! + prev[i + 1]![k]! + prev[i]![(k + N - 1) % N]! + prev[i]![(k + 1) % N]! + 4 * prev[i]![k]!) / 8;
        rows[i]![k] = Math.max(floor[i]![k]!, v);
      }
    }
  };
  iron(0, 3);
  if (drape > 0 && hangFrom > o.hem) iron(Math.ceil(((o.top - hangFrom) / (o.top - o.hem)) * (nR - 1)), Math.round(10 * drape));
  // Folds: hanging cloth gathers into soft flutes, deeper towards the hem (they only ever add, so nothing goes under the skin).
  if (o.folds && o.folds.amp > 0) {
    const fo = o.folds;
    for (let i = 0; i < nR; i++) {
      const y = yOf(i);
      if (y >= fo.from) continue;
      const a = fo.amp * S(fo.from, o.hem, y);
      for (let k = 0; k < N; k++) {
        const th = (k / N) * TAU, front = Math.min(th, TAU - th), keep = o.open ? S(0.5, 0.95, front) : 1; // lapped fronts stay flat
        rows[i]![k] = rows[i]![k]! + a * keep * (0.5 + 0.5 * Math.sin(fo.n * th + 0.9 * Math.sin(2 * th + 1.3)));
      }
    }
  }
  // `own`: the piece's surface from its own axis. `outer`: the same from the body's axis, for what is worn over it.
  const own: Outer = (y, th) => {
    const fr = Math.min(nR - 1, Math.max(0, ((o.top - y) / (o.top - o.hem)) * (nR - 1))), i0 = Math.floor(fr), i1 = Math.min(nR - 1, i0 + 1), a = fr - i0;
    let fc = ((th / TAU) % 1) * N; if (fc < 0) fc += N;
    const j0 = Math.floor(fc) % N, j1 = (j0 + 1) % N, b = fc - Math.floor(fc);
    return (rows[i0]![j0]! * (1 - b) + rows[i0]![j1]! * b) * (1 - a) + (rows[i1]![j0]! * (1 - b) + rows[i1]![j1]! * b) * a;
  };
  const outer: Outer = (y, th) => { const c = trunkC(m, y), a = axis(y); return own(y, th) - (c[0] - a[0]) * Math.sin(th) - (c[1] - a[1]) * Math.cos(th); };
  let mean = 0;
  for (const r of rows) for (let k = 0; k < N; k++) mean += r[k]! / (N * nR);
  const P = piece(), dipF = o.dipFront ?? 0, dipB = o.dipBack ?? 0, op = o.open;
  // An open front: a V above `bottom`; below it the fronts come to lap on a slant (never a step, which would crease the
  // whole piece), and a cutaway parts them again towards the hem. More columns, closer together in front, keep the edge crisp.
  const M = op ? 96 : N;
  const phiOf = (y: number) => {
    if (!op) return 0;
    if (y > op.bottom) return Math.asin(Math.min(0.92, (op.half * Math.pow((y - op.bottom) / Math.max(1e-6, o.top - op.bottom), 0.85)) / own(y, 0)));
    let ph = -op.overlap * S(op.bottom, op.bottom - (op.blend ?? 0.03 * H), y);
    if (op.cut && op.cutFrom) { const k = S(o.hem + op.cutFrom, o.hem, y); ph += (op.overlap + op.cut) * k * k; }
    return ph;
  };
  grid(P, nR + 1, M + 1, (i, j) => {
    const turn = i === nR, ii = Math.min(i, nR - 1), s = ii / (nR - 1);
    let th: number, y: number, lap = 0;
    if (op) {
      y = yOf(ii);
      const phi = phiOf(y), u = Math.min(j, M - 1) / (M - 1);
      th = phi + (TAU - 2 * phi) * (u - (0.55 * Math.sin(TAU * u)) / TAU);
      // The front that laps over the other rises onto it and ends in an edge with a thickness (the last column turns down).
      const ov = -phi;
      if (ov > 0.004 && th > TAU - ov) lap = j === M ? 0.0008 : 0.006 * S(TAU - ov, TAU - ov * 0.3, th) * S(0.004, 0.04, ov);
    } else {
      th = Math.PI + (j / N) * TAU;
      const c = Math.cos(th);
      let topY = o.top - dipF * Math.pow(Math.max(0, c), 1.4) - dipB * Math.pow(Math.max(0, -c), 1.4);
      if (o.cups) {
        const k = o.cups, a = Math.abs(Math.atan2(Math.sin(th), c)), ths = Math.asin(Math.min(0.88, k.x / Math.max(0.04, own(k.peak, 0.8))));
        topY = a <= ths ? k.centre + (k.peak - k.centre) * S(0, 1, a / ths) : a < 1.45 ? k.peak + (k.side - k.peak) * S(0, 1, (a - ths) / (1.45 - ths)) : k.side - dipB * Math.pow(Math.max(0, -c), 1.4);
      }
      y = topY + (o.hem - topY) * s;
    }
    const tin = turn && !o.cap ? 0.004 : 0;
    let r = own(y, th) - tin;
    if (o.tuck) r = Math.max(reach(y, th) + 0.001, r - 0.012 * S(o.hem + o.tuck, o.hem, y));
    r += lap;
    const [cx, cz] = axis(y);
    let x = cx + r * Math.sin(th);
    const z = cz + r * Math.cos(th);
    if (o.armhole) {
      const sd = x >= 0 ? 0 : 1, ap = m.armpit[sd];
      if (y > ap - 0.015 * H) { const lim = m.cutX[sd] + 0.35 * (y - ap) - 0.008 * H - 0.035 * H * S(ap, ap + 0.06 * H, y); if (Math.abs(x) > lim) x = Math.sign(x) * lim; }
    }
    return [x, y + tin, z, th * mean, y];
  }, PART.torso);
  if (o.cap) {
    // The gusset: the piece is closed across its lower edge (what shows of it is the crotch, between the legs).
    const base = P.pos.length / 3, [cx, cz] = axis(o.hem), K = 48;
    P.pos.push(cx, o.hem + 0.002, cz); P.uv.push(0, 0); P.part.push(PART.torso);
    for (let k = 0; k <= K; k++) { const th = (k / K) * TAU, r = own(o.hem, th) - 0.001; P.pos.push(cx + r * Math.sin(th), o.hem, cz + r * Math.cos(th)); P.uv.push(r * Math.sin(th), r * Math.cos(th)); P.part.push(PART.torso); }
    for (let k = 0; k < K; k++) P.idx.push(base, base + 1 + k, base + 2 + k);
  }
  return { piece: P, outer, u: (_y, th) => (th < Math.PI ? th + TAU : th) * mean };
}

function sleeve(m: BodyMap, s: 0 | 1, o: { t1: number; ease: number; loose?: number; bell?: number }): Piece {
  const A = m.arms[s], N = 28, nR = Math.max(3, Math.ceil((o.t1 * A.len) / 0.0125) + 1), P = piece(), loose = Math.min(1, o.loose ?? 0);
  // Along the arm: the widest reach of each section and its mean, as smooth curves. A sleeve is a tube, rounder the
  // looser it is; it must clear the widest reach, and at the shoulder it keeps the upper arm's measure (the cap of the
  // shoulder belongs to the body of the garment).
  const K = 48, wide = new Float32Array(K), mean = new Float32Array(K), tOf = (i: number) => (o.t1 * i) / (K - 1);
  for (let i = 0; i < K; i++) { const t = Math.max(0.1, tOf(i)); let a = 0, w = 0; for (let k = 0; k < 16; k++) { const r = armR(A, t, (k / 16) * TAU); a += r / 16; if (r > w) w = r; } wide[i] = w; mean[i] = a; }
  for (let p = 0; p < 6; p++) for (const f of [wide, mean]) { const t = f.slice(); for (let i = 0; i < K; i++) f[i] = Math.max(p < 2 && f === wide ? t[i]! : 0, (t[Math.max(0, i - 1)]! + 2 * t[i]! + t[Math.min(K - 1, i + 1)]!) / 4); }
  const at = (f: Float32Array, t: number) => { const x = Math.min(K - 1, Math.max(0, (t / Math.max(1e-6, o.t1)) * (K - 1))), i0 = Math.floor(x), i1 = Math.min(K - 1, i0 + 1); return f[i0]! * (1 - (x - i0)) + f[i1]! * (x - i0); };
  grid(P, nR + 1, N + 1, (i, j) => {
    const turn = i === nR, t = (o.t1 * Math.min(i, nR - 1)) / (nR - 1), th = (j / N) * TAU;
    // At the head of the sleeve the cloth follows the shoulder (no step where it meets the body of the garment).
    const follow = armR(A, Math.max(0.1, t), th) + o.ease, tube = at(wide, t) + o.ease * 0.6 + loose * 0.012, round = (0.55 + 0.45 * loose) * (0.25 + 0.75 * S(0.03, 0.2, t));
    let r = Math.max(armR(A, Math.max(0.06, t), th) + 0.003, follow + (Math.max(tube, at(mean, t) + o.ease) - follow) * round);
    r += (o.bell ?? 0) * S(0.4, 1, t / o.t1);
    const p = armPoint(A, t - (turn ? 0.004 / A.len : 0), th, r - (turn ? 0.004 : 0));
    return [p[0], p[1], p[2], th * 0.05, t * A.len];
  }, s ? PART.armN : PART.armP);
  return P;
}

function legTube(m: BodyMap, s: 0 | 1, o: { top: number; hem: number; ease: number; cut: string; /** The seat of the trousers: where the two overlap the leg lies just under it, so the trousers read as one piece (no step, no "briefs"). */ shell?: { outer: Outer; hem: number; /** Where along the seat's cloth a direction falls (metres round it). */ u?: (y: number, th: number) => number } }): Piece {
  const L = m.legs[s], N = 40, nR = Math.max(3, Math.ceil((o.top - o.hem) / 0.0125) + 1), P = piece(), sgn = s ? -1 : 1;
  const mean = (y: number) => { let a = 0; for (let k = 0; k < 20; k++) a += ringR(L, y, (k / 20) * TAU); return a / 20; };
  const rTop = mean(Math.min(o.top, m.crotch - 0.02 * m.H)) + o.ease, rKnee = mean(m.knee) + o.ease, span = Math.max(1e-6, o.top - o.hem), skin = o.cut === "skinny";
  const want = (y: number) => {
    const q = (o.top - y) / span, d = (o.top - y);
    if (o.cut === "straight") return Math.max(rKnee * 1.12, rTop * (1 - 0.42 * S(0, 0.5, d)));
    if (o.cut === "wide") return rTop * (1 + 0.12 * q);
    if (o.cut === "flare") return y < m.knee ? rKnee * (1 + 0.9 * Math.pow((m.knee - y) / Math.max(1e-6, m.knee - o.hem), 1.4)) : 0;
    if (o.cut === "shorts") return rTop * 1.04;
    return 0;
  };
  // Cloth that is not skin-tight hangs straight: its axis runs from the top of the leg to the hem in one line, and the
  // tube is wide enough round that line to clear the leg wherever the leg leaves it. Skin-tight follows the leg.
  const cTop = ringC(L, o.top), cHem = ringC(L, o.hem);
  const axis = (y: number): [number, number] => { if (skin) return ringC(L, y); const q = (o.top - y) / span; return [cTop[0] + (cHem[0] - cTop[0]) * q, cTop[1] + (cHem[1] - cTop[1]) * q]; };
  // The tube is sewn up the inside of the leg (its seam, and the seam of any pattern, lies where the legs face each other).
  const th0 = -sgn * (Math.PI / 2), thOf = (j: number) => th0 + (j / N) * TAU;
  const rows: Float32Array[] = [], yOf = (i: number) => o.top - (span * i) / (nR - 1);
  for (let i = 0; i < nR; i++) {
    const y = yOf(i), [ax, az] = axis(y), [lx, lz] = ringC(L, y), r = new Float32Array(N), w = want(y);
    for (let j = 0; j < N; j++) { const th = thOf(j), sn = Math.sin(th), cs = Math.cos(th); r[j] = Math.max(ringR(L, y, th) + (lx - ax) * sn + (lz - az) * cs + o.ease, w); }
    rows.push(r);
  }
  const floor = rows.map((r) => r.map((v) => v - o.ease * 0.4));
  for (let p = 0; p < (skin ? 2 : 5); p++) {
    const prev = rows.map((r) => r.slice());
    for (let i = 1; i < nR - 1; i++) for (let j = 0; j < N; j++) rows[i]![j] = Math.max(floor[i]![j]!, (prev[i - 1]![j]! + prev[i + 1]![j]! + prev[i]![(j + N - 1) % N]! + prev[i]![(j + 1) % N]! + 4 * prev[i]![j]!) / 8);
  }
  // A stripe or a check runs on from the seat down the leg: the leg's cloth is laid so that it meets the seat's at the
  // front and at the back of the thigh.
  let uOf = (th: number) => th * rTop;
  if (o.shell?.u) {
    const yc = Math.min(o.top, o.shell.hem + (o.top - o.shell.hem) * 0.5), ic = Math.min(nR - 1, Math.max(0, Math.round(((o.top - yc) / span) * (nR - 1)))), [ax, az] = axis(yc), [tx, tz] = trunkC(m, yc);
    const at = (th: number) => { let f = ((th - th0) / TAU) * N; f = ((f % N) + N) % N; const r = rows[ic]![Math.round(f) % N]!; return o.shell!.u!(yc, Math.atan2(ax + r * Math.sin(th) - tx, az + r * Math.cos(th) - tz)); };
    const thA = sgn > 0 ? 0 : Math.PI, thB = thA + Math.PI, uA = at(thA), uB = at(thB);
    if (uB > uA) uOf = (th) => uA + ((th - thA) * (uB - uA)) / Math.PI;
  }
  grid(P, nR + 1, N + 1, (i, j) => {
    const turn = i === nR, ii = Math.min(i, nR - 1), y = yOf(ii), th = thOf(j);
    const r = rows[ii]![j % N]! - (turn ? 0.004 : 0);
    const [cx, cz] = axis(y);
    let x = cx + r * Math.sin(th), z = cz + r * Math.cos(th);
    if (o.shell) {
      // Round the seat's own axis: inside the band the leg keeps a hair under the seat (pushed out to it where it faces
      // out, held in where it would stand proud); below the seat's hem it takes its own line again over a hand's width.
      const yS = Math.max(y, o.shell.hem), [tx, tz] = trunkC(m, yS), dx = x - tx, dz = z - tz, d = Math.hypot(dx, dz), k = S(o.shell.hem - 0.07 * m.H, o.shell.hem, y);
      if (k > 0 && d > 1e-4) {
        // Under the seat at the top of the leg, over it by the seat's hem: neither edge shows, the two read as one cloth.
        const R = o.shell.outer(yS, Math.atan2(dx, dz)) - 0.0015 + 0.003 * S(o.top, o.shell.hem + (o.top - o.shell.hem) * 0.25, y), face = S(0.25, 0.6, d / Math.max(1e-4, R)); // what lies deep between the legs stays there; the rest is laid on the seat
        const nd = d + ((d > R ? R : d + (R - d) * face) - d) * k;
        x = tx + (dx * nd) / d; z = tz + (dz * nd) / d;
      }
    }
    if (x * sgn < -0.0015) x = -sgn * 0.0015; // where the thighs touch the two legs meet a hair past the middle: no slit of skin between them
    return [x, y + (turn ? 0.004 : 0), z, uOf(th), y];
  }, s ? PART.legN : PART.legP);
  return P;
}

/** The line a strap follows over a shoulder, at a given distance from the middle: from the front edge to the back edge. */
function overShoulder(m: BodyMap, x: number, yFront: number, yBack: number, lift: number): Vec3[] {
  const s = x >= 0 ? 0 : 1, cy = m.armpit[s], inside = (y: number, z: number) => { if (y > m.neckMin) return false; const [cx, cz] = ringC(m.col, y); return Math.hypot(x - cx, z - cz) <= ringR(m.col, y, Math.atan2(x - cx, z - cz)); };
  const [, cz0] = ringC(m.col, cy), out: Vec3[] = [];
  for (let k = 0; k <= 48; k++) {
    const a = -0.5 + (k / 48) * (Math.PI + 1), dz = Math.cos(a), dy = Math.sin(a);
    let rho = 0.34;
    while (rho > 0 && !inside(cy + dy * rho, cz0 + dz * rho)) rho -= 0.003;
    const p: Vec3 = [x, cy + dy * (rho + lift), cz0 + dz * (rho + lift)];
    if ((dz > 0 && p[1] < yFront) || (dz <= 0 && p[1] < yBack)) continue;
    out.push(p);
  }
  return out;
}

/**
 * A piece cut from the body's own surface and lifted off it: a shoe on a foot, a glove on a hand. It fits because it IS
 * the shape under it, evened out a little (leather does not show every toe) and never closer to the skin than `off`.
 */
function secondSkin(m: BodyMap, o: { use: (v: number) => boolean; cut: (x: number, y: number, z: number) => number; off: number; part: number; out: (x: number, y: number, z: number) => Vec3; smooth?: number; shape?: (p: Vec3, rest: Vec3) => void; mat?: 0 | 1 }): Piece {
  const P = piece(o.mat ?? 0), pos = m.pos, ix = m.index, local = new Map<number, number>(), key = new Map<string, number>();
  const rest: number[] = [], nrm: number[] = [], nb: Set<number>[] = [], tri: number[] = [];
  const idOf = (v: number) => {
    let l = local.get(v);
    if (l !== undefined) return l;
    // Scans repeat a point where their picture is seamed: points at the same place are one point here (no cracks).
    const k = `${Math.round(pos[v * 3]! * 2e4)},${Math.round(pos[v * 3 + 1]! * 2e4)},${Math.round(pos[v * 3 + 2]! * 2e4)}`;
    l = key.get(k);
    if (l === undefined) { l = rest.length / 3; key.set(k, l); rest.push(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!); nrm.push(0, 0, 0); nb.push(new Set()); }
    local.set(v, l);
    return l;
  };
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t]!, b = ix[t + 1]!, c = ix[t + 2]!;
    if (!o.use(a) || !o.use(b) || !o.use(c)) continue;
    if (Math.max(o.cut(pos[a * 3]!, pos[a * 3 + 1]!, pos[a * 3 + 2]!), o.cut(pos[b * 3]!, pos[b * 3 + 1]!, pos[b * 3 + 2]!), o.cut(pos[c * 3]!, pos[c * 3 + 1]!, pos[c * 3 + 2]!)) < -0.004) continue;
    const A = idOf(a), B = idOf(b), C = idOf(c);
    if (A === B || B === C || A === C) continue;
    const ux = rest[B * 3]! - rest[A * 3]!, uy = rest[B * 3 + 1]! - rest[A * 3 + 1]!, uz = rest[B * 3 + 2]! - rest[A * 3 + 2]!, vx = rest[C * 3]! - rest[A * 3]!, vy = rest[C * 3 + 1]! - rest[A * 3 + 1]!, vz = rest[C * 3 + 2]! - rest[A * 3 + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [A, B, C]) { nrm[q * 3] = nrm[q * 3]! + nx; nrm[q * 3 + 1] = nrm[q * 3 + 1]! + ny; nrm[q * 3 + 2] = nrm[q * 3 + 2]! + nz; }
    nb[A]!.add(B).add(C); nb[B]!.add(A).add(C); nb[C]!.add(A).add(B);
    tri.push(A, B, C);
  }
  const n = rest.length / 3;
  // Which way is out? The mesh may be wound either way: take the side that faces away from the limb's own axis.
  let agree = 0;
  for (let i = 0; i < n; i++) { const l = Math.hypot(nrm[i * 3]!, nrm[i * 3 + 1]!, nrm[i * 3 + 2]!) || 1; nrm[i * 3] = nrm[i * 3]! / l; nrm[i * 3 + 1] = nrm[i * 3 + 1]! / l; nrm[i * 3 + 2] = nrm[i * 3 + 2]! / l; const w = o.out(rest[i * 3]!, rest[i * 3 + 1]!, rest[i * 3 + 2]!); agree += Math.sign(nrm[i * 3]! * w[0] + nrm[i * 3 + 1]! * w[1] + nrm[i * 3 + 2]! * w[2]); }
  const sg = agree < 0 ? -1 : 1;
  let sm = rest.slice();
  for (let p = 0; p < (o.smooth ?? 3); p++) {
    const t = sm.slice();
    for (let i = 0; i < n; i++) { const k = nb[i]!.size; if (!k) continue; let x = 0, y = 0, z = 0; for (const j of nb[i]!) { x += sm[j * 3]!; y += sm[j * 3 + 1]!; z += sm[j * 3 + 2]!; } t[i * 3] = (sm[i * 3]! + x / k) / 2; t[i * 3 + 1] = (sm[i * 3 + 1]! + y / k) / 2; t[i * 3 + 2] = (sm[i * 3 + 2]! + z / k) / 2; }
    sm = t;
  }
  P.cut = [];
  for (let i = 0; i < n; i++) {
    const nx = nrm[i * 3]! * sg, ny = nrm[i * 3 + 1]! * sg, nz = nrm[i * 3 + 2]! * sg, r: Vec3 = [rest[i * 3]!, rest[i * 3 + 1]!, rest[i * 3 + 2]!];
    // Evened out, then lifted: at least `off` clear of the skin it started from.
    const d = (sm[i * 3]! - r[0]) * nx + (sm[i * 3 + 1]! - r[1]) * ny + (sm[i * 3 + 2]! - r[2]) * nz, add = Math.max(o.off, o.off * 0.85 - d + o.off * 0.15);
    const q: Vec3 = [sm[i * 3]! + nx * add, sm[i * 3 + 1]! + ny * add, sm[i * 3 + 2]! + nz * add];
    o.shape?.(q, r);
    P.pos.push(q[0], q[1], q[2]);
    P.uv.push(r[0] + r[1] * 0.4, r[2]);
    P.part.push(o.part);
    P.cut.push(o.cut(r[0], r[1], r[2]));
  }
  // Wound so that the outside faces out.
  for (let t = 0; t < tri.length; t += 3) if (sg > 0) P.idx.push(tri[t]!, tri[t + 1]!, tri[t + 2]!); else P.idx.push(tri[t]!, tri[t + 2]!, tri[t + 1]!);
  return P;
}

export type Built = { pieces: Piece[]; outer?: Outer; lift?: number; pitch?: number };
/** Cut one piece of clothing for a body. `layer` pushes it out over what is already worn; `skinOuter` is the surface it lies on. */
export function cutGarment(m: BodyMap, category: Category, shape: string | null | undefined, cutIn: Cut | null | undefined, layer: number, surface: Outer): Built {
  const H = m.H, c = cutFor(category, cutIn), ease = EASE[c.fit] + layer * 0.006, apLow = Math.min(m.armpit[0], m.armpit[1]);
  const hemAt = (l: string, over = 0) => (l === "crop" ? m.waist + 0.035 * H : l === "waist" ? m.waist - 0.012 * H : l === "hip" ? m.crotch + 0.03 * H - over : l === "mini" ? m.crotch - 0.09 * H : l === "knee" ? m.knee + 0.015 * H : l === "midi" ? (m.knee + m.ankle) / 2 + 0.02 * H : m.ankle + 0.02 * H);
  // A bare neckline must cover the bust: it runs under the arms and rises in front, to a point when straps hold it.
  const strapX = 0.05 * H;
  const cupsFor = (neck: string) => { const side = apLow - 0.012 * H, peak = Math.max(side, m.bust + (neck === "straps" ? 0.046 : 0.034) * H), centre = Math.max(side, m.bust + (neck === "straps" ? 0.02 : 0.034) * H); return { peak, centre, side, x: strapX }; };
  const strapsOf = (pieces: Piece[], k: { peak: number; side: number }, t: { outer: Outer }, dipB: number, lift: number) => {
    for (const sg of [1, -1]) {
      const rb = Math.max(0.04, t.outer(k.side, Math.PI)), cb = Math.sqrt(Math.max(0, 1 - Math.min(1, strapX / rb) ** 2));
      const pts = overShoulder(m, sg * strapX, k.peak - 0.004 * H, k.side - dipB * Math.pow(cb, 1.4) - 0.004 * H, lift);
      if (pts.length > 3) { const st = piece(); tube(st, pts, 0.0035, 6, false, PART.torso); pieces.push(st); }
    }
  };
  const tSleeve = (s: 0 | 1) => (c.sleeve === "short" ? 0.3 : c.sleeve === "elbow" ? m.arms[s].tElbow + 0.03 : m.arms[s].tWrist - 0.01);
  const sleeves = (pieces: Piece[], e: number, loose: number) => { if (c.sleeve !== "none") for (const s of [0, 1] as const) pieces.push(sleeve(m, s, { t1: tSleeve(s), ease: e, loose })); };
  const looseness = c.fit === "slim" ? 0 : c.fit === "regular" ? 0.45 : c.fit === "loose" ? 0.85 : 1;

  if (category === "trousers") {
    const hem = c.leg === "shorts" ? m.crotch - 0.11 * H : c.length === "knee" ? m.knee - 0.01 * H : c.length === "midi" || c.length === "crop" ? m.ankle + 0.1 * H : m.ankle + 0.012 * H;
    const seatHem = m.crotch + 0.004 * H, hips = trunk(m, { under: surface, top: m.waist + 0.014 * H, hem: seatHem, ease, structure: 0.5, cinch: 0.07 * H, cap: true });
    const pieces = [hips.piece];
    for (const s of [0, 1] as const) pieces.push(legTube(m, s, { top: m.crotch + 0.03 * H, hem, ease: ease + 0.002, cut: c.leg, shell: { outer: hips.outer, hem: seatHem, u: hips.u } }));
    return { pieces, outer: hips.outer };
  }
  if (category === "skirt") {
    const t = trunk(m, { under: surface, top: m.waist + 0.014 * H, hem: hemAt(c.length === "hip" || c.length === "waist" || c.length === "crop" ? "knee" : c.length), ease, drape: 1, hangFrom: m.hipY, flare: c.flare * 0.45, structure: 0.6, cinch: 0.06 * H, taper: c.fit === "slim" && c.flare < 0.1 ? 0.25 : 0,
      folds: c.flare > 0.15 ? { n: 7 + Math.round(c.flare * 5), amp: 0.006 + 0.02 * c.flare, from: m.hipY - 0.02 * H } : null });
    return { pieces: [t.piece], outer: t.outer };
  }
  if (category === "dress") {
    const bare = c.neck === "strapless" || c.neck === "straps", cups = bare ? cupsFor(c.neck) : null, top = cups ? cups.peak : c.neck === "turtle" ? m.neckMin - 0.01 * H : m.neckBase + 0.006 * H;
    const t = trunk(m, { under: surface, top, hem: hemAt(c.length === "hip" || c.length === "waist" || c.length === "crop" ? "mini" : c.length), ease, drape: 1, hangFrom: looseness > 0.6 ? m.bust : m.hipY, flare: c.flare * 0.45, structure: 0.35 + looseness * 0.3, folds: c.flare > 0.15 ? { n: 7 + Math.round(c.flare * 5), amp: 0.006 + 0.02 * c.flare, from: m.hipY - 0.02 * H } : null,
      dipFront: bare ? 0 : c.neck === "v" ? 0.11 * H : c.neck === "scoop" ? 0.06 * H : 0, dipBack: bare ? 0.05 * H : c.neck === "scoop" ? 0.02 * H : 0, armhole: !bare && c.sleeve === "none", cups });
    const pieces = [t.piece];
    if (cups && c.neck === "straps") strapsOf(pieces, cups, t, 0.05 * H, ease + 0.002);
    if (!bare) sleeves(pieces, ease, looseness);
    return { pieces, outer: t.outer };
  }
  if (category === "top" || category === "jacket" || category === "coat") {
    const outerwear = category !== "top", lapel = c.neck === "lapel" || (outerwear && c.neck !== "crew" && c.neck !== "turtle");
    const bare = !lapel && (c.neck === "strapless" || c.neck === "straps"), cups = bare ? cupsFor(c.neck) : null;
    const top = cups ? cups.peak : c.neck === "turtle" ? m.neckMin - 0.008 * H : m.neckBase + 0.006 * H;
    const hem = hemAt(category === "coat" && (c.length === "hip" || c.length === "waist" || c.length === "crop") ? "knee" : c.length, outerwear ? 0.02 * H : 0);
    const vBottom = m.bust - 0.085 * H;
    // Tailoring: a jacket is shaped at the waist (it does not hang like a box from the chest), a coat hangs and gathers
    // into a few soft folds below the hip. Single-breasted jackets are cut away at the hem; double-breasted lap deep.
    const single = c.buttons !== "double", cutFrom = category === "jacket" && single ? Math.min(0.085 * H, Math.max(0, (vBottom - hem) * 0.4)) : 0;
    const t = trunk(m, { under: surface, top, hem, ease, drape: category === "coat" ? 0.45 + looseness * 0.5 : outerwear ? 0.12 + looseness * 0.55 : looseness, hangFrom: outerwear ? apLow : m.bust, flare: category === "coat" ? 0.04 + c.flare * 0.2 : 0, structure: category === "coat" ? 0.65 : outerwear ? 0.55 : 0.25 + looseness * 0.3,
      folds: category === "coat" && hem < m.hipY - 0.06 * H ? { n: 6, amp: 0.004 + 0.004 * looseness + 0.02 * c.flare, from: m.hipY } : null,
      open: lapel ? { bottom: vBottom, half: 0.05 * (H / 1.76), overlap: single ? 0.2 : 0.34, blend: (single ? 0.035 : 0.06) * H, cut: cutFrom > 0.02 ? 0.11 : 0, cutFrom } : null,
      dipFront: lapel ? 0 : c.neck === "v" ? 0.1 * H : c.neck === "scoop" ? 0.055 * H : 0, dipBack: bare ? 0.04 * H : 0, armhole: !bare && c.sleeve === "none", cups });
    const pieces = [t.piece];
    if (!bare) sleeves(pieces, ease + (outerwear ? 0.004 : 0), outerwear ? Math.max(0.5, looseness) : looseness);
    if (cups && c.neck === "straps") strapsOf(pieces, cups, t, 0.04 * H, ease + 0.002);
    if (lapel) {
      // Lapels: the fronts folded back along the opening, and a collar standing round the neck.
      const lp = piece(), nL = 22, vHalf = 0.05 * (H / 1.76), phiAt = (y: number) => Math.asin(Math.min(0.92, (vHalf * Math.pow((y - vBottom) / Math.max(1e-6, top - vBottom), 0.85)) / t.outer(y, 0)));
      for (const sg of [1, -1]) grid(lp, nL, 3, (i, j) => {
        const q = i / (nL - 1), y = vBottom + (top - vBottom) * q, r0 = t.outer(y, 0), w = 0.085 * Math.pow(q, 0.75) * (1 - 0.3 * S(0.82, 1, q));
        const th = sg * (phiAt(y) + (j === 0 ? 0.004 : j === 1 ? w * 0.5 : w) / r0), r = t.outer(y, th) + (j === 1 ? 0.011 : 0.006) + (sg < 0 ? 0 : 0.005);
        const [cx, cz] = trunkC(m, y);
        return [cx + r * Math.sin(th), y, cz + r * Math.cos(th), (j * w) / 2, y];
      }, PART.torso);
      const cl = piece(), a0 = phiAt(top) + 0.04, nC = 40;
      grid(cl, nC + 1, 4, (i, j) => {
        const th = a0 + ((TAU - 2 * a0) * i) / nC, y = top + [-0.012, 0.004, 0.03, 0.012][j]! * (H / 1.76), r = (j < 2 ? t.outer(top, th) : trunkR(m, top + 0.03, th) + ease) + [0.006, 0.007, 0.01, 0.022][j]!;
        const [cx, cz] = trunkC(m, top);
        return [cx + r * Math.sin(th), y, cz + r * Math.cos(th), th * 0.1, j * 0.02];
      }, PART.torso);
      pieces.push(lp, cl);
      if (c.buttons !== "none") {
        const bt = piece(1), cols = c.buttons === "double" ? [-0.16, 0.16] : [0], n = category === "coat" ? 3 : 2;
        for (const a of cols) for (let k = 0; k < n; k++) {
          const y = vBottom - 0.025 * H - k * 0.062 * H;
          if (y < hem + Math.max(0.03, cutFrom * 0.8)) continue;
          const [cx, cz] = trunkC(m, y), r = t.outer(y, a) + 0.011;
          disc(bt, [cx + r * Math.sin(a), y, cz + r * Math.cos(a)], [Math.sin(a), 0, Math.cos(a)], 0.011 * (H / 1.76), PART.torso);
        }
        pieces.push(bt);
      }
    } else if (!bare && c.neck !== "v" && c.neck !== "scoop") {
      // A soft band at a round neck.
      const nb = piece(), nC = 48;
      grid(nb, nC + 1, 3, (i, j) => { const th = Math.PI + (i / nC) * TAU, y = top + [-0.004, 0.006, 0.012][j]!, r = t.outer(top, th) + [0.003, 0.004, 0][j]!; const [cx, cz] = trunkC(m, top); return [cx + r * Math.sin(th), y, cz + r * Math.cos(th), th * 0.08, j * 0.01]; }, PART.torso);
      pieces.push(nb);
    }
    if (outerwear && hem < m.waist - 0.09 * H) {
      // Flap pockets on the fronts, and a welt at the chest of a jacket: what tells a tailored piece from a plain shell.
      const pk = piece(), k = H / 1.76, yTop = category === "coat" ? m.hipY + 0.012 * H : hem + 0.4 * (m.waist - hem);
      for (const sg of [1, -1]) grid(pk, 3, 9, (i, j) => {
        const a = sg * (0.52 + 0.6 * (j / 8)), y = yTop - [0, 0.022, 0.044][i]! * k - 0.004 * (j / 8), r = t.outer(y, a) + [0.003, 0.0055, 0.0065][i]!;
        const [cx, cz] = trunkC(m, y);
        return [cx + r * Math.sin(a), y, cz + r * Math.cos(a), a * 0.15, y];
      }, PART.torso);
      if (category === "jacket" && lapel) grid(pk, 2, 6, (i, j) => {
        const a = -(0.5 + 0.4 * (j / 5)), y = m.bust + 0.012 * H - i * 0.013 * k + 0.004 * (j / 5), r = t.outer(y, a) + 0.003 + i * 0.0015;
        const [cx, cz] = trunkC(m, y);
        return [cx + r * Math.sin(a), y, cz + r * Math.cos(a), a * 0.15, y];
      }, PART.torso);
      pieces.push(pk);
    }
    return { pieces, outer: t.outer };
  }

  if (category === "hat") {
    const yb = H - 0.072 * H, [cx, cz] = ringC(m.col, yb), k = H / 1.76, N = 56, ch = (H - yb + 0.014) / k;
    const Rh = (th: number) => ringR(m.col, yb, th) + 0.005;
    const prof: [number, number, number][] = shape === "beret" ? [[1, 0, -0.004], [1, 0.03, 0.006], [1, 0.052, ch * 0.4], [1, 0.04, ch * 0.75], [0.5, 0.01, ch * 0.96], [0, 0, ch]]
      : shape === "fedora" ? [[1, 0.058, -0.002], [1, 0.062, 0.002], [1, 0.012, 0.008], [1, 0.004, 0.016], [0.99, 0, ch * 0.84], [0.86, 0, ch], [0.55, 0, ch * 0.92], [0, 0, ch * 0.88]]
      : [[1, 0.125, -0.004], [1, 0.13, 0.001], [1, 0.014, 0.008], [1, 0.005, 0.016], [0.99, 0, ch * 0.84], [0.84, 0, ch * 0.97], [0, 0, ch]];
    const tilt = shape === "beret" ? [-0.1, -0.3] : shape === "fedora" ? [-0.07, 0.04] : [-0.1, 0.07];
    const place = (x: number, y: number, z: number): [number, number, number] => {
      const y1 = y * Math.cos(tilt[0]!) - z * Math.sin(tilt[0]!), z1 = y * Math.sin(tilt[0]!) + z * Math.cos(tilt[0]!);
      const x2 = x * Math.cos(tilt[1]!) - y1 * Math.sin(tilt[1]!), y2 = x * Math.sin(tilt[1]!) + y1 * Math.cos(tilt[1]!);
      return [cx + x2, yb + y2 + (shape === "beret" ? 0.035 * k : 0.004), cz + z1];
    };
    const body = piece(), band = piece(1);
    grid(body, prof.length, N + 1, (i, j) => { const th = (j / N) * TAU, [sc, add, dy] = prof[i]!, r = Rh(th) * sc + add * k; const p = place(r * Math.sin(th), dy * k, r * Math.cos(th)); return [p[0], p[1], p[2], th * 0.09, dy * k + r * 0.5]; }, RIGID + 3);
    if (shape !== "beret") grid(band, 2, N + 1, (i, j) => { const th = (j / N) * TAU, r = Rh(th) + 0.0075 * k, p = place(r * Math.sin(th), (0.018 + i * 0.026) * k, r * Math.cos(th)); return [p[0], p[1], p[2], th * 0.09, i * 0.02]; }, RIGID + 3);
    return { pieces: shape === "beret" ? [body] : [body, band] };
  }

  if (category === "shoes") {
    const heels = shape === "heels", boots = shape === "boots", pitch = heels ? 0.4 : 0, sole = heels ? 0 : 0.009, k = H / 1.76, pieces: Piece[] = [];
    let lift = sole;
    for (const s of [0, 1] as const) {
      const F = m.feet[s], bone = RIGID + (s ? 15 : 12), ex = heels ? 4 : 3, e = 0.0035;
      const at = (i: number, th: number, add: number): [number, number, number] => {
        const ii = Math.min(F.rows - 1, i), over = Math.max(0, i - (F.rows - 1)), sc = over ? (heels ? [0.72, 0.42, 0.14, 0] : [0.8, 0.5, 0])[over - 1]! : 1; // the toe closes to a point
        let fc = ((th / TAU) % 1) * F.cols; if (fc < 0) fc += F.cols;
        const j0 = Math.floor(fc) % F.cols, j1 = (j0 + 1) % F.cols, b = fc - Math.floor(fc);
        const r = (F.r[ii * F.cols + j0]! * (1 - b) + F.r[ii * F.cols + j1]! * b) * sc + add;
        const cy = over ? F.cy[ii]! * (1 - 0.3 * over) : F.cy[ii]!;
        return [F.cx[ii]! + r * Math.sin(th), Math.max(-sole, cy - r * Math.cos(th)), F.z0 + (ii + over * (heels ? 1.1 : 0.7)) * F.dz];
      };
      // How high the shoe comes at each point of its length: low over the instep of a pump, closed on a lace-up.
      // The upper: the foot's own surface, lifted a few millimetres and cut along the line of the shoe.
      const bone0 = Math.min(m.ankle, 0.042 * H), L = F.dz * (F.rows - 1), uOf = (z: number) => (z - F.z0) / Math.max(1e-6, L);
      const line = (u: number) => (heels ? (0.05 - 0.023 * S(0.14, 0.3, u) + 0.2 * S(0.58, 0.68, u)) * k : boots ? bone0 + 0.17 * H : bone0 - 0.004);
      const top = boots ? bone0 + 0.17 * H : heels ? 0.26 * k : bone0, side = s ? PART.legN : PART.legP;
      const skin = secondSkin(m, {
        use: (v) => m.part[v] === side && m.pos[v * 3 + 1]! < top + 0.012,
        cut: (_x, y, z) => line(uOf(z)) - y,
        off: heels ? 0.0035 : 0.0042, part: side, smooth: 3,
        out: (x, y, z) => { const i = Math.max(0, Math.min(F.rows - 1, Math.round((z - F.z0) / F.dz))); return [x - F.cx[i]!, y - F.cy[i]!, (uOf(z) - 0.5) * 0.05]; },
        // Room for the toes: an almond point on a pump, a rounder one on a flat shoe.
        shape: (p, r) => { const t = S(heels ? 0.78 : 0.86, 1, uOf(r[2])); p[2] += t * t * (heels ? 0.02 : 0.008) * k; },
      });
      if (skin.idx.length) pieces.push(skin);
      const J: Vec3 = [ringC(m.legs[s], m.ankle)[0], m.ankle + 0.012 * H, ringC(m.legs[s], m.ankle)[1]];
      if (heels) {
        const zt = F.z0 + (F.rows - 1 + 4.4) * F.dz;
        lift = Math.max(lift, (zt - J[2]) * Math.sin(pitch) - J[1] * (1 - Math.cos(pitch)));
        const hb: Vec3 = [F.cx[2]!, 0.004, F.z0 + 0.02 * k];
        const hy = J[1] + (hb[1] - J[1]) * Math.cos(pitch) - (hb[2] - J[2]) * Math.sin(pitch) + lift;
        const st = piece(), d: Vec3 = [0, -Math.cos(pitch), Math.sin(pitch)];
        grid(st, 5, 11, (i, j) => { const q = i / 4, th = (j / 10) * TAU, r = (0.016 - 0.011 * Math.pow(q, 0.6)) * k; return [hb[0] + r * Math.cos(th) + d[0] * hy * q, hb[1] + d[1] * hy * q + r * Math.sin(th) * Math.sin(pitch), hb[2] + d[2] * hy * q + r * Math.sin(th) * Math.cos(pitch), j * 0.003, q * 0.05]; }, bone);
        pieces.push(st);
      }
      {
        // A slab under the foot: left edge, down, across, up the right edge, and closed over the top. A thin plate under a pump.
        const so = piece(heels ? 0 : 1);
        grid(so, F.rows + ex, 5, (i, j) => {
          const l = at(i, -Math.PI / 2, e + (heels ? 0.001 : 0.004)), r = at(i, Math.PI / 2, e + (heels ? 0.001 : 0.004));
          return [j === 0 || j === 1 || j === 4 ? l[0] : r[0], j === 1 || j === 2 ? -sole - (heels ? 0.003 : 0) : 0.006, l[2], j * 0.02, l[2]];
        }, bone);
        pieces.push(so);
      }
    }
    return { pieces, lift, pitch };
  }

  // Jewellery lies on whatever is outermost: the skin or the cloth over it.
  const P = piece(), second = piece(1);
  if (shape === "earrings") {
    const y = H - 0.086 * H, [cx, cz] = ringC(m.col, y);
    for (const sg of [1, -1]) { const x = cx + sg * (ringR(m.col, y, (sg * Math.PI) / 2) + 0.002); ball(P, [x, y, cz - 0.004], 0.0045, 0.0045, 0.0045, RIGID + 3, 6); ball(second, [x, y - 0.02, cz - 0.004], 0.0075, 0.012, 0.0075, RIGID + 3, 8); tube(P, [[x, y, cz - 0.004], [x, y - 0.012, cz - 0.004]], 0.0012, 5, false, RIGID + 3); }
    return { pieces: [P, second] };
  }
  if (shape === "bracelet") {
    const A = m.arms[0], t = A.tWrist - 0.04, pts: Vec3[] = [];
    for (let i = 0; i < 28; i++) pts.push(armPoint(A, t, (i / 28) * TAU, armR(A, t, (i / 28) * TAU) + 0.0035));
    tube(P, pts, 0.004, 8, true, RIGID + 5);
    return { pieces: [P] };
  }
  const pearls = shape === "pearls", yN = m.neckBase + 0.012 * H, drop = (pearls ? 0.05 : 0.105) * H, n = pearls ? 46 : 72, pts: Vec3[] = [];
  // A chain round a neck: it lies on the nape, comes forward over the muscle beside the neck, and falls to the chest.
  // Seen from above it is a narrow loop, only a little wider than the neck itself (not out along the shoulders).
  const [nx, nz] = ringC(m.col, m.neckMin), half = ringR(m.col, m.neckMin, Math.PI / 2) + 0.014, back = ringR(m.col, yN, Math.PI) + 0.002, off = pearls ? 0.006 : 0.003;
  const inside = (x: number, y: number, z: number) => { const [cx, cz] = trunkC(m, y), dx = x - cx, dz = z - cz; return Math.hypot(dx, dz) <= surface(y, Math.atan2(dx, dz)); };
  /** Where something laid down from above comes to rest at this spot. */
  const rest = (x: number, z: number) => { for (let y = m.neckMin + 0.03 * H; y > m.bust; y -= 0.002) if (inside(x, y, z)) return y; return m.bust; };
  const ySide = rest(nx + half, nz), yPend = Math.min(ySide - 0.02 * H, yN - drop);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, cs = Math.cos(a), x = nx + half * Math.sin(a);
    if (cs >= 0) {
      // The front: down the chest to the lowest point.
      const y = yPend + (ySide - yPend) * (1 - Math.pow(cs, 1.5)), [cx, cz] = trunkC(m, y);
      let th = 0, r = surface(y, th);
      for (let q = 0; q < 4; q++) { th = Math.asin(Math.max(-0.98, Math.min(0.98, (x - cx) / r))); r = surface(y, th); }
      // Near the neck the chain is no longer on the chest but on top of the shoulder muscle: never in front of where it rests.
      const z = cz + (r + off) * Math.cos(th), zTop = nz + (z - nz) * Math.min(1, cs * 3);
      pts.push([x, y + off * (1 - cs), cs < 0.34 ? zTop : z]);
    } else {
      const z = nz + back * cs;
      pts.push([x, rest(x, z) + off, z]);
    }
  }
  // One clean line: no kink where the chest part meets the part round the neck.
  for (let p = 0; p < 2; p++) { const t = pts.map((q) => q.slice() as Vec3); for (let i = 0; i < n; i++) { const a = t[(i + n - 1) % n]!, b = t[i]!, c = t[(i + 1) % n]!; if (i !== 0) pts[i] = [b[0], (a[1] + 2 * b[1] + c[1]) / 4, (a[2] + 2 * b[2] + c[2]) / 4]; } }
  if (pearls) for (const p of pts) ball(P, p, 0.0058, 0.0058, 0.0058, PART.torso, 6);
  else {
    tube(P, pts, 0.0017, 6, true, PART.torso);
    const p = pts[0]!, [, cz] = trunkC(m, p[1]);
    disc(P, [p[0], p[1] - 0.021, p[2] + 0.002], [0, 0.15, p[2] > cz ? 1 : -1], 0.017, PART.torso, 0.0025);
    tube(P, [[p[0], p[1], p[2] + 0.001], [p[0], p[1] - 0.006, p[2] + 0.003]], 0.0018, 5, false, PART.torso);
  }
  return { pieces: [P] };
}

/** Wearing order, innermost first. */
export const ORDER: Record<string, number> = { trousers: 0, skirt: 1, dress: 2, top: 3, jacket: 4, coat: 5, shoes: 6, jewelry: 7, hat: 8 };
export type Worn<G> = { g: G; built: Built; clothes: boolean };
/**
 * Dress a body: every piece is cut in wearing order, and each one lies over those already on (a jacket is cut on the
 * surface of the top under it, a necklace on the outermost cloth). The engine draws this; the audit measures it.
 */
export function dress<G extends { category: string; shape?: string | null; cut?: Cut | null }>(m: BodyMap, wear: G[]): Worn<G>[] {
  const outers: { top: number; hem: number; f: Outer }[] = [], out: Worn<G>[] = [];
  const surface: Outer = (y, th) => { let r = trunkR(m, y, th); for (const o of outers) if (y <= o.top + 0.01 && y >= o.hem - 0.01) r = Math.max(r, o.f(y, th)); return r; };
  let layer = 0;
  for (const g of [...wear].sort((a, b) => (ORDER[a.category] ?? 9) - (ORDER[b.category] ?? 9))) {
    const clothes = (ORDER[g.category] ?? 9) < 6;
    let built: Built;
    try { built = cutGarment(m, g.category as Category, g.shape, g.cut ?? null, clothes ? layer : 0, surface); } catch { continue; }
    if (clothes) layer++;
    if (built.outer && built.pieces[0]) { let top = -Infinity, hem = Infinity; const q = built.pieces[0].pos; for (let i = 1; i < q.length; i += 3) { if (q[i]! > top) top = q[i]!; if (q[i]! < hem) hem = q[i]!; } outers.push({ top, hem, f: built.outer }); }
    out.push({ g, built, clothes });
  }
  return out;
}
