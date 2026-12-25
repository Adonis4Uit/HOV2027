"use client";
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { cn } from "@/lib/cn";
import { fabricOf } from "@/lib/packshot";
import { bodyMap, makeFigure, sourceOf, type Figure, type FitMotion, type FitPose, type Source } from "./engine";
import { CLOTHES, type Garment, type GarmentFinish } from "@/lib/tryon";

export const FINISHES = {
  ivory: { color: "#EDE3D2", rough: 0.55, metal: 0 },
  porcelain: { color: "#FAF7F2", rough: 0.28, metal: 0 },
  sand: { color: "#D2B190", rough: 0.6, metal: 0 },
  bronze: { color: "#9A6A45", rough: 0.55, metal: 0 },
  espresso: { color: "#4A3024", rough: 0.55, metal: 0 },
  noir: { color: "#17151A", rough: 0.42, metal: 0 },
  gold: { color: "#D9B56A", rough: 0.24, metal: 1 },
} as const;
export type MannequinFinish = keyof typeof FINISHES;
export const POSES = ["neutral", "hip", "open", "walk"] as const;
/** Two bodies: the sculpted couture mannequin (smooth, anatomical) and the classic jointed one. */
/** "scan" is a body modelled from a photograph (a GLB file); it stands still, so poses and sleeves are left out. */
export const MANNEQUIN_STYLES = ["couture", "classic", "scan"] as const;
export type MannequinStyle = (typeof MANNEQUIN_STYLES)[number];
export type MannequinPose = (typeof POSES)[number];
export type Gender = "female" | "male";

type Body = { torso: [number, number][]; depth: number; sx: number; sy: number; hipX: number; hipY: number; arm: number; leg: number; legLen: number; headY: number; head: number; bust: boolean; knee: number };
const BODY: Record<Gender, Body> = {
  female: {
    torso: [[0.001, 0.79], [0.085, 0.795], [0.15, 0.85], [0.172, 0.93], [0.162, 1.0], [0.122, 1.09], [0.127, 1.16], [0.148, 1.25], [0.156, 1.31], [0.168, 1.365], [0.152, 1.4], [0.078, 1.428], [0.047, 1.455], [0.044, 1.53]],
    depth: 0.66, sx: 0.176, sy: 1.372, hipX: 0.083, hipY: 0.9, arm: 0.036, leg: 1, legLen: 0.86, headY: 1.635, head: 0.098, bust: true, knee: 0.5,
  },
  male: {
    torso: [[0.001, 0.83], [0.09, 0.835], [0.15, 0.885], [0.166, 0.96], [0.162, 1.04], [0.152, 1.13], [0.166, 1.23], [0.192, 1.33], [0.206, 1.41], [0.214, 1.455], [0.192, 1.495], [0.09, 1.52], [0.058, 1.548], [0.055, 1.625]],
    depth: 0.62, sx: 0.226, sy: 1.462, hipX: 0.09, hipY: 0.945, arm: 0.044, leg: 1.12, legLen: 0.905, headY: 1.735, head: 0.105, bust: false, knee: 0.53,
  },
};
/** Joint angles of each pose (R = the figure's +x arm / leg, L = the other). */
const POSE: Record<MannequinPose, { aR: [number, number, number, number]; aL: [number, number, number, number]; lR: number; lL: number; tilt: number }> = {
  // [abduction, swing (− forward), elbow bend forward, elbow turn inward]
  neutral: { aR: [0.13, 0, -0.14, 0], aL: [0.13, 0, -0.14, 0], lR: 0, lL: 0, tilt: 0 },
  hip: { aR: [0.72, 0.22, -0.3, 1.5], aL: [0.16, 0, -0.18, 0], lR: 0, lL: 0, tilt: 0.035 },
  open: { aR: [0.55, 0, -0.22, 0], aL: [0.55, 0, -0.22, 0], lR: 0, lL: 0, tilt: 0 },
  walk: { aR: [0.14, 0.34, -0.35, 0], aL: [0.14, -0.38, -0.45, 0], lR: -0.3, lL: 0.24, tilt: 0 },
};
const CLOTH: Partial<Record<GarmentFinish, { rough: number; sheen: number; clear: number; metal?: number }>> & { matte: { rough: number; sheen: number; clear: number; metal?: number } } = {
  metal: { rough: 0.22, sheen: 0, clear: 0, metal: 1 },
  pearl: { rough: 0.18, sheen: 0.8, clear: 1 },
  matte: { rough: 0.85, sheen: 0.2, clear: 0 },
  satin: { rough: 0.32, sheen: 0.6, clear: 0.15 },
  velvet: { rough: 0.95, sheen: 1, clear: 0 },
  wool: { rough: 1, sheen: 0.35, clear: 0 },
  leather: { rough: 0.42, sheen: 0, clear: 0.45 },
};

export const FOCUSES = ["full", "head", "top", "waist", "shoes"] as const;
export type MannequinFocus = (typeof FOCUSES)[number];
export type MannequinApi = {
  setPose: (p: MannequinPose) => void;
  /** Fetch the photographed body for a gender (once); false when it cannot be read. */
  loadScan: (g: Gender, url: string) => Promise<boolean>;
  /** How the realistic figure moves: still, breathing, or walking on the spot. */
  setMotion: (m: FitMotion) => void;
  setFinish: (f: MannequinFinish) => void;
  build: (g: Gender, wear: Garment[], sculpt: MannequinStyle) => void;
  zoom: (d: number) => void;
  reset: () => void;
  view: (v: "front" | "side" | "back") => void;
  setAuto: (v: boolean) => void;
  /** A close-up: the whole figure, or the camera brought to the face, the bust, the waist or the shoes. */
  focus: (where: MannequinFocus) => void;
  /** Studio stills of the whole look: the figure from the front, the side and the back, each a PNG with a transparent background. */
  studio: () => Record<"front" | "side" | "back", string>;
  /** The figure as it is now, as a PNG data URL with a transparent background. */
  snapshot: () => string;
};
type Api = MannequinApi;

/**
 * The house mannequin in real 3D (three.js, loaded only here): a couture display figure, female or male,
 * in seven finishes and four poses, that wears the chosen pieces as tailored shells in the fabric
 * sampled from each packshot. Drag sideways to turn it, pinch / wheel / buttons to zoom.
 */
