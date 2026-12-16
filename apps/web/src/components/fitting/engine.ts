import type * as T from "three";
import { armR, PART, readBody, ringC, ringR, trunkR, type BodyMap, plausible } from "@/lib/fit/body";
import { dress, type Cut, type Piece } from "@/lib/fit/garments";
import { BONES, joints, PARENT, weightsAt } from "@/lib/fit/skin";
import { standinBody } from "@/lib/fit/standin";
import { clothOf } from "@/lib/packshot";
import { CLOTHES, type Garment } from "@/lib/tryon";
import { clothMaterial, fabricOfFinish, type Fabric, type Pattern } from "./fabrics";

/**
 * The realistic mannequin: a body read from a photographed (or sculpted) mesh, given a skeleton, and dressed in
 * clothes cut on its own measures. Body and clothes share the bones, so poses and the walk move them together.
 */
export const FIT_POSES = ["relaxed", "contra", "open", "walk"] as const;
export type FitPose = (typeof FIT_POSES)[number];
export const FIT_MOTIONS = ["still", "idle", "catwalk"] as const;
export type FitMotion = (typeof FIT_MOTIONS)[number];
export type Source = { positions: Float32Array; index: Uint32Array; normals?: Float32Array | null };
export type Figure = { group: T.Group; height: number; setPose: (p: FitPose) => void; setMotion: (m: FitMotion) => void; update: (dt: number, now: number) => void; dispose: () => void };

const HEIGHT = { female: 1.76, male: 1.86 } as const;
const D = Math.PI / 180;
type Rot = Partial<Record<(typeof BONES)[number], [number, number, number]>>;
/** Bone turns in degrees (x: forward/back, y: twist, z: sideways), on top of the arms' resting angle. */
const POSE: Record<FitPose, { rest: number; rot: Rot }> = {
  relaxed: { rest: 1, rot: { foreP: [-7, 0, 0], foreN: [-5, 0, 0], head: [0, -4, 0] } },
  contra: { rest: 1, rot: { hips: [0, 0, 4], spine: [0, 0, -5], chest: [0, 4, -2], head: [0, -8, 3], thighP: [-9, 0, -4], shinP: [17, 0, 0], footP: [-6, 0, 0], thighN: [0, 0, -4], foreP: [-12, 0, 0], foreN: [-4, 0, 0] } },
  open: { rest: 0, rot: {} },
  walk: { rest: 1, rot: { hips: [0, -6, 0], spine: [0, 7, 0], thighP: [-21, 0, 0], shinP: [9, 0, 0], thighN: [15, 0, 0], shinN: [24, 0, 0], footN: [14, 0, 0], armP: [15, 0, 0], foreP: [-8, 0, 0], armN: [-17, 0, 0], foreN: [-16, 0, 0], head: [0, -3, 0] } },
};

/** One mesh out of a loaded scene (its parts moved into the scene's own space). */
export function sourceOf(THREE: typeof T, scene: T.Object3D): Source {
  scene.updateMatrixWorld(true);
  const P: number[] = [], N: number[] = [], I: number[] = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let allNormals = true;
  scene.traverse((o) => {
    const me = o as T.Mesh;
    if (!me.isMesh) return;
    const pa = me.geometry.getAttribute("position"), na = me.geometry.getAttribute("normal"), base = P.length / 3;
    if (!pa) return;
    nm.getNormalMatrix(me.matrixWorld);
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(me.matrixWorld);
      P.push(v.x, v.y, v.z);
      if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); } else allNormals = false;
    }
    const ix = me.geometry.getIndex();
    if (ix) for (let i = 0; i < ix.count; i++) I.push(base + ix.getX(i));
    else for (let i = 0; i < pa.count; i++) I.push(base + i);
  });
  return { positions: new Float32Array(P), index: new Uint32Array(I), normals: allNormals && N.length === P.length ? new Float32Array(N) : null };
}
/** Read a body for a gender: the photographed one when it is given, the sculpted stand-in otherwise. */
export function bodyMap(gender: "female" | "male", src: Source | null): { map: BodyMap; normals: Float32Array | null } {
  if (src && src.positions.length > 3000) {
    try {
      const map = readBody(src.positions, src.index, HEIGHT[gender]);
      if (plausible(map)) throw new Error("unreadable body");
      let normals = src.normals ?? null;
      if (normals && map.flipped) { normals = new Float32Array(normals); for (let i = 0; i < normals.length; i += 3) { normals[i] = -normals[i]!; normals[i + 2] = -normals[i + 2]!; } }
      return { map, normals };
    } catch { /* an unreadable mesh: fall through to the stand-in */ }
  }
  const b = standinBody(gender);
  return { map: readBody(b.positions, b.index, b.height), normals: null };
}

