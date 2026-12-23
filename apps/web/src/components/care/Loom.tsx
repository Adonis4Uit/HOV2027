"use client";
// New idea 51 (22/12): the loom. The threads weave themselves, very close up, and show why silk slips, wool warms, linen breathes, velvet shines and denim lasts.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { mountStage } from "@/lib/stage3d";
import { fitDistance, paint, softDot } from "@/lib/stage3d-kit";

const KINDS = ["silk", "wool", "linen", "velvet", "denim"] as const;
type Kind = (typeof KINDS)[number];
/** warp / weft colours, thickness, roughness, sheen, and when the weft passes over the warp. */
const YARN: Record<Kind, { a: string; b: string; r: number; rough: number; sheen: number; over: (i: number, j: number) => boolean }> = {
  silk: { a: "#D9A7B2", b: "#C06C84", r: 0.083, rough: 0.42, sheen: 1, over: (i, j) => (i * 2 + j) % 5 === 0 },
  wool: { a: "#B98A5E", b: "#8A5A3A", r: 0.095, rough: 1, sheen: 0.4, over: (i, j) => (i + j) % 4 < 2 },
  linen: { a: "#E4D6B8", b: "#CDBB95", r: 0.062, rough: 0.85, sheen: 0.1, over: (i, j) => (i + j) % 2 === 0 },
  velvet: { a: "#4B0F26", b: "#5E1430", r: 0.07, rough: 0.7, sheen: 0.6, over: (i, j) => (i + j) % 2 === 0 },
  denim: { a: "#2C4A78", b: "#E8E4DA", r: 0.092, rough: 0.9, sheen: 0.15, over: (i, j) => (i + j) % 3 === 0 },
};
const N = 19, GAP = 0.2;

