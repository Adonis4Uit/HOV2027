/**
 * What the 3D scenes share (22/12, after the owner's notes): a framing that never cuts anything at any screen shape, a real burning
 * Sun, round stars, planets with air around them, gold, glass, and coins for the glyphs that always face the visitor.
 */
import { planetMap } from "@/lib/light-img";
import type * as T from "three";
import type { Stage } from "./stage3d";

type Three = typeof T;
const D = Math.PI / 180;

/** The distance from which a box of w × h (at the middle of the scene) is wholly in the picture, whatever the shape of the screen. */
export const fitDistance = (camera: T.PerspectiveCamera, w: number, h: number, margin = 1.06) => {
  const t = Math.tan((camera.fov / 2) * D);
  return Math.max(h / 2 / t, w / 2 / (t * Math.max(0.2, camera.aspect))) * margin;
};

export function paint(THREE: Three, w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
/** A soft round light, for stars, glows and dust. */
export const softDot = (THREE: Three, stops: [number, string][] = [[0, "#fff"], [0.18, "rgba(255,255,255,.9)"], [0.45, "rgba(255,255,255,.22)"], [1, "rgba(255,255,255,0)"]]) =>
  paint(THREE, 128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });

/** Round stars of different size and colour on a far sphere, a few of them brighter. */
export function stars(THREE: Three, n = 420, r = 34, size = 0.42): T.Group {
  const g = new THREE.Group(), map = softDot(THREE);
  let q = 17; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (const [share, s, o] of [[0.78, 0.55, 0.55], [0.18, 1, 0.8], [0.04, 2, 1]] as const) {
    const p: number[] = [], c: number[] = [];
    for (let i = 0; i < n * share; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, k = Math.sqrt(1 - u * u); p.push(k * Math.cos(a) * r, u * r, k * Math.sin(a) * r); const w = rnd(); c.push(...(w < 0.5 ? [0.82, 0.88, 1] : w < 0.85 ? [1, 1, 1] : [1, 0.86, 0.68])); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.Points(geo, new THREE.PointsMaterial({ map, size: size * s, vertexColors: true, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.renderOrder = -5; g.add(m);
  }
  return g;
}

const NOISE = "float h31(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); } float fb(vec3 p){ return ns(p)*.5+ns(p*2.03)*.26+ns(p*4.1)*.15+ns(p*8.2)*.09; }";
export const GLSL_NOISE = NOISE;

/** A Sun that burns: moving granules, a hot rim and a crown of light that never ends in a hard edge. `tick` moves it. */
export function burningSun(THREE: Three, r: number, glow = 3.4): { group: T.Group; tick: (t: number) => void } {
  const group = new THREE.Group(), u = { t: { value: 0 } };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: "varying vec3 p; varying vec3 n; varying vec3 v; void main(){ p = position; n = normalize(normalMatrix*normal); vec4 q = modelViewMatrix*vec4(position,1.); v = normalize(-q.xyz); gl_Position = projectionMatrix*q; }",
    fragmentShader: `uniform float t; varying vec3 p; varying vec3 n; varying vec3 v; ${NOISE} void main(){ vec3 q = normalize(p); float a = fb(q*3.2 + vec3(0., t*.05, t*.03)); float b = fb(q*8. + a*2.6 - vec3(t*.07, 0., t*.05)); float d = max(dot(normalize(n), normalize(v)), 0.); vec3 c = mix(vec3(.93,.36,.05), vec3(1.,.72,.2), smoothstep(.25,.55,b)); c = mix(c, vec3(1.,.95,.72), smoothstep(.5,.78,b)); c = mix(vec3(1.,.55,.14), c, smoothstep(0.,.55,d)); c += vec3(1.,.8,.45)*pow(d, 3.)*.25; gl_FragColor = vec4(c, 1.); }`,
  }));
  const crown = (s: number, o: number, stops: [number, string][]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(THREE, stops), transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.setScalar(r * 2 * s); m.renderOrder = -1; group.add(m); return m; };
  const wide = crown(glow, 0.75, [[0, "rgba(255,196,96,.85)"], [0.3, "rgba(255,160,60,.42)"], [0.6, "rgba(255,120,40,.12)"], [1, "rgba(255,110,30,0)"]]);
  const near = crown(1.72, 0.95, [[0, "rgba(255,240,200,1)"], [0.5, "rgba(255,206,120,.85)"], [0.68, "rgba(255,170,70,.35)"], [1, "rgba(255,140,40,0)"]]);
  group.add(ball);
  return { group, tick: (t) => { u.t.value = t; ball.rotation.y = t * 0.03; const k = 1 + Math.sin(t * 0.9) * 0.02; wide.scale.setScalar(r * 2 * glow * k); near.scale.setScalar(r * 3.44 * (2 - k)); } };
}

/** A planet lit from a point of the scene, with its map, a soft terminator and the glow of its air. */
export function litPlanet(THREE: Three, r: number, url: string, o: { air?: number; base?: number; night?: number } = {}) {
  const u = { map: { value: null as T.Texture | null }, has: { value: 0 }, sun: { value: new THREE.Vector3() }, base: { value: new THREE.Color(o.base ?? 0x2a5180) }, night: { value: o.night ?? 0.13 } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: "varying vec3 n; varying vec3 w; varying vec2 vu; void main(){ vu = uv; vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; n = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*p; }",
    fragmentShader: "uniform sampler2D map; uniform float has, night; uniform vec3 sun, base; varying vec3 n; varying vec3 w; varying vec2 vu; void main(){ vec3 c = mix(base, texture2D(map, vu).rgb, has), N = normalize(n); float d = smoothstep(-.18,.42, dot(N, normalize(sun - w))); float f = pow(1. - max(dot(N, normalize(cameraPosition - w)), 0.), 2.6); vec3 o = pow(c*(d*1.28 + night), vec3(.84)); o += vec3(.38,.62,1.)*f*(.12 + d*.6); gl_FragColor = vec4(o, 1.); }",
  }));
  new THREE.TextureLoader().setCrossOrigin("anonymous").load(planetMap(url), (t) => { t.anisotropy = 8; u.map.value = t; u.has.value = 1; });
  const group = new THREE.Group(); group.add(mesh);
  if (o.air) {
    const air = new THREE.Mesh(new THREE.SphereGeometry(r * 1.12, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(o.air) } }, vertexShader: "varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }", fragmentShader: "uniform vec3 c; varying vec3 n; varying vec3 v; void main(){ float f = pow(max(dot(-n, v), 0.), 2.2); gl_FragColor = vec4(c, f*1.5); }" }));
    group.add(air);
  }
  return { group, mesh, sun: u.sun.value };
}

