// Living fabrics (owner's request 22/12: «lucidi, che si muovono»): the photo of a fabric is lit again by a small shader. The folds
// are read once from the light and dark of the photo, so a light that follows the finger (or wanders by itself) really slides over
// them; every kind of fabric answers its own way: satin gleams, sequins twinkle, velvet glows at the edges, veils sway.
// One hidden WebGL canvas draws every visible card and hands the finished picture over without copying it. It runs at the full speed
// of a normal screen (60 a second); where a phone cannot keep up, the pictures get smaller instead of jerking.
import type { FabKind } from "./venus-traits";

/** gloss: how sharp the light is · shine: how strong · wave: how much it sways · glint: sparkles · edge: glow at the folds · veil: see-through. */
type Feel = { gloss: number; shine: number; wave: number; glint: number; edge: number; veil: number; iri: number };
const F = (gloss: number, shine: number, wave: number, glint = 0, edge = 0, veil = 0, iri = 0): Feel => ({ gloss, shine, wave, glint, edge, veil, iri });
export const FEEL: Record<FabKind, Feel> = {
  satin: F(10, 0.8, 0.9), velvet: F(4, 0.3, 0.5, 0, 0.7), sequin: F(14, 0.45, 0.55, 1, 0, 0, 0.25), leather: F(18, 0.8, 0.25), suede: F(3, 0.22, 0.35, 0, 0.35), scales: F(18, 0.7, 0.28, 0.12),
  sheer: F(6, 0.35, 1.5, 0, 0, 0.4), lace: F(5, 0.2, 0.9, 0, 0, 0.1), knit: F(3, 0.2, 0.5, 0, 0.35), wool: F(3, 0.18, 0.38), crisp: F(4, 0.22, 0.42), denim: F(4, 0.2, 0.28), cord: F(4, 0.28, 0.38, 0, 0.4),
  fur: F(4, 0.28, 1, 0, 0.45), feather: F(6, 0.4, 1.25, 0, 0.3), brocade: F(10, 0.5, 0.42, 0.25), embroidery: F(7, 0.35, 0.55, 0.1), print: F(7, 0.32, 0.8), metal: F(15, 1, 0.6, 0.3, 0, 0, 0.12),
};
const VERT = "attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }";
const FRAG = `precision highp float; varying vec2 uv; uniform sampler2D tex, nrm; uniform float t, touch, seed; uniform vec2 ptr; uniform vec4 a; uniform vec3 b;
float hash(vec2 q){ q = fract(q*vec2(.1031,.1030)); q += dot(q, q.yx+33.33); return fract((q.x+q.y)*q.y*97.); }
void main(){
  vec2 d = uv-ptr; d.y *= 1.333; float r2 = dot(d,d), near = exp(-r2*8.)*touch;
  // The sway: three slow waves that never line up, and a ring that spreads softly from the finger.
  vec2 w = vec2(sin(uv.y*4.2+t*.62+seed)*.62 + sin(uv.y*7.1-t*.41+uv.x*3.)*.26 + sin(uv.x*2.3+t*.27)*.2, cos(uv.x*3.6+t*.5+seed*2.)*.6 + sin(uv.y*3.1+uv.x*2.+t*.36)*.3);
  vec2 q = uv*.94+.03 + w*.0125*a.z - d*near*.085*a.z + normalize(d+1e-4)*sin(sqrt(r2)*16.-t*3.2)*near*.0035*a.z;
  vec3 c = texture2D(tex,q).rgb; vec4 N = texture2D(nrm,q);
  if (b.y > 0.) { vec3 c2 = texture2D(tex, q*.92+.04 + vec2(sin(t*.31+seed), cos(t*.27))*.022).rgb; c = mix(c, 1.-(1.-c)*(1.-c2*.3), b.y); }
  vec3 n = normalize(vec3((N.xy-.5)*3.2 + w.yx*.10*a.z, 1.));
  vec2 lp = mix(vec2(.5+.5*sin(t*.23+seed), .4+.36*cos(t*.19+seed*1.7)), ptr, touch);
  vec3 L = normalize(vec3(lp-uv, .62)); vec3 H = normalize(L+vec3(0.,0.,1.));
  float df = dot(n,L), sp = pow(max(dot(n,H),0.), a.x*5.), y = dot(c, vec3(.3,.59,.11));
  // Pale fabrics keep their texture: the light fades where the cloth is already bright.
  float room = 1.-smoothstep(.42,.95,y)*.86;
  c *= .84 + .26*df; c += (c*.8+.2)*sp*a.y*.55*(.3+y)*room;
  c += c*pow(1.-n.z, 1.15)*b.x*1.5*(.75+.25*sin(t*.4+q.x*2.5))*room;
  if (a.w > 0.) { vec2 g = q*vec2(32.,42.6); vec2 id = floor(g); float r = hash(id+floor(seed)); vec2 f = fract(g)-.5;
    float on = pow(.5+.5*sin(t*(.5+r*.9)+r*40.+dot(lp-q, vec2(7.,6.))), 26.); float s = on*smoothstep(.5,.0,length(f))*smoothstep(.15,.5,y);
    vec3 tint = mix(vec3(1.,.97,.9), .5+.5*cos(6.28*(r+vec3(0.,.33,.67))), b.z); c += tint*s*a.w*.95; }
  if (b.z > 0.) c = mix(c, c*(.72+.56*(.5+.5*cos(6.28*(N.z*.9+df*.6+t*.03+vec3(0.,.33,.67))))), b.z*.55);
  float m = max(c.r, max(c.g, c.b)); if (m > .8) c *= (.8 + (1.-exp(-(m-.8)*3.2))*.165)/m;
  gl_FragColor = vec4(c,1.);
}`;

