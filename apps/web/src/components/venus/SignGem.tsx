"use client";
// 3D idea 17 (approved 22/12): the stone of every Venus sign, cut in real facets and set in its metal, that throws light when it
// turns. The other eleven are one tap away; the link leads to the pieces of the shop for that Venus.
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { GEMS, type Gem, type GemCut } from "@/lib/gems";
import { mountStage, studioLight } from "@/lib/stage3d";
import { cutStone, fitDistance } from "@/lib/stage3d-kit";
import { cn } from "@/lib/cn";

/** The outline of a cut: distance from the centre at an angle (1 = the widest). */
const OUT: Record<Exclude<GemCut, "cabochon" | "pearl">, { n: number; f: (a: number) => [number, number] }> = {
  round: { n: 16, f: (a) => [Math.cos(a), Math.sin(a)] },
  oval: { n: 16, f: (a) => [Math.cos(a) * 0.8, Math.sin(a) * 1.05] },
  cushion: { n: 16, f: (a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 / Math.pow(c ** 4 + s ** 4, 0.25); return [c * k * 0.88, s * k * 0.88]; } },
  step: { n: 8, f: (a) => { const i = Math.round((a / (Math.PI * 2)) * 8) % 8; const p: [number, number][] = [[0.76, 0.36], [0.76, 0.78], [0.5, 1.04], [-0.5, 1.04], [-0.76, 0.78], [-0.76, -0.78], [-0.5, -1.04], [0.5, -1.04]]; return i === 0 ? [0.76, -0.78] : p[i]!; } },
  marquise: { n: 16, f: (a) => { const s = Math.sin(a), c = Math.cos(a); return [c * 0.62 * Math.pow(Math.abs(c), 0.35), s * 1.25]; } },
  hexagon: { n: 12, f: (a) => { const k = Math.cos(Math.PI / 6) / Math.cos(((a + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6); return [Math.cos(a) * k * 1.02, Math.sin(a) * k * 1.02]; } },
  pear: { n: 18, f: (a) => { const s = Math.sin(a), c = Math.cos(a); const w = s > 0 ? Math.pow(1 - s, 0.42) * 1.0 + 0.0 : Math.sqrt(Math.max(0, 1 - s * s)); return [Math.sign(c) * Math.min(0.82, w * 0.82), s > 0 ? s * 1.25 : s * 0.85]; } },
  trillion: { n: 18, f: (a) => { const k = 0.86 + 0.2 * Math.cos(3 * (a - Math.PI / 2)); return [Math.cos(a) * k, Math.sin(a) * k]; } },
};

/** Facets: table, crown (two rings turned by half a step) and pavilion down to the point. Every face is flat. */
function facets(THREE: typeof T, cut: keyof typeof OUT): T.BufferGeometry {
  const { n, f } = OUT[cut];
  const step = cut === "step";
  const ring = (k: number, z: number, half: number) => Array.from({ length: n }, (_, i) => { const a = ((i + half) / n) * Math.PI * 2; const [x, y] = step ? f((i / n) * Math.PI * 2) : f(a); return new THREE.Vector3(x * k, y * k, z); });
  const h = step ? 0 : 0.5;
  const table = ring(0.56, 0.34, 0), mid = ring(0.8, 0.22, h), gird = ring(1, 0, 0), low = ring(0.99, -0.05, 0), pav = ring(step ? 0.62 : 0.52, step ? -0.42 : -0.42, h), tip = step ? ring(0.2, -0.72, 0) : null, end = new THREE.Vector3(0, 0, step ? -0.74 : -0.82);
  const v: number[] = [];
  const tri = (a: T.Vector3, b: T.Vector3, c: T.Vector3) => v.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const top = new THREE.Vector3(0, 0, 0.34);
  const band = (a: T.Vector3[], b: T.Vector3[], shifted: boolean) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (shifted) { tri(a[i]!, b[i]!, a[j]!); tri(a[j]!, b[i]!, b[j]!); } else { tri(a[i]!, b[i]!, b[j]!); tri(a[i]!, b[j]!, a[j]!); } } };
  for (let i = 0; i < n; i++) tri(top, table[i]!, table[(i + 1) % n]!);
  band(table, mid, !step);
  // From a ring turned by half a step back to a straight one.
  const back = (a: T.Vector3[], b: T.Vector3[]) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (step) { tri(a[i]!, b[i]!, b[j]!); tri(a[i]!, b[j]!, a[j]!); } else { tri(a[i]!, b[i]!, b[j]!); tri(a[i]!, b[j]!, a[j]!); } } };
  back(mid, gird); band(gird, low, false); band(low, pav, !step);
  if (tip) { back(pav, tip); for (let i = 0; i < n; i++) tri(tip[i]!, end, tip[(i + 1) % n]!); } else for (let i = 0; i < n; i++) tri(pav[i]!, end, pav[(i + 1) % n]!);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