export const goldMaterial = (THREE: Three, env: T.Texture, rough = 0.24) => new THREE.MeshStandardMaterial({ color: 0xe6bf78, metalness: 0.92, roughness: rough, envMap: env, envMapIntensity: 1.25, emissive: 0x5a3e14, emissiveIntensity: 0.42 });

/** A glyph on a small enamel coin with a gold edge. It always faces us and it is drawn on top of what is behind it. */
export function glyphCoin(THREE: Three, glyph: string, size: number): { sprite: T.Sprite; light: (on: boolean) => void } {
  const make = (on: boolean) => paint(THREE, 192, 192, (x) => {
    x.translate(96, 96);
    if (on) { const h = x.createRadialGradient(0, 0, 56, 0, 0, 96); h.addColorStop(0, "rgba(255,220,140,.9)"); h.addColorStop(1, "rgba(255,200,100,0)"); x.fillStyle = h; x.fillRect(-96, -96, 192, 192); }
    const g = x.createLinearGradient(-60, -60, 60, 60); g.addColorStop(0, "#FFF0C2"); g.addColorStop(0.45, "#C79A4C"); g.addColorStop(1, "#8A6128");
    x.beginPath(); x.arc(0, 0, 70, 0, 7); x.fillStyle = g; x.fill();
    const e = x.createRadialGradient(-18, -22, 6, 0, 0, 64); if (on) { e.addColorStop(0, "#FFF7DD"); e.addColorStop(1, "#F0C873"); } else { e.addColorStop(0, "#2D2748"); e.addColorStop(1, "#100D1F"); }
    x.beginPath(); x.arc(0, 0, 62, 0, 7); x.fillStyle = e; x.fill();
    x.fillStyle = on ? "#2A1608" : "#F6E6BE"; x.font = "78px 'Noto Sans Symbols', 'Segoe UI Symbol', 'Apple Symbols', serif"; x.textAlign = "center"; x.textBaseline = "alphabetic";
    // Centred on the ink of the glyph: fonts leave very different room above and below.
    const m = x.measureText(glyph + "\uFE0E"); x.fillText(glyph + "\uFE0E", (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2 + 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  });
  const off = make(false), lit = make(true);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: off, transparent: true, depthWrite: false }));
  sprite.scale.setScalar(size); sprite.renderOrder = 6;
  sprite.addEventListener("removed", () => { off.dispose(); lit.dispose(); });
  return { sprite, light: (on) => { const m = sprite.material as T.SpriteMaterial; m.map = on ? lit : off; } };
}

