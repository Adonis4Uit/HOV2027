"use client";
// Fabrics that move (idea 22, rebuilt on 22/12 at the owner's request). A cloth hangs from a gold rail and answers the finger the way
// that fabric does. It wears the flat photo of the very fabric, once and without mirrors; the relief is read from the photo; and
// what a photo cannot give is really built: sequins one by one, fur in layers, feathers, nets you see through, pearls, a buckle.
import { useEffect, useRef, useState } from "react";
import { keepRoom } from "@/lib/gl-budget";
import type * as T from "three";
import { CARE_CLOTH, DRAPE, type ClothSpec, type Fabric } from "@/lib/fabrics";
import { mountStage } from "@/lib/stage3d";
import { cn } from "@/lib/cn";

const NX = 34, NY = 27, WIDE = 2.5, TALL = 2;          // the simulated net
const RX = (NX - 1) * 2 + 1, RY = (NY - 1) * 2 + 1;    // the drawn one, twice as fine
const PW = 832, PH = 560;                              // the flat photos
const lumOf = (h: string) => { const n = parseInt(h.slice(1), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
const rgbOf = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const; };
const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const im = new window.Image(); im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = no; im.src = src; });

type Skin = { map: T.Texture; normal: T.Texture; alpha: boolean; data: Uint8ClampedArray };
/** Colour, relief and holes of a fabric, from its flat photo. */
async function skinOf(THREE: typeof T, s: ClothSpec): Promise<Skin> {
  const c = document.createElement("canvas"); c.width = PW; c.height = PH;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  const cover = (im: HTMLImageElement, dx = 0, w = PW) => { const k = Math.max(w / im.width, PH / im.height), iw = w / k, ih = PH / k; x.drawImage(im, (im.width - iw) / 2, (im.height - ih) / 2, iw, ih, dx, 0, w, PH); };
  if (s.extra === "furleather") {
    const [a, b] = await Promise.all([loadImage(s.flat!), loadImage("/media/fabrics/flat/capricorn-6.webp")]);
    cover(b, PW / 2, PW / 2); x.save(); x.beginPath(); x.rect(0, 0, PW * 0.54, PH); x.clip(); cover(a); x.restore();
  } else cover(await loadImage(s.extra === "buckle" ? "/media/fabrics/flat/capricorn-4.webp" : (s.flat ?? s.photo)!));
  const id = x.getImageData(0, 0, PW, PH), d = id.data, n = PW * PH;
  const [hr, hg, hb] = rgbOf(s.hex);
  if (s.photo) {
    // A photo of the owner has folds and shadows: the wide light and dark are taken away, the weave and the drawing stay.
    const sw = 26, sh = 18, t = document.createElement("canvas"); t.width = sw; t.height = sh; const q = t.getContext("2d")!; q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, sw, sh);
    const u = document.createElement("canvas"); u.width = PW; u.height = PH; const v = u.getContext("2d")!; v.imageSmoothingQuality = "high"; v.filter = "blur(18px)"; v.drawImage(t, 0, 0, PW, PH);
    const w = v.getImageData(0, 0, PW, PH).data; let m = 0; for (let i = 0; i < n; i += 40) m += w[i * 4]! * 0.3 + w[i * 4 + 1]! * 0.59 + w[i * 4 + 2]! * 0.11; m /= Math.ceil(n / 40);
    for (let i = 0; i < n * 4; i += 4) { const k = Math.min(2.4, m / Math.max(18, w[i]! * 0.3 + w[i + 1]! * 0.59 + w[i + 2]! * 0.11)); d[i]! *= k; d[i + 1]! *= k; d[i + 2]! *= k; }
  }
  const L = new Float32Array(n); let mean = 0, dark = 0;
  for (let i = 0; i < n; i++) { L[i] = (d[i * 4]! * 0.3 + d[i * 4 + 1]! * 0.59 + d[i * 4 + 2]! * 0.11) / 255; mean += L[i]!; if (L[i]! < 0.14) dark++; }
  mean /= n;
  if (s.tint) for (let i = 0; i < n; i++) { const k = Math.min(1.6, L[i]! / Math.max(0.04, mean)); d[i * 4] = hr * k; d[i * 4 + 1] = hg * k; d[i * 4 + 2] = hb * k; }
  let alpha = false;
  const deep = lumOf(s.hex) < 0.3;
  if (s.kind === "lace" && (deep || dark > n * 0.12)) {
    // Lace photographed on black (or, if black, on white): what is ground becomes a hole.
    alpha = true;
    for (let i = 0; i < n; i++) {
      const a = deep ? Math.min(1, Math.max(0, (0.86 - L[i]!) / 0.42)) : Math.min(1, Math.max(0, (L[i]! - 0.13) / 0.34)), j = i * 4;
      if (deep) { const k = 0.6 + L[i]! * 0.8; d[j] = hr * k; d[j + 1] = hg * k; d[j + 2] = hb * k; } else { const k = Math.min(255 / Math.max(1, d[j]!), 0.35 + 0.65 / Math.max(0.35, L[i]!)); d[j]! *= k; d[j + 1]! *= k; d[j + 2]! *= k; }
      d[j + 3] = Math.round(a * 255);
    }
  } else if (s.kind === "sheer") {
    alpha = true;
    for (let i = 0; i < n; i++) { const j = i * 4; if (deep) { d[j] = hr; d[j + 1] = hg; d[j + 2] = hb; d[j + 3] = Math.round(255 * Math.min(0.85, Math.max(0.2, 0.42 + (mean - L[i]!) * 1.1))); } else d[j + 3] = Math.round(255 * Math.min(0.75, Math.max(0.3, 0.5 + (L[i]! - mean) * 1.6))); }
  }
  // Relief: the slope of the light in the photo.
  const N = new Uint8ClampedArray(n * 4), k = DRAPE[s.kind].relief * (s.kind === "lace" ? 1.4 : 2.6);
  const at = (i: number, j: number) => L[Math.min(PH - 1, Math.max(0, j)) * PW + Math.min(PW - 1, Math.max(0, i))]!;
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const gx = (at(i + 1, j) - at(i - 1, j)) + (at(i + 2, j) - at(i - 2, j)) * 0.5, gy = (at(i, j + 1) - at(i, j - 1)) + (at(i, j + 2) - at(i, j - 2)) * 0.5, m = 1 / Math.hypot(gx * k, gy * k, 1), o = (j * PW + i) * 4;
    N[o] = (-gx * k * m * 0.5 + 0.5) * 255; N[o + 1] = (-gy * k * m * 0.5 + 0.5) * 255; N[o + 2] = (m * 0.5 + 0.5) * 255; N[o + 3] = 255;
  }
  const tex = (px: Uint8ClampedArray, srgb: boolean) => {
    const t = new THREE.DataTexture(px as unknown as Uint8Array<ArrayBuffer>, PW, PH, THREE.RGBAFormat);
    // The cloth is less wide than the photo: its middle is used, once.
    t.repeat.set((WIDE / TALL) / (PW / PH), -1); t.offset.set((1 - t.repeat.x) / 2, 1);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  };
  return { map: tex(new Uint8ClampedArray(d), true), normal: tex(N, false), alpha, data: d };
}

