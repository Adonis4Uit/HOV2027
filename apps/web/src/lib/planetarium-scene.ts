import type * as T from "three";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { FIGURES, STAR_FACTS, STAR_RGB } from "./bright-stars";
import { CONSTELLATIONS } from "./constellations";
import { planetMap } from "./light-img";
import { PLANET_MAPS, type Stage, type StageParts } from "./stage3d";
import { GLSL_NOISE, paint, softDot } from "./stage3d-kit";

/**
 * The sky of the planetarium (components/sky/Planetarium.tsx). Everything far away lives in one group in equatorial coordinates
 * (right ascension, declination); one matrix, made from the place and the moment, lays it over the horizon. So time can run and
 * the town can change without building anything again. The world: north is −z, east +x, up +y; the eye is at the centre.
 */
export const D = Math.PI / 180;
export const BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const;
export type Body = (typeof BODIES)[number];
export type Layers = { lines: boolean; names: boolean; milky: boolean; ecliptic: boolean; grid: boolean; ground: boolean; light: boolean };
export const LAYERS: Layers = { lines: true, names: true, milky: true, ecliptic: false, grid: false, ground: true, light: true };
export type Target = { kind: "body"; id: Body } | { kind: "star"; id: string; name?: string; mag: number; fig: string } | { kind: "figure"; id: string };
export type Place = { lat: number; lon: number };
export type SkyHands = {
  time: (ms: number, place: Place) => void; layers: (l: Layers) => void; look: (t: Target) => void; pick: (t: Target | null) => void; zoom: (k: number) => void; fov: (f: number) => void; reset: () => void; /** Leaves room at the bottom for a card: what is chosen stays in the upper part of the picture. */ lift: (k: number) => void;
  gyro: (q: [number, number, number, number] | null) => void; heading: () => { az: number; alt: number; fov: number };
  where: (t: Target) => { ra: number; dec: number; alt: number; az: number };
};
export type SkyTell = { onPick: (t: Target | null) => void; onTouch: () => void; names: { body: (b: Body) => string; sign: (s: Sign) => string; figure: (k: string) => string; dir: (i: number) => string }; eq: (b: Body, ms: number) => { ra: number; dec: number } };

/** Greenwich sidereal time, degrees. */
export const gst = (ms: number) => (((280.46061837 + 360.98564736629 * (ms / 864e5 - 10957.5)) % 360) + 360) % 360;
const eqv = (ra: number, dec: number, r = 1): [number, number, number] => [Math.cos(dec * D) * Math.cos(ra * D) * r, Math.cos(dec * D) * Math.sin(ra * D) * r, Math.sin(dec * D) * r];
/** Half the angle each body fills in the picture (degrees): larger than life, so that zooming shows its face. */
const SIZE: Record<Body, number> = { Sun: 1.5, Moon: 1.6, Mercury: 0.42, Venus: 0.62, Mars: 0.52, Jupiter: 0.95, Saturn: 0.72 };
const MAP: Record<Body, string> = { Sun: "sun.jpg", Moon: "moon.jpg", Mercury: "mercury.jpg", Venus: "venus_atmosphere.jpg", Mars: "mars.jpg", Jupiter: "jupiter.jpg", Saturn: "saturn.jpg" };
const RIM: Record<Body, number> = { Sun: 0xffc861, Moon: 0x000000, Mercury: 0x2a2622, Venus: 0xffe2a8, Mars: 0xff9a6a, Jupiter: 0xf0d2a4, Saturn: 0xf2dfae };
const GLOW: Record<Body, [string, number]> = { Sun: ["255,196,96", 9], Moon: ["230,232,255", 4.4], Mercury: ["205,214,222", 7], Venus: ["255,240,205", 12], Mars: ["255,140,96", 7.5], Jupiter: ["255,226,180", 8], Saturn: ["250,226,170", 7.5] };
const DIRS = [0, 45, 90, 135, 180, 225, 270, 315];

type Seen = { t: Target; v: T.Vector3; /** Screen radius that answers to the finger. */ hit: number };

