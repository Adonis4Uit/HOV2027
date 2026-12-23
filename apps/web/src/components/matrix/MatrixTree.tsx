"use client";
// 3D idea 56 (23/12): the matrix as a tree. Karma at the roots, the heart on the trunk, the talent at the top; on the left the branches of the father, on the
// right those of the mother, with the arcana as fruits to tap. The numbers are those of lib/matrix-pro.ts.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { cn } from "@/lib/cn";
import { lightUrl } from "@/lib/light-img";
import { matrixPro, ROLE, type ProKey } from "@/lib/matrix-pro";
import { mountStage, studioLight } from "@/lib/stage3d";
import { contactShadow, goldMaterial, softDot } from "@/lib/stage3d-kit";
import { pickLang } from "@/lib/tarot";
import { useOracle } from "./OracleProvider";

type Spot = { k: ProKey; x: number; y: number; z: number; s: number };
const AT: Spot[] = [
  { k: "B", x: 0, y: 1.78, z: 0, s: 1.05 }, { k: "E", x: 0, y: 0.52, z: 0.2, s: 1.2 }, { k: "D", x: 0, y: -1.12, z: 0.3, s: 1 }, { k: "A", x: -0.86, y: -0.42, z: 0.16, s: 0.9 }, { k: "C", x: 0.86, y: -0.42, z: 0.16, s: 0.9 },
  { k: "F", x: -1.62, y: 1.36, z: 0.05, s: 0.95 }, { k: "F1", x: -1.12, y: 1.3, z: 0.22, s: 0.75 }, { k: "F2", x: -0.6, y: 1.12, z: -0.1, s: 0.75 }, { k: "H", x: -1.72, y: 0.34, z: 0.1, s: 0.95 }, { k: "H1", x: -1.22, y: 0.42, z: 0.3, s: 0.75 }, { k: "H2", x: -0.7, y: 0.34, z: 0.05, s: 0.75 },
  { k: "G", x: 1.62, y: 1.36, z: 0.05, s: 0.95 }, { k: "G1", x: 1.12, y: 1.3, z: 0.22, s: 0.75 }, { k: "G2", x: 0.6, y: 1.12, z: -0.1, s: 0.75 }, { k: "I", x: 1.72, y: 0.34, z: 0.1, s: 0.95 }, { k: "I1", x: 1.22, y: 0.42, z: 0.3, s: 0.75 }, { k: "I2", x: 0.7, y: 0.34, z: 0.05, s: 0.75 },
];
const GROUPS = [["father", ["F", "F1", "F2", "H", "H1", "H2"]], ["mother", ["G", "G1", "G2", "I", "I1", "I2"]], ["trunk", ["B", "E", "A", "C", "D"]]] as const;

