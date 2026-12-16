/**
 * A sculpted stand-in body, arms a little away from the sides, used when the photographed body cannot be
 * loaded (and to test the fit engine): the same kind of mesh, made from stacked rings.
 */
type Ring = [y: number, w: number, f: number, b: number, cz?: number];
const BODY: Record<"female" | "male", { h: number; torso: Ring[]; head: Ring[]; sx: number; sy: number; hipX: number; hipY: number; leg: number; k: number; bust: number }> = {
  female: {
    h: 1.76,
    torso: [[0.775, 0.05, 0.05, 0.06], [0.82, 0.15, 0.085, 0.1, -0.004], [0.9, 0.178, 0.094, 0.116, -0.006], [0.98, 0.164, 0.09, 0.1, -0.002], [1.08, 0.124, 0.08, 0.076, 0.004], [1.16, 0.134, 0.088, 0.084, 0.006], [1.25, 0.149, 0.098, 0.094, 0.008], [1.31, 0.158, 0.098, 0.1, 0.006], [1.365, 0.166, 0.084, 0.096], [1.402, 0.16, 0.07, 0.086, -0.004], [1.432, 0.1, 0.055, 0.066, -0.006], [1.46, 0.05, 0.047, 0.052, -0.004], [1.535, 0.043, 0.045, 0.047, 0.002]],
    head: [[1.505, 0.03, 0.03, 0.03, 0.002], [1.525, 0.047, 0.056, 0.05, 0.006], [1.556, 0.056, 0.072, 0.054, 0.012], [1.61, 0.07, 0.086, 0.076, 0.012], [1.67, 0.075, 0.087, 0.09, 0.01], [1.722, 0.068, 0.076, 0.084, 0.008], [1.757, 0.045, 0.05, 0.058, 0.006], [1.772, 0.012, 0.014, 0.016, 0.006]],
    sx: 0.158, sy: 1.372, hipX: 0.084, hipY: 0.9, leg: 0.86, k: 1, bust: 0.04,
  },
  male: {
    h: 1.86,
    torso: [[0.815, 0.05, 0.055, 0.065], [0.86, 0.162, 0.092, 0.102], [0.95, 0.182, 0.1, 0.114, -0.004], [1.04, 0.166, 0.1, 0.1], [1.14, 0.152, 0.1, 0.092, 0.004], [1.25, 0.168, 0.108, 0.1, 0.006], [1.36, 0.196, 0.116, 0.108, 0.006], [1.43, 0.21, 0.098, 0.106], [1.476, 0.2, 0.08, 0.096, -0.004], [1.51, 0.12, 0.062, 0.076, -0.006], [1.54, 0.06, 0.055, 0.06, -0.004], [1.625, 0.053, 0.053, 0.056, 0.002]],
    head: [[1.592, 0.036, 0.036, 0.036, 0.002], [1.614, 0.057, 0.064, 0.058, 0.006], [1.648, 0.062, 0.078, 0.058, 0.012], [1.705, 0.075, 0.09, 0.08, 0.012], [1.77, 0.079, 0.09, 0.094, 0.01], [1.825, 0.07, 0.078, 0.086, 0.008], [1.86, 0.046, 0.052, 0.06, 0.006], [1.876, 0.012, 0.014, 0.016, 0.006]],
    sx: 0.2, sy: 1.44, hipX: 0.088, hipY: 0.945, leg: 0.905, k: 1.1, bust: 0.012,
  },
};
const g = (v: number, c: number, s: number) => Math.exp(-((v - c) * (v - c)) / (2 * s * s));

