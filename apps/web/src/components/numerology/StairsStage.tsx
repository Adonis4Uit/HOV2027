"use client";
// The nine personal years as a spiral staircase of enamel and gold. The chosen step comes to the front and lights up; a small sun stands on yours.
import { useEffect, useRef, useState } from "react";
import { mountStage, studioLight } from "@/lib/stage3d";
import { goldMaterial, paint, softDot, stars } from "@/lib/stage3d-kit";

const STEP = (Math.PI * 2) / 9, RISE = 0.27, R0 = 0.2, R1 = 1.32;

export function StairsStage({ hues, mine, picked, onPick, label }: { hues: string[]; /** 1…9, your year */ mine: number | null; picked: number; onPick: (n: number) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null), pick = useRef(picked), me = useRef(mine), cb = useRef(onPick);
  const [off, setOff] = useState(false);
  pick.current = picked; me.current = mine; cb.current = onPick;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer), gold = goldMaterial(THREE, env);
      const tower = new THREE.Group(); scene.add(tower);
      const sky = stars(THREE, 240, 26, 0.3); scene.add(sky);
      scene.add(new THREE.HemisphereLight(0xffe9cf, 0x1a0f24, 0.9));
      const key = new THREE.DirectionalLight(0xfff0d8, 2.2); key.position.set(-2, 5, 5); scene.add(key);
      // One tread: a slice of a ring, with a gold edge.
      const a = STEP * 0.93, shape = new THREE.Shape();
      shape.absarc(0, 0, R1, -a / 2, a / 2, false); shape.absarc(0, 0, R0, a / 2, -a / 2, true);
      const tread = new THREE.ExtrudeGeometry(shape, { depth: 0.13, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 28 });
      tread.rotateX(-Math.PI / 2);
      const rim = new THREE.TorusGeometry(R1 + 0.02, 0.022, 10, 40, a * 0.985); rim.rotateX(-Math.PI / 2); rim.rotateY(-(a * 0.985) / 2);
      const glowMap = softDot(THREE, [[0, "rgba(255,236,190,1)"], [0.25, "rgba(255,200,110,.45)"], [1, "rgba(255,170,70,0)"]]);
      const steps = hues.map((h, i) => {
        const g = new THREE.Group(); g.rotation.y = i * STEP; g.position.y = i * RISE;
        const mat = new THREE.MeshPhysicalMaterial({ color: h, roughness: 0.34, metalness: 0.08, clearcoat: 0.9, clearcoatRoughness: 0.18, envMap: env, envMapIntensity: 0.75, emissive: h, emissiveIntensity: 0.05 });
        const m = new THREE.Mesh(tread, mat); m.userData.n = i + 1; g.add(m);
        const e = new THREE.Mesh(rim, gold); e.position.y = 0.065; g.add(e);
        // The number on the front edge, on a small gold plate.
        const plate = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40), new THREE.MeshBasicMaterial({ transparent: true, map: paint(THREE, 192, 192, (x) => {
          const q = x.createRadialGradient(70, 60, 10, 96, 96, 96); q.addColorStop(0, "#FFF3CF"); q.addColorStop(0.55, "#E8C27A"); q.addColorStop(1, "#8F6428");
          x.fillStyle = q; x.beginPath(); x.arc(96, 96, 96, 0, 7); x.fill(); x.strokeStyle = "rgba(70,40,10,.6)"; x.lineWidth = 4; x.beginPath(); x.arc(96, 96, 82, 0, 7); x.stroke();
          x.fillStyle = "#2A1420"; x.font = "600 118px 'Bodoni Moda', Georgia, serif"; x.textAlign = "center"; x.textBaseline = "alphabetic"; const b = x.measureText(String(i + 1)); x.fillText(String(i + 1), 96, 96 + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
        }) }));
        plate.position.set(R1 + 0.055, 0.065, 0); plate.rotation.y = Math.PI / 2; plate.userData.n = i + 1; g.add(plate);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
        halo.scale.set(1.9, 0.9, 1); halo.position.set(R1 * 0.75, 0.12, 0); g.add(halo);
        tower.add(g);
        return { g, m, mat, plate, halo, on: 0 };
      });
      const top = 8 * RISE;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, top + 0.9, 40), gold); pole.position.y = top / 2 + 0.05; tower.add(pole);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), gold); knob.position.y = top + 0.6; tower.add(knob);
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.7, 0.1, 72), new THREE.MeshPhysicalMaterial({ color: 0x2a1636, roughness: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.7, envMap: env, envMapIntensity: 0.25 })); floor.position.y = -0.14; tower.add(floor);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.02, 10, 90), gold); ring.rotation.x = Math.PI / 2; ring.position.y = -0.09; tower.add(ring);
      // The handrail, winding up with the steps.
      const pts = Array.from({ length: 81 }, (_, i) => { const n = (i / 80) * 8, t = n * STEP; return new THREE.Vector3(Math.cos(t) * (R1 - 0.05), n * RISE + 0.62, -Math.sin(t) * (R1 - 0.05)); });
      tower.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.018, 8), gold));
      hues.forEach((_, i) => { const t = i * STEP, p = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.5, 8), gold); p.position.set(Math.cos(t) * (R1 - 0.05), i * RISE + 0.37, -Math.sin(t) * (R1 - 0.05)); tower.add(p); });
      // Your sun.
      const sun = new THREE.Group();
      sun.add(new THREE.Mesh(new THREE.SphereGeometry(0.105, 28, 20), new THREE.MeshBasicMaterial({ color: 0xffedb8 })));
      const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flare.scale.setScalar(0.85); sun.add(flare);
      sun.visible = false; scene.add(sun);
      const front = (n: number) => -Math.PI / 2 - (n - 1) * STEP; // turns the step towards us
      const near = (now: number, to: number) => to + Math.round((now - to) / (Math.PI * 2)) * Math.PI * 2;
      let turn = front(pick.current), extra = 0, push = 0, moved = 0, last = pick.current, eye = (pick.current - 1) * RISE, walk = me.current ?? 1;
      const ray = new THREE.Raycaster(), at = new THREE.Vector2(), v = new THREE.Vector3();
      return {
        frame(dt, t) {
          const n = pick.current, k = reduce ? 1 : Math.min(1, dt * 3.4);
          if (n !== last) { turn += extra; extra = 0; last = n; }
          push *= 0.92; extra += push;
          const goal = near(turn, front(n)); turn += (goal - turn) * k;
          tower.rotation.y = turn + extra + (reduce ? 0 : Math.sin(t * 0.5) * 0.05); sky.rotation.y = t * 0.004;
          const h = (n - 1) * RISE; eye += (h - eye) * k;
          const far = (Math.max(7.5, 5.7 / Math.max(0.4, camera.aspect))) * 1.09;
          // The whole staircase stays in the picture, with room above for the sun of the last step.
          camera.position.set(0, 2.5 + eye * 0.35, far); camera.lookAt(0, 1.36 + (eye - top / 2) * 0.1, 0);
          steps.forEach((s, i) => {
            const w = i + 1 === n ? 1 : 0; s.on += (w - s.on) * (reduce ? 1 : Math.min(1, dt * 6));
            const pull = 0.17 * s.on; s.m.position.x = pull; s.g.children[1]!.position.x = pull; s.plate.position.x = R1 + 0.055 + pull;
            s.plate.scale.setScalar(1 + 0.42 * s.on);
            s.mat.emissiveIntensity = 0.05 + s.on * (0.42 + (reduce ? 0 : Math.sin(t * 2.2) * 0.08)); s.halo.material.opacity = s.on * 0.75;
          });
          const mineN = me.current; sun.visible = mineN != null;
          if (mineN != null) {
            walk += (mineN - walk) * k; const i = walk - 1, ang = tower.rotation.y + i * STEP;
            sun.position.set(Math.cos(ang) * 0.86, i * RISE + 0.38 + (reduce ? 0 : Math.sin(t * 1.7) * 0.035), -Math.sin(ang) * 0.86); flare.scale.setScalar(0.85 + (reduce ? 0 : Math.sin(t * 2.6) * 0.08));
          }
        },
        drag(dx) { push = dx * 0.004; moved += Math.abs(dx); },
        point(x, y) { at.set(x, y); },
        release() {
          if (moved < 8) {
            ray.setFromCamera(at, camera);
            const hit = ray.intersectObjects(steps.flatMap((s) => [s.m, s.plate]))[0];
            if (hit) cb.current(hit.object.userData.n as number);
          } else {
            // After a turn with the finger, the step in front is the chosen one.
            let b = 1, z = -9; steps.forEach((s, i) => { s.plate.getWorldPosition(v); if (v.z > z) { z = v.z; b = i + 1; } });
            if (b !== pick.current) cb.current(b); else { turn += extra; extra = 0; }
          }
          moved = 0;
        },
      };
    }, { fov: 30, z: 7, fail: () => setOff(true) });
  }, [hues]);
  if (off) return null;
  return <div ref={box} role="img" aria-label={label} className="absolute inset-0" />;
}