export function MatrixTree() {
  const t = useTranslations("MatrixTree"), tr = useTranslations("MatrixPro.roles"), lang = pickLang(useLocale());
  const { arcanum } = useOracle(), birth = useBirth();
  const [date, setDate] = useState(""), [pick, setPick] = useState<ProKey>("E"), [off, setOff] = useState(false);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date), m = ok ? matrixPro(date) : null, src = (n: number) => { const i = arcanum(n).image; return lightUrl(typeof i === "string" ? i : i.src, 256); };
  const urls = m ? AT.map((s) => src(m[s.k])).join("|") : "";
  const box = useRef<HTMLDivElement>(null), sel = useRef<ProKey>("E"); sel.current = pick;
  useEffect(() => {
    const el = box.current; if (!el || !urls) return; const list = urls.split("|");
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer), gold = goldMaterial(THREE, env, 0.34), sun = new THREE.DirectionalLight("#ffe7c0", 2.2); scene.environment = env; sun.position.set(2.4, 4, 5); scene.add(sun, new THREE.HemisphereLight("#9fb2ff", "#3a1d10", 0.7));
      const tree = new THREE.Group(); scene.add(tree); const wide = () => { const a = camera.aspect; camera.position.set(0, 0.34, Math.max(6.1, 7.3 / Math.max(0.55, a) * 0.98)); camera.lookAt(0, 0.3, 0); }; wide();
      let q = 5; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), curves: { c: T.CatmullRomCurve3; side: number }[] = [];
      const bark = new THREE.MeshStandardMaterial({ color: "#8a5f33", metalness: 0.55, roughness: 0.5, envMap: env });
      // A limb: a tube that gets thinner towards its end.
      const limb = (p: T.Vector3[], r0: number, r1: number, side: number, leaf = true) => { const c = new THREE.CatmullRomCurve3(p), n = 40, g = new THREE.TubeGeometry(c, n, 1, 12); const a = g.attributes.position!; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * (i / n) ** 0.8; for (let j = 0; j <= 12; j++) { const k = i * 13 + j, u = r * (1 + 0.1 * Math.sin(j * 2.6 + i * 0.35)); a.setXYZ(k, o.x + (a.getX(k) - o.x) * u, o.y + (a.getY(k) - o.y) * u, o.z + (a.getZ(k) - o.z) * u); } } g.computeVertexNormals(); tree.add(new THREE.Mesh(g, bark)); if (leaf) curves.push({ c, side }); };
      limb([V(0, -1.35, 0), V(0.05, -0.7, 0.02), V(-0.05, 0, 0), V(0.03, 0.75, 0), V(0, 1.45, 0), V(0, 2.02, 0)], 0.2, 0.03, 0);
      for (const s of [-1, 1]) { limb([V(0, 0.62, 0), V(s * 0.4, 1.12, -0.06), V(s * 0.95, 1.5, 0.06), V(s * 1.45, 1.66, 0.08), V(s * 1.86, 1.62, 0)], 0.1, 0.016, s); limb([V(0, 0.18, 0), V(s * 0.5, 0.55, 0.06), V(s * 1.05, 0.7, 0.16), V(s * 1.6, 0.7, 0.1), V(s * 2, 0.55, 0)], 0.09, 0.015, s); limb([V(0, -0.5, 0), V(s * 0.4, -0.18, 0.1), V(s * 0.86, -0.1, 0.14), V(s * 1.15, -0.18, 0.1)], 0.07, 0.013, 0); for (const k of [0, 1, 2]) limb([V(0, -1.2, 0), V(s * (0.2 + k * 0.12), -1.42, 0.1 - k * 0.14), V(s * (0.55 + k * 0.22), -1.52 - k * 0.03, 0.26 - k * 0.32)], 0.085, 0.01, 0, false); }
      const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.bezierCurveTo(0.055, 0.03, 0.05, 0.11, 0, 0.17); shape.bezierCurveTo(-0.05, 0.11, -0.055, 0.03, 0, 0); const lg = new THREE.ShapeGeometry(shape, 5), N = 640, leaves = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.42, metalness: 0.25, envMap: env }), N), o = new THREE.Object3D(), tint = new THREE.Color();
      const seed: { p: T.Vector3; r: [number, number, number]; s: number }[] = [];
      for (let i = 0; i < N; i++) { const c = curves[i % curves.length]!, at = 0.24 + rnd() * 0.76, p = c.c.getPointAt(at); p.x += (rnd() - 0.5) * 0.24; p.y += rnd() * 0.2 - 0.05; p.z += (rnd() - 0.5) * 0.36; seed.push({ p, r: [(rnd() - 0.5) * 1.7, rnd() * 6.3, (rnd() - 0.5) * 2.4], s: 0.62 + rnd() * 0.75 }); tint.set(c.side < 0 ? ["#6E9A78", "#4E7F68", "#A9BE7A"][i % 3]! : c.side > 0 ? ["#D98CA0", "#B95F7C", "#E7B48A"][i % 3]! : ["#D9B25E", "#C99A45", "#EED08A"][i % 3]!); leaves.setColorAt(i, tint); } tree.add(leaves);
      const place = (now: number) => { for (let i = 0; i < N; i++) { const s = seed[i]!; o.position.copy(s.p); o.rotation.set(s.r[0] + Math.sin(now * 1.1 + i) * 0.09, s.r[1], s.r[2] + Math.sin(now * 0.8 + i * 0.7) * 0.11); o.scale.setScalar(s.s); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); } leaves.instanceMatrix.needsUpdate = true; }; place(0);
      const loader = new THREE.TextureLoader(), cards: { g: T.Group; k: ProKey; h: T.Sprite }[] = [], dot = softDot(THREE), cg = new THREE.PlaneGeometry(0.29, 0.435), rim = new THREE.BoxGeometry(0.325, 0.47, 0.022);
      AT.forEach((s, i) => { const g = new THREE.Group(), body = new THREE.Group(), map = loader.load(list[i]!); map.colorSpace = THREE.SRGBColorSpace; const f = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map })); f.position.z = 0.0125; const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16), gold); thread.position.y = 0.31; const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: "#FFD98A", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.setScalar(1.15); h.position.z = -0.05; body.add(new THREE.Mesh(rim, gold), f, h); g.add(thread, body); g.position.set(s.x, s.y - 0.12, s.z + 0.16); g.scale.setScalar(s.s); g.userData = { k: s.k, i, body, s: s.s }; tree.add(g); cards.push({ g, k: s.k, h }); });
      const sh = contactShadow(THREE, 3.6, 2, 0.6); sh.position.y = -1.56; tree.add(sh);
      const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 240 }, (_, i) => (i % 3 === 1 ? rnd() * 3.8 - 1.4 : (rnd() - 0.5) * 4.4)), 3)), new THREE.PointsMaterial({ map: dot, size: 0.05, transparent: true, opacity: 0.6, color: "#FFE0A0", depthWrite: false, blending: THREE.AdditiveBlending })); tree.add(dust);
      const ray = new THREE.Raycaster(), v = new THREE.Vector2(); let turn = 0, goal = 0, moved = 0, was = 0;
      return {
        frame: (dt, now) => { if (camera.aspect !== was) { was = camera.aspect; wide(); } if (!reduce) { place(now); dust.rotation.y = now * 0.03; } goal *= 1 - Math.min(1, dt * 0.25); turn += (goal - turn) * Math.min(1, dt * 5); tree.rotation.y = turn + (reduce ? 0 : Math.sin(now * 0.3) * 0.05);
          for (const c of cards) { const on = c.k === sel.current, s = c.g.userData.s as number, w = c.g.scale.x + (s * (on ? 1.28 : 1) - c.g.scale.x) * Math.min(1, dt * 7); c.g.scale.setScalar(w); (c.g.userData.body as T.Group).rotation.y = -tree.rotation.y * 0.8 + (reduce ? 0 : Math.sin(now * 0.9 + (c.g.userData.i as number)) * 0.12); c.g.rotation.z = reduce ? 0 : Math.sin(now * 0.8 + (c.g.userData.i as number) * 1.7) * 0.035; const mt = c.h.material; mt.opacity += ((on ? 0.5 : 0) - mt.opacity) * Math.min(1, dt * 6); } },
        drag: (dx) => { goal = Math.max(-0.95, Math.min(0.95, goal + dx * 0.006)); moved += Math.abs(dx); },
        point: (x, y, down) => { if (down) v.set(x, y); },
        release: () => { if (moved < 7) { ray.setFromCamera(v, camera); const hit = ray.intersectObjects(cards.map((c) => c.g), true).find((h) => h.object.type === "Mesh"); let u: T.Object3D | null = hit?.object ?? null; while (u && !u.userData.k) u = u.parent; if (u) setPick(u.userData.k as ProKey); } moved = 0; },
      };
    }, { fov: 32, z: 6.4, fail: () => setOff(true) });
  }, [urls]);
  const a = m ? arcanum(m[pick]) : null, own = (k: string) => (["B", "E", "D", "A", "C"].includes(k) ? "trunk" : ["F", "F1", "F2", "H", "H1", "H2"].includes(k) ? "father" : "mother");
  return (
    <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(70%_60%_at_50%_35%,#3a2a4d,#0C0912)] text-[#F6EBD2]">
      <div className="grid gap-4 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:p-10 md:pb-2">
        <div><h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2><p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/75">{t("lead")}</p></div>
        <label className="block w-full md:w-56"><span className="block text-sm text-white/65">{t("date")}</span><input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-white/40 bg-transparent text-lg [color-scheme:dark] focus:border-[#E8C27A] focus:outline-none" /></label>
      </div>
      {!m ? <p className="mx-6 mb-8 grid min-h-52 place-items-center rounded-2xl border border-dashed border-white/20 p-8 text-center text-[15px] text-white/60 md:mx-10">{t("empty")}</p> : (
        <div className="grid items-center md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          {!off && <div ref={box} role="img" aria-label={t("title")} className="h-[400px] sm:h-[520px] md:h-[640px]" />}
          <div className="p-6 md:p-10">
            {a && <div key={pick} aria-live="polite" className="animate-[hov-fade-in_.4s_both] md:min-h-[17rem]"><p className="text-[14px] text-[#E8C27A]">{t(`g.${own(pick)}` as "g.father")}</p><p className="mt-1 font-display text-2xl leading-tight">{a.title[lang]}</p><p className="mt-2 text-[15px] leading-relaxed text-white/75">{tr(`${ROLE[pick]}.text` as "father.text")}</p><p className="mt-3 text-[16px] leading-relaxed">{a.style[lang]}</p><p className="mt-3 text-[15px] leading-relaxed text-white/75"><span className="text-[#E8C27A]">{t("careful")}</span> {a.shadow[lang]}</p></div>}
            <div className="mt-6 space-y-3">{GROUPS.map(([g, keys]) => <div key={g} className="flex items-center gap-2"><span className="w-12 shrink-0 md:w-16 text-[13px] text-white/65">{t(`s.${g}`)}</span><div className="flex flex-wrap gap-1 md:gap-1.5">{keys.map((k) => <button key={k} type="button" aria-pressed={pick === k} aria-label={`${t(`g.${g}`)}: ${arcanum(m[k]).title[lang]}`} onClick={() => setPick(k)} className={cn("grid h-9 w-9 place-items-center rounded-full border text-[15px] md:h-10 md:w-10", pick === k ? "border-[#E8C27A] bg-[#E8C27A] text-[#1a1020]" : "border-white/25")}>{m[k]}</button>)}</div></div>)}</div>
          </div>
        </div>)}
    </div>
  );
}
