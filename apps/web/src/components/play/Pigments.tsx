"use client";
// 3D idea 66 (23/12): bowls of pigment around a mortar. A tap adds a spoon; the powders mix as real colours do (they darken, they do not turn grey).
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type * as T from "three";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { cn } from "@/lib/cn";
import { mountStage, studioLight } from "@/lib/stage3d";
import { contactShadow } from "@/lib/stage3d-kit";
import { PALETTES } from "@/lib/style";

const EXTRA = ["#E9E1D0", "#D9A441", "#1D1A22"];
const lin = (h: string) => [1, 3, 5].map((i) => Math.max(0.004, (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2));
const hex = (c: number[]) => `#${c.map((v) => Math.round(Math.min(1, v) ** (1 / 2.2) * 255).toString(16).padStart(2, "0")).join("")}`;
/** Pigments absorb light: the mean of the logarithms, weighted by the spoons. */
const blend = (l: string[], n: number[]) => { const s = n.reduce((a, b) => a + b, 0); return s ? hex([0, 1, 2].map((k) => Math.exp(l.reduce((a, h, i) => a + Math.log(lin(h)[k]!) * n[i]!, 0) / s))) : null; };
const gap = (a: string, b: string) => { const x = lin(a).map((v) => v ** 0.45), y = lin(b).map((v) => v ** 0.45); return Math.hypot(x[0]! - y[0]!, x[1]! - y[1]!, x[2]! - y[2]!); };

const CLOTH = ["silk", "velvet", "wool", "leather"] as const;
/** Three companions of a colour: the opposite, softened; the neighbour; a light neutral with a breath of it. */
function mate(h: string): string[] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number], M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, L = (M + m) / 2, H = d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 30, S = d ? d / (1 - Math.abs(2 * L - 1)) : 0.1;
  const hsl = (a: number, s: number, l: number) => { const k = (n: number) => (n + (((a % 360) + 360) % 360) / 30) % 12, q = s * Math.min(l, 1 - l), f = (n: number) => Math.round((l - q * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))) * 255).toString(16).padStart(2, "0"); return `#${f(0)}${f(8)}${f(4)}`; };
  return [hsl(H + 172, Math.min(0.5, S * 0.7 + 0.08), Math.max(0.24, Math.min(0.66, 1 - L))), hsl(H + 28, Math.min(0.7, S), Math.max(0.28, Math.min(0.72, L + (L > 0.5 ? -0.18 : 0.18)))), hsl(H, Math.min(0.28, S * 0.4), 0.9)];
}