/** The skin of the stones that are not transparent, painted in code. */
function skin(THREE: typeof T, g: Gem): T.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const x = c.getContext("2d")!;
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.fillStyle = g.colour; x.fillRect(0, 0, 512, 512);
  if (g.look === "agate") {
    const tones = ["#EFD3AE", g.colour, "#B4693A", "#F7E8D2", g.deep, "#D08B52"];
    for (let i = 26; i > 0; i--) { x.beginPath(); for (let a = 0; a <= 72; a++) { const q = (a / 72) * Math.PI * 2, R = i * 15 + Math.sin(q * 3 + i * 0.12) * 14 + Math.sin(q * 5 + 1) * 8; x.lineTo(290 + Math.cos(q) * R * 1.2, 240 + Math.sin(q) * R); } x.fillStyle = tones[i % tones.length]!; x.fill(); }
  } else if (g.look === "opal") {
    x.filter = "blur(7px)";
    for (let i = 0; i < 150; i++) { x.globalAlpha = 0.5; x.fillStyle = `hsl(${[165, 190, 210, 330, 20, 90, 280][Math.floor(r() * 7)]! + r() * 18},85%,${66 + r() * 16}%)`; x.beginPath(); x.ellipse(r() * 512, r() * 512, 8 + r() * 26, 5 + r() * 14, r() * 3, 0, 7); x.fill(); }
  } else if (g.look === "turquoise") {
    x.filter = "blur(10px)"; for (let i = 0; i < 40; i++) { x.globalAlpha = 0.25; x.fillStyle = r() > 0.5 ? "#6FD6CE" : g.deep; x.beginPath(); x.arc(r() * 512, r() * 512, 20 + r() * 50, 0, 7); x.fill(); }
    x.filter = "none"; x.globalAlpha = 0.75; x.strokeStyle = "#4A3421";
    for (let i = 0; i < 16; i++) { let a = r() * 512, b = r() * 512, q = r() * 6; x.lineWidth = 0.8 + r() * 2.4; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 16; k++) { q += (r() - 0.5) * 1.3; a += Math.cos(q) * 16; b += Math.sin(q) * 16; x.lineTo(a, b); } x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function setStone(THREE: typeof T, g: Gem, env: T.Texture): T.Group {
  const out = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: g.metal, metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1.1 });
  if (g.cut === "pearl" || g.cut === "cabochon") {
    const pearl = g.cut === "pearl";
    const geo = new THREE.SphereGeometry(pearl ? 0.86 : 1, 72, 48);
    if (!pearl) geo.scale(0.84, 1.04, 0.52);
    const mat = new THREE.MeshPhysicalMaterial({ color: pearl ? g.colour : 0xffffff, map: pearl ? null : skin(THREE, g), roughness: pearl ? 0.26 : 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: pearl ? 0.75 : 0.6, iridescence: pearl || g.look === "opal" ? 1 : 0, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 480], sheen: pearl ? 1 : 0, sheenColor: new THREE.Color("#F3C9D2") });
    out.add(new THREE.Mesh(geo, mat));
    const base = new THREE.TorusGeometry(1, 0.055, 16, 90); base.scale(pearl ? 0.62 : 0.86, pearl ? 0.62 : 1.06, 1);
    const ring = new THREE.Mesh(base, metal); ring.position.z = pearl ? -0.62 : -0.05; out.add(ring);
  } else {
    const geo = facets(THREE, g.cut);
    const mat = cutStone(THREE, g.colour, g.deep); mat.side = THREE.DoubleSide; out.add(new THREE.Mesh(geo, mat));
    // The setting: a band that follows the outline, a second one below, and claws bent over the edge.
    const { f } = OUT[g.cut], line = (k: number, z: number) => new THREE.CatmullRomCurve3(Array.from({ length: 96 }, (_, i) => { const [x, y] = f((i / 96) * Math.PI * 2); return new THREE.Vector3(x * k, y * k, z); }).filter((p, i, l) => i === 0 || p.distanceTo(l[i - 1]!) > 0.012), true, "catmullrom", 0.1);
    out.add(new THREE.Mesh(new THREE.TubeGeometry(line(1.035, -0.03), 220, 0.034, 12, true), metal), new THREE.Mesh(new THREE.TubeGeometry(line(0.72, -0.42), 200, 0.024, 10, true), metal));
    const claws = g.cut === "trillion" ? 3 : g.cut === "step" ? 4 : 6;
    for (let i = 0; i < claws; i++) { const [x, y] = f(((i + (claws === 3 ? 0.25 : 0.5)) / claws) * Math.PI * 2 + (claws === 3 ? 0 : 0)), P = (k: number, z: number) => new THREE.Vector3(x * k, y * k, z); out.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([P(0.7, -0.44), P(1, -0.2), P(1.07, 0), P(1.01, 0.12), P(0.89, 0.19)]), 26, 0.036, 10), metal)); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 12), metal); tip.position.copy(P(0.88, 0.2)); out.add(tip); }
  }
  return out;
}

