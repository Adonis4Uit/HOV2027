"use client";
// New idea 55 (22/12): the kaleidoscope of a Venus sign. Its colours and its glyph turn between the mirrors; the finger turns the tube and the
// picture can be kept as a wallpaper of the phone. Site (page of every sign) and HOV APP (The sky).
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { cn } from "@/lib/cn";
import { mountStage } from "@/lib/stage3d";
import { paint } from "@/lib/stage3d-kit";
import { PALETTES } from "@/lib/style";

const G = [..."♈♉♊♋♌♍♎♏♐♑♒♓"];

export function Kaleidoscope({ sign, name, app = false, className }: { sign: Sign; name: string; app?: boolean; className?: string }) {
  const t = useTranslations("Kaleidoscope");
  const box = useRef<HTMLDivElement>(null), keep = useRef<(() => string | null) | null>(null), sides = useRef(8);
  const [n, setN] = useState(8);
  const [off, setOff] = useState(false);
  sides.current = n;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const glyph = paint(THREE, 256, 256, (x) => { x.fillStyle = "#fff"; x.font = "190px 'Noto Sans Symbols', 'Segoe UI Symbol', 'Apple Symbols', serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(G[SIGNS.indexOf(sign)] + "\uFE0E", 128, 136); });
      const p = PALETTES[sign].map((c) => new THREE.Color(c));
      const u = { t: { value: 7 }, a: { value: 0 }, asp: { value: 1 }, n: { value: 8 }, g: { value: glyph }, c0: { value: p[0] }, c1: { value: p[1] }, c2: { value: p[2] }, zoom: { value: 1.07 } };
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: u, depthTest: false,
        vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: `varying vec2 v; uniform float t, a, asp, n, zoom; uniform sampler2D g; uniform vec3 c0, c1, c2;
          vec2 rot(vec2 p, float r){ float c = cos(r), s = sin(r); return vec2(c*p.x - s*p.y, s*p.x + c*p.y); }
          float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
          // Pieces of coloured glass: a Voronoi mosaic with thin gold leading.
          vec3 mosaic(vec2 p, out float lead){
            vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; vec2 id = i;
            for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o = vec2(float(x), float(y)); vec2 q = i + o; vec2 r = o + .5 + .42*sin(t*.35 + 6.283*vec2(h(q), h(q+7.7))) - f; float d = dot(r,r); if(d < d1){ d2 = d1; d1 = d; id = q; } else if(d < d2) d2 = d; }
            lead = smoothstep(.0, .07, sqrt(d2) - sqrt(d1)); float k = h(id*1.7);
            vec3 c = k < .34 ? c0 : k < .67 ? c1 : c2; c = mix(vec3(dot(c, vec3(.3,.59,.11))), c, 1.35); c = mix(c, vec3(1.,.95,.85), .10*h(id+3.)); c *= .42 + .95*h(id+9.);
            return c + (1.-sqrt(d1))*.12*mix(c, vec3(1., .9, .7), .3);
          }
          void main(){
            vec2 p = v; if(asp > 1.) p.x *= asp; else p.y /= asp; p *= zoom;
            float r = length(p), w = 3.14159265/n, ang = atan(p.y, p.x) + a*.35; ang = abs(mod(ang, 2.*w) - w);
            vec2 q = r*vec2(cos(ang), sin(ang));
            vec2 s = rot(q*4.6 + vec2(sin(t*.11 + a), cos(t*.09 - a*.7))*1.4, a*.6 + t*.03);
            float lead; vec3 c = mosaic(s, lead);
            c = mix(vec3(.85,.65,.34)*1.05, c, lead);
            // The glyph falls among the glass, more than once.
            for(int i=0;i<3;i++){ float f = float(i); vec2 o = vec2(.42 + .36*f + .05*sin(t*.3+f), .10 + .09*sin(t*.21 + a + f*2.)); vec2 m = rot(q - o, t*.12*(f-1.) + a*.5 + f)/(.2 + .05*f); float k = texture2D(g, m*.5+.5).a * step(abs(m.x),1.)*step(abs(m.y),1.); c = mix(c, vec3(1.,.93,.76), k*.9); }
            float rim = abs(ang/w - .5)*2.; c *= .84 + .16*smoothstep(1., .82, rim);
            c += vec3(1.,.85,.55)*exp(-r*r*34.)*.2;
            c *= 1. - .42*smoothstep(.75, 1.75, r);
            gl_FragColor = vec4(pow(clamp(c,0.,1.), vec3(.4545)), 1.);
          }`,
      }));
      quad.frustumCulled = false; scene.add(quad);
      let v = 0;
      keep.current = () => {
        const w = 1080, h = 1920, old = renderer.getPixelRatio();
        renderer.setPixelRatio(1); renderer.setSize(w, h, false); u.asp.value = w / h; u.zoom.value = 0.78;
        renderer.render(scene, camera);
        let url: string | null = null; try { url = renderer.domElement.toDataURL("image/jpeg", 0.92); } catch { /* the picture cannot be read */ }
        u.zoom.value = 1.07; renderer.setPixelRatio(old); renderer.setSize(el.clientWidth || 300, el.clientHeight || 300, false);
        return url;
      };
      return {
        frame(dt) { u.asp.value = camera.aspect; u.n.value += (sides.current - u.n.value) * Math.min(1, dt * 6); if (Math.abs(sides.current - u.n.value) < 0.01) u.n.value = sides.current; v *= 0.95; u.a.value += v + (reduce ? 0 : dt * 0.05); if (!reduce) u.t.value += dt; },
        drag(dx, dy) { v = (dx - dy * 0.4) * 0.006; if (reduce) u.t.value += Math.abs(dx) * 0.01; },
        dispose() { keep.current = null; glyph.dispose(); },
      };
    }, { fail: () => setOff(true) });
  }, [sign]);
  const save = () => { const url = keep.current?.(); if (!url) return; const l = document.createElement("a"); l.href = url; l.download = `house-of-venus-${sign}.jpg`; document.body.appendChild(l); l.click(); l.remove(); };
  if (off) return null;
  const chip = (on: boolean) => cn("min-h-11 min-w-11 rounded-full border px-4 text-[14px] transition-colors", on ? "border-gold bg-gold/15" : "border-hairline hover:border-gold");
  return (
    <div className={cn("grid items-center gap-8", !app && "md:grid-cols-[minmax(0,520px)_minmax(0,1fr)] md:gap-14", className)}>
      <div className="relative mx-auto aspect-square w-full max-w-[520px] rounded-full p-[10px] shadow-[0_40px_90px_-40px_rgba(0,0,0,.75)] [background:conic-gradient(from_40deg,#6b4a1e,#f3e2b8,#a9782f,#fff1cc,#8a6128,#f3e2b8,#6b4a1e)]">
        <div ref={box} role="img" aria-label={t("alt", { sign: name })} className="absolute inset-[10px] overflow-hidden rounded-full bg-[#120d18] ring-4 ring-[#1a1320] [&>canvas]:rounded-full" />
      </div>
      <div>
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title", { sign: name })}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <div role="group" aria-label={t("mirrors")} className="mt-6 flex flex-wrap items-center gap-2"><span className="mr-1 text-[14px] text-muted">{t("mirrors")}</span>{[6, 8, 12].map((k) => <button key={k} type="button" aria-pressed={n === k} onClick={() => setN(k)} className={chip(n === k)}>{k}</button>)}</div>
        <button type="button" onClick={save} className="mt-5 min-h-12 rounded-full bg-ink px-7 text-[14px] text-bg transition-colors hover:bg-plum hover:text-white">{t("save")}</button>
      </div>
    </div>
  );
}