export function standinBody(gender: "female" | "male"): { positions: Float32Array; index: Uint32Array; height: number } {
  const B = BODY[gender], P: number[] = [], I: number[] = [], SEG = 40;
  const at = (rs: Ring[], y: number): Ring => {
    for (let i = 1; i < rs.length; i++) {
      const p = rs[i - 1]!, q = rs[i]!;
      if (y <= q[0]) { const t = (y - p[0]) / (q[0] - p[0]), s = t * t * (3 - 2 * t); return [y, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s, p[3] + (q[3] - p[3]) * s, (p[4] ?? 0) + ((q[4] ?? 0) - (p[4] ?? 0)) * s]; }
    }
    return rs[rs.length - 1]!;
  };
  /** A lofted tube: rings mapped through `place` (so limbs can lean), closed at both ends. */
  const tube = (rs: Ring[], n: number, place: (x: number, y: number, z: number) => [number, number, number], bump?: (x: number, y: number, front: boolean) => number) => {
    const base = P.length / 3, y0 = rs[0]![0], y1 = rs[rs.length - 1]![0];
    for (let i = 0; i <= n; i++) {
      const r = at(rs, y0 + ((y1 - y0) * i) / n);
      for (let j = 0; j < SEG; j++) {
        const th = (j / SEG) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), x = r[1] * c;
        let z = (r[4] ?? 0) + (s >= 0 ? r[2] : r[3]) * s;
        if (bump) z += (s >= 0 ? 1 : -1) * bump(x, r[0], s >= 0) * Math.abs(s);
        P.push(...place(x, r[0], z));
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < SEG; j++) { const a = base + i * SEG + j, b = base + i * SEG + ((j + 1) % SEG); I.push(a, b, a + SEG, b, b + SEG, a + SEG); }
    for (const [row, flip] of [[0, true], [n, false]] as const) {
      const c = P.length / 3, r = at(rs, row ? y1 : y0);
      P.push(...place(0, r[0], r[4] ?? 0));
      for (let j = 0; j < SEG; j++) { const a = base + row * SEG + j, b = base + row * SEG + ((j + 1) % SEG); if (flip) I.push(c, b, a); else I.push(c, a, b); }
    }
  };
  const id = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  tube(B.torso, 70, id, (x, y, front) => (front ? B.bust * g(y, gender === "female" ? 1.278 : 1.37, 0.048) * (g(x, 0.07, 0.043) + g(x, -0.07, 0.043)) : 0.016 * g(y, B.hipY, 0.07) * (g(x, 0.075, 0.06) + g(x, -0.075, 0.06))));
  tube(B.head, 30, id);
  const k = B.k, L = B.leg;
  const leg: Ring[] = [[-L + 0.07, 0.029 * k, 0.03 * k, 0.033 * k], [-L * 0.8, 0.037 * k, 0.036 * k, 0.042 * k, -0.002], [-L * 0.64, 0.052 * k, 0.045 * k, 0.062 * k, -0.006], [-L * 0.53, 0.05 * k, 0.054 * k, 0.05 * k, 0.004], [-L * 0.46, 0.055 * k, 0.057 * k, 0.052 * k, 0.003], [-L * 0.28, 0.073 * k, 0.076 * k, 0.07 * k, 0.002], [-L * 0.1, 0.082 * k, 0.086 * k, 0.088 * k], [0, 0.08 * k, 0.086 * k, 0.092 * k], [0.04, 0.05 * k, 0.06 * k, 0.066 * k]];
  const foot: Ring[] = [[-L, 0.03 * k, 0.118 * k, 0.04 * k], [-L + 0.012, 0.039 * k, 0.135 * k, 0.05 * k], [-L + 0.03, 0.04 * k, 0.13 * k, 0.052 * k], [-L + 0.045, 0.036 * k, 0.09 * k, 0.05 * k], [-L + 0.06, 0.031 * k, 0.045 * k, 0.04 * k], [-L + 0.075, 0.029 * k, 0.03 * k, 0.034 * k]];
  const upper: Ring[] = [[-0.56, 0.006, 0.012, 0.01], [-0.535, 0.011 * k, 0.026 * k, 0.022 * k], [-0.475, 0.014 * k, 0.034 * k, 0.028 * k], [-0.415, 0.015 * k, 0.03 * k, 0.027 * k], [-0.385, 0.023 * k, 0.026 * k, 0.026 * k], [-0.3, 0.031 * k, 0.034 * k, 0.034 * k], [-0.24, 0.035 * k, 0.037 * k, 0.037 * k], [-0.2, 0.036 * k, 0.038 * k, 0.038 * k], [-0.08, 0.043 * k, 0.045 * k, 0.045 * k], [0, 0.046 * k, 0.048 * k, 0.048 * k], [0.03, 0.036 * k, 0.038 * k, 0.038 * k], [0.046, 0.01 * k, 0.012 * k, 0.012 * k]];
  for (const s of [1, -1]) {
    tube(leg, 40, (x, y, z) => [s * B.hipX + x, B.hipY + y, z - 0.004]);
    tube(foot, 12, (x, y, z) => [s * B.hipX + x, B.hipY + y, z - 0.004]);
    // The arm leans 22° away from the body.
    const a = (22 * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    tube(upper, 44, (x, y, z) => [s * (B.sx + x * ca - y * sa), B.sy + y * ca + x * sa, z - 0.004]);
  }
  return { positions: new Float32Array(P), index: new Uint32Array(I), height: B.h };
}
