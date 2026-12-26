"use client";
// New idea 53 (22/12): the suitcase. Where you go, how many days, which weather: the pieces fold themselves and go in; the list is ready to tick off.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { mountStage, studioLight } from "@/lib/stage3d";
import { contactShadow, goldMaterial, paint } from "@/lib/stage3d-kit";

const PLACES = ["sea", "city", "mountain", "country", "party"] as const, AIR = ["warm", "mild", "cold"] as const;
type Place = (typeof PLACES)[number]; type Air = (typeof AIR)[number];
/** Colour of the bundle in the case: a warm wardrobe, one tone per kind of piece. */
const TONE: Record<string, string> = { top: "#EADBC2", knit: "#9C5B4A", bottom: "#3E4A63", dress: "#8E2F4C", coat: "#6B5238", swim: "#2F7F8C", shoes: "#2B2226", night: "#C9A6B8", evening: "#1F2A24", scarf: "#C98A3C", linen: "#D8CFBF", bag: "#A9743C" };
type Item = { k: keyof typeof TONE; n: number };

export function packing(place: Place, days: number, air: Air): Item[] {
  const c = (x: number) => Math.max(1, Math.ceil(x)), out: Item[] = [];
  const add = (k: Item["k"], n: number) => { if (n > 0) out.push({ k, n }); };
  add("top", Math.min(9, c(days * (air === "warm" ? 1 : 0.8))));
  add("bottom", Math.min(4, c(days / 3)));
  if (air !== "warm") add("knit", Math.min(4, c(days / (air === "cold" ? 2.5 : 4)))); else if (place !== "sea") add("knit", 1);
  if (place === "sea" || place === "city" || place === "country") add("dress", Math.min(3, c(days / 4)));
  if (place === "sea") add("swim", Math.min(3, c(days / 3)));
  if (place === "party") add("evening", Math.min(3, c(days / 2)));
  if (air !== "warm" || place === "mountain") add("coat", 1);
  if (air === "cold" || place === "mountain") add("scarf", 1);
  add("night", Math.min(2, c(days / 5))); add("linen", Math.min(10, days + 1));
  add("shoes", Math.min(3, place === "party" || days > 4 ? 2 : 1)); add("bag", 1);
  return out;
}