/** A photographer's room for cloth: large neutral lamps, so black stays black and every colour keeps its own. */
function softRoom(THREE: typeof T, renderer: T.WebGLRenderer): T.Texture {
  const room = new THREE.Scene(); room.background = new THREE.Color(0x1d1d1d);
  const lamp = (x: number, y: number, z: number, w: number, h: number, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  lamp(-5, 1.8, 2.6, 2.2, 5, 6.5); lamp(5, 0.6, 3, 1.1, 4.4, 3.6); lamp(0, 5, 1.5, 6, 1.6, 4.2); lamp(0.6, 0.4, 6, 5, 4, 0.55); lamp(1.6, 2.6, 5, 0.5, 0.5, 16); lamp(-1.4, -3.4, 4, 3, 0.6, 1.4);
  const gen = new THREE.PMREMGenerator(renderer), t = gen.fromScene(room, 0.03).texture; gen.dispose();
  return t;
}

/** Everything built on top of the cloth for one fabric. */
type Trim = { frame?: (t: number, dt: number) => void; clear: () => void };

export function FabricStage({ spec, label, hint, className }: { spec: ClothSpec; label: string; hint: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const cur = useRef(spec);
  const dress = useRef<((s: ClothSpec) => void) | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [busy, setBusy] = useState(true);
  useEffect(() => { cur.current = spec; dress.current?.(spec); }, [spec]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      camera.position.set(0, 0, 5.1);
      renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.98;
      const env = keepRoom(renderer, () => softRoom(THREE, renderer));
      const key = new THREE.DirectionalLight(0xffffff, 2.7); key.position.set(-3.6, 1.8, 2.5);
      const side = new THREE.DirectionalLight(0xffffff, 0.75); side.position.set(3.4, 0.4, 2.2);
      const soft = new THREE.HemisphereLight(0xffffff, 0x949494, 0.62);
      scene.add(key, side, soft);
      const gold = new THREE.MeshStandardMaterial({ color: 0xd8b678, metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1.3 });
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, WIDE + 0.5, 20), gold); rail.rotation.z = Math.PI / 2; rail.position.y = TALL / 2 + 0.05;
      const ends = [-1, 1].map((s) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 14), gold); b.position.set(s * (WIDE / 2 + 0.26), TALL / 2 + 0.05, 0); return b; });
      const CL = 9, clips = new THREE.InstancedMesh(new THREE.TorusGeometry(0.052, 0.011, 8, 20), gold, CL); clips.frustumCulled = false;
      scene.add(rail, ...ends, clips);
      // A gold ♀ behind nets and veils: one sees how clear they are.
      const behind = new THREE.Group(); { const r = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 12, 48), gold); r.position.y = 0.24; const v = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 12), gold); v.position.y = -0.43; const h = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.4, 12), gold); h.rotation.z = Math.PI / 2; h.position.y = -0.46; behind.add(r, v, h); behind.position.z = -0.62; behind.scale.setScalar(1.25); behind.visible = false; }
      scene.add(behind);

      const geo = new THREE.PlaneGeometry(WIDE, TALL, RX - 1, RY - 1);
      geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(RX * RY * 3).fill(1), 3));
      const mesh = new THREE.Mesh<T.PlaneGeometry, T.Material>(geo, new THREE.MeshBasicMaterial({ visible: false })); mesh.frustumCulled = false; scene.add(mesh);
      const S = geo.attributes.position!.array as Float32Array, SN = geo.attributes.normal!.array as Float32Array, SC = geo.attributes.color!.array as Float32Array;

      // ——— the net ———
      const N = NX * NY, dx = WIDE / (NX - 1), dy = TALL / (NY - 1);
      const P = new Float32Array(N * 3), O = new Float32Array(N * 3), pin = new Float32Array(NX * 3);
      let C = DRAPE[cur.current.kind];
      const lay = () => {
        // Gathered on the rail: soft cloth hangs narrow and full of folds, stiff cloth almost flat.
        const f = C.full, folds = C.stiff > 0.4 ? 2.5 : C.stiff > 0.15 ? 3.5 : 4.5, amp = ((WIDE * f) / (Math.PI * folds)) * Math.sqrt(Math.max(0, 1 / f - 1));
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const k = (j * NX + i) * 3, u = i / (NX - 1);
          P[k] = O[k] = (u - 0.5) * WIDE * f; P[k + 1] = O[k + 1] = TALL / 2 - j * dy; P[k + 2] = O[k + 2] = Math.sin(u * Math.PI * 2 * folds + 0.6) * amp * (1 + 0.25 * Math.sin(u * 9 + j * 0.05));
          if (j === 0) { pin[i * 3] = P[k]!; pin[i * 3 + 1] = P[k + 1]!; pin[i * 3 + 2] = P[k + 2]! * 0.75; }
        }
        P.set(pin, 0); O.set(pin, 0);
        const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), one = new THREE.Vector3(1, 1, 1);
        for (let c = 0; c < CL; c++) { const i = Math.round((c / (CL - 1)) * (NX - 1)) * 3; clips.setMatrixAt(c, m.compose(new THREE.Vector3(pin[i]!, TALL / 2 + 0.045, 0), q, one)); }
        clips.instanceMatrix.needsUpdate = true;
      };
      const links: [number, number, number, number][] = [];
      const id = (i: number, j: number) => (j * NX + i) * 3;
      const tie = () => {
        links.length = 0;
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          if (i < NX - 1) links.push([id(i, j), id(i + 1, j), dx, 1]);
          if (j < NY - 1) links.push([id(i, j), id(i, j + 1), dy, 1]);
          if (i < NX - 1 && j < NY - 1) links.push([id(i, j), id(i + 1, j + 1), Math.hypot(dx, dy), 0.25 + C.stiff * 0.5]);
          if (C.stiff > 0.05 && i < NX - 2 && j % 2 === 0) links.push([id(i, j), id(i + 2, j), dx * 2, C.stiff * 0.5]);
          if (C.stiff > 0.05 && j < NY - 2 && i % 2 === 0) links.push([id(i, j), id(i, j + 2), dy * 2, C.stiff * 0.6]);
        }
      };
      let gust = 0, hx = 9, hy = 9, vx = 0, vy = 0, px = 0, py = 0, touching = false, breeze = 0;
      const step = (t: number) => {
        const h = 1 / 60, g = -3.4 * h * h * (0.75 + C.heavy * 0.3), damp = 0.985 - (1 - Math.min(1, C.air)) * 0.012 - C.stiff * 0.01;
        breeze = reduce ? 0 : 1;
        for (let k = NX * 3; k < N * 3; k += 3) {
          const x = P[k]!, y = P[k + 1]!, z = P[k + 2]!;
          const wind = (breeze * (0.05 + 0.15 * Math.sin(t * 0.7 + x * 1.2) + 0.06 * Math.sin(t * 1.3 - x * 2.1 + y)) + gust * 1.3 * Math.sin(x * 1.8 + t * 3.4)) * C.air / (0.5 + C.heavy);
          let fz = wind * h * h * 3, fx = 0, fy = g;
          const d = Math.hypot(x - hx, y - hy);
          if (d < 0.6) { const q = (1 - d / 0.6) ** 2 / (0.6 + C.heavy * 0.5); fx += vx * q * 0.45; fy += vy * q * 0.45; fz += (touching ? -0.009 : -0.0035) * q; }
          const nx = x + (x - O[k]!) * damp + fx, ny = y + (y - O[k + 1]!) * damp + fy, nz = z + (z - O[k + 2]!) * damp + fz;
          O[k] = x; O[k + 1] = y; O[k + 2] = z; P[k] = nx; P[k + 1] = ny; P[k + 2] = Math.max(-0.55, Math.min(0.9, nz));
        }
        for (let it = 0; it < 5; it++) {
          for (const [a, b, len, s] of links) {
            const ex = P[b]! - P[a]!, ey = P[b + 1]! - P[a + 1]!, ez = P[b + 2]! - P[a + 2]!;
            const l = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6, c = ((l - len) / l) * 0.5 * s;
            P[a]! += ex * c; P[a + 1]! += ey * c; P[a + 2]! += ez * c; P[b]! -= ex * c; P[b + 1]! -= ey * c; P[b + 2]! -= ez * c;
          }
          P.set(pin, 0);
        }
        vx *= 0.8; vy *= 0.8; gust *= 0.982;
      };
      /** The drawn cloth passes smoothly through the net (two finer cuts), with the folds a little darker inside. */
      const HL = new Float32Array(RX * NY * 3);
      const mid = (a: number, b: number, c: number, d: number) => (b + c) * 0.5625 - (a + d) * 0.0625;
      const smooth = () => {
        for (let j = 0; j < NY; j++) for (let i = 0; i < RX; i++) for (let q = 0; q < 3; q++) {
          const o = (j * RX + i) * 3 + q, r = j * NX, k = i >> 1;
          HL[o] = i % 2 === 0 ? P[(r + k) * 3 + q]! : mid(P[(r + Math.max(0, k - 1)) * 3 + q]!, P[(r + k) * 3 + q]!, P[(r + k + 1) * 3 + q]!, P[(r + Math.min(NX - 1, k + 2)) * 3 + q]!);
        }
        for (let j = 0; j < RY; j++) { const k = j >> 1; for (let i = 0; i < RX; i++) for (let q = 0; q < 3; q++) S[(j * RX + i) * 3 + q] = j % 2 === 0 ? HL[(k * RX + i) * 3 + q]! : mid(HL[(Math.max(0, k - 1) * RX + i) * 3 + q]!, HL[(k * RX + i) * 3 + q]!, HL[((k + 1) * RX + i) * 3 + q]!, HL[(Math.min(NY - 1, k + 2) * RX + i) * 3 + q]!); }
        geo.computeVertexNormals();
        for (let j = 0; j < RY; j++) for (let i = 0; i < RX; i++) {
          const o = (j * RX + i) * 3, z = S[o + 2]!, a = S[(j * RX + Math.max(0, i - 5)) * 3 + 2]!, b = S[(j * RX + Math.min(RX - 1, i + 5)) * 3 + 2]!, v = Math.max(0.3, Math.min(1.08, 1.02 - ((a + b) / 2 - z) * 4.6));
          SC[o] = v; SC[o + 1] = v; SC[o + 2] = v;
        }
        geo.attributes.position!.needsUpdate = true; geo.attributes.normal!.needsUpdate = true; geo.attributes.color!.needsUpdate = true;
      };
      /** A point of the cloth (u, v in 0…1) and its normal, always towards the viewer. */
      const A = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 1 };
      const on = (u: number, v: number) => {
        const fx = Math.min(RX - 1.001, Math.max(0, u * (RX - 1))), fy = Math.min(RY - 1.001, Math.max(0, v * (RY - 1))), i = fx | 0, j = fy | 0, a = fx - i, b = fy - j;
        const p0 = (j * RX + i) * 3, p1 = p0 + 3, p2 = p0 + RX * 3, p3 = p2 + 3, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b;
        A.x = S[p0]! * w0 + S[p1]! * w1 + S[p2]! * w2 + S[p3]! * w3; A.y = S[p0 + 1]! * w0 + S[p1 + 1]! * w1 + S[p2 + 1]! * w2 + S[p3 + 1]! * w3; A.z = S[p0 + 2]! * w0 + S[p1 + 2]! * w1 + S[p2 + 2]! * w2 + S[p3 + 2]! * w3;
        A.nx = SN[p0]! * w0 + SN[p1]! * w1 + SN[p2]! * w2 + SN[p3]! * w3; A.ny = SN[p0 + 1]! * w0 + SN[p1 + 1]! * w1 + SN[p2 + 1]! * w2 + SN[p3 + 1]! * w3; A.nz = SN[p0 + 2]! * w0 + SN[p1 + 2]! * w1 + SN[p2 + 2]! * w2 + SN[p3 + 2]! * w3;
        return A;
      };
      const colourAt = (d: Uint8ClampedArray, u: number, v: number, c: T.Color) => { const r0 = (WIDE / TALL) / (PW / PH), X = Math.round(((1 - r0) / 2 + u * r0) * (PW - 1)), Y = Math.round(v * (PH - 1)); let r = 0, g = 0, b = 0, n = 0; for (let y = -3; y <= 3; y += 2) for (let x = -3; x <= 3; x += 2) { const o = (Math.min(PH - 1, Math.max(0, Y + y)) * PW + Math.min(PW - 1, Math.max(0, X + x))) * 4; r += d[o]!; g += d[o + 1]!; b += d[o + 2]!; n++; } return c.setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace); };

      // ——— what is sewn on ———
      /** Many small pieces that follow the cloth, hinged at the top like real sequins and feathers. */
      const sewn = (g: T.BufferGeometry, m: T.Material, cols: number, rows: number, tilt: number, loose: number, d: Uint8ClampedArray, tone: number, jit = 0.12): Trim => {
        const count = cols * rows, im = new THREE.InstancedMesh(g, m, count), M = im.instanceMatrix.array as Float32Array, c = new THREE.Color();
        im.frustumCulled = false;
        const U = new Float32Array(count), V = new Float32Array(count), J = new Float32Array(count * 2), W = new Float32Array(count), Z = new Float32Array(count);
        let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) { U[k] = Math.min(0.995, (i + (j % 2 ? 0.75 : 0.25)) / cols); V[k] = ((j + 0.15) / rows) * (tilt < 0.1 ? 0.84 : 1); J[k * 2] = (r() - 0.5) * 2; J[k * 2 + 1] = (r() - 0.5) * 2; im.setColorAt(k, colourAt(d, U[k]!, Math.min(1, V[k]! + 0.6 / rows), c).multiplyScalar(tone * (0.88 + r() * 0.24))); }
        scene.add(im);
        const e = 0.6 / (RX - 1);
        return {
          frame: (t, dt) => {
            for (let k = 0; k < count; k++) {
              const u = U[k]!, v = V[k]!;
              let p = on(Math.min(1, u + e), v); let tx = p.x, ty = p.y, tz = p.z;
              p = on(Math.max(0, u - e), v); tx -= p.x; ty -= p.y; tz -= p.z;
              p = on(u, v);
              const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
              const nx = p.nx, ny = p.ny, nz = p.nz;
              // Up on the cloth = normal × right.
              let ux = ny * tz - nz * ty, uy = nz * tx - nx * tz, uz = nx * ty - ny * tx;
              const speed = dt > 0 ? (p.z - Z[k]!) / dt : 0; Z[k] = p.z; W[k]! += (Math.max(-1, Math.min(1, speed * 0.7)) - W[k]!) * 0.12;
              const an = tilt + J[k * 2]! * jit + W[k]! * loose + (reduce ? 0 : Math.sin(t * 1.1 + J[k * 2 + 1]! * 9 + u * 5) * loose * 0.12), ca = Math.cos(an), sa = Math.sin(an), yaw = J[k * 2 + 1]! * jit * 0.8;
              // Leaned out at the bottom, turned a little to one side.
              const wx = nx * ca + ux * sa, wy = ny * ca + uy * sa, wz = nz * ca + uz * sa; ux = ux * ca - nx * sa; uy = uy * ca - ny * sa; uz = uz * ca - nz * sa;
              const cy = Math.cos(yaw), sy = Math.sin(yaw), rx = tx * cy + ux * sy, ry = ty * cy + uy * sy, rz = tz * cy + uz * sy, ox = ux * cy - tx * sy, oy = uy * cy - ty * sy, oz = uz * cy - tz * sy, o = k * 16;
              M[o] = rx; M[o + 1] = ry; M[o + 2] = rz; M[o + 3] = 0; M[o + 4] = ox; M[o + 5] = oy; M[o + 6] = oz; M[o + 7] = 0; M[o + 8] = wx; M[o + 9] = wy; M[o + 10] = wz; M[o + 11] = 0; M[o + 12] = p.x + nx * 0.012; M[o + 13] = p.y + ny * 0.012; M[o + 14] = p.z + nz * 0.012; M[o + 15] = 1;
            }
            im.instanceMatrix.needsUpdate = true;
          },
          clear: () => { scene.remove(im); im.dispose(); g.dispose(); m.dispose(); },
        };
      };
      /** Fur: the cloth again and again, a little further out each time, only the tips of the hair left. */
      const furry = (map: T.Texture, o: { len: number; dens: number; shells: number; until?: number; root: number; comb: number }): Trim => {
        const q = new Uint8Array(256 * 256 * 4); let s = 3; for (let i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; const v = (s / 2147483647) ** 0.8 * 255; q[i * 4] = v; q[i * 4 + 1] = (s >> 8) & 255; q[i * 4 + 2] = v; q[i * 4 + 3] = 255; }
        const noise = new THREE.DataTexture(q, 256, 256, THREE.RGBAFormat); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.needsUpdate = true;
        const mats: T.ShaderMaterial[] = [], group = new THREE.Group();
        for (let i = 1; i <= o.shells; i++) {
          const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { tex: { value: map }, noise: { value: noise }, h: { value: i / o.shells }, len: { value: o.len }, dens: { value: o.dens }, until: { value: o.until ?? 2 }, root: { value: o.root }, comb: { value: o.comb }, t: { value: 0 }, off: { value: new THREE.Vector4(map.offset.x, map.offset.y, map.repeat.x, map.repeat.y) }, sun: { value: key.position.clone().normalize() } },
            vertexShader: "attribute vec3 color; uniform float h,len,t,comb; varying vec2 vU; varying vec3 vN; varying float vA; varying vec3 vP; void main(){ vU=uv; vec3 n=normalize(normal); vec3 p=position + n*h*len + vec3(sin(t*1.2+position.x*3.+position.y*2.)*.10, -.75*comb, 0.)*h*h*len; vN=normalize(normalMatrix*n); vA=color.r; vec4 q=modelViewMatrix*vec4(p,1.); vP=q.xyz; gl_Position=projectionMatrix*q; }",
            fragmentShader: "uniform sampler2D tex,noise; uniform float h,dens,until,root,comb; uniform vec4 off; uniform vec3 sun; varying vec2 vU; varying vec3 vN; varying float vA; varying vec3 vP; void main(){ if(vU.x > until + (texture2D(noise, vec2(.3,vU.y*1.7)).r-.5)*.03) discard; float s=texture2D(noise, vec2(vU.x*dens, vU.y*dens*(comb>.5?.42:.8) + h*.03*comb)).r; float lock=texture2D(noise, vU*vec2(9.,4.)*.12).r; if(s*(1.+(lock-.5)*.5*comb) < h*1.02-.02) discard; vec3 c=texture2D(tex, off.xy+vU*off.zw).rgb; float nl=clamp(dot(vN*sign(vN.z+1e-3), sun)*.5+.5,0.,1.); float rim=pow(1.-abs(normalize(vN).z),2.); c*=mix(root,mix(1.04,1.18,step(.12,comb)),h)*(.5+.75*nl)*vA*(1.+(lock-.5)*.3*comb); c+=c*rim*.55*h; gl_FragColor=vec4(c*1.25,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
          mats.push(m); const k = new THREE.Mesh(geo, m); k.frustumCulled = false; group.add(k);
        }
        scene.add(group);
        return { frame: (t) => mats.forEach((m) => { m.uniforms.t!.value = reduce ? 0 : t; }), clear: () => { scene.remove(group); mats.forEach((m) => m.dispose()); noise.dispose(); } };
      };
      /** One long string of pearls, laid as in the photo: two strands that cross and a loop. */
      const pearls = (): Trim => {
        const curve = new THREE.CatmullRomCurve3([[0.74, 0], [0.66, 0.2], [0.55, 0.42], [0.42, 0.6], [0.36, 0.76], [0.45, 0.88], [0.58, 0.8], [0.59, 0.62], [0.53, 0.42], [0.5, 0.2], [0.56, 0]].map(([u, v]) => new THREE.Vector3(u! * WIDE * 0.72, v! * TALL, 0)));
        const n = 78, pts = curve.getSpacedPoints(n - 1), m = new THREE.MeshPhysicalMaterial({ color: 0xead6c0, roughness: 0.2, metalness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.45, iridescenceIOR: 1.5, envMap: env, envMapIntensity: 1.5 });
        const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.039, 22, 16), m, n), M = new THREE.Matrix4(); im.frustumCulled = false; scene.add(im);
        return { frame: () => { pts.forEach((p, i) => { const q = on(p.x / (WIDE * 0.72), p.y / TALL), k = 0.92 + ((i * 7) % 5) * 0.03; im.setMatrixAt(i, M.makeScale(k, k, k).setPosition(q.x + q.nx * 0.038, q.y + q.ny * 0.038, q.z + q.nz * 0.038)); }); im.instanceMatrix.needsUpdate = true; }, clear: () => { scene.remove(im); im.geometry.dispose(); im.dispose(); m.dispose(); } };
      };
      /** A leather belt across the cloth with its brass buckle. */
      const buckle = (): Trim => {
        const g = new THREE.Group(), SX = 48, half = 0.19, strap = new THREE.PlaneGeometry(1, 1, SX, 4), leather = new THREE.TextureLoader().load("/media/fabrics/flat/capricorn-6.webp"); leather.colorSpace = THREE.SRGBColorSpace;
        const lm = new THREE.MeshPhysicalMaterial({ map: leather, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, envMap: env, envMapIntensity: 0.6, side: THREE.DoubleSide }), belt = new THREE.Mesh(strap, lm); belt.frustumCulled = false;
        const edge = new THREE.MeshStandardMaterial({ color: 0x3a1f12, roughness: 0.7 }), stitch = new THREE.MeshStandardMaterial({ color: 0xe6cfa8, roughness: 0.8 }), brass = new THREE.MeshStandardMaterial({ color: 0xd2ab62, metalness: 1, roughness: 0.27, envMap: env, envMapIntensity: 1.5 });
        const ST = 56, st = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0055, 0.02, 3, 6), stitch, ST * 2); st.frustumCulled = false;
        const frame = new THREE.Shape(), hole = new THREE.Path(), rr = (s: T.Shape | T.Path, w: number, h: number, r: number) => { s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); };
        rr(frame, 0.36, 0.31, 0.24); rr(hole, 0.27, 0.225, 0.17); frame.holes.push(hole);
        const bk = new THREE.Group(), ring = new THREE.Mesh(new THREE.ExtrudeGeometry(frame, { depth: 0.035, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 5, curveSegments: 20 }), brass);
        const prong = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.56, 6, 12), brass); prong.rotation.z = Math.PI / 2; prong.position.set(-0.02, 0, 0.075);
        const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.07, 14), brass); hinge.position.set(-0.31, 0, 0.055); bk.add(ring, prong, hinge);
        const HO = 4, holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.019, 14), new THREE.MeshBasicMaterial({ color: 0x140a06 }), HO); holes.frustumCulled = false;
        const keep = new THREE.Mesh(new THREE.BoxGeometry(0.1, half * 2 + 0.05, 0.035), lm.clone()); (keep.material as T.MeshPhysicalMaterial).color.set(0xc9b3a4);
        g.add(belt, st, bk, holes, keep); scene.add(g);
        const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Vector3(1, 1, 1), V3 = new THREE.Vector3(), Zz = new THREE.Vector3(0, 0, 1), nn = new THREE.Vector3(), R90 = new THREE.Quaternion().setFromAxisAngle(Zz, Math.PI / 2), B = strap.attributes.position!.array as Float32Array;
        // The belt is stiffer than the cloth: it follows a softened line of it, always in front.
        const ln: { x: number; y: number; z: number }[] = Array.from({ length: SX + 1 }, () => ({ x: 0, y: 0, z: 0 }));
        const at = (u: number) => { const f = Math.min(SX - 0.001, Math.max(0, u * SX)), i = f | 0, a = f - i, p = ln[i]!, q = ln[i + 1]!; V3.set(p.x + (q.x - p.x) * a, p.y + (q.y - p.y) * a, p.z + (q.z - p.z) * a); nn.set(-(q.z - p.z), 0, q.x - p.x).normalize(); return V3; };
        return {
          frame: () => {
            for (let i = 0; i <= SX; i++) { let x = 0, y = 0, z = -9, m = 0; for (let k = -6; k <= 6; k++) { const q = on(Math.min(1, Math.max(0, (i + k) / SX)), 0.52); if (k === 0) { x = q.x; y = q.y; } m += q.z; z = Math.max(z, q.z); } ln[i] = { x: x * 1.02, y, z: Math.max(m / 13, z * 0.8) + 0.055 }; }
            for (let j = 0; j <= 4; j++) for (let i = 0; i <= SX; i++) { const p = ln[i]!, o = (j * (SX + 1) + i) * 3; B[o] = p.x; B[o + 1] = p.y + half - (j / 4) * half * 2; B[o + 2] = p.z + (j === 0 || j === 4 ? -0.008 : 0.004); }
            strap.attributes.position!.needsUpdate = true; strap.computeVertexNormals();
            for (let i = 0; i < ST; i++) for (const s of [0, 1]) { const p = at((i + 0.5) / ST); Q.setFromUnitVectors(Zz, nn).multiply(R90); st.setMatrixAt(i * 2 + s, M.compose(p.clone().add(new THREE.Vector3(nn.x * 0.006, (s ? -1 : 1) * (half - 0.03), nn.z * 0.006 + 0.004)), Q, E)); }
            st.instanceMatrix.needsUpdate = true;
            const place = (o: T.Object3D, u: number, out: number) => { o.position.copy(at(u)).addScaledVector(nn, out); o.quaternion.setFromUnitVectors(Zz, nn); };
            place(bk, 0.5, 0.012); place(keep, 0.27, 0.012);
            for (let i = 0; i < HO; i++) { const p = at(0.66 + i * 0.075); Q.setFromUnitVectors(Zz, nn); holes.setMatrixAt(i, M.compose(p.clone().addScaledVector(nn, 0.012), Q, E)); } holes.instanceMatrix.needsUpdate = true;
          },
          clear: () => { scene.remove(g); g.traverse((o) => { const k = o as T.Mesh; k.geometry?.dispose?.(); }); [lm, edge, stitch, brass, keep.material as T.Material, holes.material as T.Material].forEach((k) => k.dispose()); leather.dispose(); },
        };
      };
      /** A feather drawn once: shaft, barbs, soft edges. */
      const plume = () => {
        const c = document.createElement("canvas"); c.width = 128; c.height = 384; const x = c.getContext("2d")!; let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        const w = (p: number) => 58 * Math.sin(Math.min(1, p * 1.12 + 0.06) * Math.PI) ** 0.55 * (0.72 + 0.28 * Math.sin(p * Math.PI));
        for (let i = 0; i < 1500; i++) { const p = 0.02 + r() * 0.95, sd = i % 2 ? 1 : -1, y = p * 372 + 4, len = w(p) * (0.88 + r() * 0.16), l = 150 + r() * 105; x.strokeStyle = `rgb(${l},${l},${l})`; x.globalAlpha = 0.75; x.lineWidth = 1.5; x.beginPath(); x.moveTo(64, y); x.quadraticCurveTo(64 + sd * len * 0.55, y + 8, 64 + sd * len, y + 26 + r() * 5); x.stroke(); }
        x.globalAlpha = 1; x.globalCompositeOperation = "source-atop"; const sh = x.createLinearGradient(0, 0, 0, 384); sh.addColorStop(0, "rgba(0,0,0,.72)"); sh.addColorStop(0.45, "rgba(0,0,0,.12)"); sh.addColorStop(1, "rgba(255,255,255,.1)"); x.fillStyle = sh; x.fillRect(0, 0, 128, 384); x.globalCompositeOperation = "source-over"; const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, "#fff"); g.addColorStop(1, "#c9c9c9"); x.strokeStyle = g; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 0); x.lineTo(65, 372); x.stroke();
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
      };

      let trims: Trim[] = [], turn = 0, skin: Skin | null = null;
      const put = (s: ClothSpec) => {
        const my = ++turn; setBusy(true);
        skinOf(THREE, s).then((k) => {
          if (my !== turn) { k.map.dispose(); k.normal.dispose(); return; }
          trims.forEach((x) => x.clear()); trims = [];
          C = DRAPE[s.extra === "buckle" ? "leather" : s.kind];
          const old = mesh.material as T.Material; skin?.map.dispose(); skin?.normal.dispose(); skin = k;
          const hexC = new THREE.Color(s.hex), pale = new THREE.Color(0xffffff);
          const mat = new THREE.MeshPhysicalMaterial({ map: k.map, normalMap: k.normal, vertexColors: true, side: THREE.DoubleSide, envMap: env, envMapIntensity: C.env ?? 0.5, roughness: C.rough, metalness: C.metal ?? 0, clearcoat: C.coat ?? 0, clearcoatRoughness: 0.32, sheen: C.sheen ?? 0, sheenRoughness: s.kind === "velvet" ? 0.28 : 0.55, sheenColor: hexC.clone().lerp(pale, s.kind === "velvet" ? 0.3 : 0.5), anisotropy: C.aniso ?? 0, anisotropyRotation: Math.PI / 2 });
          if (k.alpha) {
            mat.transparent = true; mat.alphaTest = s.kind === "lace" ? 0.12 : 0.01;
            // A veil is thicker where it turns away from the eye: its folds draw themselves.
            if (s.kind === "sheer") mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a = 1. - pow(1. - diffuseColor.a, 1. / max(.2, abs(dot(normalize(normal), normalize(vViewPosition)))));\n#include <opaque_fragment>"); };
            mat.customProgramCacheKey = () => s.kind;
          }
          // Pile and nap light up where the cloth turns away: that is what makes velvet look like velvet.
          const glow = s.kind === "velvet" ? 1.25 : s.kind === "cord" || s.kind === "suede" ? 0.4 : s.kind === "knit" || s.kind === "wool" ? 0.22 : 0;
          if (glow) {
            if (s.kind === "velvet") mat.color.setScalar(0.6);
            const top = Math.max(hexC.r, hexC.g, hexC.b, 0.02), lit = hexC.clone().multiplyScalar(Math.min(6, 0.62 / top)).lerp(pale, 0.06);
            mat.onBeforeCompile = (sh) => { sh.uniforms.lit = { value: lit.multiplyScalar(glow) }; sh.fragmentShader = `uniform vec3 lit;\n${sh.fragmentShader.replace("#include <opaque_fragment>", "float edge = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); outgoingLight += lit * vColor.r * (pow(edge, 1.5) * .85 + pow(edge, 5.) * .5);\n#include <opaque_fragment>")}`; };
            mat.customProgramCacheKey = () => "nap";
          }
          if (s.kind === "satin") mat.color.setScalar(0.94);
          mesh.material = mat; old.dispose();
          behind.visible = k.alpha;
          tie(); lay(); for (let i = 0; i < 150; i++) step(i / 60); smooth();
          if (s.kind === "sequin") {
            const light = lumOf(s.hex) > 0.75; mat.color.setScalar(0.62);
            const m = new THREE.MeshPhysicalMaterial({ metalness: light ? 0.35 : 0.72, roughness: light ? 0.2 : 0.27, envMap: env, envMapIntensity: light ? 0.8 : 1.35, side: THREE.DoubleSide, iridescence: light ? 1 : 0, iridescenceIOR: 1.7, iridescenceThicknessRange: [120, 420] });
            const g = new THREE.CircleGeometry(0.05, 16); g.translate(0, -0.038, 0); trims.push(sewn(g, m, 42, 42, 0.17, 0.8, k.data, light ? 1 : 1.3, 0.1));
          } else if (s.kind === "feather") {
            mat.color.setScalar(0.4); const map = plume(), g = new THREE.PlaneGeometry(0.15, 0.46, 2, 6); g.translate(0, -0.2, 0); const q = g.attributes.position!.array as Float32Array; for (let i = 0; i < q.length; i += 3) q[i + 2] = -(q[i]! ** 2) * 4 + (q[i + 1]! + 0.1) ** 2 * 0.35; g.computeVertexNormals();
            trims.push(sewn(g, new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.55, envMap: env, envMapIntensity: 0.35 }), 27, 14, 0.09, 0.7, k.data, 1.25, 0.13));
          } else if (s.kind === "fur") {
            const mo = s.extra === "mohair"; trims.push(furry(k.map, { len: mo ? 0.07 : 0.15, dens: mo ? 1.5 : 1.15, shells: mo ? 10 : 16, until: s.extra === "furleather" ? 0.53 : undefined, root: mo ? 0.7 : 0.3, comb: mo ? 0.15 : 1 }));
            if (s.extra === "furleather") { mat.roughness = 0.42; mat.clearcoat = 0.5; mat.envMapIntensity = 0.7; }
          } else if (s.kind === "knit") trims.push(furry(k.map, { len: 0.016, dens: 3.4, shells: 5, root: 0.94, comb: 0.05 }));
          if (s.extra === "pearls") trims.push(pearls());
          if (s.extra === "buckle") trims.push(buckle());
          renderer.setPixelRatio(Math.min(s.kind === "fur" ? 1.6 : 2, devicePixelRatio || 1)); renderer.setSize(el.clientWidth || 300, el.clientHeight || 300, false);
          trims.forEach((x) => x.frame?.(0, 0));
          gust = reduce ? 0 : 1; setBusy(false);
        }).catch(() => { if (my === turn) setBusy(false); });
      };
      dress.current = put; put(cur.current);
      let acc = 0;
      return {
        point: (x, y, down) => {
          const h = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z, X = x * h * camera.aspect, Y = y * h;
          if (hx < 8) { vx = Math.max(-0.1, Math.min(0.1, X - px)); vy = Math.max(-0.1, Math.min(0.1, Y - py)); }
          hx = px = X; hy = py = Y; touching = down;
        },
        release: () => { touching = false; hx = hy = 9; },
        frame: (dt, t) => {
          if (!skin) return;
          acc = Math.min(acc + dt, 0.05);
          while (acc >= 1 / 60) { step(t); acc -= 1 / 60; }
          smooth(); trims.forEach((x) => x.frame?.(t, dt));
        },
        dispose: () => { turn++; trims.forEach((x) => x.clear()); trims = []; env.dispose(); dress.current = null; },
      };
    }, { fail: () => setWebgl(false) });
  }, []);
  if (!webgl) return null;
  // Black cloth on a dark stage would vanish: it gets a light room.
  const light = lumOf(spec.hex) < 0.22 || spec.kind === "sheer";
  return (
    <div className={cn("relative overflow-hidden rounded-[24px] transition-colors duration-700", light ? "bg-[radial-gradient(75%_95%_at_50%_25%,#EFE8DC,#B9AD9C)]" : "bg-[radial-gradient(70%_90%_at_50%_20%,#332B39,#0C0B0D)]", className)}>
      <div ref={host} role="img" aria-label={label} className="aspect-[5/4] w-full" />
      {busy && <span aria-hidden className={cn("absolute inset-0 grid place-items-center text-2xl", light ? "text-black/40" : "text-[#C6A15B]")}><span className="animate-pulse">♀</span></span>}
      <p className={cn("pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs", light ? "text-black/65" : "text-white/65")}><span className={light ? "text-black" : "text-white"}>{label}</span> · {hint}</p>
    </div>
  );
}

/** With a choice of fabrics (care guide), or folded behind a button (page of a piece). */
export function FabricPicker({ list, names, labels, fold, className }: { list: Fabric[]; names: Record<string, string>; labels: { hint: string; touch: string; close: string }; fold?: boolean; className?: string }) {
  const [f, setF] = useState<Fabric>(list[0]!);
  const [open, setOpen] = useState(!fold);
  return (
    <div className={className}>
      {fold && <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-full border border-hairline px-5 text-sm hover:border-gold"><span>{open ? labels.close : labels.touch}</span><span aria-hidden className="text-gold">{open ? "−" : "≋"}</span></button>}
      {open && <FabricStage spec={CARE_CLOTH[f]} label={names[f] ?? f} hint={labels.hint} className={fold ? "mt-3" : ""} />}
      {open && list.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {list.map((x) => <button key={x} type="button" aria-pressed={f === x} onClick={() => setF(x)} className={cn("min-h-10 rounded-full border px-4 text-sm transition-colors", f === x ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{names[x] ?? x}</button>)}
        </div>
      )}
    </div>
  );
}
