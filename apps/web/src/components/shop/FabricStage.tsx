"use client";
// 3D idea 22 (approved 22/12): fabrics that move. A piece of cloth hangs from a gold rail and answers the finger the way that
// fabric does: silk runs away, denim resists, beads fall heavy. A small cloth simulation, with the weave painted in code.
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { CLOTH, type Fabric } from "@/lib/fabrics";
import { mountStage, studioLight } from "@/lib/stage3d";
import { cn } from "@/lib/cn";

/** Colour, relief and (for lace) holes of a fabric. */
function weave(THREE: typeof T, f: Fabric, colour?: string) {
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = 256; return c; };
  const a = mk(), b = mk(), x = a.getContext("2d")!, y = b.getContext("2d")!;
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.fillStyle = colour ?? CLOTH[f].colour; x.fillRect(0, 0, 256, 256);
  y.fillStyle = "#808080"; y.fillRect(0, 0, 256, 256);
  const both = (fn: (c: CanvasRenderingContext2D, light: string, dark: string) => void) => { fn(x, "rgba(255,255,255,.16)", "rgba(0,0,0,.2)"); fn(y, "#c8c8c8", "#383838"); };
  let holes: HTMLCanvasElement | null = null;
  if (f === "linen" || f === "cotton") both((c, l, d) => { const st = f === "linen" ? 8 : 4; for (let i = 0; i < 256; i += st) for (let j = 0; j < 256; j += st) { c.fillStyle = ((i + j) / st) % 2 ? l : d; c.globalAlpha = f === "linen" ? 0.35 + r() * 0.6 : 0.5; c.fillRect(i, j, st - 1, st - 1); } });
  else if (f === "wool" || f === "denim") both((c, l, d) => { const st = f === "wool" ? 16 : 8; for (let i = -256; i < 512; i += st) { c.lineWidth = st / 3; c.globalAlpha = 0.8; c.strokeStyle = l; c.beginPath(); c.moveTo(i, 256); c.lineTo(i + 256, 0); c.stroke(); c.strokeStyle = d; c.beginPath(); c.moveTo(i + st / 2, 256); c.lineTo(i + st / 2 + 256, 0); c.stroke(); } if (f === "wool") for (let k = 0; k < 900; k++) { c.globalAlpha = 0.35; c.fillStyle = r() > 0.5 ? l : d; c.fillRect(r() * 256, r() * 256, 5, 1); } });
  else if (f === "cashmere" || f === "fur" || f === "velvet") both((c, l, d) => { const len = f === "fur" ? 26 : f === "cashmere" ? 9 : 3; for (let k = 0; k < (f === "fur" ? 2600 : 4200); k++) { const px = r() * 256, py = r() * 256, q = 1.5 + (r() - 0.5) * (f === "fur" ? 0.9 : 1.6); c.globalAlpha = f === "velvet" ? 0.25 : 0.42; c.strokeStyle = r() > 0.5 ? l : d; c.lineWidth = f === "fur" ? 1.3 : 1; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(q) * len, py + Math.sin(q) * len); c.stroke(); } });
  else if (f === "leather") both((c, l, d) => { for (let k = 0; k < 900; k++) { const px = r() * 256, py = r() * 256, q = 3 + r() * 6; c.globalAlpha = 0.5; c.strokeStyle = d; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= 6; i++) { const an = (i / 6) * 6.283; c.lineTo(px + Math.cos(an) * q * (0.8 + r() * 0.4), py + Math.sin(an) * q * (0.8 + r() * 0.4)); } c.stroke(); c.fillStyle = l; c.globalAlpha = 0.12; c.fill(); } });
  else if (f === "beads") both((c, l, d) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const px = i * 16 + 8 + (j % 2) * 8, py = j * 16 + 8; const g = c.createRadialGradient(px - 2, py - 3, 0, px, py, 7); g.addColorStop(0, "#fff"); g.addColorStop(0.35, c === x ? ["#C9A46A", "#8E6BD8", "#E7C9D6"][(i + j) % 3]! : "#c0c0c0"); g.addColorStop(1, c === x ? "#1A1428" : "#202020"); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(px, py, 6.6, 0, 7); c.fill(); } void l; void d; });
  else if (f === "lace") {
    holes = mk(); const h = holes.getContext("2d")!;
    h.fillStyle = "#000"; h.fillRect(0, 0, 256, 256); h.strokeStyle = "#fff"; h.lineWidth = 1.6; h.globalAlpha = 0.85;
    for (let i = -256; i < 512; i += 13) { h.beginPath(); h.moveTo(i, 0); h.lineTo(i + 256, 256); h.moveTo(i + 256, 0); h.lineTo(i, 256); h.stroke(); }
    h.globalAlpha = 1; h.fillStyle = "#fff";
    const flower = (cx: number, cy: number, R: number) => { for (let k = 0; k < 6; k++) { const q = (k / 6) * 6.283; h.beginPath(); h.ellipse(cx + Math.cos(q) * R * 0.6, cy + Math.sin(q) * R * 0.6, R * 0.48, R * 0.27, q, 0, 7); h.fill(); } h.beginPath(); h.arc(cx, cy, R * 0.24, 0, 7); h.fill(); };
    for (const [cx, cy] of [[64, 64], [192, 192], [0, 192], [256, 192], [192, 0], [192, 256]] as const) flower(cx, cy, 34);
    for (const [cx, cy] of [[128, 128], [0, 0], [256, 256], [0, 256], [256, 0]] as const) flower(cx, cy, 18);
  } else both((c, l) => { for (let i = 0; i < 256; i += 2) { c.globalAlpha = 0.12 + r() * 0.14; c.fillStyle = l; c.fillRect(0, i, 256, 1); } });
  const tex = (c: HTMLCanvasElement, colour: boolean) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(f === "lace" ? 3 : f === "fur" ? 3 : 6, f === "lace" ? 2.4 : f === "fur" ? 2.4 : 4.8); t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(a, true), bump: tex(b, false), alpha: holes ? tex(holes, false) : null };
}