export function Suitcase({ app = false }: { app?: boolean }) {
  const t = useTranslations("Suitcase");
  const [place, setPlace] = useState<Place>("sea"), [air, setAir] = useState<Air>("warm"), [days, setDays] = useState(5);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [shut, setShut] = useState(false), [copied, setCopied] = useState(false), [off, setOff] = useState(false);
  const list = useMemo(() => packing(place, days, air), [place, days, air]), box = useRef<HTMLDivElement>(null);
  const live = useRef({ list, shut, stamp: 0 }); const stamp = `${place}|${days}|${air}`, was = useRef(stamp);
  if (was.current !== stamp) { was.current = stamp; live.current.stamp++; }
  live.current.list = list; live.current.shut = shut;
  useEffect(() => { setDone({}); setShut(false); }, [stamp]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer), gold = goldMaterial(THREE, env, 0.3), world = new THREE.Group(); scene.add(world);
      scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2a1a22, 1.5)); const sun = new THREE.DirectionalLight(0xfff2dc, 2.4); sun.position.set(-3, 6, 4); scene.add(sun);
      const leather = paint(THREE, 256, 256, (x) => { x.fillStyle = "#7A3B2A"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${i % 2 ? "255,200,160" : "20,5,0"},${0.05 + (i % 5) * 0.012})`; x.beginPath(); x.ellipse((i * 97) % 256, (i * 53 + (i >> 4)) % 256, 2.4, 1.4, i, 0, 7); x.fill(); } });
      leather.wrapS = leather.wrapT = THREE.RepeatWrapping; leather.repeat.set(2, 1);
      const hide = new THREE.MeshStandardMaterial({ map: leather, roughness: 0.52, envMap: env, envMapIntensity: 0.35 });
      const silk = new THREE.MeshPhysicalMaterial({ color: 0xc9a27c, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xffe6c0), side: THREE.DoubleSide });
      const strap = new THREE.MeshStandardMaterial({ color: 0x4a2114, roughness: 0.6 });
      const W = 3.1, D = 2.05, H = 0.78, T = 0.06;
      const shell = (h: number) => {
        const g = new THREE.Group(), put = (w: number, hh: number, d: number, x: number, y: number, z: number, m: InstanceType<typeof THREE.Material>) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); k.position.set(x, y, z); g.add(k); };
        put(W, T, D, 0, T / 2, 0, hide); put(W, h, T, 0, h / 2, D / 2 - T / 2, hide); put(W, h, T, 0, h / 2, -D / 2 + T / 2, hide); put(T, h, D, W / 2 - T / 2, h / 2, 0, hide); put(T, h, D, -W / 2 + T / 2, h / 2, 0, hide);
        put(W - 0.14, 0.02, D - 0.14, 0, T + 0.012, 0, silk); put(W - 0.13, h - 0.08, 0.015, 0, h / 2, D / 2 - T - 0.01, silk); put(W - 0.13, h - 0.08, 0.015, 0, h / 2, -D / 2 + T + 0.01, silk); put(0.015, h - 0.08, D - 0.13, W / 2 - T - 0.01, h / 2, 0, silk); put(0.015, h - 0.08, D - 0.13, -W / 2 + T + 0.01, h / 2, 0, silk);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), gold); c.scale.set(1, 0.9, 1); c.position.set(sx * (W / 2 - 0.05), 0.09, sz * (D / 2 - 0.05)); g.add(c); }
        // The straps run only on the outside: under, in front and behind.
        for (const x of [-0.95, 0.95]) { put(0.15, 0.014, D + 0.03, x, -0.006, 0, strap); put(0.15, h, 0.016, x, h / 2, D / 2 + 0.006, strap); put(0.15, h, 0.016, x, h / 2, -D / 2 - 0.006, strap); }
        return g;
      };
      const base = shell(H); world.add(base);
      const hinge = new THREE.Group(); hinge.position.set(0, H, -D / 2); world.add(hinge);
      const lid = shell(0.42); lid.rotation.x = Math.PI; lid.position.set(0, 0.42, D / 2); hinge.add(lid);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 12, 30, Math.PI), hide); handle.rotation.x = Math.PI / 2; handle.position.set(0, H * 0.62, D / 2 + 0.02); world.add(handle);
      for (const x of [-0.95, 0.95]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.05), gold); b.position.set(x, H - 0.12, D / 2 + 0.02); world.add(b); }
      const shade = contactShadow(THREE, 4.8, 3.6, 0.6); shade.position.y = -0.01; world.add(shade);
      // A folded piece: soft edges, a fold line, its colour.
      const cloth = (c: string, w: number, h: number, d: number) => {
        const s = new THREE.Shape(), r = Math.min(h / 2, 0.075); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
        const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 6 }); g.translate(0, 0, -(d - 0.08) / 2);
        const m = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.82, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(c).lerp(new THREE.Color("#fff"), 0.5) }); m.add(new THREE.Mesh(g, mat));
        const fold = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.008, 0.012), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.55) })); fold.position.set(0, h / 2 + 0.03, d * 0.12); m.add(fold); return m;
      };
      type Bundle = { g: InstanceType<typeof THREE.Group>; to: InstanceType<typeof THREE.Vector3>; at: number; y: number; v: number };
      let load: Bundle[] = [], seen = -1, clock = 0, lidAng = 0, yaw = -0.32, push = 0, sx = 0;
      const fill = () => {
        for (const b of load) { world.remove(b.g); b.g.traverse((x) => { const m = x as InstanceType<typeof THREE.Mesh>; m.geometry?.dispose?.(); (m.material as InstanceType<typeof THREE.Material> | undefined)?.dispose?.(); }); }
        load = []; const flat = live.current.list.flatMap((i) => Array.from({ length: Math.min(i.n, i.k === "linen" ? 2 : 4) }, () => i.k)).slice(0, 18);
        const per = 6, layers = Math.ceil(flat.length / per), hh = Math.min(0.2, (H - 0.12) / layers - 0.07);
        flat.forEach((k, i) => { const col = i % 3, row = Math.floor((i % per) / 3), lay = Math.floor(i / per), g = cloth(TONE[k]!, 0.86, hh, 0.84); g.rotation.y = ((i * 37) % 7 - 3) * 0.012; const to = new THREE.Vector3((col - 1) * 0.96, T + 0.06 + hh / 2 + lay * (hh + 0.065), (row - 0.5) * 0.94); g.position.set(to.x, 4.2, to.z); g.visible = false; world.add(g); load.push({ g, to, at: clock + 0.35 + i * 0.13, y: 4.2, v: 0 }); });
      };
      return {
        frame(dt, time) {
          clock = time; if (seen !== live.current.stamp) { seen = live.current.stamp; fill(); }
          for (const b of load) { if (time < b.at && !reduce) continue; b.g.visible = true; if (reduce) b.y = b.to.y; else if (b.y > b.to.y || Math.abs(b.v) > 0.05) { b.v -= 15 * dt; b.y += b.v * dt; if (b.y < b.to.y) { b.y = b.to.y; b.v = Math.abs(b.v) > 1.2 ? -b.v * 0.16 : 0; } } b.g.position.y = b.y; const sq = b.y === b.to.y ? 1 : 1.12; b.g.scale.y += (sq - b.g.scale.y) * 0.25; }
          const want = live.current.shut ? 0 : -1.92; lidAng += (want - lidAng) * (reduce ? 1 : Math.min(1, dt * 3.2)); hinge.rotation.x = lidAng;
          push *= 0.93; sx = Math.max(-0.9, Math.min(0.9, sx + push)); world.rotation.y = yaw + sx + (reduce ? 0 : Math.sin(time * 0.35) * 0.06);
          const far = Math.max(9.3, 8.4 / Math.max(0.45, camera.aspect)), up = 0.55 + Math.min(1, -lidAng / 1.92) * 0.42; camera.position.set(0, far * 0.6, far * 0.84); camera.lookAt(0, up, -0.3);
        },
        drag(dx) { push = dx * 0.0028; },
        dispose() { yaw = 0; },
      };
    }, { fov: 30, fail: () => setOff(true) });
  }, []);
  const total = list.reduce((a, i) => a + i.n, 0), left = list.filter((i) => !done[i.k]).length;
  const text = `${t("listTitle", { place: t(`place.${place}`), days })}\n${list.map((i) => `☐ ${i.n} × ${t(`item.${i.k}` as "item.top")}`).join("\n")}\n\nhouseofvenus.pl`;
  const Title = app ? "h1" : "h2", chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-[15px] transition-colors", on ? "border-gold bg-gold text-[#1A1210]" : app ? "border-white/20" : "border-hairline hover:border-ink");
  return (
    <div className={cn("overflow-hidden rounded-[22px] border lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]", app ? "border-white/12" : "border-hairline")}>
      <div className="relative h-[340px] bg-[radial-gradient(80%_70%_at_50%_25%,#F3E4CC,#C9A887)] sm:h-[460px] lg:h-full lg:min-h-[560px]">
        {!off && <div ref={box} role="img" aria-label={t("title")} className="absolute inset-0" />}
        <button type="button" onClick={() => setShut((v) => !v)} className="absolute bottom-4 left-1/2 min-h-12 -translate-x-1/2 rounded-full bg-[#2A140B] px-6 text-[15px] whitespace-nowrap text-[#FFE9C4] shadow-lg active:scale-95">{shut ? t("open") : t("shut")}</button>
      </div>
      <div className="px-5 py-7 md:px-10 md:py-10">
        <Title className="font-display text-[clamp(2.1rem,4vw,3.2rem)] leading-[0.98]">{t("title")}</Title>
        <p className={cn("mt-3 max-w-md text-[15px] leading-relaxed", app ? "opacity-75" : "text-muted")}>{t("lead")}</p>
        <div role="group" aria-label={t("where")} className="mt-5 flex flex-wrap gap-2">{PLACES.map((p) => <button key={p} type="button" aria-pressed={p === place} onClick={() => setPlace(p)} className={chip(p === place)}>{t(`place.${p}`)}</button>)}</div>
        <div role="group" aria-label={t("weather")} className="mt-3 flex flex-wrap gap-2">{AIR.map((a) => <button key={a} type="button" aria-pressed={a === air} onClick={() => setAir(a)} className={chip(a === air)}>{t(`air.${a}`)}</button>)}</div>
        <label className="mt-5 block"><span className="flex justify-between text-[15px]"><span>{t("days")}</span><b className="font-display text-xl leading-none font-normal text-gold">{days}</b></span><input type="range" min={1} max={14} value={days} onChange={(e) => setDays(Number(e.target.value))} className="mt-2 h-7 w-full accent-[#C9A46A]" /></label>
        <h3 className="mt-5 flex items-baseline justify-between gap-3 font-display text-xl"><span>{t("list")}</span><span className="text-[14px] opacity-60">{t("count", { n: total })}{left < list.length ? ` · ${left ? t("left", { n: left }) : t("ready")}` : ""}</span></h3>
        <ul className={cn("mt-2 divide-y", app ? "divide-white/10" : "divide-hairline")}>
          {list.map((i) => <li key={i.k}><label className="flex min-h-12 cursor-pointer items-center gap-3 py-1.5 text-[16px]"><input type="checkbox" checked={!!done[i.k]} onChange={(e) => setDone((v) => ({ ...v, [i.k]: e.target.checked }))} className="h-5 w-5 shrink-0 accent-[#C9A46A]" /><span aria-hidden className="h-4 w-6 shrink-0 rounded-[4px] shadow-sm ring-1 ring-black/10" style={{ background: TONE[i.k] }} /><span className={cn("min-w-0 flex-1 transition-opacity", done[i.k] && "line-through opacity-45")}>{t(`item.${i.k}` as "item.top")}</span><span className="tabular-nums opacity-70">×{i.n}</span></label></li>)}
        </ul>
        <button type="button" onClick={async () => { if (navigator.share) { await navigator.share({ text }).catch(() => {}); return; } await navigator.clipboard?.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }} className={cn("mt-5 min-h-12 rounded-full border px-6 text-[15px]", app ? "border-white/30" : "border-ink hover:bg-ink hover:text-bg")}>{copied ? t("copied") : t("send")}</button>
      </div>
    </div>
  );
}