const SIZES = [[432, 576], [324, 432], [234, 312]] as const;
export const CLOTH_W = SIZES[0][0], CLOTH_H = SIZES[0][1];
type Out = { put: (g: Gl) => void };
type Card = { out: Out; src: string; feel: Feel; seed: number; seen: boolean; hold: boolean; touch: number; aim: number; x: number; y: number; px: number; py: number; drawn: () => void; fail: () => void };
type Gl = { gl: WebGLRenderingContext; canvas: HTMLCanvasElement | OffscreenCanvas; u: Record<string, WebGLUniformLocation | null> };
type Pic = { tex: WebGLTexture; nrm: WebGLTexture };
let G: Gl | null | undefined;
const cards = new Set<Card>();
const pics = new Map<string, Pic | "wait" | "bad">();
let raf = 0, last = 0, clock = 0, level = 0, slow = 0, turn = 0;
/** Hand over the drawn picture as it is (no copy) where the browser can. */
const handOver = () => typeof OffscreenCanvas !== "undefined" && typeof ImageBitmapRenderingContext !== "undefined" && "transferToImageBitmap" in OffscreenCanvas.prototype;

function open(): Gl | null {
  if (G !== undefined) return G;
  const [w, h] = SIZES[level]!;
  const make = (c: HTMLCanvasElement | OffscreenCanvas) => { c.width = w; c.height = h; return { c, gl: c.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false }) as WebGLRenderingContext | null }; };
  let { c: canvas, gl } = make(handOver() ? new OffscreenCanvas(w, h) : document.createElement("canvas"));
  if (!gl && canvas instanceof HTMLCanvasElement === false) ({ c: canvas, gl } = make(document.createElement("canvas")));
  if (!gl) return (G = null);
  const pr = gl.createProgram()!;
  for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const sh = gl.createShader(k)!; gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh); }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return (G = null);
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["t", "touch", "seed", "ptr", "a", "b", "tex", "nrm"].map((k) => [k, gl!.getUniformLocation(pr, k)]));
  gl.uniform1i(u.tex!, 0); gl.uniform1i(u.nrm!, 1);
  canvas.addEventListener("webglcontextlost", () => { G = undefined; pics.clear(); });
  return (G = { gl, canvas, u });
}