export function Loom() {
  const t = useTranslations("Loom");
  const [kind, setKind] = useState<Kind>("silk"), [run, setRun] = useState(0), [off, setOff] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, reduce }) => {
      const y = YARN[kind], world = new THREE.Group(); scene.add(world); scene.add(new THREE.HemisphereLight(0xfff4e2, 0x20141c, 0.9));
      const lamp = new THREE.PointLight(0xfff0d6, 26, 14, 1.8); lamp.position.set(-1.4, 2.4, 1.6); scene.add(lamp); const back = new THREE.DirectionalLight(0xbcd0ff, 0.7); back.position.set(3, 2, -4); scene.add(back);
      // The twist of the thread: slanted lines all along it, finer for silk, loose for wool.
      const twist = paint(THREE, 128, 128, (x) => { x.fillStyle = "#808080"; x.fillRect(0, 0, 128, 128); const n = kind === "silk" ? 10 : kind === "wool" ? 4 : 6; for (let i = -n; i < n * 2; i++) { const a = (i / n) * 128, g = x.createLinearGradient(a, 0, a + 128 / n, 0); g.addColorStop(0, "#1c1c1c"); g.addColorStop(0.5, "#fff"); g.addColorStop(1, "#1c1c1c"); x.save(); x.transform(1, 0, 1, 1, 0, 0); x.fillStyle = g; x.fillRect(a, 0, 128 / n + 0.6, 128); x.restore(); } }); twist.colorSpace = THREE.NoColorSpace; twist.wrapS = twist.wrapT = THREE.RepeatWrapping; twist.repeat.set(kind === "wool" ? 34 : 52, 1);
      const yarn = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, bumpMap: twist, bumpScale: kind === "silk" ? 1.1 : 2.6, roughness: y.rough, sheen: y.sheen, sheenRoughness: 0.35, sheenColor: new THREE.Color(c).lerp(new THREE.Color("#fff"), 0.55), clearcoat: kind === "silk" ? 0.18 : 0, clearcoatRoughness: 0.35 });
      const A = yarn(y.a), B = yarn(y.b), half = ((N - 1) / 2) * GAP, end = half + 0.42, amp = y.r * 0.98;
      const wave = (fixed: number, weft: boolean) => { const p: InstanceType<typeof THREE.Vector3>[] = [], s = weft ? 1 : -1; p.push(weft ? new THREE.Vector3(-end, 0, fixed) : new THREE.Vector3(fixed, 0, -end)); for (let k = 0; k < N; k++) { const i = weft ? k : Math.round((fixed + half) / GAP), j = weft ? Math.round((fixed + half) / GAP) : k, h = (y.over(i, j) ? 1 : -1) * s * amp, q = k * GAP - half; p.push(weft ? new THREE.Vector3(q, h, fixed) : new THREE.Vector3(fixed, h, q)); } p.push(weft ? new THREE.Vector3(end, 0, fixed) : new THREE.Vector3(fixed, 0, end)); return new THREE.CatmullRomCurve3(p, false, "catmullrom", 0.42); };
      const SEG = 150, RAD = 9;
      for (let i = 0; i < N; i++) world.add(new THREE.Mesh(new THREE.TubeGeometry(wave(i * GAP - half, false), SEG, y.r, RAD), A));
      const weft = Array.from({ length: N }, (_, j) => { const g = new THREE.TubeGeometry(wave(j * GAP - half, true), SEG, y.r, RAD); g.setDrawRange(0, 0); world.add(new THREE.Mesh(g, B)); return g; });
      // What makes each cloth itself: the hairs of wool, the pile of velvet.
      let hair: InstanceType<typeof THREE.LineSegments> | null = null, pile: InstanceType<typeof THREE.InstancedMesh> | null = null; let q = 23; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
      if (kind === "wool" || kind === "linen") { const n = kind === "wool" ? 5200 : 700, v = new Float32Array(n * 6); for (let k = 0; k < n; k++) { const x = (rnd() - 0.5) * 2 * half, z = (rnd() - 0.5) * 2 * half, h = kind === "wool" ? 0.1 + rnd() * 0.24 : 0.06 + rnd() * 0.1; v.set([x, y.r, z, x + (rnd() - 0.5) * 0.26, y.r + h, z + (rnd() - 0.5) * 0.26], k * 6); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(v, 3)); hair = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: y.a, transparent: true, opacity: 0 })); world.add(hair); }
      if (kind === "velvet") { const n = 15000, g = new THREE.CylinderGeometry(0.013, 0.017, 0.3, 5); g.translate(0, 0.15, 0); pile = new THREE.InstancedMesh(g, new THREE.MeshPhysicalMaterial({ color: "#7E1B40", roughness: 0.55, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color("#FF9DB8") }), n); const o = new THREE.Object3D(); for (let k = 0; k < n; k++) { const x = (rnd() - 0.5) * 2 * half, z = (rnd() - 0.5) * 2 * half; o.position.set(x, 0.02, z); o.rotation.set((rnd() - 0.5) * 0.25 + 0.16, 0, (rnd() - 0.5) * 0.25); o.updateMatrix(); pile.setMatrixAt(k, o.matrix); } pile.scale.y = 0.001; world.add(pile); }
      // The frame of the loom: two beams that hold the warp, and the sides.
      { const m = new THREE.MeshStandardMaterial({ color: 0x7a4c2a, roughness: 0.55 }), beam = (w: number, x: number, z: number, side: boolean) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, w, 28), m); if (side) b.rotation.x = Math.PI / 2; else b.rotation.z = Math.PI / 2; b.position.set(x, -0.03, z); world.add(b); for (const e of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), m); k.position.set(side ? x : (e * w) / 2, -0.03, side ? (e * w) / 2 : z); world.add(k); } }; beam(end * 2 + 0.36, 0, end + 0.06, false); beam(end * 2 + 0.36, 0, -end - 0.06, false); beam(end * 2, end + 0.18, 0, true); beam(end * 2, -end - 0.18, 0, true); }
      const shuttle = new THREE.Group(), wood = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshStandardMaterial({ color: 0xc98f5a, roughness: 0.4 })); wood.scale.set(2.3, 0.55, 0.8); shuttle.add(wood); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(THREE, [[0, "rgba(255,225,160,.8)"], [1, "rgba(255,190,90,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.9); shuttle.add(sp); world.add(shuttle);
      let done = reduce ? N : 0, sx = 0.5, sy = 0.86, vx = 0, vy = 0; const at = { x: -0.4, y: 0.4 };
      return {
        frame(dt, time) {
          done = Math.min(N + 1.2, done + dt * (done < 3 ? 1.6 : 4.6));
          weft.forEach((g, j) => { const k = Math.max(0, Math.min(1, done - j)), full = SEG * RAD * 6, c = Math.floor(k * SEG) * RAD * 6; if (j % 2) g.setDrawRange(full - c, c); else g.setDrawRange(0, c); });
          const j = Math.min(N - 1, Math.floor(done)), k = Math.min(1, done - j), dir = j % 2 ? -1 : 1; shuttle.visible = done < N; shuttle.position.set(dir * (-end + k * 2 * end), 0.2, j * GAP - half);
          const last = Math.max(0, Math.min(1, done - N)); if (hair) (hair.material as InstanceType<typeof THREE.LineBasicMaterial>).opacity = last * (kind === "wool" ? 0.5 : 0.3); if (pile) pile.scale.y = Math.max(0.001, last);
          vx *= 0.92; vy *= 0.92; sx += vx; sy = Math.max(0.35, Math.min(1.35, sy + vy)); const a = sx + (reduce ? 0 : Math.sin(time * 0.25) * 0.16), d = fitDistance(camera, 6.7, 5.1, 1.06) + 0.7;
          camera.position.set(Math.sin(a) * Math.cos(sy) * d, Math.sin(sy) * d, Math.cos(a) * Math.cos(sy) * d); camera.lookAt(0, -0.05, 0);
          lamp.position.x += (at.x * 2.6 + (reduce ? 0 : Math.sin(time * 0.8) * 0.7) - lamp.position.x) * 0.06; lamp.position.z += (1.6 - at.y * 1.8 - lamp.position.z) * 0.06;
        },
        drag(dx, dy) { vx = -dx * 0.004; vy = dy * 0.003; },
        point(x, yy) { at.x = x; at.y = yy; },
      };
    }, { fov: 34, fail: () => setOff(true) });
  }, [kind, run]);
  return (
    <div className="overflow-hidden rounded-3xl bg-[#140D12] text-[#F6EBD2] lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="relative h-[400px] bg-[radial-gradient(75%_65%_at_50%_40%,#3d2832,#140D12)] sm:h-[440px]">{!off && <div ref={box} role="img" aria-label={t("title")} className="absolute inset-0" />}</div>
      <div className="flex flex-col justify-center px-5 py-7 md:px-9">
        <h2 className="font-display text-3xl leading-tight md:text-4xl">{t("title")}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        <div role="group" className="mt-5 flex flex-wrap gap-2">{KINDS.map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className={cn("flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px]", k === kind ? "border-[#FFE3A3] bg-white/10" : "border-white/20")}><span aria-hidden className="h-4 w-4 rounded-full" style={{ background: `linear-gradient(135deg, ${YARN[k].a} 50%, ${YARN[k].b} 50%)` }} />{t(`k.${k}.n`)}</button>)}</div>
        <div key={kind} aria-live="polite" className="mt-5 animate-[hov-fade-in_.5s_both] border-l-2 border-[#E8C27A] pl-4"><p className="font-display text-xl leading-tight">{t(`k.${kind}.t`)}</p><p className="mt-2 text-[16px] leading-relaxed text-white/85">{t(`k.${kind}.d`)}</p></div>
        <button type="button" onClick={() => setRun((r) => r + 1)} className="mt-5 min-h-12 self-start rounded-full border border-[#E8C27A]/70 px-6 text-[15px] text-[#FFE9B8] hover:bg-[#E8C27A]/15">{t("again")}</button>
      </div>
    </div>
  );
}
