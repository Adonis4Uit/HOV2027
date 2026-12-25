"use client";
// The three dice of the sky: twelve faces each (planet, sign, house). They are thrown, bounce and always stop with the drawn face in front.
import { useEffect, useRef, useState } from "react";
import type * as T from "three";
import { mountStage, studioLight } from "@/lib/stage3d";
import { contactShadow, paint, softDot } from "@/lib/stage3d-kit";

export const DICE_FACES = [["☉", "☽", "☿", "♀", "♂", "♃", "♄", "♅", "♆", "♇", "☊", "☋"], [..."♈♉♊♋♌♍♎♏♐♑♒♓"], ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]] as const;
const SKIN = [[0x3b1230, 0xe9c27a], [0x14213d, 0xf0d79a], [0x1f3b30, 0xe9c27a]] as const;

export function DiceStage({ roll, faces, onStop, onThrow, label }: { /** Grows at every throw. */ roll: number; faces: [number, number, number]; onStop: () => void; onThrow: () => void; label: string }) {
  const box = useRef<HTMLDivElement>(null), want = useRef({ roll, faces }), stop = useRef(onStop), again = useRef(onThrow);
  const [off, setOff] = useState(false);
  want.current = { roll, faces }; stop.current = onStop; again.current = onThrow;
  useEffect(() => { if (off && roll > 0) stop.current(); }, [off, roll]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const env = studioLight(THREE, renderer); scene.environment = env;
      scene.add(new THREE.AmbientLight(0xffffff, 0.35)); const key = new THREE.DirectionalLight(0xffe7c0, 2.2); key.position.set(-3, 5, 4); scene.add(key);
      const R = 0.62, geo = new THREE.DodecahedronGeometry(R).toNonIndexed(), P = geo.attributes.position!;
      // The twelve faces: nine points each (three triangles).
      const sides = Array.from({ length: 12 }, (_, f) => { const c = new THREE.Vector3(); for (let i = 0; i < 9; i++) c.add(new THREE.Vector3().fromBufferAttribute(P, f * 9 + i)); const n = c.clone().normalize(); let d = 0; for (let i = 0; i < 9; i++) d = Math.max(d, new THREE.Vector3().fromBufferAttribute(P, f * 9 + i).dot(n)); return { n, at: n.clone().multiplyScalar(d + 0.004) }; });
      const front = new THREE.Vector3(0, 0, 1);
      const dice = DICE_FACES.map((set, k) => {
        const g = new THREE.Group(), [skin, gold] = SKIN[k]!;
        g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: skin, metalness: 0.1, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.42, envMapIntensity: 0.75, flatShading: true })));
        const edges = new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(R), 10), E = edges.attributes.position!, bar = new THREE.MeshStandardMaterial({ color: 0xd9aa5a, metalness: 1, roughness: 0.22 });
        for (let i = 0; i < E.count; i += 2) { const a = new THREE.Vector3().fromBufferAttribute(E, i), b = new THREE.Vector3().fromBufferAttribute(E, i + 1), m = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, a.distanceTo(b) + 0.012, 8), bar); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); }
        const turns = sides.map((s, f) => {
          const map = paint(THREE, 192, 192, (x) => { const t = set[f]!; x.font = `${t.length > 1 ? 104 : 124}px ${k === 2 ? "'Bodoni Moda', Didot, serif" : "'HOV Signs', 'Noto Sans Symbols', 'Segoe UI Symbol', 'Apple Symbols', serif"}`; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#" + gold.toString(16); const s2 = k === 2 ? t : t + "\uFE0E", m = x.measureText(s2); x.fillText(s2, 96 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 96 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); });
          const q = new THREE.Quaternion().setFromUnitVectors(front, s.n);
          const face = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); face.position.copy(s.at); face.quaternion.copy(q); g.add(face);
          return q.invert(); // turning the die by this brings the face in front, the right way up
        });
        scene.add(g);
        const shade = contactShadow(THREE, 1.7, 1.2, 0.6); shade.position.y = -R * 0.98; scene.add(shade);
        return { g, turns, shade };
      });
      const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 90 }, (_, i) => [((i * 37) % 100) / 14 - 3.5, ((i * 61) % 100) / 30 - 1, ((i * 83) % 100) / 40 - 2]).flat(), 3)), new THREE.PointsMaterial({ map: softDot(THREE), size: 0.05, color: 0xe3be74, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
      scene.add(dust);
      const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.24, 0, 0));
      let seen = want.current.roll, t0 = -1, told = true, moved = 0;
      const LAST = 1.75, spin = new THREE.Quaternion(), ax = new THREE.Vector3(), end = new THREE.Quaternion();
      const lay = (now: number) => {
        const narrow = camera.aspect < 1.25, F = want.current.faces;
        // Side by side on a computer; a triangle on a phone, so that each one stays big.
        const spot = narrow ? [[-0.78, 0.74], [0.78, 0.74], [0, -0.86]] : [[-1.75, 0], [0, 0], [1.75, 0]];
        const w = narrow ? 3.3 : 5.6, h = narrow ? 3.5 : 2.5, tan = Math.tan((camera.fov * Math.PI) / 360);
        const far = Math.max(w / 2 / (tan * camera.aspect), h / 2 / tan) + R; camera.position.set(0, far * 0.16, far); camera.lookAt(0, 0, 0);
        dice.forEach((d, k) => {
          const u = t0 < 0 ? 1 : Math.min(1, Math.max(0, (now - t0 - k * 0.12) / LAST)), e = 1 - Math.pow(1 - u, 3), [x, y] = spot[k]!;
          const hop = Math.abs(Math.cos(Math.min(1, e * 1.02) * Math.PI * 2.5)) * Math.pow(1 - e, 1.15) * 2.1;
          d.g.position.set(x! + (1 - e) * (k - 1.6) * 2.4, y! + hop, (1 - e) * 2.2);
          end.copy(tilt).multiply(d.turns[F[k]!]!);
          ax.set(Math.sin(k * 2.1 + seen), Math.cos(k * 1.3 + seen * 2), 0.5).normalize();
          spin.setFromAxisAngle(ax, (1 - e) * (13 + k * 2));
          d.g.quaternion.copy(spin).multiply(end);
          if (u >= 1 && !reduce) d.g.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.sin(now * 0.7 + k) * 0.13);
          d.shade.position.set(d.g.position.x, y! - R * 1.04, d.g.position.z); d.shade.scale.setScalar(1 / (1 + hop * 0.7)); (d.shade.material as T.MeshBasicMaterial).opacity = 0.6 / (1 + hop);
        });
        if (!told && now - t0 > LAST + 0.3) { told = true; stop.current(); }
      };
      return {
        frame(_, t) {
          if (want.current.roll !== seen) { seen = want.current.roll; t0 = reduce ? t - 9 : t; told = false; }
          dust.rotation.y = t * 0.02; lay(t);
        },
        drag(dx, dy) { moved += Math.abs(dx) + Math.abs(dy); },
        release() { if (told) again.current(); moved = 0; },
        dispose() { env.dispose(); },
      };
    }, { fov: 28, z: 7, fail: () => setOff(true) });
  }, []);
  if (off) return <div className="absolute inset-0 grid place-items-center font-display text-6xl text-[#F0D79A]">{roll > 0 ? faces.map((f, k) => DICE_FACES[k]![f] + (k < 2 ? "\uFE0E" : "")).join("  ") : "✦"}</div>;
  return <div ref={box} role="img" aria-label={label} className="absolute inset-0" />;
}