/** The folds of a photo as a map of slopes: broad ones (the drape) and a little of the weave. Done once per picture. */
function slopes(im: HTMLImageElement) {
  const w = 270, h = 360, c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(im, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data, L = new Float32Array(w * h);
  for (let i = 0; i < L.length; i++) L[i] = (d[i * 4]! * 0.3 + d[i * 4 + 1]! * 0.59 + d[i * 4 + 2]! * 0.11) / 255;
  const blur = (src: Float32Array, r: number) => {
    const t = new Float32Array(src.length), o = new Float32Array(src.length), k = 1 / (2 * r + 1);
    for (let y = 0; y < h; y++) { let s = 0; for (let i = -r; i <= r; i++) s += src[y * w + Math.min(w - 1, Math.max(0, i))]!; for (let i = 0; i < w; i++) { t[y * w + i] = s * k; s += src[y * w + Math.min(w - 1, i + r + 1)]! - src[y * w + Math.max(0, i - r)]!; } }
    for (let i = 0; i < w; i++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + i]!; for (let y = 0; y < h; y++) { o[y * w + i] = s * k; s += t[Math.min(h - 1, y + r + 1) * w + i]! - t[Math.max(0, y - r) * w + i]!; } }
    return o;
  };
  const wide = blur(blur(L, 5), 4), fine = blur(L, 1), g = (A: Float32Array, i: number, j: number) => A[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))]!;
  const b8 = (v: number) => Math.max(0, Math.min(255, Math.round((v * 0.5 + 0.5) * 255)));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, nx = (g(wide, i - 2, j) - g(wide, i + 2, j)) * 5.5 + (g(fine, i - 1, j) - g(fine, i + 1, j)) * 0.7, ny = (g(wide, i, j - 2) - g(wide, i, j + 2)) * 5.5 + (g(fine, i, j - 1) - g(fine, i, j + 1)) * 0.7;
    d[k] = b8(nx); d[k + 1] = b8(ny); d[k + 2] = Math.round(g(wide, i, j) * 255); d[k + 3] = 255;
  }
  return id;
}
function picture(g: Gl, src: string) {
  const p = pics.get(src);
  if (p) return p;
  pics.set(src, "wait");
  const im = new window.Image(); im.crossOrigin = "anonymous"; im.decoding = "async";
  const ready = () => {
    if (G !== g) return;
    const { gl } = g;
    const up = (put: () => void) => {
      const tx = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tx); put();
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return tx;
    };
    try {
      const map = slopes(im);
      gl.activeTexture(gl.TEXTURE0);
      pics.set(src, { tex: up(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im)), nrm: up(() => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map)) });
    } catch { pics.set(src, "bad"); }
  };
  // Prepared in a quiet moment, one at a time: loading must not make the others jump.
  im.onload = () => { const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback; if (idle) idle(ready, { timeout: 600 }); else setTimeout(ready, 30); };
  im.onerror = () => pics.set(src, "bad");
  im.src = src;
  return "wait" as const;
}
function loop(now: number) {
  raf = 0;
  const live = [...cards].filter((c) => c.seen && !c.hold);
  if (!live.length) { last = 0; return; }
  raf = requestAnimationFrame(loop);
  const gap = last ? now - last : 16.7;
  if (gap < 12) return; // screens of 90 or 120: 60 a second is already smooth, and kinder to the battery
  last = now;
  const dt = Math.min(gap, 50) / 1000; clock += dt;
  const g = open();
  if (!g) { live.forEach((c) => c.fail()); cards.clear(); return; }
  // Too slow for a while: smaller pictures; still too slow: the cards take turns.
  slow = slow * 0.95 + (gap > 21 && gap < 250 ? 0.05 : 0);
  if (slow > 0.55 && level < SIZES.length - 1) { level++; slow = 0; const [w, h] = SIZES[level]!; g.canvas.width = w; g.canvas.height = h; g.gl.viewport(0, 0, w, h); }
  const share = slow > 0.7 && level === SIZES.length - 1 && live.length > 2; turn ^= 1;
  const { gl, u } = g, ease = 1 - Math.exp(-dt * 5), follow = 1 - Math.exp(-dt * 11);
  live.forEach((c, i) => {
    c.touch += (c.aim - c.touch) * ease; c.px += (c.x - c.px) * follow; c.py += (c.y - c.py) * follow;
    if (share && i % 2 === turn) return;
    const p = picture(g, c.src);
    if (p === "bad") { c.fail(); cards.delete(c); return; }
    if (p === "wait") return;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, p.nrm); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.tex);
    gl.uniform1f(u.t!, clock + 40); gl.uniform1f(u.touch!, c.touch); gl.uniform1f(u.seed!, c.seed); gl.uniform2f(u.ptr!, c.px, c.py);
    gl.uniform4f(u.a!, c.feel.gloss, c.feel.shine, c.feel.wave, c.feel.glint); gl.uniform3f(u.b!, c.feel.edge, c.feel.veil, c.feel.iri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    c.out.put(g);
    c.drawn();
  });
}

/** Brings one card to life. Returns the controls, or null where it cannot (no WebGL, reduced motion): the photo stays. */
export function liveCloth(el: HTMLCanvasElement, src: string, kind: FabKind, on: { drawn: () => void; fail: () => void }) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const g = open();
  if (!g) return null;
  let out: Out;
  if (!(g.canvas instanceof HTMLCanvasElement)) {
    const cx = el.getContext("bitmaprenderer");
    if (!cx) return null;
    out = { put: (x) => cx.transferFromImageBitmap((x.canvas as OffscreenCanvas).transferToImageBitmap()) };
  } else {
    const cx = el.getContext("2d", { alpha: false });
    if (!cx) return null;
    out = { put: (x) => cx.drawImage(x.canvas as HTMLCanvasElement, 0, 0, el.width, el.height) };
  }
  const c: Card = { out, src, feel: FEEL[kind], seed: (src.length * 7 + src.charCodeAt(src.length - 6)) % 17, seen: false, hold: false, touch: 0, aim: 0, x: 0.5, y: 0.5, px: 0.5, py: 0.5, ...on };
  cards.add(c);
  const go = () => { if (c.seen && !c.hold && !raf) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(([e]) => { c.seen = !!e?.isIntersecting; go(); }, { rootMargin: "60px" });
  io.observe(el);
  return {
    point: (x: number, y: number) => { if (c.touch < 0.05 && c.aim === 0) { c.px = x; c.py = y; } c.x = x; c.y = y; c.aim = 1; },
    leave: () => { c.aim = 0; },
    /** Turned over: nothing to draw until it comes back. */
    hold: (v: boolean) => { c.hold = v; go(); },
    stop: () => { io.disconnect(); cards.delete(c); },
  };
}