const NX = 34, NY = 27, WIDE = 2.5, TALL = 2;

/** `look`: the colour of this very fabric and, for prints and brocades, its photo; `clear` = how much light a veil lets through. */
export type ClothLook = { colour?: string; photo?: string; clear?: number };
export function FabricStage({ fabric, label, hint, className, look }: { fabric: Fabric; label: string; hint: string; className?: string; look?: ClothLook }) {
  const lk = useRef(look);
  const host = useRef<HTMLDivElement>(null);
  const cur = useRef(fabric);
  const dress = useRef<((f: Fabric) => void) | null>(null);
  const [webgl, setWebgl] = useState(true);
  useEffect(() => { cur.current = fabric; lk.current = look; dress.current?.(fabric); }, [fabric, look]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      camera.position.set(0, 0, 5.1);
      const env = studioLight(THREE, renderer);
      const key = new THREE.DirectionalLight(0xfff3df, 2.3); key.position.set(-2.4, 2.5, 3.5);
      const side = new THREE.DirectionalLight(0xbfd0ff, 0.9); side.position.set(3, 0.5, 2);
      scene.add(key, side, new THREE.AmbientLight(0xffffff, 0.45));
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, WIDE + 0.5, 20), new THREE.MeshStandardMaterial({ color: 0xc9a46a, metalness: 1, roughness: 0.22, envMap: env }));
      rail.rotation.z = Math.PI / 2; rail.position.y = TALL / 2 + 0.05; scene.add(rail);
      const geo = new THREE.PlaneGeometry(WIDE, TALL, NX - 1, NY - 1);
      const mat = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.55 });
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
      const N = NX * NY, dx = WIDE / (NX - 1), dy = TALL / (NY - 1);
      const pos = geo.attributes.position!.array as Float32Array;
      const P = new Float32Array(N * 3), O = new Float32Array(N * 3), pin = new Float32Array(NX * 3);
      const lay = () => {
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const k = (j * NX + i) * 3, u = i / (NX - 1);
          // Hung a little closer than it is wide, so it falls in folds.
          P[k] = O[k] = (u - 0.5) * WIDE * 0.86; P[k + 1] = O[k + 1] = TALL / 2 - j * dy; P[k + 2] = O[k + 2] = Math.sin(u * Math.PI * 7) * 0.09;
          if (j === 0) { pin[i * 3] = P[k]!; pin[i * 3 + 1] = P[k + 1]!; pin[i * 3 + 2] = P[k + 2]!; }
        }
      };
      lay();
      const links: [number, number, number, number][] = []; // a, b, length, strength (bend links depend on the fabric)
      let C = CLOTH[cur.current];
      const at = (i: number, j: number) => (j * NX + i) * 3;
      const tie = () => {
        links.length = 0;
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          if (i < NX - 1) links.push([at(i, j), at(i + 1, j), dx, 1]);
          if (j < NY - 1) links.push([at(i, j), at(i, j + 1), dy, 1]);
          if (i < NX - 1 && j < NY - 1) links.push([at(i, j), at(i + 1, j + 1), Math.hypot(dx, dy), 0.25 + C.stiff * 0.5]);
          if (C.stiff > 0.08 && i < NX - 2 && j % 2 === 0) links.push([at(i, j), at(i + 2, j), dx * 2, C.stiff * 0.6]);
          if (C.stiff > 0.08 && j < NY - 2 && i % 2 === 0) links.push([at(i, j), at(i, j + 2), dy * 2, C.stiff * 0.6]);
        }
      };
      const put = (f: Fabric) => {
        C = CLOTH[f]; tie();
        const w = weave(THREE, f, lk.current?.colour);
        mat.map?.dispose(); mat.bumpMap?.dispose(); mat.alphaMap?.dispose();
        mat.map = w.map; mat.bumpMap = w.bump; mat.bumpScale = f === "silk" || f === "synthetic" ? 0.2 : f === "fur" ? 5 : 2.4;
        mat.alphaMap = w.alpha; mat.alphaTest = w.alpha ? 0.35 : 0;
        mat.roughness = C.rough; mat.metalness = C.metal ?? 0; mat.sheen = C.sheen; mat.sheenRoughness = f === "velvet" ? 0.3 : 0.5;
        mat.sheenColor.set(lk.current?.colour ?? C.colour).lerp(new THREE.Color(0xffffff), 0.45);
        const clear = lk.current?.clear; mat.transparent = !!clear; mat.opacity = clear ?? 1; mat.depthWrite = !clear;
        const photo = lk.current?.photo;
        if (photo) new THREE.TextureLoader().setCrossOrigin("anonymous").load(photo, (tx) => {
          if (lk.current?.photo !== photo) return void tx.dispose();
          tx.wrapS = tx.wrapT = THREE.MirroredRepeatWrapping; tx.repeat.set(2, 1.2); tx.colorSpace = THREE.SRGBColorSpace;
          mat.map?.dispose(); mat.map = tx; mat.needsUpdate = true;
        });
        mat.needsUpdate = true;
        gust = reduce ? 0 : 1;
      };
      let gust = 0, hx = 9, hy = 9, vx = 0, vy = 0, px = 0, py = 0, touching = false;
      dress.current = put; put(cur.current);
      const step = (t: number) => {
        const h = 1 / 60, g = -3.4 * h * h * (0.75 + C.heavy * 0.3), damp = 0.985 - (1 - C.air) * 0.012 - C.stiff * 0.01;
        const breeze = reduce ? 0 : 1;
        for (let k = NX * 3; k < N * 3; k += 3) {
          const x = P[k]!, y = P[k + 1]!, z = P[k + 2]!;
          const wind = (breeze * (0.10 + 0.16 * Math.sin(t * 0.9 + x * 1.3)) + gust * 1.6 * Math.sin(x * 2 + t * 5)) * C.air / (0.5 + C.heavy);
          let fz = wind * h * h * 3, fx = 0, fy = g;
          const d = Math.hypot(x - hx, y - hy);
          if (d < 0.55) { const q = (1 - d / 0.55) ** 2 / (0.6 + C.heavy * 0.5); fx += vx * q * 0.5; fy += vy * q * 0.5; fz += (touching ? -0.010 : -0.004) * q; }
          const nx = x + (x - O[k]!) * damp + fx, ny = y + (y - O[k + 1]!) * damp + fy, nz = z + (z - O[k + 2]!) * damp + fz;
          O[k] = x; O[k + 1] = y; O[k + 2] = z; P[k] = nx; P[k + 1] = ny; P[k + 2] = Math.max(-0.9, Math.min(0.9, nz));
        }
        for (let it = 0; it < 5; it++) {
          for (const [a, b, len, s] of links) {
            const ex = P[b]! - P[a]!, ey = P[b + 1]! - P[a + 1]!, ez = P[b + 2]! - P[a + 2]!;
            const l = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6, c = ((l - len) / l) * 0.5 * s;
            P[a]! += ex * c; P[a + 1]! += ey * c; P[a + 2]! += ez * c; P[b]! -= ex * c; P[b + 1]! -= ey * c; P[b + 2]! -= ez * c;
          }
          P.set(pin, 0);
        }
        vx *= 0.8; vy *= 0.8; gust *= 0.985;
      };
      for (let i = 0; i < 90; i++) step(i / 60);
      let acc = 0;
      return {
        point: (x, y, down) => {
          const h = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
          const X = x * h * camera.aspect, Y = y * h;
          if (hx < 8) { vx = Math.max(-0.12, Math.min(0.12, X - px)); vy = Math.max(-0.12, Math.min(0.12, Y - py)); }
          hx = px = X; hy = py = Y; touching = down;
        },
        release: () => { touching = false; hx = hy = 9; },
        frame: (dt, t) => {
          acc = Math.min(acc + dt, 0.05);
          while (acc >= 1 / 60) { step(t); acc -= 1 / 60; }
          pos.set(P); geo.attributes.position!.needsUpdate = true; geo.computeVertexNormals();
        },
        dispose: () => { env.dispose(); dress.current = null; },
      };
    }, { fail: () => setWebgl(false) });
  }, []);
  if (!webgl) return null;
  return (
    <div className={cn("relative overflow-hidden rounded-[24px] bg-[radial-gradient(70%_90%_at_50%_20%,#2A2430,#0C0B0D)]", className)}>
      <div ref={host} role="img" aria-label={label} className="aspect-[5/4] w-full" />
      <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-white/65"><span className="text-white">{label}</span> · {hint}</p>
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
      {open && <FabricStage fabric={f} label={names[f] ?? f} hint={labels.hint} className={fold ? "mt-3" : ""} />}
      {open && list.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {list.map((x) => <button key={x} type="button" aria-pressed={f === x} onClick={() => setF(x)} className={cn("min-h-10 rounded-full border px-4 text-sm transition-colors", f === x ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{names[x] ?? x}</button>)}
        </div>
      )}
    </div>
  );
}
