"use client";
// 3D idea 23 (approved 22/12): the twelve houses as a real house with twelve rooms, cut open. Every room has the light of its sign;
// the planets float in the room where they are. A tap on a room lights it and opens its card.
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { mountStage, studioLight } from "@/lib/stage3d";
import { fitDistance, glyphCoin, goldMaterial, paint, softDot, stars } from "@/lib/stage3d-kit";

export type RoomPlanet = { glyph: string; name: string; colour: string };
export type Room = { n: number; name: string; tag: string; sign: string; colour: string; mine: RoomPlanet[]; now: RoomPlanet[] };
type Labels = { title: string; lead: string; hint: string; mine: string; now: string; house: string; empty: string; open: string };
const CW = 1.3, CH = 1.08, DEEP = 1.15;
/** One line drawing for each house: the mirror, the coins, the letter, the home, the heart, the cup, the rings, the key, the globe, the crown, the friends, the Moon. */
type X = CanvasRenderingContext2D;
const arc = (x: X, cx: number, cy: number, r: number, a = 0, b = 6.2832) => { x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.arc(cx, cy, r, a, b); };
const lines = (x: X, ...p: [number, number][]) => p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
const EMBLEM: ((x: X) => void)[] = [
  (x) => { x.beginPath(); x.ellipse(0, -20, 48, 64, 0, 0, 7); x.stroke(); x.beginPath(); lines(x, [0, 44], [0, 92]); lines(x, [-34, 92], [34, 92]); lines(x, [-16, -44], [12, -8]); x.stroke(); },
  (x) => { for (const [a, b] of [[0, 62], [0, 36], [0, 10], [0, -16]] as const) { x.beginPath(); x.ellipse(a, b, 58, 20, 0, 0, 7); x.stroke(); } x.beginPath(); arc(x, 0, -62, 20); x.stroke(); },
  (x) => { x.strokeRect(-72, -44, 144, 96); x.beginPath(); lines(x, [-72, -44], [0, 14], [72, -44]); x.stroke(); },
  (x) => { x.beginPath(); lines(x, [-74, 4], [0, -66], [74, 4]); lines(x, [-54, -10], [-54, 70], [54, 70], [54, -10]); lines(x, [-16, 70], [-16, 26], [16, 26], [16, 70]); x.stroke(); },
  (x) => { x.beginPath(); x.moveTo(0, 66); x.bezierCurveTo(-96, 0, -62, -72, 0, -28); x.bezierCurveTo(62, -72, 96, 0, 0, 66); x.stroke(); },
  (x) => { x.beginPath(); lines(x, [-52, -30], [-40, 60], [40, 60], [52, -30], [-52, -30]); arc(x, 56, 10, 22, -1.3, 1.4); lines(x, [-20, -52], [-14, -72]); lines(x, [16, -52], [22, -72]); x.stroke(); },
  (x) => { x.beginPath(); arc(x, -30, 8, 46); arc(x, 30, 8, 46); x.stroke(); },
  (x) => { x.beginPath(); arc(x, 0, -40, 32); lines(x, [0, -8], [0, 78]); lines(x, [0, 78], [30, 78]); lines(x, [0, 50], [24, 50]); x.stroke(); },
  (x) => { x.beginPath(); arc(x, 0, 0, 62); x.stroke(); x.beginPath(); x.ellipse(0, 0, 26, 62, 0, 0, 7); x.stroke(); x.beginPath(); lines(x, [-62, 0], [62, 0]); x.stroke(); },
  (x) => { x.beginPath(); lines(x, [-66, 48], [-74, -40], [-34, 2], [0, -58], [34, 2], [74, -40], [66, 48], [-66, 48]); x.stroke(); },
  (x) => { for (const [a, b, r] of [[-40, 20, 34], [40, 20, 34], [0, -36, 34]] as const) { x.beginPath(); arc(x, a, b, r); x.stroke(); } },
  (x) => { x.beginPath(); x.arc(0, 0, 60, 0.9, 5.4); x.quadraticCurveTo(-14, -8, 37, 47); x.stroke(); },
];
/** Room 1 is at the bottom left; the numbers climb the house floor by floor. */
const spot = (i: number) => [((i % 4) - 1.5) * CW, (Math.floor(i / 4) - 1) * CH] as const;

