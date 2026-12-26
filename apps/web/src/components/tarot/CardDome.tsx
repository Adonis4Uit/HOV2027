"use client";
// New idea 65 (22/12): the hall of the 78 cards. You stand in the middle, the cards are all around; turn with the finger, tap one and it comes to you.
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { lightUrl } from "@/lib/light-img";
import { mountStage } from "@/lib/stage3d";
import { softDot, stars } from "@/lib/stage3d-kit";
import { pickLang } from "@/lib/tarot";
import { useFullDeck } from "./useFullDeck";

const COLS = 13, ROWS = 6, CW = 156, CH = 234; // the sheet with the 78 pictures

export function CardDome({ app = false }: { app?: boolean }) {
  const t = useTranslations("CardDome");
  const lang = pickLang(useLocale());
  const { arcanum, load } = useFullDeck(lang);
  const box = useRef<HTMLDivElement>(null), pick = useRef<number | null>(null), face = useRef(0);
  const srcs = useRef<string[]>([]), cb = useRef<(n: number | null) => void>(() => {});
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [n, setN] = useState<number | null>(null);
  const [off, setOff] = useState(false);
  pick.current = n;
  cb.current = (k) => setN(k);
  const enter = async () => { setOpen(true); if (await load()) setReady(true); else setOff(true); };
  if (ready) srcs.current = Array.from({ length: 78 }, (_, i) => { const im = arcanum(i + 1).image; return typeof im === "string" ? im : im.src; });
  useEffect(() => {
    const el = box.current;
    if (!el || !ready) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const sheet = document.createElement("canvas"); sheet.width = COLS * CW; sheet.height = ROWS * CH;
      const g = sheet.getContext("2d")!; g.fillStyle = "#1b1020"; g.fillRect(0, 0, sheet.width, sheet.height);
      const tex = new THREE.CanvasTexture(sheet); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      let stop = false, dirty = false;
      srcs.current.forEach((s, i) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { if (stop) return; const k = Math.max(CW / im.width, CH / im.height), w = im.width * k, h = im.height * k, x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH; g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.drawImage(im, x + (CW - w) / 2, y + (CH - h) / 2, w, h); g.restore(); g.strokeStyle = "#D9B36A"; g.lineWidth = 5; g.strokeRect(x + 2.5, y + 2.5, CW - 5, CH - 5); dirty = true; }; im.src = lightUrl(s, 192); });
      const hall = new THREE.Group(); scene.add(hall); scene.add(stars(THREE, 420, 30, 0.34));
      const w = 1.16, h = 1.74, R = 6.2;
      const cards = Array.from({ length: 78 }, (_, i) => {
        const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv!, cx = i % COLS, cy = Math.floor(i / COLS);
        for (let k = 0; k < 4; k++) uv.setXY(k, (cx + uv.getX(k)) / COLS, 1 - (cy + 1 - uv.getY(k)) / ROWS);
        const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true }), m = new THREE.Mesh(geo, mat);
        // Three rings: the 22 arcana at eye level, the four suits above and below.
        const ring = i < 22 ? 1 : i < 50 ? 2 : 0, count = i < 22 ? 22 : 28, k = i < 22 ? i : i < 50 ? i - 22 : i - 50, ang = (k / count) * Math.PI * 2 + ring * 0.11, tilt = (ring - 1) * 0.36;
        const home = new THREE.Vector3(Math.sin(ang) * Math.cos(tilt) * (count === 28 ? R + 1.1 : R), (ring - 1) * 2.35, -Math.cos(ang) * Math.cos(tilt) * (count === 28 ? R + 1.1 : R));
        m.position.copy(home); m.lookAt(0, 0, 0); m.userData.n = i + 1; hall.add(m);
        return { m, mat, home, turn: m.quaternion.clone(), up: 0 };
      });
      const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(THREE, [[0, "rgba(255,210,130,.55)"], [1, "rgba(255,170,70,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); lamp.scale.setScalar(6); scene.add(lamp);
      const floor = new THREE.Mesh(new THREE.RingGeometry(1.5, 9, 72, 1), new THREE.MeshBasicMaterial({ color: 0x3a2149, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); floor.rotation.x = -Math.PI / 2; floor.position.y = -3.9; hall.add(floor);
      let yaw = 0, pitch = 0, vy = 0, vp = 0, moved = 0;
      const ray = new THREE.Raycaster(), at = new THREE.Vector2(), front = new THREE.Vector3(), q = new THREE.Quaternion();
      return {
        frame(dt, time) {
          if (dirty) { tex.needsUpdate = true; dirty = false; }
          if (pick.current == null) { vy *= 0.94; vp *= 0.9; yaw += vy + (reduce || Math.abs(vy) > 0.0004 ? 0 : dt * 0.035); pitch = Math.max(-0.42, Math.min(0.42, pitch + vp)); }
          camera.position.set(0, 0, 0); camera.rotation.set(pitch, -yaw, 0, "YXZ"); face.current = yaw;
          front.set(0, 0.12, -Math.max(2.9, 1.75 / camera.aspect * 1.05)).applyQuaternion(camera.quaternion); q.copy(camera.quaternion);
          const k = reduce ? 1 : Math.min(1, dt * 5);
          for (const c of cards) {
            const on = c.m.userData.n === pick.current ? 1 : 0; c.up += (on - c.up) * k;
            if (c.up > 0.002) { c.m.position.lerpVectors(c.home, front, c.up); c.m.quaternion.slerpQuaternions(c.turn, q, c.up); c.m.renderOrder = 5; } else { c.m.position.copy(c.home); c.m.quaternion.copy(c.turn); c.m.renderOrder = 0; }
            const dim = pick.current != null && !on ? 0.28 : 1; c.mat.color.r += (dim - c.mat.color.r) * k; c.mat.color.g = c.mat.color.b = c.mat.color.r;
          }
          lamp.position.copy(front).multiplyScalar(1.25); lamp.material.opacity += ((pick.current != null ? 0.34 + (reduce ? 0 : Math.sin(time * 2) * 0.05) : 0) - lamp.material.opacity) * k;
        },
        drag(dx, dy) { moved += Math.abs(dx) + Math.abs(dy); if (pick.current == null) { vy = -dx * 0.0034; vp = dy * 0.0016; } },
        point(x, y) { at.set(x, y); },
        release() {
          if (moved < 8) {
            if (pick.current != null) cb.current(null);
            else { ray.setFromCamera(at, camera); const hit = ray.intersectObjects(cards.map((c) => c.m))[0]; if (hit) cb.current(hit.object.userData.n as number); }
          }
          moved = 0;
        },
        dispose() { stop = true; tex.dispose(); },
      };
    }, { fov: 58, z: 0.01, fail: () => setOff(true) });
  }, [ready]);
  const go = useCallback((d: number) => setN((v) => (((v ?? 1) - 1 + d + 78) % 78) + 1), []);
  const a = n ? arcanum(n) : null;
  return (
    <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(80%_70%_at_50%_35%,#3a2149,#0B0811)] text-[#F6EBD2]">
      <div className="px-6 pt-8 text-center md:pt-10">
        <h2 className="font-display text-[clamp(2.1rem,4.5vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
      </div>
      {!open || off ? (
        <div className="grid h-[300px] place-items-center px-6 text-center">
          {off ? <p className="text-[15px] text-white/75">{t("fail")}</p> : (
            <button type="button" onClick={() => void enter()} className="group relative inline-flex min-h-14 items-center gap-3 rounded-full bg-[linear-gradient(#FFEFC4,#E8BE6C_55%,#C08F3E)] px-8 font-display text-[19px] text-[#2A140B] shadow-[0_0_34px_6px_rgba(255,200,105,.35)] transition-transform hover:scale-[1.03] active:scale-95">{t("enter")}<span aria-hidden>→</span></button>
          )}
        </div>
      ) : (
        <div className="relative mt-6 h-[min(72svh,560px)] min-h-[420px]">
          <div ref={box} role="img" aria-label={t("title")} className="absolute inset-0" />
          {!ready && <p className="absolute inset-0 grid place-items-center text-[15px] text-white/70">{t("wait")}</p>}
          {ready && !a && <p className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-[14px]"><span className="mx-4 inline-block max-w-[calc(100%-2rem)] rounded-3xl bg-black/45 px-4 py-2 leading-snug text-balance backdrop-blur-sm">{t("hint")}</span></p>}
        </div>
      )}
      {ready && !off && (
        <div aria-live="polite" className={cn("border-t border-white/10 bg-black/30 px-5 py-5 md:px-8", !a && "text-center")}>
          {a && n ? (
            <div key={n} className="animate-[hov-fade-in_.4s_both]">
              <p className="font-display text-2xl leading-tight">{a.title[lang]}{a.name[lang] !== a.title[lang] && <span className="text-white/60"> · {a.name[lang]}</span>}</p>
              <p className="mt-1 text-[14px] text-[#E8C27A]">{a.keywords[lang].slice(0, 3).join(" · ")}</p>
              <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-white/85">{a.style[lang]}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setN(null)} className="min-h-12 rounded-full border border-white/30 px-6 text-[15px] hover:border-[#E8C27A]">{t("back")}</button>
                <button type="button" onClick={() => go(-1)} aria-label={t("prev")} className="grid h-12 w-12 place-items-center rounded-full border border-white/30 text-lg">←</button>
                <button type="button" onClick={() => go(1)} aria-label={t("next")} className="grid h-12 w-12 place-items-center rounded-full border border-white/30 text-lg">→</button>
                {n <= 22 && !app && <Link href={`/tarot/${n}`} className="inline-flex min-h-12 items-center rounded-full bg-[#E8C27A] px-6 text-[15px] text-[#24130C]">{t("page")}</Link>}
              </div>
            </div>
          ) : <button type="button" onClick={() => setN(1 + Math.floor(Math.random() * 78))} className="min-h-12 rounded-full border border-[#E8C27A]/70 px-6 text-[15px] text-[#FFE9B8] hover:bg-[#E8C27A]/15">{t("chance")}</button>}
        </div>
      )}
    </div>
  );
}