const bodyGeo = new WeakMap<BodyMap, T.BufferGeometry>();
const SECOND: Partial<Record<string, { fabric: Fabric; color: string }>> = { hat: { fabric: "satin", color: "#141113" }, shoes: { fabric: "leather", color: "#1c1410" }, jewelry: { fabric: "patent", color: "#6E1F2B" }, jacket: { fabric: "metal", color: "#b79452" }, coat: { fabric: "leather", color: "#2a2220" } };

export function makeFigure(THREE: typeof T, map: BodyMap, normals: Float32Array | null, skin: T.Material, wear: Garment[], textures: T.Texture[], opts: { photoCloth?: boolean } = {}): Figure {
  const group = new THREE.Group(), own: { geometry: T.BufferGeometry; material: T.Material }[] = [];
  // The skeleton, standing as the body was read.
  const J = joints(map);
  const bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
  bones.forEach((b, i) => { const p = PARENT[i]!, j = J[i]!; if (p < 0) b.position.set(j[0], j[1], j[2]); else { const q = J[p]!; b.position.set(j[0] - q[0], j[1] - q[1], j[2] - q[2]); bones[p]!.add(b); } });
  const root = new THREE.Group();
  root.add(bones[0]!);
  group.add(root);
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones), bind = new THREE.Matrix4();
  const skinTo = (g: T.BufferGeometry, part: ArrayLike<number>) => {
    const pa = g.getAttribute("position"), n = pa.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const w = weightsAt(map, pa.getX(i), pa.getY(i), pa.getZ(i), part[i]!); si.set(w.i, i * 4); sw.set(w.w, i * 4); }
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  };
  const add = (g: T.BufferGeometry, m: T.Material) => { const me = new THREE.SkinnedMesh(g, m); me.castShadow = true; me.receiveShadow = true; me.frustumCulled = false; root.add(me); me.bind(skeleton, bind); return me; };

  let body = bodyGeo.get(map);
  if (!body) {
    body = new THREE.BufferGeometry();
    body.setAttribute("position", new THREE.BufferAttribute(map.pos, 3));
    body.setIndex(new THREE.BufferAttribute(map.index, 1));
    if (normals && normals.length === map.pos.length) body.setAttribute("normal", new THREE.BufferAttribute(normals, 3)); else body.computeVertexNormals();
    skinTo(body, map.part);
    bodyGeo.set(map, body);
  }
  add(body, skin);

  // Clothes, innermost first; each lies over the ones before it.
  const clear = new Float32Array(Math.ceil(map.H / 0.02) + 2);
  let lift = 0, pitch = 0, sleeved = false, hat = 0;
  const meshOf = (p: Piece, m: T.Material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(p.uv, 2));
    g.setIndex(p.idx);
    g.computeVertexNormals();
    skinTo(g, p.part);
    if (p.cut) {
      // A piece with an edge of its own (the line of a shoe): what lies past the edge is not drawn.
      g.setAttribute("cutv", new THREE.Float32BufferAttribute(p.cut, 1));
      m = m.clone();
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = "attribute float cutv;\nvarying float vCut;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvCut = cutv;");
        sh.fragmentShader = "varying float vCut;\n" + sh.fragmentShader.replace("#include <clipping_planes_fragment>", "if (vCut < 0.0) discard;\n\t#include <clipping_planes_fragment>");
      };
      m.customProgramCacheKey = () => "hov-cut";
    }
    own.push({ geometry: g, material: m });
    add(g, m);
    return m;
  };
  let gone = false;
  for (const { g, built, clothes } of dress(map, wear as (Garment & { cut?: Cut | null })[])) {
    const pattern = (g as Garment & { pattern?: Pattern | null }).pattern ?? null;
    const main = clothMaterial(THREE, { color: g.color, color2: g.color2, fabric: fabricOfFinish(g.finish), pattern }, textures);
    const sec = SECOND[g.category], second = built.pieces.some((p) => p.mat === 1) ? clothMaterial(THREE, { color: g.color2 && /^#[0-9a-f]{6}$/i.test(g.color2) ? g.color2 : (sec?.color ?? "#222222"), fabric: sec?.fabric ?? "metal" }, textures) : null;
    const mains = new Set<T.Material>([main]);
    for (const p of built.pieces) {
      if (!p.idx.length) continue;
      const used = meshOf(p, p.mat === 1 && second ? second : main);
      if (!(p.mat === 1 && second)) mains.add(used);
      if (clothes) for (let i = 0; i < p.part.length; i++) {
        const part = p.part[i]!;
        if (part === PART.armP || part === PART.armN) { sleeved = true; continue; }
        const s = Math.floor(p.pos[i * 3 + 1]! / 0.02);
        if (s >= 0 && s < clear.length) clear[s] = Math.max(clear[s]!, Math.abs(p.pos[i * 3]!));
      }
    }
    // The cloth of the photo itself: the packshot's own weave and print, laid over the drawn fabric (which keeps
    // giving the relief and the sheen). A pattern chosen by hand in the dashboard wins over the photo.
    if (opts.photoCloth !== false && clothes && g.packshot && !pattern && (CLOTHES as readonly string[]).includes(g.category)) {
      void clothOf(g.packshot, g.category).then((c) => {
        if (!c || gone) return;
        // A colour changed by hand (far from the photo's own) means the photo no longer describes the piece.
        const want = new THREE.Color(g.color), has = new THREE.Color(c.color);
        if (Math.abs(want.r - has.r) + Math.abs(want.g - has.g) + Math.abs(want.b - has.b) > 0.42) return;
        const tex = new THREE.CanvasTexture(c.canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
        // Texture coordinates are in metres: the square is laid at the size it has on the real piece.
        tex.repeat.set(1 / c.tile, 1 / c.tile);
        tex.anisotropy = 4;
        textures.push(tex);
        for (const m of mains) {
          const pm = m as T.MeshPhysicalMaterial;
          pm.map = tex;
          pm.color.set(0xffffff);
          pm.sheenColor?.set(c.color).lerp(new THREE.Color(0xffffff), 0.35);
          pm.needsUpdate = true;
        }
      });
    }
    lift = Math.max(lift, built.lift ?? 0);
    pitch = Math.max(pitch, built.pitch ?? 0);
    if (g.category === "hat") hat = 0.07;
  }
  // How far the arms may come in to rest: as close as the body and what it wears allow.
  const side = (y: number) => {
    const s = Math.floor(y / 0.02), worn = s >= 0 && s < clear.length ? clear[s]! : 0;
    const skinW = y >= map.crotch ? ringC(map.col, y)[0] + ringR(map.col, y, Math.PI / 2) : ringC(map.legs[0], y)[0] + ringR(map.legs[0], y, Math.PI / 2);
    return Math.max(worn, skinW);
  };
  const rest = [0, 1].map((s) => {
    const A = map.arms[s as 0 | 1], sj = J[4 + s * 3]!, sg = s ? -1 : 1, angle = Math.acos(Math.min(1, Math.max(-1, -A.d[1]))), pad = sleeved ? 0.024 : 0.006;
    for (let b = Math.max(0, angle - 6 * D); b > 0; b -= D) {
      let ok = true;
      for (let t = 0.22; t <= 1.001 && ok; t += 0.06) {
        const px = (A.A[0] + A.d[0] * A.len * t) * sg - sj[0] * sg, py = A.A[1] + A.d[1] * A.len * t - sj[1];
        const x = sj[0] * sg + px * Math.cos(-b) - py * Math.sin(-b), y = sj[1] + px * Math.sin(-b) + py * Math.cos(-b);
        let r = 0; for (let k = 0; k < 8; k++) r = Math.max(r, armR(A, t, (k / 8) * Math.PI * 2));
        // Close to the shoulder the arm belongs to the body: only what hangs free is checked.
        if (y < map.armpit[s as 0 | 1] - 0.04 * map.H && x - r - pad < side(y) + 0.012) ok = false;
      }
      if (ok) return b;
    }
    return 0;
  }) as [number, number];

  let pose: FitPose = "relaxed", motion: FitMotion = "idle";
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const update = (dt: number, now: number) => {
    const P = POSE[pose] ?? POSE.relaxed, t = now / 1000, k = 1 - Math.exp(-Math.min(0.1, dt) * 7);
    let bob = 0;
    for (let i = 0; i < bones.length; i++) {
      const name = BONES[i]!, r = P.rot[name] ?? [0, 0, 0];
      let x = r[0] * D, y = r[1] * D, z = r[2] * D;
      if (name === "armP") z -= rest[0] * P.rest;
      if (name === "armN") z += rest[1] * P.rest;
      if (name === "footP" || name === "footN") x += pitch;
      if (motion === "idle") {
        const s = Math.sin(t * 0.9), b = Math.sin(t * 1.7);
        if (name === "hips") z += 0.7 * D * s;
        if (name === "spine") { z -= 1.1 * D * s; x += 0.5 * D * b; }
        if (name === "chest") x += 0.6 * D * b;
        if (name === "head") { y += 3 * D * Math.sin(t * 0.45); z += 0.6 * D * s; }
        if (name === "armP") z -= 0.5 * D * b;
        if (name === "armN") z += 0.5 * D * b;
      } else if (motion === "catwalk") {
        const p = t * 5.4, s = Math.sin(p), sp = name.endsWith("P") ? 1 : -1;
        if (name === "thighP" || name === "thighN") x = -24 * D * s * sp;
        if (name === "shinP" || name === "shinN") x = (4 + 30 * Math.max(0, Math.sin(p * 1 - 2.1 + (sp > 0 ? 0 : Math.PI)))) * D;
        if (name === "footP" || name === "footN") x = pitch + 9 * D * Math.sin(p - 1.1 + (sp > 0 ? 0 : Math.PI));
        if (name === "armP" || name === "armN") { x = 15 * D * s * sp; z = (name === "armP" ? -rest[0] : rest[1]); }
        if (name === "foreP" || name === "foreN") x = (-12 - 7 * s * sp) * D;
        if (name === "hips") { y = 6 * D * s; z = 2.5 * D * Math.cos(p); x = 0; }
        if (name === "spine") { y = -9 * D * s; z = -2.5 * D * Math.cos(p); x = 0; }
        if (name === "chest") { x = 0; y = 0; z = 0; }
        if (name === "head") { x = 0; y = 2 * D * s; z = 0; }
        bob = -0.012 * (1 - Math.abs(Math.cos(p)));
      }
      q.setFromEuler(e.set(x, y, z, "XYZ"));
      bones[i]!.quaternion.slerp(q, motion === "catwalk" ? Math.max(k, 0.35) : k);
    }
    root.position.y += (lift + bob - root.position.y) * Math.max(k, 0.3);
  };
  root.position.y = lift;
  update(1, 0);
  return {
    group,
    height: map.H + lift + hat,
    setPose: (p) => { pose = POSE[p] ? p : "relaxed"; },
    setMotion: (m) => { motion = m; },
    update,
    dispose: () => { gone = true; for (const o of own) { o.geometry.dispose(); o.material.dispose(); } skeleton.dispose(); },
  };
}
