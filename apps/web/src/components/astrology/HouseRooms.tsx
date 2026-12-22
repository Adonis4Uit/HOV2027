"use client";
// 3D idea 23 (approved 22/12): the twelve houses as a real house with twelve rooms, cut open. Every room has the light of its sign;
// the planets float in the room where they are. A tap on a room lights it and opens its card.
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { mountStage } from "@/lib/stage3d";

export type RoomPlanet = { glyph: string; name: string; colour: string };
export type Room = { n: number; name: string; tag: string; sign: string; colour: string; mine: RoomPlanet[]; now: RoomPlanet[] };
type Labels = { title: string; lead: string; hint: string; mine: string; now: string; house: string; empty: string; open: string };
const CW = 1.3, CH = 1.08, DEEP = 1.15;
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
      const root = new THREE.Group(); scene.add(root);
      scene.add(new THREE.AmbientLight(0xffffff, 0.75));
      const key = new THREE.DirectionalLight(0xfff1dc, 1.1); key.position.set(-3, 4, 6); scene.add(key);
      const stone = new THREE.MeshStandardMaterial({ color: 0x2b2430, roughness: 0.85 }), gold = new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.4, metalness: 0.7 });
      const W = CW * 4, H = CH * 3;
      const put = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); root.add(k); return k; };
      // Floors and walls, the frame in gold at the front.
      for (let i = 0; i <= 3; i++) { put(new THREE.BoxGeometry(W + 0.1, 0.06, DEEP), stone, 0, -H / 2 + i * CH, 0); put(new THREE.BoxGeometry(W + 0.14, 0.07, 0.05), gold, 0, -H / 2 + i * CH, DEEP / 2); }
      for (let i = 0; i <= 4; i++) { put(new THREE.BoxGeometry(0.06, H, DEEP), stone, -W / 2 + i * CW, 0, 0); put(new THREE.BoxGeometry(0.06, H, 0.05), gold, -W / 2 + i * CW, 0, DEEP / 2); }
      const roof = new THREE.Shape(); roof.moveTo(-W / 2 - 0.25, 0); roof.lineTo(0, 1.25); roof.lineTo(W / 2 + 0.25, 0); roof.closePath();
      put(new THREE.ExtrudeGeometry(roof, { depth: DEEP + 0.1, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x4a2433, roughness: 0.8 }), 0, H / 2 + 0.03, -DEEP / 2 - 0.05);
      const rose = put(new THREE.TorusGeometry(0.27, 0.035, 12, 48), gold, 0, H / 2 + 0.48, DEEP / 2 + 0.07); void rose;
      put(new THREE.CircleGeometry(0.26, 40), new THREE.MeshBasicMaterial({ color: 0xffd98a }), 0, H / 2 + 0.48, DEEP / 2 + 0.06);
      put(new THREE.BoxGeometry(W + 0.8, 0.12, DEEP + 0.7), stone, 0, -H / 2 - 0.09, 0);
      // The wall at the back of each room in the colour of the sign, with the number and a lamp.
      const paint = (r: Room) => {
        const c = document.createElement("canvas"); c.width = 256; c.height = 212; const x = c.getContext("2d")!;
        x.fillStyle = r.colour; x.fillRect(0, 0, 256, 212);
        const gr = x.createRadialGradient(128, 60, 8, 128, 90, 170); gr.addColorStop(0, "rgba(255,236,190,.85)"); gr.addColorStop(0.5, "rgba(255,220,150,.18)"); gr.addColorStop(1, "rgba(0,0,0,.45)"); x.fillStyle = gr; x.fillRect(0, 0, 256, 212);
        x.fillStyle = "rgba(20,12,18,.8)"; x.font = "600 50px Georgia, serif"; x.textAlign = "left"; x.fillText(String(r.n), 58, 92);
        const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
      };
      const walls = rooms.map((r, i) => {
        const [x, y] = spot(i);
        const m = new THREE.MeshBasicMaterial({ map: paint(r), color: 0x777777 });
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
            b.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 20), new THREE.MeshStandardMaterial({ color: p.colour, emissive: p.colour, emissiveIntensity: 0.45, roughness: 0.5 })));
            const c = document.createElement("canvas"); c.width = c.height = 96; const k = c.getContext("2d")!; k.font = "72px serif"; k.textAlign = "center"; k.textBaseline = "middle"; k.lineWidth = 8; k.strokeStyle = "rgba(20,10,16,.75)"; k.strokeText(p.glyph + "\uFE0E", 48, 52); k.fillStyle = "#fff"; k.fillText(p.glyph + "\uFE0E", 48, 52);
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); sp.scale.setScalar(0.26); sp.renderOrder = 5; b.add(sp);
            const per = Math.min(4, list.length), col = j % 4, row = Math.floor(j / 4);
            b.position.set(x + (col - (per - 1) / 2) * 0.35, y - 0.2 + row * 0.34, 0.12 + (j % 2) * 0.16); b.userData.y = b.position.y; b.userData.p = j * 1.3 + i;
            guests.add(b);
          });
        });
      };
      fill.current(live.current.set);
      const ray = new THREE.Raycaster(), at = new THREE.Vector2();
      let ry = -0.3, rx = 0.1, moved = 0;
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
          const far = camera.aspect < 1.15 ? 12.4 : 10.4;
          camera.position.set(0, 0.4, far); camera.lookAt(0, 0.36, 0);
          root.rotation.y += ((reduce ? ry : ry + Math.sin(time * 0.35) * 0.08) - root.rotation.y) * Math.min(1, dt * 6); root.rotation.x += (rx - root.rotation.x) * Math.min(1, dt * 6);
          walls.forEach((w, i) => { const on = rooms[i]!.n === live.current.sel, k = w.m.color.r + ((on ? 1.15 : 0.5) - w.m.color.r) * Math.min(1, dt * 6); w.m.color.setScalar(k); });
          if (!reduce) guests.children.forEach((b) => { b.position.y = (b.userData.y as number) + Math.sin(time * 1.3 + (b.userData.p as number)) * 0.035; });
        },
        dispose: () => { fill.current = null; renderer.domElement.removeEventListener("pointerdown", press); renderer.domElement.removeEventListener("click", tap as never); },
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