export function Mannequin3D({ gender, finish, pose, wear, sculpt = "couture", scans, photoCloth = true, motion = "idle", className, labels, immersive, onApi }: { photoCloth?: boolean; gender: Gender; finish: MannequinFinish; pose: MannequinPose; wear: Garment[]; sculpt?: MannequinStyle; motion?: FitMotion; /** GLB bodies for the "scan" style. */ scans?: { female?: string; male?: string }; className?: string; immersive?: boolean; onApi?: (api: MannequinApi) => void; labels: { zoomIn: string; zoomOut: string; loading: string; hint: string; reset: string; auto: string; front: string; side: string; back: string } }) {
  const host = useRef<HTMLDivElement>(null);
  const onReady = useRef(onApi);
  onReady.current = onApi;
  const [auto, setAuto] = useState(true);
  const api = useRef<Api | null>(null);
  const latest = useRef({ gender, finish, pose, wear, sculpt });
  latest.current = { gender, finish, pose, wear, sculpt };
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    let cleanup = () => {};
    (async () => {
      let THREE: typeof T;
      let Room: typeof import("three/examples/jsm/environments/RoomEnvironment.js");
      try {
        [THREE, Room] = await Promise.all([import("three"), import("three/examples/jsm/environments/RoomEnvironment.js")]);
      } catch {
        setFailed(true);
        return;
      }
      if (dead) return;
      let renderer: T.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      renderer.domElement.className = "h-full w-full";

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new Room.RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.75;
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
      const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
      key.position.set(-2.2, 4.2, 3.2);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -1.4;
      key.shadow.camera.right = 1.4;
      key.shadow.camera.top = 2.4;
      key.shadow.camera.bottom = -0.4;
      key.shadow.radius = 6;
      key.shadow.bias = -0.0012;
      // Cloth is a thin shell close over the skin: without this the shell shades itself in stripes.
      key.shadow.normalBias = 0.035;
      const rim = new THREE.DirectionalLight(0xd9a0c8, 1.1);
      rim.position.set(2.6, 2.4, -3);
      scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x3a2a30, 0.45));

      const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.ShadowMaterial({ opacity: 0.28 }));
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      const brass = new THREE.MeshPhysicalMaterial({ color: 0xc9a46a, metalness: 1, roughness: 0.28 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.022, 64), brass);
      base.position.y = 0.011;
      base.receiveShadow = true;
      base.castShadow = true;
      scene.add(floor, base);

      const skin = new THREE.MeshPhysicalMaterial({ color: FINISHES.ivory.color, roughness: 0.55, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.6, side: THREE.DoubleSide });
      const figure = new THREE.Group();
      scene.add(figure);
      let joints: { sR: T.Group; sL: T.Group; eR: T.Group; eL: T.Group; lR: T.Group; lL: T.Group } | null = null;
      let target = POSE.neutral;
      let bodyH = 1.75;
      const scans: Partial<Record<Gender, Source | null>> = {};
      const maps: Record<string, ReturnType<typeof bodyMap>> = {};
      let fig: Figure | null = null;
      let fitPose: FitPose = "relaxed";
      let fitMotion: FitMotion = "idle";
      let rigid = false;
      const textures: T.Texture[] = [];

      const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);
      const mesh = (g: T.BufferGeometry, m: T.Material) => {
        const x = new THREE.Mesh(g, m);
        x.castShadow = true;
        x.receiveShadow = true;
        return x;
      };
      const radiusAt = (pts: [number, number][], y: number) => {
        for (let i = 1; i < pts.length; i++) {
          const [r0, y0] = pts[i - 1]!, [r1, y1] = pts[i]!;
          if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0);
        }
        return pts[pts.length - 1]![0];
      };
      /** A shell that follows the torso between two heights, a little away from the body. */
      const shell = (b: Body, y0: number, y1: number, off: number, flare = 0, flareFrom = b.torso[2]![1]) => {
        const pts: [number, number][] = [];
        const n = 40;
        const hip = Math.max(...b.torso.map((p) => p[0]));
        for (let i = 0; i <= n; i++) {
          const y = y0 + ((y1 - y0) * i) / n;
          let r = y < b.torso[3]![1] ? hip : radiusAt(b.torso, y);
          if (y < flareFrom) r += (flare * (flareFrom - y)) / Math.max(0.01, flareFrom - y0);
          pts.push([r + off, y]);
        }
        return lathe(pts, 64);
      };
      const legProfile = (b: Body, off = 0, wide = 0): [number, number][] => {
        const L = b.legLen, k = b.leg;
        const base: [number, number][] = [[0.001, -L], [0.034 * k, -L + 0.012], [0.037 * k, -L + 0.07], [0.052 * k, -L * 0.72], [0.058 * k, -L * 0.6], [0.05 * k, -L * 0.5], [0.056 * k, -L * 0.44], [0.078 * k, -L * 0.2], [0.087 * k, -0.07], [0.08 * k, 0.0], [0.001, 0.03]];
        if (!off && !wide) return base;
        // Trouser leg: never narrower than the thigh allows, opening toward the hem.
        return base.slice(1, -1).map(([r, y]) => [Math.max(r + off, wide ? 0.07 * k + (wide * (-y)) / L : 0), y] as [number, number]).concat([[0.088 * k + off, 0.04]]);
      };

      const clothMat = (g: Garment) => {
        const c = CLOTH[g.finish] ?? CLOTH.matte;
        const m = new THREE.MeshPhysicalMaterial({ color: g.color, roughness: c.rough, metalness: c.metal ?? 0, sheen: c.sheen, sheenRoughness: 0.5, sheenColor: new THREE.Color(g.color).lerp(new THREE.Color(0xffffff), 0.35), clearcoat: c.clear, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
        if (g.packshot && (CLOTHES as readonly string[]).includes(g.category)) {
          void fabricOf(g.packshot, g.category).then((f) => {
            if (dead || !f?.swatch) return;
            const tex = new THREE.CanvasTexture(f.swatch);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
            tex.repeat.set(5, 5);
            tex.anisotropy = 4;
            textures.push(tex);
            m.map = tex;
            m.color.set(0xffffff);
            m.needsUpdate = true;
          });
        }
        return m;
      };

      // —— sculpted bodies: rings of (half width, front depth, back depth) lofted into one smooth skin ——
      type Ring = { y: number; w: number; f: number; b: number; cz?: number };
      type Bump = (x: number, y: number, front: boolean) => number;
      const ringAt = (rings: Ring[], y: number): Ring => {
        if (y <= rings[0]!.y) return rings[0]!;
        for (let i = 1; i < rings.length; i++) {
          const p = rings[i - 1]!, q = rings[i]!;
          if (y <= q.y) {
            // Smooth between key rings (Catmull-Rom on each measure).
            const p0 = rings[i - 2] ?? p, q1 = rings[i + 1] ?? q, t = (y - p.y) / Math.max(1e-6, q.y - p.y);
            const cr = (k: "w" | "f" | "b" | "cz") => {
              const v0 = p0[k] ?? 0, v1 = p[k] ?? 0, v2 = q[k] ?? 0, v3 = q1[k] ?? 0;
              const v = 0.5 * (2 * v1 + (v2 - v0) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t * t + (3 * v1 - v0 - 3 * v2 + v3) * t * t * t);
              return k === "cz" ? v : Math.max(Math.min(v1, v2) * 0.9, v);
            };
            return { y, w: cr("w"), f: cr("f"), b: cr("b"), cz: cr("cz") };
          }
        }
        return rings[rings.length - 1]!;
      };
      const loft = (rings: Ring[], o: { segs?: number; bump?: Bump; capTop?: boolean; capBottom?: boolean } = {}) => {
        const segs = o.segs ?? 56, n = rings.length;
        const pos: number[] = [], uv: number[] = [], idx: number[] = [];
        const y0 = rings[0]!.y, y1 = rings[n - 1]!.y;
        for (const r of rings) {
          for (let j = 0; j < segs; j++) {
            const th = -Math.PI / 2 + (j / segs) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
            const x = r.w * c;
            let z = (r.cz ?? 0) + (sn >= 0 ? r.f : r.b) * sn;
            if (o.bump) z += (sn >= 0 ? 1 : -1) * o.bump(x, r.y, sn >= 0) * Math.abs(sn);
            pos.push(x, r.y, z);
            uv.push(Math.abs((j / segs) * 2 - 1) * 2, ((r.y - y0) / Math.max(1e-6, y1 - y0)) * 2);
          }
        }
        for (let i = 0; i < n - 1; i++)
          for (let j = 0; j < segs; j++) {
            const a0 = i * segs + j, b0 = i * segs + ((j + 1) % segs), c0 = (i + 1) * segs + j, d0 = (i + 1) * segs + ((j + 1) % segs);
            idx.push(a0, b0, c0, b0, d0, c0);
          }
        const cap = (i: number, flip: boolean) => {
          const r = rings[i]!, base = i * segs, centre = pos.length / 3;
          pos.push(0, r.y, r.cz ?? 0);
          uv.push(1, i ? 2 : 0);
          for (let j = 0; j < segs; j++) flip ? idx.push(centre, base + ((j + 1) % segs), base + j) : idx.push(centre, base + j, base + ((j + 1) % segs));
        };
        if (o.capBottom) cap(0, true);
        if (o.capTop) cap(n - 1, false);
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      };
      const dense = (rings: Ring[], y0: number, y1: number, n: number, map?: (r: Ring) => Ring) => Array.from({ length: n + 1 }, (_, i) => {
        const r = ringAt(rings, y0 + ((y1 - y0) * i) / n);
        return map ? map(r) : r;
      });
      const gauss = (v: number, c: number, s: number) => Math.exp(-((v - c) * (v - c)) / (2 * s * s));
      const SCULPT: Record<Gender, { torso: Ring[]; head: Ring[]; sx: number; sy: number; hipX: number; hipY: number; legLen: number; k: number; bust: number; seat: number; waist: number }> = {
        female: {
          torso: [{ y: 0.775, w: 0.05, f: 0.05, b: 0.06 }, { y: 0.82, w: 0.15, f: 0.085, b: 0.1, cz: -0.004 }, { y: 0.9, w: 0.178, f: 0.094, b: 0.116, cz: -0.006 }, { y: 0.98, w: 0.164, f: 0.09, b: 0.1, cz: -0.002 }, { y: 1.08, w: 0.124, f: 0.08, b: 0.076, cz: 0.004 }, { y: 1.16, w: 0.134, f: 0.088, b: 0.084, cz: 0.006 }, { y: 1.25, w: 0.149, f: 0.098, b: 0.094, cz: 0.008 }, { y: 1.31, w: 0.158, f: 0.098, b: 0.1, cz: 0.006 }, { y: 1.365, w: 0.166, f: 0.084, b: 0.096, cz: 0 }, { y: 1.402, w: 0.166, f: 0.07, b: 0.086, cz: -0.004 }, { y: 1.432, w: 0.1, f: 0.055, b: 0.066, cz: -0.006 }, { y: 1.46, w: 0.05, f: 0.047, b: 0.052, cz: -0.004 }, { y: 1.535, w: 0.043, f: 0.045, b: 0.047, cz: 0.002 }],
          head: [{ y: 1.505, w: 0.03, f: 0.03, b: 0.03, cz: 0.002 }, { y: 1.525, w: 0.047, f: 0.056, b: 0.05, cz: 0.006 }, { y: 1.556, w: 0.056, f: 0.072, b: 0.054, cz: 0.012 }, { y: 1.61, w: 0.07, f: 0.086, b: 0.076, cz: 0.012 }, { y: 1.67, w: 0.075, f: 0.087, b: 0.09, cz: 0.01 }, { y: 1.722, w: 0.068, f: 0.076, b: 0.084, cz: 0.008 }, { y: 1.757, w: 0.045, f: 0.05, b: 0.058, cz: 0.006 }, { y: 1.772, w: 0.012, f: 0.014, b: 0.016, cz: 0.006 }],
          sx: 0.152, sy: 1.36, hipX: 0.082, hipY: 0.9, legLen: 0.86, k: 1, bust: 0.042, seat: 0.02, waist: 1.08,
        },
        male: {
          torso: [{ y: 0.815, w: 0.05, f: 0.055, b: 0.065 }, { y: 0.86, w: 0.162, f: 0.092, b: 0.102 }, { y: 0.95, w: 0.182, f: 0.1, b: 0.114, cz: -0.004 }, { y: 1.04, w: 0.166, f: 0.1, b: 0.1 }, { y: 1.14, w: 0.152, f: 0.1, b: 0.092, cz: 0.004 }, { y: 1.25, w: 0.168, f: 0.108, b: 0.1, cz: 0.006 }, { y: 1.36, w: 0.196, f: 0.116, b: 0.108, cz: 0.006 }, { y: 1.43, w: 0.21, f: 0.098, b: 0.106, cz: 0 }, { y: 1.476, w: 0.212, f: 0.08, b: 0.096, cz: -0.004 }, { y: 1.51, w: 0.12, f: 0.062, b: 0.076, cz: -0.006 }, { y: 1.54, w: 0.06, f: 0.055, b: 0.06, cz: -0.004 }, { y: 1.625, w: 0.053, f: 0.053, b: 0.056, cz: 0.002 }],
          head: [{ y: 1.592, w: 0.036, f: 0.036, b: 0.036, cz: 0.002 }, { y: 1.614, w: 0.057, f: 0.064, b: 0.058, cz: 0.006 }, { y: 1.648, w: 0.062, f: 0.078, b: 0.058, cz: 0.012 }, { y: 1.705, w: 0.075, f: 0.09, b: 0.08, cz: 0.012 }, { y: 1.77, w: 0.079, f: 0.09, b: 0.094, cz: 0.01 }, { y: 1.825, w: 0.07, f: 0.078, b: 0.086, cz: 0.008 }, { y: 1.86, w: 0.046, f: 0.052, b: 0.06, cz: 0.006 }, { y: 1.876, w: 0.012, f: 0.014, b: 0.016, cz: 0.006 }],
          sx: 0.196, sy: 1.436, hipX: 0.084, hipY: 0.945, legLen: 0.905, k: 1.16, bust: 0.012, seat: 0.014, waist: 1.14,
        },
      };

      const build = (gender: Gender, wear: Garment[], sculpt: MannequinStyle) => {
        // Throw the old figure away.
        if (fig) {
          figure.remove(fig.group);
          fig.dispose();
          fig = null;
        }
        figure.traverse((o) => {
          const me = o as T.Mesh;
          if (me.isMesh) {
            me.geometry.dispose();
            if (me.material !== skin && me.material !== brass) (me.material as T.Material).dispose();
          }
        });
        figure.clear();
        figure.position.y = 0;
        textures.splice(0).forEach((t) => t.dispose());
        if (sculpt === "scan") {
          // The realistic mannequin: the body is read once, then clothes are cut on its own measures.
          const src = scans[gender] ?? null, key = gender + (src ? ":scan" : ":sculpted");
          const bm = (maps[key] ??= bodyMap(gender, src));
          skin.clearcoat = 0.4;
          skin.clearcoatRoughness = 0.38;
          joints = null;
          rigid = false;
          figure.rotation.z = 0;
          fig = makeFigure(THREE, bm.map, bm.normals, skin, wear, textures, { photoCloth });
          fig.setPose(fitPose);
          fig.setMotion(fitMotion);
          figure.add(fig.group);
          bodyH = fig.height;
          frame();
          return;
        }
        const couture = sculpt !== "classic";
        const scan = undefined as T.Object3D | undefined;
        rigid = false;
        const b = BODY[gender];
        const C = SCULPT[gender];
        skin.clearcoat = couture ? 0.45 : 0.12;
        skin.clearcoatRoughness = couture ? 0.35 : 0.6;
        const feet: T.Group[] = [];
        let sR: T.Group, sL: T.Group, eR: T.Group, eL: T.Group, lR: T.Group, lL: T.Group;
        // Measures both bodies share, so pieces and accessories sit right on either.
        let neckY = 0, outer = 0;
        let headTop: number, headW: number, headR: number, armR: number, legLen: number, hipY: number, kLeg: number, crotch: number, waist: number, top: number, bustTop: number, hipWide: number;
        let sleeves: (m: T.Material, off: number, long: boolean) => void;
        let shellGeo: (y0: number, y1: number, off: number, flare?: number, extra?: number) => T.BufferGeometry;
        let legShell: (off: number, wide: number) => T.BufferGeometry;
        const bodyBump: Bump = (x, y, front) =>
          front
            ? C.bust * gauss(y, gender === "female" ? 1.278 : 1.37, 0.048) * (gauss(x, 0.07, 0.043) + gauss(x, -0.07, 0.043)) +
              0.004 * gauss(y, C.sy + 0.012, 0.01) * (gauss(x, 0.07, 0.05) + gauss(x, -0.07, 0.05)) -
              0.003 * gauss(x, 0, 0.012) * gauss(y, C.waist + 0.02, 0.09)
            : -0.004 * gauss(x, 0, 0.014) * gauss(y, C.waist + 0.12, 0.16) + C.seat * gauss(y, C.hipY, 0.07) * (gauss(x, 0.075, 0.06) + gauss(x, -0.075, 0.06));
        const limb = (pts: [number, number, number, number][], off = 0, cz: number[] = []) => pts.map(([y, w, f, bk], i) => ({ y, w: w + off, f: f + off, b: bk + off, cz: cz[i] ?? 0 }));
        // A foot (or the shoe over it): long at the toe, short at the heel, rising to the ankle.
        const last = (k: number, off: number, toe = 0, high = 0): Ring[] =>
          dense(
            [
              { y: -0.03 - off * 0.5, w: 0.03 * k + off * 0.6, f: 0.118 * k + toe + off * 0.6, b: 0.04 * k + off * 0.6, cz: 0 },
              { y: -0.02, w: 0.039 * k + off, f: 0.135 * k + toe + off, b: 0.05 * k + off, cz: 0 },
              { y: -0.004, w: 0.04 * k + off, f: 0.132 * k + toe + off, b: 0.052 * k + off, cz: 0 },
              { y: 0.012, w: 0.036 * k + off, f: 0.1 * k + toe * 0.6 + off, b: 0.05 * k + off, cz: 0 },
              { y: 0.03, w: 0.032 * k + off, f: 0.055 * k + off, b: 0.046 * k + off, cz: 0 },
              { y: 0.05 + high, w: 0.03 * k + off, f: 0.034 * k + off, b: 0.04 * k + off, cz: 0 },
            ],
            -0.03 - off * 0.5,
            0.05 + high,
            18,
          );
        const cLeg = (off = 0, wide = 0): Ring[] => {
          const L = C.legLen, k = Math.min(C.k, 1.1);
          const base: [number, number, number, number][] = [[-L, 0.03 * k, 0.03 * k, 0.03 * k], [-L * 0.93, 0.029 * k, 0.03 * k, 0.033 * k], [-L * 0.8, 0.037 * k, 0.036 * k, 0.042 * k], [-L * 0.64, 0.052 * k, 0.045 * k, 0.062 * k], [-L * 0.53, 0.05 * k, 0.054 * k, 0.05 * k], [-L * 0.46, 0.055 * k, 0.057 * k, 0.052 * k], [-L * 0.28, 0.073 * k, 0.076 * k, 0.07 * k], [-L * 0.1, 0.086 * k, 0.086 * k, 0.088 * k], [0, 0.088 * k, 0.088 * k, 0.094 * k], [0.035, 0.06 * k, 0.06 * k, 0.066 * k]];
          const r = dense(limb(base, 0, [0, 0, -0.002, -0.006, 0.004, 0.003, 0.002, 0, 0, 0]), -L, 0.035, 44);
          if (!off && !wide) return r;
          return r.filter((q) => q.y > -L + 0.03).map((q) => {
            const open = wide ? 0.07 * k + (wide * -q.y) / L : 0;
            return { ...q, w: Math.max(q.w + off, open), f: Math.max(q.f + off, open), b: Math.max(q.b + off, open) };
          });
        };

        if (couture) {
          // —— the sculpted mannequin ——
          bodyH = C.head[C.head.length - 1]!.y + 0.03;
          figure.add(mesh(loft(dense(C.torso, C.torso[0]!.y, C.torso[C.torso.length - 1]!.y, 90), { bump: bodyBump, capBottom: true, capTop: true, segs: 72 }), skin));
          const hb = C.head[0]!.y, hh = C.head[C.head.length - 1]!.y - hb;
          const face: Bump = (x, y, front) => {
            if (!front) return 0;
            const v = (y - hb) / hh; // 0 at the jaw, 1 at the crown
            const nose = 0.016 * gauss(x, 0, 0.011) * gauss(v, 0.4, 0.075) + 0.006 * gauss(x, 0, 0.016) * gauss(v, 0.52, 0.06);
            const brow = 0.005 * gauss(v, 0.6, 0.03) * (gauss(x, 0.03, 0.02) + gauss(x, -0.03, 0.02));
            const eyes = -0.007 * gauss(v, 0.525, 0.028) * (gauss(x, 0.03, 0.014) + gauss(x, -0.03, 0.014));
            const lips = 0.0045 * gauss(x, 0, 0.018) * gauss(v, 0.26, 0.02);
            const chin = 0.006 * gauss(x, 0, 0.022) * gauss(v, 0.13, 0.045);
            const cheek = 0.003 * gauss(v, 0.4, 0.07) * (gauss(x, 0.042, 0.02) + gauss(x, -0.042, 0.02));
            return nose + brow + eyes + lips + chin + cheek;
          };
          figure.add(mesh(loft(dense(C.head, hb, hb + hh, 72), { capBottom: true, capTop: true, segs: 96, bump: face }), skin));
          const k = C.k;
          const upper = (off = 0) => dense(limb([[-0.31, 0.034 * k, 0.036 * k, 0.036 * k], [-0.2, 0.039 * k, 0.041 * k, 0.041 * k], [-0.08, 0.044 * k, 0.046 * k, 0.046 * k], [0, 0.046 * k, 0.048 * k, 0.048 * k], [0.022, 0.041 * k, 0.043 * k, 0.043 * k], [0.04, 0.027 * k, 0.029 * k, 0.029 * k], [0.05, 0.007 * k, 0.008 * k, 0.008 * k]], off), -0.31, 0.05, 30);
          const fore = (off = 0) => dense(limb([[-0.265, 0.023 * k, 0.026 * k, 0.026 * k], [-0.16, 0.031 * k, 0.034 * k, 0.034 * k], [-0.06, 0.036 * k, 0.038 * k, 0.038 * k], [0, 0.034 * k, 0.036 * k, 0.036 * k], [0.02, 0.026 * k, 0.028 * k, 0.028 * k]], off), -0.265, 0.02, 22);
          const hand = () => dense(limb([[-0.445, 0.006, 0.012, 0.01], [-0.42, 0.011 * k, 0.026 * k, 0.022 * k], [-0.36, 0.014 * k, 0.034 * k, 0.028 * k], [-0.3, 0.015 * k, 0.03 * k, 0.027 * k], [-0.262, 0.021 * k, 0.025 * k, 0.025 * k]], 0), -0.445, -0.262, 20);
          const arm = (s: 1 | -1) => {
            const sh = new THREE.Group();
            sh.position.set(s * C.sx, C.sy, -0.004);
            sh.add(mesh(loft(upper(), { capTop: true, segs: 28 }), skin));
            const el = new THREE.Group();
            el.position.y = -0.3;
            // The elbow: a form of the same girth, so the arm reads as one piece in every pose.
            el.add(mesh(new THREE.SphereGeometry(0.0345 * k, 20, 14), skin));
            el.add(mesh(loft(fore(), { capTop: true, segs: 28 }), skin), mesh(loft(hand(), { capBottom: true, segs: 24 }), skin));
            sh.add(el);
            figure.add(sh);
            return [sh, el] as const;
          };
          const leg = (s: 1 | -1) => {
            const g = new THREE.Group();
            g.position.set(s * C.hipX, C.hipY, -0.004);
            g.add(mesh(loft(cLeg(), { capTop: true, segs: 36 }), skin));
            const fg = new THREE.Group();
            fg.position.set(0, -C.legLen + 0.012, 0);
            fg.add(mesh(loft(last(k, 0), { capBottom: true, capTop: true, segs: 32 }), skin));
            g.add(fg);
            figure.add(g);
            feet.push(fg);
            return g;
          };
          [sR, eR] = arm(1);
          [sL, eL] = arm(-1);
          lR = leg(1);
          lL = leg(-1);
          headTop = C.head[C.head.length - 1]!.y;
          headW = 0.072 * (gender === "male" ? 1.05 : 1);
          headR = 0.094 * (gender === "male" ? 1.06 : 1);
          armR = 0.036 * k;
          legLen = C.legLen;
          hipY = C.hipY;
          kLeg = k;
          crotch = C.torso[0]!.y;
          waist = C.waist;
          top = C.torso[C.torso.length - 4]!.y;
          neckY = C.torso[C.torso.length - 2]!.y;
          bustTop = gender === "female" ? 1.33 : top - 0.04;
          hipWide = C.torso[2]!.y;
          // Sleeves follow the sculpted arm.
          sleeves = (m: T.Material, off: number, long: boolean) => {
            for (const [sh, el] of [[sR, eR], [sL, eL]] as const) {
              const o = off + 0.004;
              // Above the shoulder point the sleeve closes over it, rather than standing up like a box.
              sh.add(mesh(loft(upper(o).map((q) => (q.y > 0 ? { ...q, w: q.w - o * Math.min(1, q.y / 0.04) * 0.8, f: q.f - o * Math.min(1, q.y / 0.04) * 0.8, b: q.b - o * Math.min(1, q.y / 0.04) * 0.8 } : q)), { capTop: true, segs: 28 }), m));
              if (long) el.add(mesh(loft(fore(off + 0.003).filter((q) => q.y > -0.23), { capTop: true, segs: 28 }), m));
            }
          };
          shellGeo = (y0: number, y1: number, off: number, flare = 0, extra = 0) => {
            const hip = ringAt(C.torso, hipWide);
            return loft(
              dense(C.torso, Math.max(y0, C.torso[0]!.y), y1, 60, (r) => r).map((r, i, arr) => {
                // Below the hips the cloth hangs from them and opens toward the hem.
                const yy = y0 + ((y1 - y0) * i) / (arr.length - 1);
                const q = yy < hipWide ? { ...hip, y: yy } : { ...r, y: yy };
                const fl = yy < hipWide ? (flare * (hipWide - yy)) / Math.max(0.01, hipWide - y0) : 0;
                return { y: yy, w: q.w + off + fl, f: q.f + off + fl * 0.8 + extra, b: q.b + off + fl * 0.9 + extra * 0.6, cz: q.cz };
              }),
              { bump: (x, y, front) => bodyBump(x, y, front) * (front ? 0.92 : 1), segs: 72 },
            );
          };
          legShell = (off: number, wide: number) => loft(cLeg(off, wide), { segs: 36 });
        } else {
          // —— the classic jointed mannequin ——
          bodyH = b.headY + b.head * 1.3;
          const torso = mesh(lathe(b.torso, 64), skin);
          torso.scale.z = b.depth;
          figure.add(torso);
          if (b.bust) {
            for (const s of [-1, 1]) {
              const m = mesh(new THREE.SphereGeometry(0.066, 32, 24), skin);
              m.scale.set(1, 0.92, 0.72);
              m.position.set(s * 0.066, 1.262, 0.048);
              figure.add(m);
            }
          }
          const head = mesh(new THREE.SphereGeometry(b.head, 48, 32), skin);
          head.scale.set(0.82, 1.18, 0.95);
          head.position.set(0, b.headY, 0.012);
          figure.add(head);
          const cap = mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.006, 32), brass);
          cap.position.y = b.torso[b.torso.length - 1]![1] - 0.07;
          figure.add(cap);
          const arm = (s: 1 | -1) => {
            const sh = new THREE.Group();
            sh.position.set(s * b.sx, b.sy, 0);
            sh.add(mesh(new THREE.SphereGeometry(b.arm * 1.32, 24, 16), skin));
            const upper = mesh(new THREE.CapsuleGeometry(b.arm, 0.23, 8, 20), skin);
            upper.position.y = -0.155;
            sh.add(upper);
            const el = new THREE.Group();
            el.position.y = -0.3;
            el.add(mesh(new THREE.SphereGeometry(b.arm * 1.02, 20, 14), skin));
            const fore = mesh(new THREE.CapsuleGeometry(b.arm * 0.84, 0.2, 8, 20), skin);
            fore.position.y = -0.135;
            const hand = mesh(new THREE.SphereGeometry(1, 20, 14), skin);
            hand.scale.set(b.arm * 0.72, b.arm * 1.7, b.arm * 0.46);
            hand.position.y = -0.315;
            el.add(fore, hand);
            sh.add(el);
            figure.add(sh);
            return [sh, el] as const;
          };
          const leg = (s: 1 | -1) => {
            const g = new THREE.Group();
            g.position.set(s * b.hipX, b.hipY, 0);
            g.add(mesh(lathe(legProfile(b), 32), skin));
            const fg = new THREE.Group();
            fg.position.set(0, -b.legLen + 0.006, 0.05);
            const foot = mesh(new THREE.SphereGeometry(1, 24, 16), skin);
            foot.scale.set(0.042 * b.leg, 0.028, 0.105 * b.leg);
            fg.add(foot);
            g.add(fg);
            figure.add(g);
            feet.push(fg);
            return g;
          };
          [sR, eR] = arm(1);
          [sL, eL] = arm(-1);
          lR = leg(1);
          lL = leg(-1);
          headTop = b.headY + b.head * 1.18;
          headW = b.head * 0.8;
          headR = b.head;
          armR = b.arm;
          legLen = b.legLen;
          hipY = b.hipY;
          kLeg = b.leg;
          crotch = b.torso[0]![1];
          waist = b.bust ? 1.09 : 1.13;
          top = b.torso[10]![1];
          bustTop = b.bust ? 1.325 : top - 0.04;
          hipWide = b.torso[3]![1];
          sleeves = (m: T.Material, off: number, long: boolean) => {
            for (const [sh, el] of [[sR, eR], [sL, eL]] as const) {
              const cap = mesh(new THREE.SphereGeometry(b.arm * 1.32 + off * 1.3, 24, 16), m);
              const up = mesh(new THREE.CapsuleGeometry(b.arm + off, 0.24, 8, 20), m);
              up.position.y = -0.155;
              sh.add(cap, up);
              if (long) {
                const fo = mesh(new THREE.CapsuleGeometry(b.arm * 0.84 + off, 0.17, 8, 20), m);
                fo.position.y = -0.12;
                el.add(fo, mesh(new THREE.SphereGeometry(b.arm * 1.02 + off, 20, 14), m));
              }
            }
          };
          shellGeo = (y0: number, y1: number, off: number, flare = 0, extra = 0) => {
            const g = shell(b, y0, y1, off, flare, hipWide);
            g.scale(1, 1, b.depth + 0.03 + extra * 2.2);
            return g;
          };
          legShell = (off: number, wide: number) => lathe(legProfile(b, off, wide), 32);
        }
        joints = { sR, sL, eR, eL, lR, lL };
        if (scan) {
          // The sculpted body gives the measures; the photographed one takes its place on the stand.
          figure.traverse((o) => {
            const me = o as T.Mesh;
            if (me.isMesh && me.material === skin) me.visible = false;
          });
          const body = scan.clone(true);
          const box = new THREE.Box3().setFromObject(body);
          const size = box.getSize(new THREE.Vector3());
          const k = bodyH / Math.max(0.01, size.y);
          body.scale.setScalar(k);
          body.position.set(-(box.min.x + size.x / 2) * k, -box.min.y * k, -(box.min.z + size.z / 2) * k);
          body.traverse((o) => {
            const me = o as T.Mesh;
            if (me.isMesh) {
              me.material = skin;
              me.castShadow = true;
              me.receiveShadow = true;
            }
          });
          figure.add(body);
        }

        // —— what it wears ——
        const second = (g: Garment, fallback: string) => new THREE.MeshPhysicalMaterial({ color: g.color2 || fallback, roughness: 0.5, metalness: 0 });
        const accessory = (g: Garment, m: T.Material) => {
          const k = kLeg;
          if (g.category === "hat") {
            const hat = new THREE.Group();
            if (g.shape === "beret") {
              const d = mesh(new THREE.SphereGeometry(1, 40, 24), m);
              d.scale.set(0.125, 0.042, 0.135);
              d.position.set(0.02, 0.012, -0.01);
              const stem = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 8), m);
              stem.position.set(0.02, 0.058, -0.01);
              hat.add(d, stem);
              hat.position.set(0, headTop - 0.03, 0);
              hat.rotation.z = -0.28;
            } else {
              const wide = g.shape !== "fedora";
              const R = headR * 0.9;
              const pts: [number, number][] = wide
                ? [[0.235, -0.004], [0.24, 0], [0.235, 0.005], [R + 0.012, 0.014], [R + 0.004, 0.024], [R, 0.092], [R * 0.82, 0.108], [0.001, 0.112]]
                : [[0.15, -0.002], [0.156, 0.004], [0.15, 0.008], [R + 0.01, 0.012], [R + 0.004, 0.022], [R * 0.98, 0.1], [R * 0.84, 0.116], [R * 0.5, 0.104], [0.001, 0.1]];
              const body = mesh(lathe(pts, 64), m);
              body.scale.set(0.92, 1, 1.08);
              const band = mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.007, 0.022, 48, 1, true), second(g, "#141113"));
              band.scale.set(0.92, 1, 1.08);
              band.position.y = 0.036;
              hat.add(body, band);
              hat.position.set(0, headTop - 0.072, 0.006);
              hat.rotation.set(wide ? -0.1 : -0.06, 0, wide ? 0.08 : 0.04);
            }
            figure.add(hat);
          } else if (g.category === "shoes") {
            const heels = g.shape === "heels";
            if (heels) figure.position.y = 0.052;
            feet.forEach((fg, i) => {
              if (heels) fg.rotation.x = 0.4;
              if (couture) {
                // The shoe is the foot's own last, a little larger: it always fits.
                const pump = heels ? loft(last(k, 0.004, 0.012).filter((q) => q.y < 0.014), { capBottom: true, segs: 32 }) : loft(last(k, 0.007, 0.006, g.shape === "boots" ? 0.03 : 0.004), { capBottom: true, segs: 32 });
                fg.add(mesh(pump, m));
                if (heels) {
                  const heel = mesh(new THREE.CylinderGeometry(0.011, 0.005, 0.085, 12), m);
                  heel.position.set(0, -0.066, -0.03);
                  heel.rotation.x = -0.4;
                  fg.add(heel);
                } else {
                  const sole = mesh(loft(last(k, 0.011, 0.006).filter((q) => q.y < -0.016), { capBottom: true, capTop: true, segs: 32 }), second(g, "#1c1410"));
                  sole.position.y = -0.006;
                  const heel = mesh(new THREE.CylinderGeometry(0.042 * k, 0.042 * k, 0.016, 24), second(g, "#1c1410"));
                  heel.scale.z = 1.1;
                  heel.position.set(0, -0.042, -0.012 * k);
                  fg.add(sole, heel);
                  if (g.shape === "boots") (i === 0 ? lR : lL).add(mesh(loft(cLeg(0.008).filter((q) => q.y < -legLen * 0.6), { segs: 32 }), m));
                }
                return;
              }
              const sh = mesh(new THREE.SphereGeometry(1, 28, 18), m);
              sh.scale.set(0.047 * k, heels ? 0.032 : 0.042, (heels ? 0.118 : 0.126) * k);
              sh.position.set(0, heels ? -0.002 : 0.008, 0.004);
              fg.add(sh);
              if (heels) {
                const heel = mesh(new THREE.CylinderGeometry(0.009, 0.005, 0.1, 12), m);
                heel.position.set(0, -0.052, -0.082);
                heel.rotation.x = -0.42;
                fg.add(heel);
              } else {
                const sole = mesh(new THREE.SphereGeometry(1, 28, 12), second(g, "#1c1410"));
                sole.scale.set(0.05 * k, 0.01, 0.13 * k);
                sole.position.set(0, -0.022, 0.004);
                const collar = mesh(new THREE.CylinderGeometry(0.04 * k, 0.045 * k, 0.05, 24), m);
                collar.position.set(0, 0.04, -0.05);
                fg.add(sole, collar);
                if (g.shape === "boots") (i === 0 ? lR : lL).add(mesh(lathe(legProfile(b, 0.008).filter(([, y]) => y < -legLen * 0.6 && y > -legLen + 0.03), 28), m));
              }
            });
          } else if (g.category === "jewelry") {
            if (g.shape === "earrings") {
              for (const s of [-1, 1]) {
                const stud = mesh(new THREE.SphereGeometry(0.006, 12, 10), m);
                stud.position.set(s * headW, headTop - 0.15, 0.012);
                const drop = mesh(new THREE.SphereGeometry(1, 16, 12), second(g, "#6E1F2B"));
                (drop.material as T.MeshPhysicalMaterial).roughness = 0.12;
                (drop.material as T.MeshPhysicalMaterial).clearcoat = 1;
                drop.scale.set(0.008, 0.014, 0.008);
                drop.position.set(s * headW, headTop - 0.175, 0.012);
                figure.add(stud, drop);
              }
            } else if (g.shape === "bracelet") {
              const br = mesh(new THREE.TorusGeometry(armR * 0.98, 0.0055, 10, 40), m);
              br.rotation.x = Math.PI / 2;
              br.position.y = -0.235;
              eR.add(br);
            } else {
              // A chain or a strand lying round the neck and down onto the chest.
              const pearls = g.shape === "pearls";
              const clothes = wear.filter((x) => (CLOTHES as readonly string[]).includes(x.category) && x.category !== "trousers" && x.category !== "skirt").length;
              const y0 = top + 0.03, drop = pearls ? 0.085 : 0.15, zb = -0.066;
              const lie = ringAt(C.torso, y0 - drop);
              // It lies on whatever is outermost on the chest: the skin, or the cloth over it.
              const zf = couture ? lie.f + (lie.cz ?? 0) + bodyBump(0, y0 - drop, true) + outer + 0.007 : (gender === "female" ? 0.118 : 0.122) + clothes * 0.012;
              const pt = (a: number) => {
                const f = (1 + Math.cos(a)) / 2; // 1 at the front, 0 at the nape
                return new THREE.Vector3(Math.sin(a) * (0.062 + 0.045 * f * (1 - f) * 4 * 0.6), y0 - drop * f * f, zb + (zf - zb) * f);
              };
              if (pearls) {
                for (let i = 0; i < 44; i++) {
                  const p = mesh(new THREE.SphereGeometry(0.0068, 14, 10), m);
                  p.position.copy(pt((i / 44) * Math.PI * 2));
                  figure.add(p);
                }
              } else {
                const curve = new THREE.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => pt((i / 28) * Math.PI * 2)), true);
                figure.add(mesh(new THREE.TubeGeometry(curve, 120, 0.0026, 8, true), m));
                const med = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 32), m);
                med.rotation.x = Math.PI / 2 - 0.25;
                med.position.copy(pt(0)).add(new THREE.Vector3(0, -0.02, 0.004));
                figure.add(med);
              }
            }
          }
        };
        const order = { trousers: 0, skirt: 1, dress: 2, top: 3, jacket: 4, coat: 5, shoes: 6, jewelry: 7, hat: 8 } as const;
        let layer = 0;
        [...wear].sort((a, c) => order[a.category] - order[c.category]).forEach((g) => {
          const m = clothMat(g);
          if (g.category === "hat" || g.category === "shoes" || g.category === "jewelry") return accessory(g, m);
          const off = 0.008 + layer * 0.007;
          layer++;
          const add = (geo: T.BufferGeometry) => figure.add(mesh(geo, m));
          // On the classic body the bust is two forms: the cloth covers them.
          if (!couture && b.bust && g.category !== "trousers" && g.category !== "skirt") {
            for (const s of [-1, 1]) {
              const c = mesh(new THREE.SphereGeometry(0.066 + off + 0.006, 32, 24), m);
              c.scale.set(1, 0.92, 0.72);
              c.position.set(s * 0.066, 1.262, 0.048);
              figure.add(c);
            }
          }
          if (g.category === "trousers") {
            add(shellGeo(crotch + 0.012, waist + 0.02, off));
            for (const lg of [lR, lL]) lg.add(mesh(legShell(off + 0.004, 0.045), m));
          } else if (g.category === "skirt") {
            add(shellGeo(hipY - legLen * 0.54, waist + 0.02, off, 0.05));
          } else if (g.category === "dress") {
            add(shellGeo(hipY - legLen * 0.72, bustTop, off, 0.075));
            outer = Math.max(outer, off);
            for (const s of [-1, 1]) {
              const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.07, bustTop - 0.01, 0.1), new THREE.Vector3(s * 0.082, top + 0.014, 0.02), new THREE.Vector3(s * 0.075, bustTop + 0.01, -0.092)]);
              figure.add(mesh(new THREE.TubeGeometry(curve, 20, 0.0055, 8), m));
            }
          } else {
            const isCoat = g.category === "coat";
            const hem = isCoat ? hipY - legLen * 0.55 : g.category === "jacket" ? crotch + 0.03 : crotch + 0.09;
            const o = off + (isCoat ? 0.014 : g.category === "jacket" ? 0.009 : 0);
            // The sculpted body is closed up to the base of the neck; the classic one stops at the shoulder line.
            add(shellGeo(hem, couture ? neckY - 0.003 : top - 0.006, o, isCoat ? 0.03 : 0.006, isCoat ? 0.012 : g.category === "jacket" ? 0.006 : 0));
            outer = Math.max(outer, o + (isCoat ? 0.012 : g.category === "jacket" ? 0.006 : 0));
            if (!scan) sleeves(m, o * 0.8, g.category !== "top");
            if (g.category !== "top") {
              // A soft collar, so the neckline reads as a jacket.
              const collar = mesh(new THREE.TorusGeometry(0.078, 0.016, 12, 40), m);
              collar.rotation.x = Math.PI / 2 - 0.35;
              collar.scale.set(1.05, 0.85, 1);
              collar.position.set(0, couture ? neckY + 0.004 : top + 0.016, -0.006);
              if (couture) collar.scale.set(0.9, 0.78, 1);
              figure.add(collar);
            }
          }
        });
        frame();
      };

      // —— camera: orbit (turn + tilt), zoom, pan, presets ——
      let yaw = -0.45, vyaw = 0, pitch = 0.07, zoomK = 1, panX = 0, panY = 0, dist = 5.4, lastTouch = performance.now() - 5000;
      let goal: { yaw: number; pitch: number } | null = null;
      const clampPan = () => {
        const k = Math.max(0, 1 - zoomK);
        panY = Math.min(bodyH * 0.55 * (k + 0.15), Math.max(-bodyH * 0.6 * (k + 0.15), panY));
        panX = Math.min(0.5 * k + 0.05, Math.max(-0.5 * k - 0.05, panX));
      };
      const frame = () => {
        const w = el.clientWidth || 1, h = el.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const fit = (bodyH + 0.3) / (2 * Math.tan((camera.fov * Math.PI) / 360));
        const wide = 1.2 / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
        dist = Math.max(fit, wide) * zoomK;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(frame);
      ro.observe(el);
      const zoom = (d: number) => {
        zoomK = Math.min(1.3, Math.max(0.22, zoomK + d));
        clampPan();
        frame();
        lastTouch = performance.now();
      };
      const reset = () => {
        goal = { yaw: Math.round(yaw / (Math.PI * 2)) * Math.PI * 2 - 0.35, pitch: 0.07 };
        zoomK = 1;
        panX = panY = 0;
        frame();
        lastTouch = performance.now();
      };
      const pointers = new Map<number, { x: number; y: number; pan: boolean }>();
      let pinch = 0, mid = 0;
      const down = (e: PointerEvent) => {
        if ((e.target as Element).closest("button")) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.pointerType === "mouse" && (e.button !== 0 || e.shiftKey) });
        goal = null;
        lastTouch = performance.now();
        if (e.pointerType === "mouse") el.setPointerCapture(e.pointerId);
        if (pointers.size === 2) {
          const [a, c] = [...pointers.values()];
          pinch = Math.hypot(a!.x - c!.x, a!.y - c!.y);
          mid = (a!.y + c!.y) / 2;
        }
      };
      const move = (e: PointerEvent) => {
        const p = pointers.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX;
        p.y = e.clientY;
        lastTouch = performance.now();
        const unit = (dist * 2 * Math.tan((camera.fov * Math.PI) / 360)) / (el.clientHeight || 1); // metres per pixel
        if (pointers.size === 2) {
          const [a, c] = [...pointers.values()];
          const d = Math.hypot(a!.x - c!.x, a!.y - c!.y), m = (a!.y + c!.y) / 2;
          if (pinch > 0) zoom((pinch - d) * 0.0035);
          panY += (m - mid) * unit;
          clampPan();
          pinch = d;
          mid = m;
          return;
        }
        if (p.pan) {
          panX -= dx * unit;
          panY += dy * unit;
          clampPan();
          return;
        }
        yaw += dx * 0.011;
        vyaw = dx * 0.0016;
        // With a mouse (or in full screen) the camera also tilts; on a phone a vertical swipe scrolls the page.
        if (e.pointerType === "mouse" || el.dataset.immersive === "1") pitch = Math.min(1.25, Math.max(-0.35, pitch + dy * 0.006));
      };
      const up = (e: PointerEvent) => {
        pointers.delete(e.pointerId);
        pinch = 0;
      };
      const wheel = (e: WheelEvent) => {
        e.preventDefault();
        zoom(Math.sign(e.deltaY) * Math.min(0.12, Math.abs(e.deltaY) * 0.0011));
      };
      const keys = (e: KeyboardEvent) => {
        const k = e.key;
        if (k === "ArrowLeft") yaw -= 0.2;
        else if (k === "ArrowRight") yaw += 0.2;
        else if (k === "ArrowUp") pitch = Math.min(1.25, pitch + 0.08);
        else if (k === "ArrowDown") pitch = Math.max(-0.35, pitch - 0.08);
        else if (k === "+" || k === "=") zoom(-0.1);
        else if (k === "-") zoom(0.1);
        else if (k === "0" || k === "Home") reset();
        else return;
        e.preventDefault();
        lastTouch = performance.now();
      };
      const noMenu = (e: Event) => e.preventDefault();
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("wheel", wheel, { passive: false });
      el.addEventListener("dblclick", reset);
      el.addEventListener("keydown", keys);
      el.addEventListener("contextmenu", noMenu);

      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let raf = 0, visible = true, t0 = performance.now(), auto = true;
      const lerp = (a: number, c: number, k: number) => a + (c - a) * k;
      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - t0) / 1000);
        t0 = now;
        if (goal) {
          yaw += (goal.yaw - yaw) * Math.min(1, dt * 7);
          pitch += (goal.pitch - pitch) * Math.min(1, dt * 7);
          if (Math.abs(goal.yaw - yaw) < 0.003) goal = null;
        } else if (pointers.size === 0) {
          yaw += vyaw;
          vyaw *= 0.94;
          if (auto && !reduce && now - lastTouch > 3500) yaw += dt * 0.22;
        }
        figure.rotation.y = yaw;
        base.rotation.y = yaw;
        if (joints) {
          const k = Math.min(1, dt * 6);
          const j = joints, p = target;
          j.sR.rotation.z = lerp(j.sR.rotation.z, p.aR[0], k);
          j.sR.rotation.x = lerp(j.sR.rotation.x, p.aR[1], k);
          j.eR.rotation.x = lerp(j.eR.rotation.x, p.aR[2], k);
          j.eR.rotation.z = lerp(j.eR.rotation.z, -p.aR[3], k);
          j.sL.rotation.z = lerp(j.sL.rotation.z, -p.aL[0], k);
          j.sL.rotation.x = lerp(j.sL.rotation.x, p.aL[1], k);
          j.eL.rotation.x = lerp(j.eL.rotation.x, p.aL[2], k);
          j.eL.rotation.z = lerp(j.eL.rotation.z, p.aL[3], k);
          j.lR.rotation.x = lerp(j.lR.rotation.x, p.lR, k);
          j.lL.rotation.x = lerp(j.lL.rotation.x, p.lL, k);
          figure.rotation.z = lerp(figure.rotation.z, p.tilt, k);
        }
        fig?.update(dt, now);
        const look = bodyH * 0.52 + panY;
        camera.position.set(panX, look + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
        camera.lookAt(panX, look, 0);
        renderer.render(scene, camera);
        raf = visible ? requestAnimationFrame(tick) : 0;
      };
      const io = new IntersectionObserver(([e]) => {
        visible = !!e?.isIntersecting;
        if (visible && !raf) {
          t0 = performance.now();
          raf = requestAnimationFrame(tick);
        }
      });
      io.observe(el);

      let wanted = POSE.neutral;
      api.current = {
        build: (g, wear, sculpt) => {
          build(g, wear, sculpt);
          target = rigid ? POSE.neutral : wanted;
        },
        zoom,
        reset,
        view: (v) => {
          const turns = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2;
          goal = { yaw: turns + (v === "front" ? 0 : v === "side" ? -Math.PI / 2 : Math.PI), pitch: 0.05 };
          lastTouch = performance.now();
        },
        setAuto: (v) => {
          auto = v;
        },
        focus: (where) => {
          const f = ({ full: [1, 0], head: [0.3, 0.4], top: [0.42, 0.2], waist: [0.42, -0.02], shoes: [0.26, -0.47] } as const)[where] ?? [1, 0];
          zoomK = f[0];
          panX = 0;
          panY = bodyH * f[1];
          clampPan();
          frame();
          lastTouch = performance.now();
        },
        studio: () => {
          // The whole figure, square on, from three sides; then the stage goes back to where the visitor left it.
          const keep = { zoomK, panX, panY, yaw: figure.rotation.y, pr: renderer.getPixelRatio() };
          zoomK = 1; panX = 0; panY = 0;
          // Sharper than the screen, so the photo can be looked at closely.
          renderer.setPixelRatio(Math.min(3, Math.max(2, keep.pr * 1.5)));
          frame();
          const look = bodyH * 0.52, p = 0.04;
          camera.position.set(0, look + Math.sin(p) * dist, Math.cos(p) * dist);
          camera.lookAt(0, look, 0);
          const out = { front: "", side: "", back: "" };
          for (const [k, a] of [["front", 0], ["side", -Math.PI / 2], ["back", Math.PI]] as const) {
            figure.rotation.y = a;
            base.rotation.y = a;
            renderer.render(scene, camera);
            out[k] = renderer.domElement.toDataURL("image/png");
          }
          zoomK = keep.zoomK; panX = keep.panX; panY = keep.panY;
          renderer.setPixelRatio(keep.pr);
          figure.rotation.y = keep.yaw;
          base.rotation.y = keep.yaw;
          frame();
          return out;
        },
        snapshot: () => {
          renderer.render(scene, camera);
          return renderer.domElement.toDataURL("image/png");
        },
        setPose: (p) => {
          wanted = POSE[p] ?? POSE.neutral;
          target = rigid ? POSE.neutral : wanted;
          fitPose = p === "hip" ? "contra" : p === "open" ? "open" : p === "walk" ? "walk" : "relaxed";
          fig?.setPose(fitPose);
        },
        setMotion: (m) => {
          fitMotion = m;
          fig?.setMotion(m);
        },
        loadScan: async (g, url) => {
          if (scans[g] !== undefined) return !!scans[g];
          try {
            const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
            const gltf = await new GLTFLoader().loadAsync(url);
            if (dead) return false;
            scans[g] = sourceOf(THREE, gltf.scene);
            return true;
          } catch {
            scans[g] = null; // the sculpted stand-in takes its place
            return false;
          }
        },
        setFinish: (f) => {
          const x = FINISHES[f] ?? FINISHES.ivory;
          skin.color.set(x.color);
          skin.roughness = x.rough;
          skin.metalness = x.metal;
        },
      };
      (el as HTMLDivElement & { __mq?: Api }).__mq = api.current;
      onReady.current?.(api.current);
      const l = latest.current;
      api.current.setFinish(l.finish);
      api.current.setPose(l.pose);
      build(l.gender, l.wear, l.sculpt);
      raf = requestAnimationFrame(tick);
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        el.removeEventListener("wheel", wheel);
        el.removeEventListener("dblclick", reset);
        el.removeEventListener("keydown", keys);
        el.removeEventListener("contextmenu", noMenu);
        scene.traverse((o) => {
          const me = o as T.Mesh;
          if (me.isMesh) {
            me.geometry.dispose();
            (Array.isArray(me.material) ? me.material : [me.material]).forEach((m) => m.dispose());
          }
        });
        textures.forEach((t) => t.dispose());
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
        api.current = null;
      };
    })();
    return () => {
      dead = true;
      cleanup();
    };
  }, []);

  const wearKey = wear.map((g) => `${g.slug}:${g.color}:${g.color2 ?? ""}:${g.finish}:${g.category}:${g.shape ?? ""}:${g.packshot ?? ""}:${g.pattern ?? ""}:${g.cut ? JSON.stringify(g.cut) : ""}`).join("|");
  const scanUrl = sculpt === "scan" ? scans?.[gender] : undefined;
  useEffect(() => {
    const a = api.current;
    if (!a) return;
    if (!scanUrl) {
      a.build(gender, latest.current.wear, sculpt);
      return;
    }
    // The photographed body is fetched once; if it cannot be read, the sculpted stand-in is dressed instead.
    let live = true;
    setBusy(true);
    void a.loadScan(gender, scanUrl).then(() => {
      if (!live || api.current !== a) return;
      // Reading the body takes a moment on a phone: let the "loading" line paint first.
      setTimeout(() => {
        if (!live || api.current !== a) return;
        try { a.build(gender, latest.current.wear, "scan"); } catch { a.build(gender, latest.current.wear, "couture"); }
        setBusy(false);
      }, 30);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gender, wearKey, sculpt, scanUrl, ready]);
  useEffect(() => {
    api.current?.setFinish(finish);
  }, [finish, ready]);
  useEffect(() => {
    api.current?.setPose(pose);
  }, [pose, ready]);
  useEffect(() => {
    api.current?.setMotion(motion);
  }, [motion, ready]);

  return (
    <div className={cn("select-none", className)}>
      <div ref={host} tabIndex={0} data-immersive={immersive ? "1" : "0"} aria-label="3D" className={cn("absolute inset-0 cursor-grab outline-none active:cursor-grabbing", immersive ? "touch-none" : "touch-pan-y")} />
      {(!ready || busy) && !failed && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] tracking-[0.24em] uppercase opacity-60">{labels.loading}</p>}
      {failed && <p className="absolute inset-0 flex items-center justify-center p-8 text-center text-sm opacity-70">3D · WebGL</p>}
      {ready && (
        <>
          <div className="absolute right-3 bottom-3 flex flex-col gap-2 text-[#EDE6DA]">
            {([["+", labels.zoomIn, () => api.current?.zoom(-0.16)], ["−", labels.zoomOut, () => api.current?.zoom(0.16)], ["⟲", labels.reset, () => api.current?.reset()]] as const).map(([g, l, fn]) => (
              <button key={g} type="button" onClick={fn} aria-label={l} title={l} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/45 text-lg backdrop-blur transition-colors hover:border-[#C9A46A]">{g}</button>
            ))}
            <button type="button" onClick={() => { const v = !auto; setAuto(v); api.current?.setAuto(v); }} aria-pressed={auto} aria-label={labels.auto} title={labels.auto} className={cn("flex h-10 w-10 items-center justify-center rounded-full border bg-black/45 text-sm backdrop-blur transition-colors", auto ? "border-[#C9A46A] text-[#FFE2A8]" : "border-white/20")}>↻</button>
          </div>
          <div className="absolute bottom-3 left-3 flex gap-1.5 text-[#EDE6DA]">
            {(["front", "side", "back"] as const).map((v) => (
              <button key={v} type="button" onClick={() => api.current?.view(v)} className="rounded-full border border-white/20 bg-black/45 px-3 py-2 text-[11px] tracking-[0.09em] uppercase backdrop-blur transition-colors hover:border-[#C9A46A]">{labels[v]}</button>
            ))}
          </div>
          <p className="pointer-events-none absolute inset-x-6 top-16 animate-[hov-hint_7s_ease_forwards] text-center text-[11px] leading-relaxed tracking-[0.11em] text-[#EDE6DA] uppercase">{labels.hint}</p>
        </>
      )}
    </div>
  );
}