export function buildSky({ THREE, scene, camera, renderer, el, reduce }: Stage, tell: SkyTell, labels: HTMLElement): { parts: StageParts; hands: SkyHands } {
  camera.near = 0.1; camera.far = 120; camera.fov = 64; camera.updateProjectionMatrix();
  const cel = new THREE.Group(); cel.matrixAutoUpdate = false; scene.add(cel);
  const flatMat = (o: T.ShaderMaterialParameters) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, ...o });
  const layer = { ...LAYERS };
  // ——— The dark of space and the Milky Way, in the real place (galactic pole and centre of J2000).
  const pole = eqv(192.86, 27.13), core = eqv(266.4, -28.94);
  const mw = { k: { value: 1 }, night: { value: 1 } };
  const milky = new THREE.Mesh(new THREE.SphereGeometry(60, 64, 40), flatMat({
    side: THREE.BackSide, uniforms: { ...mw, pole: { value: new THREE.Vector3(...pole) }, core: { value: new THREE.Vector3(...core) } },
    vertexShader: "varying vec3 q; void main(){ q = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform vec3 pole, core; uniform float k, night; varying vec3 q; ${GLSL_NOISE}
      void main(){ vec3 u = normalize(q); float b = dot(u, pole), c = dot(u, core)*.5+.5; float wide = mix(.13, .27, c*c); float n1 = fb(u*4.2+3.), n2 = fb(u*11.+n1*2.), n3 = fb(u*31.);
        float band = exp(-pow(b/wide, 2.)), heart = exp(-pow(b/(wide*.42), 2.));
        vec3 col = vec3(.010,.012,.030) + vec3(.012,.010,.022)*n1;
        vec3 far = mix(vec3(.30,.36,.62), vec3(.78,.62,.52), c*c);
        col += k*far*band*(.10+.34*smoothstep(.32,.78,n1)*(.55+.9*n2)) + k*vec3(1.,.82,.62)*heart*c*c*c*.42*(.35+n2);
        float lane = smoothstep(.46,.66, fb(u*7.5+9.)+.18*n3)*exp(-pow((b+.012)/(wide*.34), 2.)); col *= 1.-.72*lane*k; // the dark clouds along its spine
        col += k*vec3(.85,.35,.45)*pow(max(0., n2-.55), 2.)*band*1.6; col += k*band*pow(n3, 7.)*1.6;
        gl_FragColor = vec4(pow(col*night, vec3(.80)), 1.); }`,
  }));
  milky.renderOrder = 0; cel.add(milky);
  // ——— Stars. Points drawn by hand: a sharp heart, a halo, thin rays on the bright ones, a slow twinkle.
  const su = { px: { value: 1 }, t: { value: 0 }, night: { value: 1 }, zoom: { value: 1 } };
  const starMat = () => flatMat({
    blending: THREE.AdditiveBlending, uniforms: su,
    vertexShader: "attribute float s, f; attribute vec3 c; uniform float px, t, zoom; varying vec3 vc; varying float vs, tw; void main(){ vc = c; tw = 1. + .22*sin(t*(1.6+f*2.4)+f*40.)*step(.0001, f); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; float r = s*zoom; vs = r; gl_PointSize = max(1.5, r*px*tw); }",
    fragmentShader: "uniform float night; varying vec3 vc; varying float vs, tw; void main(){ vec2 q = gl_PointCoord*2.-1.; float d = length(q); if(d > 1.) discard; float big = smoothstep(9., 26., vs); float core = exp(-d*d*mix(5., 42., big)); float halo = pow(max(0., 1.-d), 3.)*mix(.35,.5,big); float ray = big*(exp(-abs(q.x)*42.)+exp(-abs(q.y)*42.))*pow(max(0.,1.-d), 2.)*.5; vec3 col = mix(vc, vec3(1.), core*.75)*(core*1.25+halo+ray); gl_FragColor = vec4(col*tw*night, 1.); }",
  });
  const points = (p: number[], c: number[], s: number[], f: number[], order: number) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("c", new THREE.Float32BufferAttribute(c, 3)); g.setAttribute("s", new THREE.Float32BufferAttribute(s, 1)); g.setAttribute("f", new THREE.Float32BufferAttribute(f, 1)); const m = new THREE.Points(g, starMat()); m.renderOrder = order; m.frustumCulled = false; cel.add(m); return m; };
  let q = 11; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  { // The countless small ones, thicker along the Milky Way.
    const p: number[] = [], c: number[] = [], s: number[] = [], f: number[] = [], P = new THREE.Vector3(...pole), v = new THREE.Vector3();
    for (let i = 0; p.length < 3 * 5200 && i < 40000; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.2832, k = Math.sqrt(1 - z * z); v.set(k * Math.cos(a), k * Math.sin(a), z); const b = Math.abs(v.dot(P)); if (rnd() > 0.3 + 0.75 * Math.exp(-((b / 0.24) ** 2))) continue; p.push(v.x * 55, v.y * 55, v.z * 55); const w = rnd(), m = rnd() ** 3; const tint = w < 0.3 ? STAR_RGB.b : w < 0.62 ? STAR_RGB.w : w < 0.8 ? STAR_RGB.c : STAR_RGB.o, l = 0.26 + 0.5 * m; c.push(tint[0] * l, tint[1] * l, tint[2] * l); s.push(1.9 + m * 3.4); f.push(rnd()); }
    points(p, c, s, f, 1);
  }
  const seen: Seen[] = [], figs = new Map<string, { mid: T.Vector3; pts: T.Vector3[]; lines: [number, number][]; zodiac: boolean }>();
  const lineMat = (col: number, o: number) => new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: o, depthTest: false, depthWrite: false });
  const zLines = lineMat(0xe9c77f, 0.72), oLines = lineMat(0x8fa9dc, 0.42);
  {
    const p: number[] = [], c: number[] = [], s: number[] = [], f: number[] = [], zl: number[] = [], ol: number[] = [], done = new Set<string>();
    const add = (id: string, stars: [number, number, number, string?][], lines: [number, number][], zodiac: boolean) => {
      const pts = stars.map((x) => new THREE.Vector3(...eqv(x[0], x[1], 50)));
      stars.forEach((x, i) => {
        const key = x[3] ?? `${Math.round(x[0] % 360 * 10)}_${Math.round(x[1] * 10)}`; if (done.has(key)) return; done.add(key);
        const tint = STAR_RGB[x[3] ? (STAR_FACTS[x[3]]?.[0] ?? "w") : (["b", "w", "c", "o"] as const)[Math.floor(rnd() * 4)]!];
        p.push(...pts[i]!.toArray()); c.push(...tint); s.push(Math.max(6.5, 25 - x[2] * 5.2)); f.push(0.15 + rnd() * 0.85);
        seen.push({ t: { kind: "star", id: key, name: x[3], mag: x[2], fig: id }, v: pts[i]!, hit: x[2] < 2 ? 30 : 22 });
      });
      for (const [a, b] of lines) { const A = pts[a]!, B = pts[b]!, k = B.clone().sub(A).normalize().multiplyScalar(0.9), a2 = A.clone().add(k), b2 = B.clone().sub(k); (zodiac ? zl : ol).push(...a2.toArray(), ...b2.toArray()); }
      const mid = pts.reduce((m, v) => m.add(v), new THREE.Vector3()).normalize().multiplyScalar(50); figs.set(id, { mid, pts, lines, zodiac });
      if (pts.length > 1) seen.push({ t: { kind: "figure", id }, v: mid, hit: 34 });
    };
    for (const k of SIGNS) add(k, CONSTELLATIONS[k].stars, CONSTELLATIONS[k].lines, true);
    for (const [k, x] of Object.entries(FIGURES)) add(k, x.stars, x.lines, false);
    const seg = (a: number[], m: T.Material) => { const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(a, 3)), m); l.renderOrder = 2; l.frustumCulled = false; cel.add(l); return l; };
    seg(ol, oLines); seg(zl, zLines); points(p, c, s, f, 3);
  }
  // The figure under the finger is drawn again, brighter.
  const chosen = new THREE.LineSegments(new THREE.BufferGeometry(), lineMat(0xffe9b0, 1)); chosen.renderOrder = 2; chosen.frustumCulled = false; chosen.visible = false; cel.add(chosen);
  // The road of the Sun among the signs, one mark every thirty degrees.
  const ecl = (lon: number) => { const e = 23.4393 * D, a = lon * D; return new THREE.Vector3(Math.cos(a), Math.sin(a) * Math.cos(e), Math.sin(a) * Math.sin(e)); };
  const road = new THREE.Group(); cel.add(road);
  { const pts = Array.from({ length: 181 }, (_, i) => ecl(i * 2).multiplyScalar(49)), l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(0xe58aa8, 0.85)); l.renderOrder = 2; l.frustumCulled = false; road.add(l); const t: number[] = []; for (let i = 0; i < 12; i++) { const v = ecl(i * 30), up = new THREE.Vector3(0, -Math.sin(23.4393 * D), Math.cos(23.4393 * D)); t.push(...v.clone().addScaledVector(up, 0.035).multiplyScalar(49).toArray(), ...v.clone().addScaledVector(up, -0.035).multiplyScalar(49).toArray()); } const k = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(t, 3)), lineMat(0xe58aa8, 1)); k.renderOrder = 2; k.frustumCulled = false; road.add(k); }
  // ——— Daylight and twilight, over the stars: the glow stays where the Sun is.
  const au = { sun: { value: new THREE.Vector3(0, -1, 0) }, k: { value: 1 } };
  const air = new THREE.Mesh(new THREE.SphereGeometry(45, 48, 32), flatMat({
    side: THREE.BackSide, uniforms: au, vertexShader: "varying vec3 q; void main(){ q = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform vec3 sun; uniform float k; varying vec3 q; void main(){ vec3 u = normalize(q); float a = sun.y, h = max(u.y, 0.), day = smoothstep(-.02, .22, a), dusk = smoothstep(-.31, -.02, a)*(1.-smoothstep(.04, .30, a)); float near = dot(normalize(u.xz+1e-5), normalize(sun.xz+1e-5))*.5+.5, low = exp(-h*5.5);
      vec3 blue = mix(vec3(.62,.78,.92), vec3(.10,.27,.60), pow(h, .5)), red = mix(vec3(.98,.46,.20), vec3(.42,.22,.48), smoothstep(.0,.38,h)); vec3 night = vec3(.10,.08,.16);
      float A = day*.80 + dusk*(.18+.72*low*pow(near, 1.6)+.22*low) + .30*low*(1.-day); vec3 c = mix(mix(night, red, dusk*(.35+.65*near)), blue, day); c += vec3(1.,.82,.55)*pow(max(dot(u, normalize(sun)), 0.), 60.)*day*.7;
      gl_FragColor = vec4(c, clamp(A, 0., .93)*k); }`,
  }));
  air.renderOrder = 4; scene.add(air);
  // ——— Sun, Moon and planets.
  type Ball = { id: Body; g: T.Group; mesh: T.Mesh; glow: T.Sprite; sun: T.Vector3; v: T.Vector3; hit: Seen };
  const loader = new THREE.TextureLoader().setCrossOrigin("anonymous"), R = 30;
  const balls = new Map<Body, Ball>();
  for (const id of BODIES) {
    const r = R * Math.tan(SIZE[id] * D), g = new THREE.Group(), u = { map: { value: null as T.Texture | null }, has: { value: 0 }, sun: { value: new THREE.Vector3(0, 0, 1) }, rim: { value: new THREE.Color(RIM[id]) }, own: { value: id === "Sun" ? 1 : 0 }, soft: { value: id === "Moon" || id === "Mercury" ? 0.05 : 0.2 } };
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.ShaderMaterial({
      transparent: true, uniforms: u, // drawn with the sky, after it: a solid one would be painted first and covered
      vertexShader: "varying vec3 n, w; varying vec2 vu; void main(){ vu = uv; vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; n = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*p; }",
      fragmentShader: "uniform sampler2D map; uniform float has, own, soft; uniform vec3 sun, rim; varying vec3 n, w; varying vec2 vu; void main(){ vec3 N = normalize(n), V = normalize(cameraPosition - w); vec3 c = mix(rim*.7+.08, texture2D(map, vu).rgb, has); float d = smoothstep(-soft, soft+.42, dot(N, normalize(sun - w))), nv = max(dot(N, V), 0.), f = pow(1.-nv, 2.4); vec3 lit = c*(d*1.35+.025) + rim*f*d*.45; vec3 self = c*(.75+.75*nv)*vec3(1.25,1.1,.92) + rim*f*.6; lit = 1. - exp(-lit*1.55); gl_FragColor = vec4(pow(mix(lit, self, own), vec3(.82)), 1.); }",
    }));
    loader.load(planetMap(PLANET_MAPS + MAP[id], id === "Moon"), (t) => { t.anisotropy = 8; u.map.value = t; u.has.value = 1; });
    mesh.renderOrder = 6; mesh.rotation.y = -Math.PI / 2; g.add(mesh);
    if (id === "Saturn") {
      const a = r * 1.24, b = r * 2.27, ring = new THREE.RingGeometry(a, b, 128, 1), pos = ring.attributes.position!, uv = ring.attributes.uv!; for (let i = 0; i < pos.count; i++) uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - a) / (b - a), 0.5);
      const ru = { map: { value: null as T.Texture | null }, has: { value: 0 } }; loader.load(planetMap(`${PLANET_MAPS}saturn_ring_alpha.png`), (t) => { ru.map.value = t; ru.has.value = 1; });
      const m = new THREE.Mesh(ring, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: ru, vertexShader: "varying vec2 vu; void main(){ vu = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "uniform sampler2D map; uniform float has; varying vec2 vu; void main(){ vec4 t = texture2D(map, vu); float bands = .55+.45*sin(vu.x*60.)*sin(vu.x*23.); float a = mix(.75*bands, t.a, has)*smoothstep(0.,.03,vu.x)*smoothstep(1.,.97,vu.x); gl_FragColor = vec4(mix(vec3(.88,.79,.60), t.rgb*1.15, has*.7), a); }" }));
      m.rotation.set(-Math.PI / 2 + 0.36, 0.22, 0, "YXZ"); m.renderOrder = 6.5; g.add(m);
    }
    const [tone, k] = GLOW[id], glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(THREE, [[0, `rgba(${tone},.95)`], [0.12, `rgba(${tone},.55)`], [0.35, `rgba(${tone},.16)`], [1, `rgba(${tone},0)`]]), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(r * 2 * k); glow.renderOrder = 5; g.add(glow);
    cel.add(g);
    const v = new THREE.Vector3(), hit: Seen = { t: { kind: "body", id }, v, hit: 38 }; seen.push(hit); balls.set(id, { id, g, mesh, glow, sun: u.sun.value, v, hit });
  }
  // ——— Lines of height and direction.
  const net = new THREE.Group(); net.visible = false; scene.add(net);
  { const p: number[] = [], at = (alt: number, az: number) => [Math.sin(az * D) * Math.cos(alt * D) * 48, Math.sin(alt * D) * 48, -Math.cos(az * D) * Math.cos(alt * D) * 48]; for (const alt of [15, 30, 45, 60, 75]) for (let a = 0; a < 360; a += 4) p.push(...at(alt, a), ...at(alt, a + 4)); for (let az = 0; az < 360; az += 30) for (let a = 0; a < 84; a += 4) p.push(...at(a, az), ...at(a + 4, az)); const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3)), lineMat(0x7fd1d8, 0.32)); l.renderOrder = 4; l.frustumCulled = false; net.add(l); }
  // ——— The horizon: hills far away, then a town with its towers and its lit windows, then trees.
  const land = new THREE.Group(); scene.add(land);
  {
    let z = 5; const rr = () => ((z = (z * 16807) % 2147483647) / 2147483647);
    const town = paint(THREE, 4096, 512, (x) => {
      const W = 4096, H = 512, base = 372;
      const glow = x.createLinearGradient(0, base - 190, 0, base); glow.addColorStop(0, "rgba(255,170,96,0)"); glow.addColorStop(1, "rgba(255,170,96,.20)"); x.fillStyle = glow; x.fillRect(0, base - 190, W, 190);
      const ridge = (col: string, y: number, amp: number, k: number, s: number) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 256; i++) { const a = (i / 256) * 6.28318; x.lineTo((i / 256) * W, y - amp * (0.5 + 0.28 * Math.sin(a * k + s) + 0.16 * Math.sin(a * k * 2 + s * 2) + 0.06 * Math.sin(a * k * 5))); } x.lineTo(W, H); x.fill(); };
      ridge("#1d1a33", base + 4, 120, 3, 0.4); ridge("#151227", base + 10, 78, 5, 2.1);
      const win = (X: number, Y: number, w: number, h: number) => { for (let i = X + 7; i < X + w - 8; i += 13) for (let j = Y + 12; j < Y + h - 8; j += 19) if (rr() < 0.3) { x.fillStyle = rr() < 0.8 ? `rgba(255,${190 + Math.round(rr() * 40)},110,${0.5 + rr() * 0.5})` : "rgba(190,215,255,.6)"; x.fillRect(i, j, 5, 8); } };
      for (let X = 0; X < W - 30;) {
        const w = 34 + rr() * 62, kind = rr(), h = 44 + rr() * 78, Y = base + 8 - h; x.fillStyle = `rgb(${9 + rr() * 6},${7 + rr() * 5},${17 + rr() * 8})`; x.fillRect(X, Y, w, H - Y);
        if (kind < 0.5) { x.beginPath(); x.moveTo(X - 3, Y); x.lineTo(X + w / 2, Y - 14 - rr() * 22); x.lineTo(X + w + 3, Y); x.fill(); if (rr() < 0.5) x.fillRect(X + w * 0.7, Y - 20, 6, 16); }
        else if (kind < 0.58) { x.fillRect(X + w * 0.3, Y - 66, w * 0.4, 66); x.beginPath(); x.moveTo(X + w * 0.26, Y - 66); x.lineTo(X + w / 2, Y - 138); x.lineTo(X + w * 0.74, Y - 66); x.fill(); x.fillRect(X + w / 2 - 1, Y - 156, 2, 20); }
        else if (kind < 0.64) { x.beginPath(); x.arc(X + w / 2, Y, w * 0.44, Math.PI, 0); x.fill(); x.fillRect(X + w / 2 - 5, Y - w * 0.44 - 16, 10, 18); x.fillRect(X + w / 2 - 1, Y - w * 0.44 - 34, 2, 20); }
        win(X, Y, w, base + 40 - Y); X += w + (rr() < 0.12 ? 18 : 0);
      }
      const dark = x.createLinearGradient(0, base + 20, 0, H); dark.addColorStop(0, "rgba(5,4,10,0)"); dark.addColorStop(0.5, "rgba(5,4,10,.96)"); dark.addColorStop(1, "#05040a"); x.fillStyle = dark; x.fillRect(0, base + 20, W, H);
      x.fillStyle = "#05040a"; for (let i = 0; i < 210; i++) { const X = rr() * W, r = 12 + rr() * 26, Y = base + 74 - rr() * 14; if (rr() < 0.4) { x.beginPath(); x.moveTo(X - r * 0.5, Y + 30); x.lineTo(X, Y - r * 2.2); x.lineTo(X + r * 0.5, Y + 30); x.fill(); } else { x.beginPath(); x.arc(X, Y, r, 0, 7); x.arc(X + r * 0.7, Y + 6, r * 0.8, 0, 7); x.fill(); } }
      x.fillRect(0, base + 78, W, H);
    });
    town.wrapS = THREE.RepeatWrapping; town.repeat.set(2, 1);
    // The skyline of the picture (y 372 of 512) lies on the horizon.
    const h = 13, m = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, h, 96, 1, true), new THREE.MeshBasicMaterial({ map: town, transparent: true, side: THREE.BackSide, depthTest: false, depthWrite: false })); m.position.y = h / 2 - h * (1 - 372 / 512) - 0.35; m.renderOrder = 8; land.add(m);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(24, 2, 26, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0x05040a, side: THREE.BackSide, depthTest: false, depthWrite: false })); floor.position.y = m.position.y - h / 2 - 13 + 0.02; floor.renderOrder = 8; land.add(floor);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(26, 40), new THREE.MeshBasicMaterial({ color: 0x05040a, depthTest: false, depthWrite: false })); pit.rotation.x = -Math.PI / 2; pit.position.y = -20; pit.renderOrder = 7; land.add(pit);
  }
  // ——— A shooting star now and then.
  const fall = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Array(24).fill(0), 3)).setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: 8 }, (_, i) => { const k = (1 - i / 7) ** 2; return [k, k * 0.95, k * 0.85]; }).flat(), 3)), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthTest: false })); fall.renderOrder = 3; fall.visible = false; fall.frustumCulled = false; scene.add(fall);
  let fallAt = 5, fallK = 1; const fa = new THREE.Vector3(), fd = new THREE.Vector3();

  // ——— Names: real text over the picture, always the same size however close you look.
  type Tag = { el: HTMLElement; v: T.Vector3; sky: boolean; kind: "body" | "zodiac" | "figure" | "star" | "dir"; from: number; dy: number };
  const tags: Tag[] = [];
  const tag = (text: string, v: T.Vector3, kind: Tag["kind"], from: number, dy: number, sky = true) => { const e = document.createElement("span"); e.className = `hov-skytag hov-skytag--${kind}`; e.textContent = text; labels.appendChild(e); tags.push({ el: e, v, sky, kind, from, dy }); };
  figs.forEach((f, k) => { if (f.pts.length > 1) tag(f.zodiac ? tell.names.sign(k as Sign) : tell.names.figure(k), f.mid, f.zodiac ? "zodiac" : "figure", f.zodiac ? 110 : 78, 0); });
  for (const s of seen) if (s.t.kind === "star" && s.t.name) tag(s.t.name, s.v, "star", s.t.mag < 0.6 ? 80 : s.t.mag < 1.8 ? 44 : 27, 15);
  for (const b of balls.values()) tag(tell.names.body(b.id), b.v, "body", 200, 24);
  DIRS.forEach((az, i) => tag(tell.names.dir(i), new THREE.Vector3(Math.sin(az * D) * 24, -1.5, -Math.cos(az * D) * 24), "dir", i % 2 ? 90 : 200, 0, false));
  const mark = document.createElement("span"); mark.className = "hov-skymark"; mark.hidden = true; labels.appendChild(mark);

  // ——— Place and time.
  let place: Place = { lat: 52.2, lon: 21 }, ms = Date.now(), bodiesAt = 0, lst = 0; const M = new THREE.Matrix4(), inv = new THREE.Matrix4(), eq = new Map<Body, { ra: number; dec: number }>(), S = new THREE.Vector3(), P0 = new THREE.Vector3();
  const lay = () => {
    lst = gst(ms) + place.lon; const l = lst * D, f = place.lat * D, s = Math.sin(l), c = Math.cos(l), sf = Math.sin(f), cf = Math.cos(f);
    M.set(-s, c, 0, 0, cf * c, cf * s, sf, 0, sf * c, sf * s, -cf, 0, 0, 0, 0, 1); cel.matrix.copy(M); cel.matrixWorldNeedsUpdate = true; inv.copy(M).invert();
    if (Math.abs(ms - bodiesAt) > 6e5 || !eq.size) { bodiesAt = ms; for (const b of BODIES) eq.set(b, tell.eq(b, ms)); }
    const so = eq.get("Sun")!; S.set(...eqv(so.ra, so.dec)); const SW = S.clone().applyMatrix4(M); au.sun.value.copy(SW);
    for (const b of balls.values()) {
      const e = eq.get(b.id)!; b.v.set(...eqv(e.ra, e.dec, R)); b.g.position.copy(b.v); P0.copy(b.v).applyMatrix4(M);
      // The face looks at us, the north of the body to the north of the sky.
      b.g.up.set(0, 1, 0); b.g.lookAt(0, 0, 0);
      // Where its light comes from: the Moon from the real Sun; the inner planets half lit; the outer ones almost full.
      if (b.id === "Moon") b.sun.copy(SW).multiplyScalar(2000); else if (b.id === "Venus" || b.id === "Mercury") b.sun.copy(SW).multiplyScalar(R * 1.04); else b.sun.copy(SW).multiplyScalar(R * 0.35);
    }
    const day = Math.max(0, Math.min(1, (SW.y + 0.06) / 0.26)), k = layer.light ? 1 : 0; su.night.value = 1 - 0.62 * day * k; mw.night.value = 1 - 0.55 * day * k; au.k.value = k;
  };
  const world = (v: T.Vector3, o: T.Vector3) => o.copy(v).applyMatrix4(M);

  // ——— The head: it turns with the finger, runs on a little, goes to what is chosen; two fingers or the wheel bring it closer.
  let yaw = 180, pitch = 22, fov = 64, toF = 64, vy = 0, vp = 0, goal: { t: Target } | null = null, follow: Target | null = null, picked: Target | null = null, moved = 0, lift = 0, tapX = 0, tapY = 0, idle = 0, free = false; let gq: T.Quaternion | null = null;
  const base = () => (camera.aspect < 0.75 ? 68 : 58), clampF = (f: number) => Math.max(4, Math.min(92, f)); fov = toF = base();
  const vec = (t: Target): T.Vector3 => (t.kind === "body" ? balls.get(t.id)!.v : t.kind === "figure" ? figs.get(t.id)!.mid : seen.find((s) => s.t.kind === "star" && s.t.id === t.id)!.v);
  const dirOf = (t: Target) => { const w = world(vec(t), new THREE.Vector3()).normalize(); return { alt: Math.asin(w.y) / D, az: ((Math.atan2(w.x, -w.z) / D) + 360) % 360 }; };
  const show = (t: Target | null) => {
    picked = t; mark.hidden = !t; const id = t?.kind === "figure" ? t.id : t?.kind === "star" ? t.fig : null, f = id ? figs.get(id) : null; chosen.visible = !!f && f.lines.length > 0;
    if (f && f.lines.length) { chosen.geometry.dispose(); chosen.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(f.lines.flatMap(([a, b]) => [...f.pts[a]!.toArray(), ...f.pts[b]!.toArray()]), 3)); }
  };
  const V = new THREE.Vector3(), screen = (v: T.Vector3, sky: boolean) => { if (sky) world(v, V); else V.copy(v); const up = V.y / V.length(); V.applyMatrix4(camera.matrixWorldInverse); const front = V.z < 0; V.applyMatrix4(camera.projectionMatrix); return { x: (V.x * 0.5 + 0.5) * el.clientWidth, y: (0.5 - V.y * 0.5) * el.clientHeight, front, up }; };
  const tapAt = (x: number, y: number) => {
    let best: Target | null = null, score = 1;
    for (const s of seen) {
      if (s.t.kind === "figure" && !layer.lines && !layer.names) continue;
      const p = screen(s.v, true); if (!p.front || (layer.ground && p.up < -0.012)) continue;
      const big = s.t.kind === "body" ? (SIZE[s.t.id] / camera.fov) * el.clientHeight : 0, reach = Math.max(s.hit, big * 1.15), d = Math.hypot(p.x - x, p.y - y) / reach;
      const w = d + (s.t.kind === "figure" ? 0.35 : s.t.kind === "star" ? Math.min(0.3, s.t.mag * 0.05) : -0.15); if (d < 1 && w < score) { score = w; best = s.t; }
    }
    if (!best && layer.lines) for (const [id, f] of figs) for (const [a, b] of f.lines) { const A = { ...screen(f.pts[a]!, true) }, B = screen(f.pts[b]!, true); if (!A.front || !B.front || (layer.ground && A.up < 0 && B.up < 0)) continue; const dx = B.x - A.x, dy = B.y - A.y, k = Math.max(0, Math.min(1, ((x - A.x) * dx + (y - A.y) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(A.x + dx * k - x, A.y + dy * k - y) < 15) best = { kind: "figure", id }; }
    show(best); tell.onPick(best);
  };
  // Two fingers.
  const down = new Map<number, [number, number]>(); let gap = 0, f0 = 0, two = false;
  const pd = (e: PointerEvent) => { down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size === 2) { const [a, b] = [...down.values()] as [[number, number], [number, number]]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); f0 = toF; two = true; } };
  const pm = (e: PointerEvent) => { if (!down.has(e.pointerId)) return; down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size === 2) { const [a, b] = [...down.values()] as [[number, number], [number, number]], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap > 10) toF = fov = clampF((f0 * gap) / Math.max(20, g)); } };
  const pu = (e: PointerEvent) => { down.delete(e.pointerId); if (!down.size) window.setTimeout(() => { two = false; }, 60); };
  const wh = (e: WheelEvent) => { e.preventDefault(); toF = clampF(toF * Math.exp(Math.sign(e.deltaY) * Math.min(80, Math.abs(e.deltaY)) * 0.0024)); tell.onTouch(); };
  const dom = renderer.domElement; dom.addEventListener("pointerdown", pd); addEventListener("pointermove", pm); addEventListener("pointerup", pu); addEventListener("pointercancel", pu); dom.addEventListener("wheel", wh, { passive: false });
  lay();
  const W = new THREE.Vector3();
  const parts: StageParts = {
    drag(x, y) {
      moved += Math.abs(x) + Math.abs(y); if (two) return; if (moved > 6) { goal = null; follow = null; idle = 0; if (!free) { free = true; tell.onTouch(); } }
      const k = camera.fov / Math.max(300, el.clientHeight); vy = (-x * k) / Math.max(0.25, Math.cos(pitch * D)); vp = y * k; if (gq) return; yaw += vy; pitch = Math.max(-14, Math.min(89, pitch + vp));
    },
    point(x, y, pressed) { if (pressed) { tapX = (x * 0.5 + 0.5) * el.clientWidth; tapY = (0.5 - y * 0.5) * el.clientHeight; } },
    release() { if (moved < 7 && !two) { free = true; tell.onTouch(); tapAt(tapX, tapY); vy = vp = 0; } moved = 0; },
    frame(dt, time) {
      su.t.value = reduce ? 0 : time; idle += dt;
      if (goal || follow) { const g0 = dirOf((goal?.t ?? follow)!), g = { az: g0.az, alt: g0.alt - lift * camera.fov }, d = ((g.az - yaw + 540) % 360) - 180, k = reduce ? 1 : Math.min(1, dt * (goal ? 3 : 6)); yaw += d * k; pitch += (Math.max(-14, Math.min(88, g.alt)) - pitch) * k; if (goal && Math.abs(d) < 0.25 && Math.abs(g.alt - pitch) < 0.25) { follow = goal.t; goal = null; } }
      else if (!down.size) { yaw += vy; pitch = Math.max(-14, Math.min(89, pitch + vp)); const f = Math.exp(-dt * 4.2); vy *= f; vp *= f; if (!free && !reduce) yaw += dt * 5; } // until it is touched the dome turns slowly by itself
      fov += (toF - fov) * Math.min(1, dt * 7); if (Math.abs(camera.fov - fov) > 0.002) { camera.fov = fov; camera.updateProjectionMatrix(); }
      camera.position.set(0, 0, 0); if (gq) camera.quaternion.slerp(gq, Math.min(1, dt * 9)); else camera.lookAt(Math.sin(yaw * D) * Math.cos(pitch * D), Math.sin(pitch * D), -Math.cos(yaw * D) * Math.cos(pitch * D));
      camera.updateMatrixWorld(); if (gq) { camera.getWorldDirection(W); yaw = (Math.atan2(W.x, -W.z) / D + 360) % 360; pitch = Math.asin(W.y) / D; }
      su.px.value = renderer.getPixelRatio(); su.zoom.value = Math.min(2.1, Math.pow(60 / fov, 0.42)); const near = Math.max(0.25, Math.min(1, fov / 34));
      for (const b of balls.values()) { (b.glow.material as T.SpriteMaterial).opacity = near * (b.id === "Sun" ? 1 : 0.8); if (!reduce && b.id !== "Moon") b.mesh.rotation.y = -Math.PI / 2 + time * 0.05; }
      // Shooting star.
      if (!reduce && au.sun.value.y < -0.08) { fallAt -= dt; if (fallAt < 0 && fallK >= 1) { fallK = 0; fallAt = 7 + Math.random() * 10; const a = (yaw + (Math.random() - 0.5) * 50) * D, h = (25 + Math.random() * 35) * D; fa.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)); fd.set(Math.random() - 0.5, -0.5 - Math.random() * 0.4, Math.random() - 0.5).multiplyScalar(0.42); } }
      fall.visible = fallK < 1; if (fall.visible) { fallK += dt * 1.5; const p = fall.geometry.attributes.position!; for (let i = 0; i < 8; i++) { W.copy(fa).addScaledVector(fd, Math.max(0, fallK - i * 0.045)).normalize().multiplyScalar(47); p.setXYZ(i, W.x, W.y, W.z); } p.needsUpdate = true; (fall.material as T.LineBasicMaterial).opacity = Math.sin(Math.min(1, fallK) * Math.PI); }
      // Names.
      for (const t of tags) {
        const on = (t.kind === "dir" || t.kind === "body" || layer.names) && fov < t.from; let ok = on; if (on) { const p = screen(t.v, t.sky); ok = p.front && p.x > -60 && p.x < el.clientWidth + 60 && p.y > -30 && p.y < el.clientHeight + 30 && (!t.sky || !layer.ground || p.up > -0.004); if (ok) { const dy = t.kind === "body" ? Math.max(t.dy, 14 + (SIZE[tagBody(t)] / fov) * el.clientHeight * 1.25) : t.dy; t.el.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y + dy).toFixed(1)}px) translate(-50%,-50%)`; } }
        if (t.el.hidden === ok) t.el.hidden = !ok;
      }
      if (picked) { const p = screen(vec(picked), true), r = picked.kind === "body" ? Math.max(27, (SIZE[picked.id] / fov) * el.clientHeight * 1.5) : picked.kind === "figure" ? 0 : 21; mark.hidden = !p.front || r === 0; mark.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; mark.style.width = mark.style.height = `${r * 2}px`; }
    },
    dispose() { dom.removeEventListener("pointerdown", pd); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); removeEventListener("pointercancel", pu); dom.removeEventListener("wheel", wh); labels.replaceChildren(); },
  };
  const tagBody = (t: Tag): Body => { for (const b of balls.values()) if (b.v === t.v) return b.id; return "Sun"; };
  const hands: SkyHands = {
    time(t, p) { ms = t; if (p.lat !== place.lat || p.lon !== place.lon) place = p; lay(); },
    layers(l) { Object.assign(layer, l); zLines.visible = oLines.visible = l.lines; road.visible = l.ecliptic; net.visible = l.grid; land.visible = l.ground; mw.k.value = l.milky ? 1 : 0; lay(); },
    look(t) { free = true; goal = { t }; vy = vp = 0; show(t); }, pick: show,
    zoom(k) { free = true; toF = clampF(toF * k); }, fov(f) { toF = clampF(f); }, lift(v) { lift = v; }, reset() { toF = base(); follow = null; },
    gyro(g) { if (!g) { gq = null; return; } free = true; goal = follow = null; gq ??= new THREE.Quaternion(); gq.set(...g); },
    heading: () => ({ az: ((yaw % 360) + 360) % 360, alt: pitch, fov }),
    where(t) { const v = vec(t).clone().normalize(), d = dirOf(t); return { ra: ((Math.atan2(v.y, v.x) / D) + 360) % 360, dec: Math.asin(v.z) / D, ...d }; },
  };
  hands.layers(layer);
  return { parts, hands };
}
