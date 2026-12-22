// Living fabrics (owner's request 22/12: «lucidi, che si muovono»): the photo of a fabric is lit again by a small shader. The folds
// are read from the light and dark of the photo, so a light that follows the finger (or wanders by itself) really slides over
// them; every kind of fabric answers its own way: satin gleams, sequins twinkle, velvet glows at the edges, veils sway.
// One hidden WebGL canvas draws every visible card, so twenty fabrics cost one context.
import type { FabKind } from "./venus-traits";

/** gloss: how sharp the light is · shine: how strong · wave: how much it sways · glint: sparkles · edge: glow at the folds · veil: see-through. */
type Feel = { gloss: number; shine: number; wave: number; glint: number; edge: number; veil: number; iri: number };
const F = (gloss: number, shine: number, wave: number, glint = 0, edge = 0, veil = 0, iri = 0): Feel => ({ gloss, shine, wave, glint, edge, veil, iri });
export const FEEL: Record<FabKind, Feel> = {
  satin: F(14, 0.75, 0.8), velvet: F(4, 0.3, 0.45, 0, 0.7), sequin: F(18, 0.45, 0.5, 1, 0, 0, 0.25), leather: F(26, 0.8, 0.18), suede: F(3, 0.22, 0.3, 0, 0.35), scales: F(24, 0.8, 0.22, 0.12),
  sheer: F(8, 0.35, 1.5, 0, 0, 0.45), lace: F(6, 0.22, 0.8, 0, 0, 0.12), knit: F(3, 0.2, 0.4, 0, 0.35), wool: F(3, 0.18, 0.3), crisp: F(5, 0.25, 0.35), denim: F(4, 0.2, 0.2), cord: F(4, 0.3, 0.3, 0, 0.4),
  fur: F(4, 0.3, 0.9, 0, 0.45), feather: F(7, 0.45, 1.2, 0, 0.3), brocade: F(12, 0.55, 0.35, 0.3), embroidery: F(9, 0.4, 0.5, 0.12), print: F(8, 0.35, 0.7), metal: F(20, 1, 0.55, 0.35, 0, 0, 0.12),
};
const VERT = "attribute vec2 p; varying vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }";
const FRAG = `precision mediump float; varying vec2 uv; uniform sampler2D tex; uniform float t, touch, seed; uniform vec2 ptr; uniform vec4 a; uniform vec3 b;
float lum(vec2 q){ return dot(texture2D(tex,q).rgb, vec3(.3,.59,.11)); }
float hash(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 q = vec2(uv.x, 1.-uv.y); vec2 d = q-ptr; d.y *= 1.33; float near = exp(-dot(d,d)*9.)*touch;
  vec2 w = vec2(sin(q.y*5.+t*.85+seed)*.7 + sin(q.y*11.-t*1.3+q.x*4.)*.3, cos(q.x*4.+t*.7+seed*2.)*.8);
  q = q*.94+.03 + w*.011*a.z - normalize(d+1e-4)*near*.022*a.z;
  vec3 c = texture2D(tex,q).rgb;
  if (b.y > 0.) { vec3 c2 = texture2D(tex, q*.92+.04 + vec2(sin(t*.5+seed), cos(t*.4))*.02).rgb; c = mix(c, 1.-(1.-c)*(1.-c2*.35), b.y); }
  float e = .007; vec3 n = normalize(vec3((lum(q-vec2(e,0.))-lum(q+vec2(e,0.)))*2.6, (lum(q-vec2(0.,e))-lum(q+vec2(0.,e)))*2.6, 1.));
  vec2 lp = mix(vec2(.5+.55*sin(t*.42+seed), .42+.4*cos(t*.31+seed*1.7)), ptr, touch);
  vec3 L = normalize(vec3(lp-uv*vec2(1.,-1.)-vec2(0.,1.), .55)); vec3 H = normalize(L+vec3(0.,0.,1.));
  float df = dot(n,L), sp = pow(max(dot(n,H),0.), a.x*6.), spot = exp(-dot(d,d)*3.);
  float y = dot(c, vec3(.3,.59,.11));
  c *= .86 + .3*df; c += (c*.75+.25)*sp*a.y*.5*(.35+y);
  c += c*pow(1.-n.z, 1.2)*b.x*1.6*(.6+.4*sin(t*.6+q.x*3.));
  if (a.w > 0.) { vec2 g = q*vec2(34.,45.); vec2 id = floor(g); float r = hash(id+seed); vec2 f = fract(g)-.5;
    float on = pow(max(0., sin(t*(1.+r*2.2)+r*40.+dot(lp-q, vec2(9.,7.)))), 22.); float s = on*smoothstep(.45,.0,length(f))*smoothstep(.18,.5,y);
    vec3 tint = mix(vec3(1.,.97,.9), .5+.5*cos(6.28*(r+vec3(0.,.33,.67))), b.z); c += tint*s*a.w*1.1; }
  if (b.z > 0.) c = mix(c, c*(.7+.6*(.5+.5*cos(6.28*(y*.9+df*.7+t*.05+vec3(0.,.33,.67))))), b.z*.55);
  gl_FragColor = vec4(c,1.);
}`;

