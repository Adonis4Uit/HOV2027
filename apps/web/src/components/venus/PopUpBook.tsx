"use client";
// 3D idea 73, made again on 23/12: a real pop-up book. Every leaf turns with the finger or with the arrows; the paper scenes are
// folded sheets glued to two pages, so they stand up and lie down by the angle between them, exactly as in a book of paper.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { cn } from "@/lib/cn";
import { GUIDE_LOOKS } from "@/lib/imagery";
import { lightUrl } from "@/lib/light-img";
import { coverArt, pageArt, scene, SCENES, type BookStuff, type Piece } from "@/lib/popup-art";
import { mountStage } from "@/lib/stage3d";
import { fitDistance } from "@/lib/stage3d-kit";
import { PALETTES } from "@/lib/style";
import { PlayMark } from "@/components/ui/PlayMark";

const GLYPH = [..."♈♉♊♋♌♍♎♏♐♑♒♓"], PW = 1.5, PD = 2.3, D = Math.PI / 180, N = SCENES.length;
type Hands = { to: (p: number) => void };

export function PopUpBook({ sign: fixed }: { sign?: Sign }) {
  const t = useTranslations("PopUpBook"), ts = useTranslations("Signs"), st = useTranslations("Style"), tt = useTranslations("SignTapestry"), tg = useTranslations("GuideSigns"), tr = useTranslations("SignRitual");
  const [sign, setSign] = useState<Sign>(fixed ?? "taurus"), [page, setPage] = useState(0), [play, setPlay] = useState(false), [off, setOff] = useState(false), [touched, setTouched] = useState(false);
  const box = useRef<HTMLDivElement>(null), hands = useRef<Hands | null>(null), told = useRef<(p: number) => void>(() => {});
  useEffect(() => { if (fixed) setSign(fixed); }, [fixed]);
  told.current = setPage;
  const title = ts(sign);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const look = GUIDE_LOOKS[sign]!, img = new Image(); img.crossOrigin = "anonymous";
    const stuff: BookStuff = { sign, glyph: `${GLYPH[SIGNS.indexOf(sign)]}\uFE0E`, c: PALETTES[sign], photo: null, element: ELEMENT_OF[sign] };
    return mountStage(el, ({ THREE, scene: world, camera, renderer, reduce }) => {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const book = new THREE.Group(); world.add(book);
      world.add(new THREE.HemisphereLight(0xfff6e6, 0xb48a5e, 1.55));
      const sun = new THREE.DirectionalLight(0xfff0d8, 2.5); sun.position.set(-1.9, 4.2, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0009; sun.shadow.normalBias = 0.012;
      Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 10 }); world.add(sun);
      const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.3, color: 0x3a1d0c })); table.rotation.x = -Math.PI / 2; table.position.y = -0.1; table.receiveShadow = true; world.add(table);
      const tex = (W: number, H: number, f: (x: CanvasRenderingContext2D, W: number, H: number) => void) => { const c = document.createElement("canvas"); c.width = W; c.height = H; f(c.getContext("2d")!, W, H); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; };
      /** A cut-out: the drawing, on a white edge of paper as thick as the scissors left it. */
      const cut = (p: Piece) => {
        const W = 1024, H = Math.round((W * p.h) / (2 * p.w)), pad = 12, art = document.createElement("canvas"); art.width = W; art.height = H;
        const a = art.getContext("2d")!; a.translate(pad, pad); a.scale((W - 2 * pad) / W, (H - pad) / H); a.beginPath(); a.rect(0, 0, W, H); a.clip(); p.draw(a, W, H);
        return tex(W, H, (x) => {
          const flat = document.createElement("canvas"); flat.width = W; flat.height = H; const f = flat.getContext("2d")!; f.drawImage(art, 0, 0); f.globalCompositeOperation = "source-in"; f.fillStyle = "#fbf5e8"; f.fillRect(0, 0, W, H);
          for (let i = 0; i < 16; i++) x.drawImage(flat, Math.cos((i / 16) * 6.283) * (pad - 3), Math.sin((i / 16) * 6.283) * (pad - 3));
          x.drawImage(art, 0, 0);
        });
      };
      type Half = { m: import("three").Mesh; side: 1 | -1 };
      type Pop = { p: Piece; halves: Half[]; wob: number };
      const make = (p: Piece): Pop => {
        const map = cut(p), halves: Half[] = [];
        for (const side of [1, -1] as const) {
          const g = new THREE.PlaneGeometry(p.w, p.h); g.translate(p.w / 2, p.h / 2, 0);
          // Local x runs from the fold outwards; the picture is split in two along the fold.
          const uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + side * uv.getX(i) * 0.5);
          const front = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.92, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
          const m = new THREE.Mesh(g, front); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; halves.push({ m, side });
        }
        return { p, halves, wob: 0 };
      };
      const G = new THREE.Vector3(), C = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Vector3(), O = new THREE.Vector3();
      /** Stands the piece between two pages at angles a1 (right) and a2 (left), measured from the right one lying flat. */
      const stand = (q: Pop, a1: number, a2: number) => {
        const { p } = q, th = Math.max(0.0001, a2 - a1), mid = (a1 + a2) / 2, beta = p.b * D, z0 = p.z * (PD / 2);
        // It lies down towards the reader when there is room on the page, otherwise towards the back: closed, nothing sticks out.
        const s = z0 + p.h < PD / 2 - 0.03 ? -1 : 1, psi = -s * Math.atan((Math.cos(beta) / Math.sin(beta)) * Math.cos(th / 2)) + q.wob;
        // The fold: in the plane halfway between the pages, square to both lines of glue.
        M.set(Math.cos(mid), Math.sin(mid), 0); C.set(M.x * Math.cos(psi), M.y * Math.cos(psi), Math.sin(psi)); O.set(0, 0.012, z0);
        for (const { m, side } of q.halves) {
          const a = side > 0 ? a1 : a2; G.set(Math.cos(a) * Math.cos(beta), Math.sin(a) * Math.cos(beta), s * Math.sin(beta));
          Z.crossVectors(G, C).normalize(); m.matrix.makeBasis(G, C, Z).setPosition(O);
        }
      };
      const paper = (map: import("three").Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
      const pageR = paper(tex(700, 1073, (x, W, H) => pageArt(x, W, H, stuff, true))), pageL = paper(tex(700, 1073, (x, W, H) => pageArt(x, W, H, stuff, false)));
      const leather = paper(tex(900, 1380, (x, W, H) => coverArt(x, W, H, stuff, title))); leather.roughness = 0.55;
      const hide = new THREE.MeshStandardMaterial({ color: new THREE.Color(stuff.c[0]!).lerp(new THREE.Color("#1a0a10"), 0.45), roughness: 0.6 });
      const edge = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 1, map: tex(16, 64, (x) => { for (let i = 0; i < 64; i++) { x.fillStyle = i % 3 ? "#efe3ca" : "#c9b58f"; x.fillRect(0, i, 16, 1); } }) });
      // The two boards of the cover, and the blocks of pages on them: they get thinner and thicker as the leaves pass.
      const board = (s: 1 | -1) => { const b = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.07, 0.035, PD + 0.12), hide); b.geometry.translate(s * (PW + 0.07) / 2, -0.0175, 0); b.castShadow = b.receiveShadow = true; return b; };
      const right = board(1); right.position.y = -0.062; book.add(right);
      const front = new THREE.Group(), fb = board(1); front.add(fb); book.add(front); // hinged on the spine: the cover
      const face = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.07, PD + 0.12), leather); face.rotation.x = -Math.PI / 2; face.position.set((PW + 0.07) / 2, 0.002, 0); face.receiveShadow = true; front.add(face);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, PD + 0.12), hide); spine.position.set(0, -0.08, 0); spine.receiveShadow = true; book.add(spine);
      const block = () => { const b = new THREE.Mesh(new THREE.BoxGeometry(PW, 1, PD), edge); b.castShadow = b.receiveShadow = true; book.add(b); return b; };
      const br = block(), bl = block();
      const flat = (mat: import("three").Material, s: 1 | -1) => { const g = new THREE.PlaneGeometry(PW, PD); g.rotateX(-Math.PI / 2); g.translate(s * PW / 2, 0, 0); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; book.add(m); return m; };
      const pr = flat(pageR, 1), pl = flat(pageL, -1);
      // The leaf that turns: its front is a right page, its back a left one; its outer half bends in the air.
      const SEG = 18, leafGeo = (flip: boolean) => { const g = new THREE.PlaneGeometry(PW, PD, SEG, 1); g.rotateX(-Math.PI / 2); g.translate(PW / 2, 0, 0); if (flip) { const u = g.attributes.uv!; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } return g; };
      const la = new THREE.Mesh(leafGeo(false), pageR.clone()), lb = new THREE.Mesh(leafGeo(true), pageL.clone()); (la.material as import("three").Material).side = THREE.FrontSide; (lb.material as import("three").Material).side = THREE.BackSide; la.castShadow = true; la.receiveShadow = lb.receiveShadow = true; const leaf = new THREE.Group(); leaf.add(la, lb); book.add(leaf);
      const bend = (phi: number) => { for (const m of [la, lb]) { const p = m.geometry.attributes.position!; for (let i = 0; i < p.count; i++) { const r = ((i % (SEG + 1)) / SEG) * PW, k = Math.max(0, r / PW - 0.42) / 0.58, a = phi + Math.sin(phi) * k * k * 0.42 * lean; p.setXY(i, Math.cos(phi) * Math.min(r, 0.42 * PW) + Math.cos(a) * Math.max(0, r - 0.42 * PW), Math.sin(phi) * Math.min(r, 0.42 * PW) + Math.sin(a) * Math.max(0, r - 0.42 * PW)); } p.needsUpdate = true; m.geometry.computeVertexNormals(); } };
      let lean = -1;
      const pops: (Pop[] | null)[] = SCENES.map(() => null), group = SCENES.map(() => { const g = new THREE.Group(); g.visible = false; book.add(g); return g; });
      /** Scenes are cut out when they are needed (and the next one a little before), so the book starts at once. */
      const ready = (i: number) => { if (i < 0 || i >= N || pops[i]) return; pops[i] = scene(SCENES[i]!, stuff).map(make); pops[i]!.forEach((q) => q.halves.forEach((h) => group[i]!.add(h.m))); };
      img.onload = () => { stuff.photo = img; [0, N - 1].forEach((i) => { if (!pops[i]) return; group[i]!.clear(); pops[i] = null; ready(i); }); };
      img.src = lightUrl(typeof look === "string" ? look : look.src, 640);
      // `pos`: 0 the book is closed, 1…N the scenes. It follows a turn (with its own time) or the finger.
      let pos = 0, last = 0, from = 0, goal = 0, k = 1, dur = 1, held = false, moved = 0, sayd = -1, kick = 0, swing = 0, hint = 0, mx = 0; let queue = 0;
      const turnTo = (p: number) => { from = pos; goal = Math.max(0, Math.min(N, p)); k = 0; dur = reduce ? 0.01 : 0.95 + 0.6 * Math.min(2, Math.abs(goal - from)); };
      hands.current = { to: (p) => { const near = Math.round(pos); if (Math.abs(p - near) > 1) { queue = p; turnTo(near + Math.sign(p - near)); } else { queue = 0; turnTo(p); } } };
      const lay = () => {
        const i = Math.min(N - 1, Math.floor(pos)), f = pos - i, phi = Math.min(Math.PI, f * Math.PI), moving = f > 0.0001 && f < 0.9999, cover = i === 0;
        const thin = 0.008, tr2 = 0.012 + 0.05 * (1 - Math.min(N, pos) / N), tl = 0.012 + 0.05 * (Math.max(0, pos - 1) / N);
        // The front board: closed on the right, then open flat on the left.
        const open = cover ? phi : Math.PI; front.rotation.z = open; front.position.y = cover ? 0.048 * (1 - f) - 0.05 * f : -tl - 0.038; // turned over, its thickness is on the other side
        br.scale.y = tr2; br.position.set(PW / 2, 0.0 - tr2 / 2, 0); pr.position.y = 0.002; bl.visible = pl.visible = !cover; bl.scale.y = tl; bl.position.set(-PW / 2, -tl / 2, 0); pl.position.y = 0.002;
        right.position.y = -tr2 - 0.001; spine.position.y = -0.075;
        leaf.visible = moving && !cover || cover && moving; leaf.position.y = thin / 2; if (leaf.visible) bend(cover ? Math.max(0.02, phi - 0.02) : phi);
        la.visible = !cover; // under the cover only its inner side is seen
        for (let s = 0; s < N; s++) group[s]!.visible = false;
        // Scene s stands on spread s + 1. While leaf i turns, the old scene folds between it and the left page, the new one opens on the right.
        const old = i - 1, fresh = i; ready(fresh); if (!moving) ready(fresh);
        const put = (s: number, a1: number, a2: number) => { if (s < 0 || s >= N || !pops[s] || a2 - a1 < 0.03) return; group[s]!.visible = true; pops[s]!.forEach((q, n) => { q.wob = swing * Math.sin(kick * 13 + n * 0.9) * Math.exp(-kick * 3.4) * (a2 - a1 > 3 ? 1 : 0); stand(q, a1, a2); }); };
        if (moving) { put(old, phi, Math.PI); put(fresh, 0, phi); } else put(Math.round(pos) - 1, 0, Math.PI);
      };
      const D0 = new THREE.Vector3(0, 0.36, 0.06);
      return {
        drag(dx) { held = true; moved += Math.abs(dx); hint = 9; k = 1; queue = 0; pos = Math.max(0, Math.min(N, pos - dx / ((el.clientWidth || 400) * 0.62))); },
        point(x) { mx = x; },
        release() {
          if (moved < 7) { const p = Math.round(pos); hands.current?.to(mx > 0 || p === 0 ? p + 1 : p - 1); hint = 9; } else turnTo(Math.round(pos + Math.sign(pos - Math.round(last)) * 0.18));
          held = false; moved = 0;
        },
        frame(dt, time) {
          if (time > 0.5 && pos === 0 && goal === 0 && k >= 1 && !held && hint < 9) { hint = 9; turnTo(1); } // the book opens by itself when it is met
          if (!held && k < 1) { k = Math.min(1, k + dt / dur); const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; pos = from + (goal - from) * e; if (k >= 1) { pos = goal; kick = 0; swing = 0.05; if (queue && queue !== goal) { const q = queue; turnTo(goal + Math.sign(q - goal)); if (goal === q) queue = 0; } } }
          kick += dt; if (!held && Math.abs(pos - Math.round(pos)) < 0.001) last = pos;
          lay();
          const say = Math.round(pos); if (say !== sayd) { sayd = say; told.current(say); if (say < N) window.setTimeout(() => ready(say), 500); }
          // Closed, the book lies in the middle; open, the spine does.
          const o = Math.min(1, pos), s = o * o * (3 - 2 * o); book.position.x = -(PW / 2) * (1 - s); book.rotation.y = (1 - s) * 0.16 + (reduce ? 0 : Math.sin(time * 0.4) * 0.018);
          const d = fitDistance(camera, 3.75 - 1.2 * (1 - s), 2.75, 1.03), el2 = (34 + 14 * (1 - s)) * D; camera.position.set(mx * 0.12, D0.y + Math.sin(el2) * d, D0.z + Math.cos(el2) * d); camera.lookAt(0, D0.y, D0.z);
        },
        dispose() { hands.current = null; img.onload = null; },
      };
    }, { fov: 30, fail: () => setOff(true) });
  }, [sign, title]);
  const go = (p: number) => { setTouched(true); hands.current?.to(p); if (!hands.current) setPage(p); };
  useEffect(() => {
    if (!play) return;
    const id = window.setInterval(() => { setPage((p) => { if (p >= N) { setPlay(false); return p; } hands.current?.to(p + 1); return p; }); }, 6500);
    return () => window.clearInterval(id);
  }, [play]);
  const at = page - 1, key = SCENES[at];
  const words: Record<(typeof SCENES)[number], [string, string]> = {
    essence: [st(`${sign}.archetype`), st(`${sign}.essence`)], myth: [t("p.myth"), tt(`story.${sign}`)], fabrics: [t("p.fabrics"), st(`${sign}.fabrics`)], lines: [t("p.lines"), tg(`${sign}.silhouettes`)],
    colours: [t("p.colours"), t("coloursText")], stone: [t("p.stone"), tr(`${sign}.stone`)], signature: [t("p.signature"), st(`${sign}.signature`)],
  };
  const round = "grid h-13 w-13 shrink-0 place-items-center rounded-full border border-[#2A1A14]/40 text-[18px] transition-colors hover:bg-[#2A1A14]/10 disabled:opacity-30";
  return (
    <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(80%_60%_at_50%_24%,#f8eddb,#cfb594)] text-[#2A1A14]">
      <div className="px-6 pt-8 text-center md:pt-12"><h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title", { sign: title })}</h2>
        {!fixed && <label className="mt-4 inline-block"><span className="sr-only">{t("sign")}</span><select value={sign} onChange={(e) => { setPlay(false); setPage(0); setSign(e.target.value as Sign); }} className="h-12 rounded-full border border-[#2A1A14]/30 bg-transparent px-5 text-[16px]">{SIGNS.map((s) => <option key={s} value={s}>{ts(s)}</option>)}</select></label>}</div>
      <div className="relative mx-auto h-[min(92vw,430px)] w-full max-w-[1000px] md:h-[600px]">
        {!off && <div ref={box} role="img" aria-label={t("title", { sign: title })} className="absolute inset-0" />}
      </div>
      <div className="mx-auto max-w-xl px-6 pb-9 text-center md:pb-12">
        {!touched && !off && <p aria-hidden className="mb-3 flex items-center justify-center gap-2 text-[14px] text-[#2A1A14]/70"><span className="motion-safe:animate-[hov-nudge_1.6s_ease-in-out_infinite]">←</span>{t("swipe")}<span className="motion-safe:animate-[hov-nudge_1.6s_ease-in-out_infinite_reverse]">→</span></p>}
        <div key={`${sign}${page}`} aria-live="polite" className="min-h-36 animate-[hov-fade-in_.6s_both]">
          <p className="font-display text-[1.7rem] leading-tight">{key ? words[key][0] : t("cover")}</p><p className="mt-2 text-[17px] leading-relaxed">{key ? words[key][1] : t("coverText")}</p>
          {key === "colours" && <div aria-hidden className="mx-auto mt-3 flex h-6 max-w-[260px] overflow-hidden rounded-full ring-1 ring-black/15">{PALETTES[sign].map((x) => <span key={x} className="flex-1" style={{ background: x }} />)}</div>}
        </div>
        <div className="mt-4 flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 0} onClick={() => { setPlay(false); go(page - 1); }} aria-label={t("prev")} className={round}>←</button>
          <span className="flex">{[...Array(N + 1)].map((_, i) => <button key={i} type="button" onClick={() => { setPlay(false); go(i); }} aria-label={i ? words[SCENES[i - 1]!][0] : t("cover")} aria-current={i === page ? "step" : undefined} className="grid h-11 w-6 place-items-center"><span className={cn("rounded-full transition-all", i === page ? "h-3 w-3 bg-[#7A2338]" : "h-2 w-2 bg-[#2A1A14]/30")} /></button>)}</span>
          <button type="button" disabled={page >= N} onClick={() => { setPlay(false); go(page + 1); }} aria-label={t("next")} className={round}>→</button>
        </div>
        <button type="button" aria-pressed={play} onClick={() => { setTouched(true); if (!play) go(page >= N ? 1 : page + 1); setPlay((x) => !x); }} className="mt-5 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#5b1f2c] px-6 text-[15px] text-[#FBF1DC]"><PlayMark on={play} />{play ? t("stop") : t("auto")}</button>
      </div>
    </div>
  );
}
