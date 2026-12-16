/** The fit engine, part 2: a simple skeleton for a read body, and how much each point follows each bone. */
import { armT, PART, ringC, ringR, smooth01 as S, type BodyMap, type Vec3 } from "./body";

export const BONES = ["hips", "spine", "chest", "head", "armP", "foreP", "handP", "armN", "foreN", "handN", "thighP", "shinP", "footP", "thighN", "shinN", "footN"] as const;
export type BoneName = (typeof BONES)[number];
export const PARENT = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14];
/** A piece that follows one bone rigidly (a shoe, a hat) says so with RIGID + the bone's number as its part. */
export const RIGID = 100;

/** Where each joint sits in the body as it was read. */
export function joints(m: BodyMap): Vec3[] {
  const H = m.H, c = (y: number): Vec3 => { const [x, z] = ringC(m.col, y); return [x * 0.5, y, z]; };
  const arm = (s: 0 | 1): Vec3[] => {
    const A = m.arms[s], at = (t: number): Vec3 => [A.A[0] + A.d[0] * A.len * t, A.A[1] + A.d[1] * A.len * t, A.A[2] + A.d[2] * A.len * t];
    const ts = Math.min(0.2, Math.max(0.03, (A.A[1] - (m.armpit[s] + 0.04 * H)) / Math.max(1e-6, -A.d[1] * A.len)));
    return [at(ts), at(A.tElbow), at(A.tWrist)];
  };
  const leg = (s: 0 | 1): Vec3[] => {
    const L = m.legs[s], at = (y: number): Vec3 => { const [x, z] = ringC(L, y); return [x, y, z]; };
    const top = at(m.crotch - 0.01);
    return [[top[0], m.hipJ, top[2]], at(m.knee), at(m.ankle + 0.012 * H)];
  };
  return [c(m.hipJ), c(m.waist), c((m.waist + m.bust) / 2 + 0.02 * H), c((m.neckBase + m.neckMin) / 2), ...arm(0), ...arm(1), ...leg(0), ...leg(1)];
}

/** The four bones a point follows most, and by how much. `part` is a PART, or RIGID + bone. */
export function weightsAt(m: BodyMap, x: number, y: number, z: number, part: number): { i: [number, number, number, number]; w: [number, number, number, number] } {
  const acc = new Float32Array(BONES.length), H = m.H;
  if (part >= RIGID) acc[part - RIGID] = 1;
  else if (part === PART.head) acc[3] = 1;
  else if (part === PART.armP || part === PART.armN) {
    const s = part === PART.armP ? 0 : 1, A = m.arms[s], t = armT(A, x, y, z), b = 4 + s * 3;
    const hand = S(A.tWrist - 0.04, A.tWrist + 0.04, t), fore = S(A.tElbow - 0.07, A.tElbow + 0.07, t) * (1 - hand), up = 1 - fore - hand;
    const ap = m.armpit[s];
    const own = y > ap - 0.04 * H ? S(-0.06 * H, 0.06 * H, Math.abs(x) - (m.cutX[s] + 0.35 * (y - ap))) : 1;
    acc[b] = up * own; acc[2] = up * (1 - own); acc[b + 1] = fore; acc[b + 2] = hand;
  } else {
    // Trunk and legs share one rule, so the skin (and a skirt) stays whole where they meet.
    const q = Math.min(1, Math.max(0, (m.crotch + 0.09 * H - y) / (0.14 * H))), legs = q * q * (3 - 2 * q);
    const wide = part === PART.torso && y < m.crotch ? 0.06 : 0.025;
    const g = part === PART.legP ? Math.max(0.5, S(-wide * H, wide * H, x)) : part === PART.legN ? Math.min(0.5, S(-wide * H, wide * H, x)) : S(-wide * H, wide * H, x);
    let foot = 1 - S(m.ankle - 0.012 * H, m.ankle + 0.02 * H, y), shin = (1 - S(m.knee - 0.035 * H, m.knee + 0.035 * H, y)) * (1 - foot), thigh = 1 - shin - foot, hold = legs;
    if (part === PART.torso && y < m.crotch) {
      // Cloth that hangs round the legs (a skirt, a coat) is not a trouser leg: the further it stands from the leg, the
      // less it follows it (it stays with the hips), and below the knee it swings with the thigh, not the shin. Without
      // this a wide hem flies off with every step.
      const sd = x >= 0 ? 0 : 1, L = m.legs[sd], yy = Math.max(m.ankle, y), [lx, lz] = ringC(L, yy), dx = x - lx, dz = z - lz;
      const off = Math.max(0, Math.hypot(dx, dz) - ringR(L, yy, Math.atan2(dx, dz))), free = S(0.012, 0.11, off);
      hold = legs * (1 - 0.72 * free);
      const move = (shin + foot) * (0.45 + 0.5 * free);
      thigh += move; shin *= 1 - (0.45 + 0.5 * free); foot *= 1 - (0.45 + 0.5 * free);
    }
    acc[10] = hold * g * thigh; acc[11] = hold * g * shin; acc[12] = hold * g * foot;
    acc[13] = hold * (1 - g) * thigh; acc[14] = hold * (1 - g) * shin; acc[15] = hold * (1 - g) * foot;
    const up = 1 - hold;
    if (up > 0) {
      const hips = 1 - S(m.hipJ, m.waist, y), chest = S(m.waist, m.bust, y), spine = 1 - hips - chest;
      const head = S(m.neckBase - 0.01 * H, m.neckMin, y);
      const s = x >= 0 ? 0 : 1, ap = m.armpit[s];
      const arm = y > ap - 0.05 * H ? S(-0.06 * H, 0.06 * H, Math.abs(x) - (m.cutX[s] + 0.35 * (y - ap))) * S(ap - 0.05 * H, ap + 0.01 * H, y) * (1 - head) : 0;
      acc[0] = acc[0]! + up * hips;
      acc[1] = acc[1]! + up * spine * (1 - arm);
      acc[2] = acc[2]! + up * chest * (1 - arm) * (1 - head);
      acc[3] = acc[3]! + up * chest * (1 - arm) * head;
      acc[4 + s * 3] = acc[4 + s * 3]! + up * (spine + chest) * arm;
    }
  }
  const i: [number, number, number, number] = [0, 0, 0, 0], w: [number, number, number, number] = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    let b = 0, bv = -1;
    for (let j = 0; j < acc.length; j++) if (acc[j]! > bv) { bv = acc[j]!; b = j; }
    i[k] = b; w[k] = Math.max(0, bv); acc[b] = -2;
  }
  const sum = w[0] + w[1] + w[2] + w[3] || 1;
  return { i, w: [w[0] / sum, w[1] / sum, w[2] / sum, w[3] / sum] };
}