export const CLOTH_W = 324, CLOTH_H = 432;
type Card = { out: CanvasRenderingContext2D; src: string; feel: Feel; seed: number; seen: boolean; touch: number; aim: number; x: number; y: number; drawn: () => void; fail: () => void };
type Gl = { gl: WebGLRenderingContext; canvas: HTMLCanvasElement; u: Record<string, WebGLUniformLocation | null> };
let G: Gl | null | undefined;
const cards = new Set<Card>();
const pics = new Map<string, WebGLTexture | "wait" | "bad">();
let raf = 0, last = 0;

function open(): Gl | null {
  if (G !== undefined) return G;
  const canvas = document.createElement("canvas"); canvas.width = CLOTH_W; canvas.height = CLOTH_H;
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: "low-power" });
  if (!gl) return (G = null);
  const pr = gl.createProgram()!;
  for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const sh = gl.createShader(k)!; gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh); }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return (G = null);
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); const at = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  canvas.addEventListener("webglcontextlost", () => { G = undefined; pics.clear(); });
  return (G = { gl, canvas, u: Object.fromEntries(["t", "touch", "seed", "ptr", "a", "b"].map((k) => [k, gl.getUniformLocation(pr, k)])) });
}
function picture(g: Gl, src: string) {
  const p = pics.get(src);
  if (p) return p;
  pics.set(src, "wait");
  const im = new window.Image(); im.crossOrigin = "anonymous";
  im.onload = () => {
    if (G !== g) return;
    const { gl } = g, tx = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tx);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); } catch { pics.set(src, "bad"); return; }
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    pics.set(src, tx);
  };
  im.onerror = () => pics.set(src, "bad");
  im.src = src;
  return "wait" as const;
}
function loop(now: number) {
  raf = 0;
  const live = [...cards].filter((c) => c.seen);
  if (!live.length) return;
  raf = requestAnimationFrame(loop);
  if (now - last < 30) return; // about 30 frames a second is plenty for cloth, and kind to the battery
  last = now;
  const g = open();
  if (!g) { live.forEach((c) => c.fail()); cards.clear(); return; }
  const { gl, u } = g;
  for (const c of live) {
    const tx = picture(g, c.src);
    if (tx === "bad") { c.fail(); cards.delete(c); continue; }
    if (tx === "wait") continue;
    c.touch += (c.aim - c.touch) * 0.12;
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.uniform1f(u.t!, now / 1000); gl.uniform1f(u.touch!, c.touch); gl.uniform1f(u.seed!, c.seed); gl.uniform2f(u.ptr!, c.x, c.y);
    gl.uniform4f(u.a!, c.feel.gloss, c.feel.shine, c.feel.wave, c.feel.glint); gl.uniform3f(u.b!, c.feel.edge, c.feel.veil, c.feel.iri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    c.out.drawImage(g.canvas, 0, 0);
    c.drawn();
  }
}

/** Brings one card to life. Returns the controls, or null where it cannot (no WebGL, reduced motion): the photo stays. */
export function liveCloth(el: HTMLCanvasElement, src: string, kind: FabKind, on: { drawn: () => void; fail: () => void }) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !open()) return null;
  const out = el.getContext("2d");
  if (!out) return null;
  const c: Card = { out, src, feel: FEEL[kind], seed: (src.length * 7 + src.charCodeAt(src.length - 6)) % 17, seen: false, touch: 0, aim: 0, x: 0.5, y: 0.5, ...on };
  cards.add(c);
  const io = new IntersectionObserver(([e]) => { c.seen = !!e?.isIntersecting && !document.hidden; if (c.seen && !raf) raf = requestAnimationFrame(loop); }, { rootMargin: "80px" });
  io.observe(el);
  return {
    point: (x: number, y: number) => { c.x = x; c.y = y; c.aim = 1; },
    leave: () => { c.aim = 0; },
    stop: () => { io.disconnect(); cards.delete(c); },
  };
}