export function Pigments() {
  const t = useTranslations("Pigments"), ts = useTranslations("Signs");
  const { chart, ready } = useMyChart();
  const [sign, setSign] = useState<Sign>("libra"), [mine, setMine] = useState(false), [n, setN] = useState([0, 0, 0, 0, 0, 0]), [off, setOff] = useState(false);
  useLayoutEffect(() => { if (chart && !mine) setSign(chart.venus.sign); }, [chart, mine]);
  const list = [...PALETTES[sign], ...EXTRA].slice(0, 6) as string[], total = n.reduce((a, b) => a + b, 0), out = blend(list, n);
  const add = (i: number) => setN((v) => (v.reduce((a, b) => a + b, 0) >= 12 ? v : v.map((x, k) => (k === i ? x + 1 : x))));
  const near = out ? (SIGNS as readonly Sign[]).flatMap((s) => PALETTES[s].map((c) => ({ s, c, d: gap(c, out) }))).sort((a, b) => a.d - b.d)[0]! : null;
  const [cloth, setCloth] = useState<(typeof CLOTH)[number]>("silk"), [name, setName] = useState(""), [saved, setSaved] = useState<string[]>([]), [copied, setCopied] = useState(""), past = useRef<number[][]>([]), face = useRef<HTMLSpanElement>(null);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem("hov.tints") ?? "[]"); if (Array.isArray(v)) setSaved(v.filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 12)); } catch { /* nothing kept */ } }, []);
  const box = useRef<HTMLDivElement>(null), live = useRef({ list, out, total }), tap = useRef(add); live.current = { list, out, total }; tap.current = add;
  useEffect(() => {
    const el = box.current; if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      scene.environment = studioLight(THREE, renderer); const key = new THREE.DirectionalLight("#fff1da", 1.7); key.position.set(-2.5, 5, 3); scene.add(key);
      const all = new THREE.Group(); scene.add(all); let was = 0; const wide = () => { const k = Math.max(1, 1.24 / Math.max(0.6, camera.aspect)); camera.position.set(0, 3.5 * k, 4.1 * k); camera.lookAt(0, -0.1, 0.05); };
      const clay = new THREE.MeshPhysicalMaterial({ color: "#efe4d3", roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, side: THREE.DoubleSide }), stone = new THREE.MeshStandardMaterial({ color: "#5b5560", roughness: 0.75, side: THREE.DoubleSide });
      const bowl = (r: number, h: number, m: T.Material) => new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.42, 0], [0.5, 0.05], [0.82, 0.45], [0.98, 0.92], [1, 1], [0.94, 1], [0.9, 0.9], [0.74, 0.46], [0.4, 0.16], [0, 0.12]].map(([a, b]) => new THREE.Vector2(a! * r, b! * h)), 56), m);
      // The heap: a cone of powder, softened and grainy.
      const heap = (r: number, h: number) => { const g = new THREE.CircleGeometry(r, 72, 0, Math.PI * 2), ring = new THREE.RingGeometry(0.0001, r, 72, 26); g.dispose(); ring.rotateX(-Math.PI / 2); const p = ring.attributes.position!; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x, z) / r, a = Math.atan2(z, x); p.setY(i, h * (Math.exp(-q * q * 3.2) - 0.04) * (1 + 0.1 * Math.sin(a * 3 + q * 5)) + (Math.sin(x * 91 + z * 57) + Math.sin(x * 47 - z * 113)) * 0.0035); } ring.computeVertexNormals(); return ring; };
      const powder = () => new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.DoubleSide }), spots: { g: T.Group; m: T.MeshStandardMaterial; h: T.Mesh }[] = [];
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2, g = new THREE.Group(), m = powder(), h = new THREE.Mesh(heap(0.35, 0.3), m); h.position.y = 0.2; g.add(bowl(0.43, 0.32, clay), h); g.position.set(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.22); g.userData.i = i; const s = contactShadow(THREE, 1.25, 1.25, 0.42); s.position.y = -0.005; g.add(s); all.add(g); spots.push({ g, m, h }); }
      const mor = new THREE.Group(), mm = powder(), mh = new THREE.Mesh(heap(0.6, 0.34), mm); mh.position.y = 0.26; const ms = contactShadow(THREE, 2, 2, 0.5); ms.position.y = -0.005; mor.add(bowl(0.72, 0.52, stone), mh, ms); all.add(mor);
      const pestle = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.85, 8, 24), stone); pestle.geometry.translate(0, 0.5, 0); pestle.position.set(0.12, 0.3, 0); all.add(pestle);
      const dust = Array.from({ length: 46 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), powder()); m.visible = false; m.userData = { t: 9 }; all.add(m); return m; });
      const ray = new THREE.Raycaster(), v = new THREE.Vector2(), goal = new THREE.Color("#5b5560"); let spin = 0, held = false;
      const throwDust = (i: number) => { const s = spots[i]!.g.position; let k = 0; for (const p of dust) if (p.userData.t > 1 && k++ < 14) { p.userData = { t: -Math.random() * 0.18, x: s.x, z: s.z, dx: (Math.random() - 0.5) * 0.5, dz: (Math.random() - 0.5) * 0.4, h: 0.7 + Math.random() * 0.4 }; (p.material as T.MeshStandardMaterial).color.copy(spots[i]!.m.color); } spin = 1.5; };
      return {
        frame: (dt, now) => {
          if (camera.aspect !== was) { was = camera.aspect; wide(); }
          const L = live.current; L.list.forEach((c, i) => spots[i]!.m.color.lerp(goal.set(c), Math.min(1, dt * 5)));
         
          const on = Math.min(1, L.total / 5); mh.scale.set(1, 0.25 + on * 0.85, 1); mh.position.y = 0.17 + on * 0.1; goal.set(L.out ?? "#4b4650"); mm.color.lerp(goal, Math.min(1, dt * 2.2));
          spin = Math.max(0, spin - dt); const w = reduce ? 0.6 : now * (spin > 0 ? 6 : 0.0) + 0.6; pestle.rotation.set(0.42 * Math.sin(w), 0, -0.52 * Math.cos(w)); mh.rotation.y += spin > 0 ? dt * 3 : 0;
          for (const p of dust) { const q = p.userData; if (q.t > 1) { p.visible = false; continue; } q.t += dt * 1.9; const e = Math.max(0, q.t); p.visible = q.t > 0; p.position.set(q.x * (1 - e) + q.dx * e * (1 - e) * 2 + q.dx * 0.4 * e, 0.42 + Math.sin(e * Math.PI) * q.h, q.z * (1 - e) + q.dz * 0.4 * e); }
          all.rotation.y = reduce ? 0 : Math.sin(now * 0.22) * 0.07;
        },
        point: (x, y, down) => { if (!down || held) return; held = true; v.set(x, y); ray.setFromCamera(v, camera); const hit = ray.intersectObjects(spots.map((s) => s.g), true)[0]; let o: T.Object3D | null = hit?.object ?? null; while (o && o.userData.i === undefined) o = o.parent; if (o) { throwDust(o.userData.i as number); tap.current(o.userData.i as number); } },
        release: () => { held = false; },
      };
    }, { fov: 34, z: 4, fail: () => setOff(true) });
  }, []);
  const undo = () => setN(() => { const h = past.current.pop(); return h ?? n; });
  const go = (i: number, d: 1 | -1) => { past.current = [...past.current.slice(-20), n]; if (d > 0) add(i); else setN((v) => v.map((x, k) => (k === i ? Math.max(0, x - 1) : x))); };
  const keep = () => { if (!out) return; const v = [out, ...saved.filter((c) => c !== out)].slice(0, 12); setSaved(v); try { localStorage.setItem("hov.tints", JSON.stringify(v)); } catch { /* storage blocked */ } };
  const mates = out ? mate(out) : [];
  const save = () => {
    if (!out) return; const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const x = c.getContext("2d")!, serif = getComputedStyle(face.current!).fontFamily;
    x.fillStyle = "#F7F1E6"; x.fillRect(0, 0, 1080, 1350); x.fillStyle = out; x.fillRect(70, 70, 940, 760); mates.forEach((m, k) => { x.fillStyle = m; x.fillRect(70 + k * 320, 860, 300, 170); });
    x.fillStyle = "#2A1A1F"; x.textAlign = "left"; x.font = `400 76px ${serif}`; x.fillText(name.trim() || t("mine"), 70, 1150); x.font = `400 34px ${serif}`; x.fillText(`${out.toUpperCase()} · ${ts(sign)}`, 70, 1205); x.fillStyle = "#A9793B"; x.fillText("House of Venus", 70, 1285);
    const a = document.createElement("a"); a.href = c.toDataURL("image/jpeg", 0.93); a.download = "house-of-venus-tint.jpg"; a.click();
  };
  const pill = "min-h-11 rounded-full border border-ink/40 px-5 text-[14px] disabled:opacity-40";
  return (
    <div data-sign-wait={ready ? undefined : ""} className="overflow-hidden rounded-[22px] border border-hairline">
      <div className="grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {!off && <div ref={box} role="img" aria-label={t("title")} className="h-[360px] bg-[radial-gradient(80%_80%_at_50%_30%,#f3e9da,#c9b79f)] md:h-auto md:min-h-[540px]" />}
        <div className="p-6 md:p-10">
          <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{t("lead")}</p>
          <label className="mt-5 block max-w-xs"><span className="block text-sm text-muted">{t("sign")}</span><select value={sign} onChange={(e) => { setMine(true); setSign(e.target.value as Sign); past.current = []; setN([0, 0, 0, 0, 0, 0]); }} className="h-12 w-full border-b border-ink bg-bg text-lg focus:outline-none">{SIGNS.map((s) => <option key={s} value={s}>{ts(s)}</option>)}</select></label>
          <ul aria-label={t("bowls")} className="mt-5 grid max-w-sm grid-cols-3 gap-x-4 gap-y-3">{list.map((c, i) => (
            <li key={`${c}${i}`} className="flex items-center justify-between gap-1 rounded-full border border-hairline p-1"><button type="button" disabled={!n[i]} onClick={() => go(i, -1)} aria-label={t("less", { n: i + 1 })} className="grid h-9 w-7 place-items-center text-lg disabled:opacity-25">−</button><button type="button" disabled={total >= 12} onClick={() => go(i, 1)} aria-label={t("add", { n: i + 1 })} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/15 text-[15px] font-medium text-white transition [text-shadow:0_1px_3px_#000] active:scale-90" style={{ background: c }}>{n[i] || "+"}</button><span className="w-1" /></li>))}</ul>
          <div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={!past.current.length} onClick={undo} className={pill}>{t("undo")}</button><button type="button" disabled={!total} onClick={() => { past.current = [...past.current, n]; setN([0, 0, 0, 0, 0, 0]); }} className={pill}>{t("clean")}</button><button type="button" onClick={() => { past.current = [...past.current, n]; const v = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < 5; k++) v[Math.floor(Math.random() * (k < 3 ? 3 : 6))]!++; setN(v); }} className={pill}>{t("luck")}</button></div>
          {!out && <p className="mt-6 text-[15px] text-muted">{t("empty")}</p>}
          {out && near && <div aria-live="polite" className="mt-6 flex items-center gap-4"><span className="h-16 w-16 shrink-0 rounded-2xl border border-ink/10 transition-colors duration-700" style={{ background: out }} /><div className="min-w-0"><p className="text-[16px] leading-snug">{t("near", { sign: ts(near.s) })}</p><button type="button" onClick={() => void navigator.clipboard?.writeText(out.toUpperCase()).then(() => setCopied(out), () => {})} className="min-h-9 text-[14px] text-muted underline underline-offset-4">{copied === out ? t("copied") : `${out.toUpperCase()} · ${t("copy")}`}</button></div></div>}
        </div>
      </div>
      {out && (
        <div className="grid gap-8 border-t border-hairline p-6 md:grid-cols-[260px_minmax(0,1fr)] md:p-10">
          <svg viewBox="0 0 240 300" role="img" aria-label={t("dress")} className="mx-auto w-full max-w-[240px]">
            <defs><linearGradient id="pg-s" x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset=".28" stopColor="#fff" stopOpacity={cloth === "silk" ? 0.5 : cloth === "leather" ? 0.34 : 0.1} /><stop offset=".5" stopColor="#000" stopOpacity=".06" /><stop offset=".72" stopColor="#fff" stopOpacity={cloth === "silk" ? 0.32 : cloth === "leather" ? 0.5 : 0.06} /><stop offset="1" stopColor="#000" stopOpacity=".36" /></linearGradient>
              <filter id="pg-n" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency={cloth === "wool" ? "0.35 0.5" : cloth === "velvet" ? "0.9" : "0.04 0.02"} numOctaves="3" /><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.9 0 0 0 -0.28" /><feComposite in2="SourceGraphic" operator="in" /></filter></defs>
            {(() => { const p = "M84 20C92 40 148 40 156 20L176 30C172 66 158 84 158 108C172 160 196 226 208 280C160 296 80 296 32 280C44 226 68 160 82 108C82 84 68 66 64 30Z"; return <><path d={p} fill={out} style={{ transition: "fill .7s" }} /><path d={p} fill="url(#pg-s)" /><path d={p} filter="url(#pg-n)" fill="#000" opacity={cloth === "silk" ? 0.12 : 0.34} /><path d="M82 108Q120 118 158 108M96 116C88 170 72 230 66 286M120 116V291M144 116C152 170 168 230 174 286" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="1.4" /></>; })()}
          </svg>
          <div>
            <div role="group" aria-label={t("cloth")} className="flex flex-wrap gap-2">{CLOTH.map((c) => <button key={c} type="button" aria-pressed={cloth === c} onClick={() => setCloth(c)} className={cn("min-h-11 rounded-full border px-5 text-[14px]", cloth === c ? "border-ink bg-ink text-bg" : "border-hairline")}>{t(`c.${c}`)}</button>)}</div>
            <p className="mt-6 text-[14px] text-muted">{t("mates")}</p>
            <div className="mt-2 grid max-w-md grid-cols-3 gap-3">{mates.map((m, k) => <div key={k}><span className="block h-16 rounded-xl border border-ink/10 transition-colors duration-700" style={{ background: m }} /><span className="mt-1.5 block text-[14px] leading-snug">{t(`m.${k}` as "m.0")}</span></div>)}</div>
            <label className="mt-6 block max-w-sm"><span className="block text-sm text-muted">{t("name")}</span><input value={name} maxLength={28} placeholder={t("ph")} onChange={(e) => setName(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg placeholder:text-muted/60 focus:outline-none" /></label>
            <div className="mt-5 flex flex-wrap gap-2"><button type="button" onClick={save} className="min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg">{t("save")}</button><button type="button" onClick={keep} className="min-h-12 rounded-full border border-ink px-7 text-[15px]">{t("keep")}</button></div>
            <span ref={face} aria-hidden className="absolute font-display opacity-0">A</span>
          </div>
        </div>
      )}
      {saved.length > 0 && <div className="flex flex-wrap items-center gap-2 border-t border-hairline px-6 py-5 md:px-10"><span className="mr-2 text-[14px] text-muted">{t("saved")}</span>{saved.map((c) => <span key={c} title={c.toUpperCase()} className="h-9 w-9 rounded-full border border-ink/15" style={{ background: c }} />)}<button type="button" onClick={() => { setSaved([]); try { localStorage.removeItem("hov.tints"); } catch { /* storage blocked */ } }} className="ml-1 min-h-9 text-[14px] text-muted underline underline-offset-4">{t("forget")}</button></div>}
    </div>
  );
}