/** A name in the picture, sharp on every screen. */
export function nameTag(THREE: Three, text: string, size: number, colour = "#F6EBD2"): T.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: paint(THREE, 1024, 160, (x) => { x.font = "500 88px Inter, system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 16; x.lineJoin = "round"; x.strokeStyle = "rgba(6,5,16,.78)"; x.strokeText(text, 512, 84); x.fillStyle = colour; x.fillText(text, 512, 84); }), transparent: true, depthTest: false, depthWrite: false }));
  s.scale.set(size * 6.4, size, 1); s.renderOrder = 8; return s;
}
/** The shade a thing leaves on the table under it. */
export function contactShadow(THREE: Three, w: number, d: number, o = 0.55): T.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: softDot(THREE, [[0, "rgba(0,0,0,1)"], [0.4, "rgba(0,0,0,.6)"], [1, "rgba(0,0,0,0)"]]), transparent: true, opacity: o, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m;
}
export type { Stage };

/** Cut stone drawn by hand: the light goes in, breaks on the facets of the back and comes out in pieces that change as the stone turns. */
export const cutStone = (THREE: Three, colour: string, deep: string) => new THREE.ShaderMaterial({
  uniforms: { c: { value: new THREE.Color(colour) }, d: { value: new THREE.Color(deep) }, t: { value: 0 } },
  vertexShader: "varying vec3 n, w, o; void main(){ o = position; n = normalize(mat3(modelMatrix)*normal); vec4 p = modelMatrix*vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }",
  fragmentShader: `varying vec3 n, w, o; uniform vec3 c, d; uniform float t;
    float hh(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.7)))*43758.5); }
    float shard(vec3 R, float seg, vec3 N){ vec3 q = o*.95+R*.85; float a = atan(q.y, q.x)/6.28318+.5, k = floor(a*seg), l = floor(length(q.xy)*4.2+step(.5, fract(a*seg))*.5), e = min(fract(a*seg), 1.-fract(a*seg)); float b = .5+.5*sin(k*2.4+l*1.9+dot(N, vec3(13., 9., 5.))+hh(vec3(k, l, 1.))*4.); return b*smoothstep(.0, .05, e)+.10*(1.-smoothstep(.0, .05, e)); }
    void main(){ vec3 N = normalize(n), V = normalize(cameraPosition-w); if(dot(N, V) < 0.) N = -N; float nv = max(dot(N, V), 0.), rim = pow(1.-nv, 3.);
      vec3 r1 = refract(-V, N, .42), r2 = refract(-V, N, .46); float a = shard(r1, 16., N), b = shard(r2*1.6, 32., N.yzx), m = a*.62+b*.38;
      vec3 col = mix(d*d*.55, c*1.05, pow(m, 1.35)); col += c*c*pow(b, 6.)*1.1; col += vec3(1., .98, .95)*pow(a*b, 5.)*1.5;
      col += (vec3(.5)+.5*cos(6.283*(m*2.2+vec3(0., .33, .67))))*pow(b, 9.)*.35; // the fire of the stone
      vec3 h1 = reflect(-normalize(vec3(.45, .85, .8)), N), h2 = reflect(-normalize(vec3(-.8, .25, .7)), N); col += vec3(1.)*(pow(max(dot(h1, V), 0.), 60.)*.95+pow(max(dot(h2, V), 0.), 36.)*.4); col += mix(c, vec3(1.), .6)*rim*.42;
      gl_FragColor = vec4(pow(clamp(col, 0., 1.), vec3(.66)), 1.); }`,
});