export function HouseRooms({ rooms, labels: t, q = "", start = 1, link = true, className }: { rooms: Room[]; labels: Labels; q?: string; start?: number; /** The card links to the page of the house (site only). */ link?: boolean; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const hasMine = rooms.some((r) => r.mine.length);
  const [set, setSet] = useState<"mine" | "now">(hasMine ? "mine" : "now");
  const [sel, setSel] = useState(start);
  const [ok, setOk] = useState(true);
  const live = useRef({ set, sel });
  live.current = { set, sel };
  const fill = useRef<((s: "mine" | "now") => void) | null>(null);
  useEffect(() => { fill.current?.(set); }, [set]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const root = new THREE.Group(), env = studioLight(THREE, renderer); scene.add(root, stars(THREE, 380, 30, 0.42));
      scene.add(new THREE.AmbientLight(0xffffff, 0.85));
      const key = new THREE.DirectionalLight(0xfff1dc, 1.5); key.position.set(-3, 5, 7); scene.add(key);
      const gold = goldMaterial(THREE, env, 0.3), stone = new THREE.MeshStandardMaterial({ color: 0x5a4654, roughness: 0.8 }), wood = new THREE.MeshStandardMaterial({ roughness: 0.6, map: paint(THREE, 256, 128, (x) => { x.fillStyle = "#8A5A3A"; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "rgba(60,30,16,.28)" : "rgba(255,210,150,.10)"; x.fillRect(0, i * 16, 256, 15); } }) });
      const W = CW * 4, H = CH * 3;
      const put = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, to: T.Object3D = root) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); to.add(k); return k; };
      // Wooden floors, walls, and a gold frame at the front.
      for (let i = 0; i <= 3; i++) { put(new THREE.BoxGeometry(W + 0.1, 0.07, DEEP), wood, 0, -H / 2 + i * CH, 0); put(new THREE.BoxGeometry(W + 0.16, 0.08, 0.06), gold, 0, -H / 2 + i * CH, DEEP / 2); }
      for (let i = 0; i <= 4; i++) { put(new THREE.BoxGeometry(0.07, H, DEEP), stone, -W / 2 + i * CW, 0, 0); put(new THREE.BoxGeometry(0.07, H, 0.06), gold, -W / 2 + i * CW, 0, DEEP / 2); }
      // The roof with its tiles, a round window, two chimneys.
      const RH = 1.3, slope = Math.hypot(W / 2 + 0.3, RH), ang = Math.atan2(RH, W / 2 + 0.3);
      const tiles = paint(THREE, 512, 256, (x) => { x.fillStyle = "#6B2A3F"; x.fillRect(0, 0, 512, 256); for (let r = 0; r < 8; r++) for (let c = -1; c < 17; c++) { const a = c * 32 + (r % 2) * 16; x.fillStyle = ["#7E3650", "#8C4059", "#713047"][(c * 7 + r * 5 + 21) % 3]!; x.beginPath(); x.moveTo(a, r * 32); x.lineTo(a + 31, r * 32); x.lineTo(a + 31, r * 32 + 18); x.quadraticCurveTo(a + 16, r * 32 + 40, a, r * 32 + 18); x.fill(); } });
      const roofM = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.7 });
      const front = new THREE.Shape(); front.moveTo(-W / 2 - 0.05, 0); front.lineTo(0, RH - 0.05); front.lineTo(W / 2 + 0.05, 0); front.closePath();
      put(new THREE.ExtrudeGeometry(front, { depth: DEEP, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x7a5566, roughness: 0.8 }), 0, H / 2 + 0.03, -DEEP / 2);
      for (const s of [-1, 1]) { const p = put(new THREE.BoxGeometry(slope, 0.09, DEEP + 0.35), roofM, (s * (W / 2 + 0.3)) / 2, H / 2 + 0.07 + RH / 2, 0); p.rotation.z = -s * ang; const edge = put(new THREE.BoxGeometry(slope, 0.07, 0.06), gold, (s * (W / 2 + 0.3)) / 2, H / 2 + 0.07 + RH / 2, DEEP / 2 + 0.18); edge.rotation.z = -s * ang; put(new THREE.BoxGeometry(0.3, 0.7, 0.3), stone, s * 1.55, H / 2 + 1, -0.2); put(new THREE.BoxGeometry(0.38, 0.08, 0.38), gold, s * 1.55, H / 2 + 1.36, -0.2); }
      put(new THREE.TorusGeometry(0.29, 0.045, 14, 56), gold, 0, H / 2 + 0.55, DEEP / 2 + 0.03);
      put(new THREE.CircleGeometry(0.27, 48), new THREE.MeshBasicMaterial({ map: paint(THREE, 128, 128, (x) => { const g = x.createRadialGradient(64, 60, 4, 64, 64, 64); g.addColorStop(0, "#FFF3C8"); g.addColorStop(1, "#F2A94A"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.strokeStyle = "rgba(120,60,20,.75)"; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 128); x.moveTo(0, 64); x.lineTo(128, 64); x.stroke(); }) }), 0, H / 2 + 0.55, DEEP / 2 + 0.02);
      // The step in front, small round trees and the light that falls on the ground.
      put(new THREE.BoxGeometry(W + 0.7, 0.13, DEEP + 0.7), stone, 0, -H / 2 - 0.1, 0.05);
      const leaf = new THREE.MeshStandardMaterial({ color: 0x4d7350, roughness: 0.9 });
      for (const s of [-1, 1]) { put(new THREE.CylinderGeometry(0.15, 0.11, 0.24, 20), gold, s * (W / 2 + 0.2), -H / 2 + 0.08, 0.66); put(new THREE.SphereGeometry(0.24, 24, 18), leaf, s * (W / 2 + 0.2), -H / 2 + 0.4, 0.66); put(new THREE.SphereGeometry(0.16, 24, 18), leaf, s * (W / 2 + 0.2), -H / 2 + 0.7, 0.66); }
      const lawn = put(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ map: softDot(THREE), color: 0xffb866, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }), 0, -H / 2 - 0.17, 0.8); lawn.rotation.x = -Math.PI / 2;
      // The wall at the back of each room in the colour of the sign, with the number and a lamp.
      const wallOf = (r: Room) => paint(THREE, 512, 424, (x) => {
        x.fillStyle = r.colour; x.fillRect(0, 0, 512, 424); x.fillStyle = "rgba(255,244,220,.2)"; x.fillRect(0, 0, 512, 424);
        // Striped paper, a wooden skirting and the lamp of the room.
        x.fillStyle = "rgba(255,255,255,.07)"; for (let i = 0; i < 16; i += 2) x.fillRect(i * 32, 0, 32, 424);
        const gr = x.createRadialGradient(256, 90, 8, 256, 150, 340); gr.addColorStop(0, "rgba(255,240,196,.95)"); gr.addColorStop(0.45, "rgba(255,222,150,.26)"); gr.addColorStop(1, "rgba(20,6,20,.42)"); x.fillStyle = gr; x.fillRect(0, 0, 512, 424);
        x.fillStyle = "rgba(58,28,20,.75)"; x.fillRect(0, 392, 512, 32);
        // What the room is about, as a gold drawing on the wall.
        x.save(); x.translate(296, 208); x.lineWidth = 9; x.lineCap = "round"; x.lineJoin = "round"; x.shadowColor = "rgba(40,14,10,.5)"; x.shadowBlur = 8; x.strokeStyle = "#5A2A1C"; x.globalAlpha = 0.85; EMBLEM[r.n - 1]!(x); x.restore();
        x.beginPath(); x.arc(92, 132, 42, 0, 7); x.fillStyle = "#F3D798"; x.fill(); x.lineWidth = 5; x.strokeStyle = "#8A5A24"; x.stroke();
        x.fillStyle = "#3A1A10"; x.font = "700 46px Georgia, serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(r.n), 92, 135);
      });
      const walls = rooms.map((r, i) => {
        const [x, y] = spot(i);
        const m = new THREE.MeshBasicMaterial({ map: wallOf(r), color: 0xb0b0b0 });
        const k = put(new THREE.PlaneGeometry(CW - 0.06, CH - 0.06), m, x, y, -DEEP / 2 + 0.04); k.userData.n = r.n;
        // An invisible door over the whole room, to catch the tap.
        const door = put(new THREE.PlaneGeometry(CW, CH), new THREE.MeshBasicMaterial({ visible: false }), x, y, DEEP / 2); door.userData.n = r.n;
        return { m, door };
      });
      const guests = new THREE.Group(); root.add(guests);
      fill.current = (s) => {
        guests.traverse((o) => { const k = o as T.Mesh; if (k.isMesh || (o as T.Sprite).isSprite) { const mt = k.material as T.MeshBasicMaterial; mt.map?.dispose(); mt.dispose(); if (k.isMesh) k.geometry.dispose(); } });
        guests.clear();
        rooms.forEach((r, i) => {
          const [x, y] = spot(i), list = r[s];
          list.forEach((p, j) => {
            const b = new THREE.Group();
            b.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 28, 20), new THREE.MeshStandardMaterial({ color: p.colour, emissive: p.colour, emissiveIntensity: 0.6, roughness: 0.5 })));
            const sp = glyphCoin(THREE, p.glyph, 0.42).sprite; sp.position.z = 0.02; (sp.material as T.SpriteMaterial).depthTest = false; b.add(sp);
            const per = Math.min(4, list.length), col = j % 4, row = Math.floor(j / 4);
            b.position.set(x + (col - (per - 1) / 2) * 0.35, y - 0.2 + row * 0.34, 0.12 + (j % 2) * 0.16); b.userData.y = b.position.y; b.userData.p = j * 1.3 + i;
            guests.add(b);
          });
        });
      };
      fill.current(live.current.set);
      const ray = new THREE.Raycaster(), at = new THREE.Vector2();
      let ry = -0.2, rx = 0.04, moved = 0;
      const tap = (e: PointerEvent) => {
        if (moved > 8) return;
        const b = renderer.domElement.getBoundingClientRect();
        at.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
        ray.setFromCamera(at, camera);
        const hit = ray.intersectObjects(walls.map((w) => w.door))[0];
        if (hit) setSel(hit.object.userData.n as number);
      };
      const press = () => { moved = 0; };
      renderer.domElement.addEventListener("pointerdown", press); renderer.domElement.addEventListener("click", tap as never);
      return {
        drag: (dx, dy) => { moved += Math.abs(dx) + Math.abs(dy); ry = Math.max(-0.95, Math.min(0.95, ry + dx * 0.006)); rx = Math.max(-0.15, Math.min(0.5, rx + dy * 0.004)); },
        frame: (dt, time) => {
          camera.position.set(0, 1.1, fitDistance(camera, 6.7, 5.7, 1.04)); camera.lookAt(0, 0.5, 0);
          root.rotation.y += ((reduce ? ry : ry + Math.sin(time * 0.35) * 0.08) - root.rotation.y) * Math.min(1, dt * 6); root.rotation.x += (rx - root.rotation.x) * Math.min(1, dt * 6);
          walls.forEach((w, i) => { const on = rooms[i]!.n === live.current.sel, k = w.m.color.r + ((on ? 1.32 : 0.74) - w.m.color.r) * Math.min(1, dt * 6); w.m.color.setScalar(k); });
          if (!reduce) guests.children.forEach((b) => { b.position.y = (b.userData.y as number) + Math.sin(time * 1.3 + (b.userData.p as number)) * 0.035; });
        },
        dispose: () => { fill.current = null; env.dispose(); renderer.domElement.removeEventListener("pointerdown", press); renderer.domElement.removeEventListener("click", tap as never); },
      };
    }, { fov: 30, fail: () => setOk(false) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const r = rooms.find((x) => x.n === sel)!, list = r[set];
  return (
    <div className={cn("overflow-hidden rounded-[28px] bg-[radial-gradient(90%_80%_at_50%_10%,#2A1D33,#0B0910)] text-[#EDE6DA] lg:grid lg:grid-cols-[1.4fr_1fr]", className)}>
      {ok && <div ref={host} role="img" aria-label={t.title} className="aspect-square w-full sm:aspect-[4/3] lg:aspect-auto lg:min-h-[520px]" />}
      <div className="p-6 md:p-9 lg:self-center">
        <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] leading-[1]">{t.title}</h2>
        <p className="mt-3 text-[14px] leading-relaxed text-white/70">{t.lead}</p>
        {hasMine && <div role="group" className="mt-4 flex flex-wrap gap-2">{(["mine", "now"] as const).map((x) => <button key={x} type="button" aria-pressed={set === x} onClick={() => setSet(x)} className={cn("min-h-11 rounded-full border px-4 text-[14px]", set === x ? "border-[#C9A46A] bg-[#C9A46A] text-[#0C0B0D]" : "border-white/25 hover:border-[#C9A46A]")}>{t[x]}</button>)}</div>}
        <div className="mt-5 grid grid-cols-6 gap-1.5">{rooms.map((x) => <button key={x.n} type="button" aria-pressed={x.n === sel} aria-label={`${t.house} ${x.n}`} onClick={() => setSel(x.n)} className={cn("relative min-h-11 rounded-lg border text-[15px]", x.n === sel ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-white/15 hover:border-[#C9A46A]")}>{x.n}{x[set].length > 0 && <i aria-hidden className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#E3C27E]" />}</button>)}</div>
        <div aria-live="polite" className="mt-5 min-h-[11rem]">
          <p className="font-display text-2xl leading-tight text-[#F1D9A3]">{r.n}. {r.name}</p>
          <p className="mt-1 text-[14px] text-white/80">{r.tag} · {r.sign}</p>
          <ul className="mt-3 flex flex-wrap gap-2 text-[14px]">{list.length ? list.map((p) => <li key={p.name} className="flex items-center gap-2 rounded-full border border-white/20 px-3 py-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: p.colour }} />{p.glyph}{"\uFE0E"} {p.name}</li>) : <li className="text-white/60">{t.empty}</li>}</ul>
          {link && <Link href={`/astrology/houses/${r.n}${q}`} className="mt-4 inline-flex min-h-11 items-center rounded-full border border-white/25 px-5 text-[14px] hover:border-[#C9A46A]">{t.open} →</Link>}
        </div>
        <p className="mt-2 text-[12px] text-white/50">{t.hint}</p>
      </div>
    </div>
  );
}