type Labels = { kicker: string; title: string; lead: string; hint: string; shop: string; page: string; others: string; also: string };

export function SignGem({ sign, stones, signs, signsIn, labels: t, shop, className }: { sign: Sign; stones: Record<string, string>; signs: Record<string, string>; signsIn: Record<string, string>; labels: Labels; shop: boolean; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const swap = useRef<((s: Sign) => void) | null>(null);
  const [sel, setSel] = useState<Sign>(sign);
  const cur = useRef(sel);
  cur.current = sel;
  const [webgl, setWebgl] = useState(true);
  const [pair, metal] = (stones[sel] ?? "").split("·").map((x) => x.trim());
  const [name, other] = (pair ?? "").split(",").map((x) => x.trim());
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      camera.position.z = 5.2;
      const env = studioLight(THREE, renderer);
      const g = new THREE.Group(); scene.add(g);
      const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 4); scene.add(key, new THREE.AmbientLight(0xffffff, 0.35));
      let stone = setStone(THREE, GEMS[cur.current], env), old: T.Group | null = null, k = 0;
      g.add(stone);
      swap.current = (s) => { if (old) g.remove(old); old = stone; stone = setStone(THREE, GEMS[s], env); stone.scale.setScalar(0.001); g.add(stone); k = 0; };
      let ry = -0.4, rx = -0.35, v = 0, hold = false;
      return {
        drag: (dx, dy) => { hold = true; ry += dx * 0.01; v = dx * 0.6; rx = Math.max(-1.4, Math.min(1.4, rx + dy * 0.008)); },
        release: () => { hold = false; },
        frame: (dt, time) => {
          camera.position.z = fitDistance(camera, 2.75, 2.75);
          k = Math.min(1, k + dt / 0.7);
          const e = 1 - (1 - k) ** 3;
          stone.scale.setScalar(Math.max(0.001, e)); stone.rotation.z = (1 - e) * 2;
          if (old) { old.scale.setScalar(Math.max(0.001, 1 - e)); if (k >= 1) { g.remove(old); old = null; } }
          if (!hold) { v += ((reduce ? 0 : 0.42) - v) * Math.min(1, dt * 1.4); ry += v * dt; }
          g.rotation.set(rx + (reduce ? 0 : Math.sin(time * 0.7) * 0.12), ry, 0);
        },
        dispose: () => { env.dispose(); swap.current = null; },
      };
    }, { fail: () => setWebgl(false) });
  }, []);
  const pick = (s: Sign) => { if (s !== sel) { setSel(s); swap.current?.(s); } };
  const g = GEMS[sel];
  return (
    <section id="gem" className={cn("mx-auto max-w-[1440px] scroll-mt-32 hov-x", className)}>
      <div className="grid items-center gap-4 overflow-hidden rounded-[28px] p-6 text-[#EDE6DA] transition-colors duration-700 md:p-10 lg:grid-cols-[1.05fr_1fr]" style={{ background: `radial-gradient(60% 80% at 30% 45%, ${g.deep}99, #0C0B0D 72%), #0C0B0D` }}>
        <div>
          {webgl ? <div ref={host} role="img" aria-label={`${name} · ${signs[sel]}`} className="mx-auto aspect-square w-full max-w-[460px]" /> : <div aria-hidden className="mx-auto h-40 w-40 rotate-45 rounded-3xl" style={{ background: `linear-gradient(135deg, ${g.colour}, ${g.deep})` }} />}
          <p className="text-center text-[11px] text-white/50">{t.hint}</p>
        </div>
        <div className="min-w-0">
          <p className="text-sm text-[#D9BC84]">{t.kicker}</p>
          <h2 className="mt-2 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1]">{name}</h2>
          <p className="mt-3 text-[15px] text-white/75">{t.title.replace("{sign}", signsIn[sel] ?? signs[sel] ?? sel)}{metal ? ` · ${metal}` : ""}{other ? ` · ${t.also.replace("{stone}", other)}` : ""}</p>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">{t.lead}</p>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={t.others}>
            {SIGNS.map((s) => <button key={s} type="button" aria-pressed={sel === s} aria-label={signs[s]} title={signs[s]} onClick={() => pick(s)} className={cn("grid h-11 w-11 place-items-center rounded-full border transition-colors", sel === s ? "border-[#D9BC84] bg-[#D9BC84] text-[#0C0B0D]" : "border-white/20 hover:border-[#D9BC84]")}><Icon name={ZODIAC_ICONS[s]} className="h-5 w-5" /></button>)}
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            {shop && <Link href={`/shop?venus=${sel}`} className="inline-flex min-h-11 items-center rounded-full bg-[#EDE6DA] px-5 text-sm text-[#0C0B0D]">{t.shop}</Link>}
            {sel !== sign && <Link href={`/venus/${sel}`} className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-5 text-sm hover:border-[#D9BC84]">{t.page.replace("{sign}", signsIn[sel] ?? signs[sel] ?? sel)}</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}
