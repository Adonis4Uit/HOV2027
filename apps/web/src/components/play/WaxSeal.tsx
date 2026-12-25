"use client";
// 3D idea 60 (23/12): an envelope closed with sealing wax. The wax is poured, the brass stamp comes down and leaves the sign in it; the light follows the finger.
// The picture is made in the browser and can be saved for a card or a message.
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { cn } from "@/lib/cn";
import { mountStage } from "@/lib/stage3d";
import { paint } from "@/lib/stage3d-kit";

const WAX = ["#8E1426", "#4A1A45", "#1E3A34", "#20264F", "#A9782F"], PAPER = ["#EADFCB", "#D9C3C0", "#2A1A2E"];
const GLYPH = [..."♈♉♊♋♌♍♎♏♐♑♒♓"];

export function WaxSeal() {
  const t = useTranslations("WaxSeal"), ts = useTranslations("Signs");
  const { chart, ready } = useMyChart();
  const [sign, setSign] = useState<Sign>("libra"), [mine, setMine] = useState(false), [wax, setWax] = useState(0), [paper, setPaper] = useState(0), [to, setTo] = useState(""), [off, setOff] = useState(false);
  const box = useRef<HTMLDivElement>(null), face = useRef<HTMLSpanElement>(null), api = useRef<{ press: () => void; look: (s: number, w: number, p: number, n: string) => void; save: () => string } | null>(null), now = useRef({ s: 6, w: 0, p: 0, n: "" });
  now.current = { s: SIGNS.indexOf(sign), w: wax, p: paper, n: to };
  useLayoutEffect(() => { if (chart && !mine) setSign(chart.venus.sign); }, [chart, mine]);
  useEffect(() => { const c = now.current; api.current?.look(c.s, c.w, c.p, c.n); }, [sign, wax, paper, to]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const clean = mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const serif = face.current ? getComputedStyle(face.current).fontFamily : "serif", col = (h: string) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
      const stamp = (s: number) => paint(THREE, 512, 512, (x) => { x.fillStyle = "#000"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#fff"; x.shadowColor = "#fff"; x.shadowBlur = 9; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "290px 'HOV Signs', 'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Segoe UI Symbol', 'Apple Symbols', serif"; x.fillText(`${GLYPH[s]}\uFE0E`, 256, 268); });
      const words = (n: string) => paint(THREE, 1024, 256, (x) => { x.clearRect(0, 0, 1024, 256); if (!n.trim()) return; let z = 118; do { x.font = `italic 400 ${z}px ${serif}`; z -= 6; } while (x.measureText(n).width > 900 && z > 40); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(n, 512, 128); });
      const c0 = now.current, u = { asp: { value: 0.8 }, T: { value: 99 }, li: { value: new THREE.Vector2(-0.5, 0.7) }, wax: { value: col(WAX[c0.w]!) }, pap: { value: col(PAPER[c0.p]!) }, gl: { value: stamp(c0.s) }, tx: { value: words(c0.n) } };
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: `varying vec2 v; uniform float asp, T; uniform vec2 li; uniform vec3 wax, pap; uniform sampler2D gl, tx;
          float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
          float ease(float x){ x = clamp(x, 0., 1.); return x*x*(3.-2.*x); }
          float pour(){ return ease(T/1.25); }
          float done(){ return ease((T-1.85)/.22); }
          float edge(vec2 q){ float a = atan(q.y, q.x); return (.335 + .022*sin(a*3.+.6) + .016*sin(a*5.+2.) + .010*sin(a*8.+4.))*sqrt(max(pour(), 0.0001)) + .02*done()*(.6+.4*sin(a*4.+1.)); }
          float H(vec2 q){
            float r = length(q), e = edge(q) - r; if(e <= 0.) return 0.;
            float hh = sqrt(clamp(e/.075, 0., 1.)*(2.-clamp(e/.075, 0., 1.)))*.052 + .010*n(q*7.);
            float s = done(), R = .245, press = smoothstep(R+.012, R-.012, r);
            float in_ = .024 + .020*texture2D(gl, q/(2.*R*.98)+.5).r*step(r, R) + .012*smoothstep(.012, .004, abs(r-R*.86)) + .007*smoothstep(.006, .002, abs(r-R*.76));
            hh += .016*s*smoothstep(.05, 0., abs(r-R-.035));
            return mix(hh, in_, press*s); }
          void main(){
            vec2 p = vec2(v.x*asp, v.y); vec3 c = pap; vec3 L = normalize(vec3(li, .85));
            float fib = n(p*vec2(180., 60.))*.5 + n(p*vec2(60., 200.))*.5; float dark = step(dot(pap, vec3(.33)), .4);
            c *= .95 + .08*fib; float up = p.y - (abs(p.x)*(.95/asp) - .06);           // the flap: a V that ends under the seal
            float lo = (-abs(p.x)*(.62/asp) - .02) - p.y;                                // the two side folds below
            c *= 1. - .10*smoothstep(.05, 0., abs(lo))*step(up, 0.); c *= up > 0. ? 1.045 : 1. - .30*exp(up*13.); c += (.05 + .05*dark)*smoothstep(.008, 0., abs(up));
            c *= 1. - .16*dot(v, v)*.5;
            vec2 w = vec2(p.x/(asp*1.56), (p.y+.70)/.40*.8)+.5; if(all(greaterThan(w, vec2(0.))) && all(lessThan(w, vec2(1.)))) c = mix(c, mix(vec3(.24,.12,.14), vec3(.93,.80,.58), dark), texture2D(tx, w).a*.92);
            vec2 q = p - vec2(0., -.02); float sh = edge(q + L.xy*.035) - length(q + L.xy*.035); c *= 1. - .48*smoothstep(-.05, .045, sh)*pour();
            float e = edge(q) - length(q);
            if(e > 0.){ float k = .0032; float a = H(q); vec3 N = normalize(vec3(-(H(q+vec2(k,0.))-H(q-vec2(k,0.)))/(2.*k), -(H(q+vec2(0.,k))-H(q-vec2(0.,k)))/(2.*k), 1.));
              float hot = 1.-ease((T-1.2)/2.6), d = max(dot(N, L), 0.), V = max(dot(reflect(-L, N), vec3(0.,0.,1.)), 0.);
              vec3 L2 = normalize(vec3(-li.x*.7, -.6, .7)); float d2 = max(dot(N, L2), 0.);
              vec3 m = wax*(.30 + .95*d + .16*d2) + wax*wax*.35*(1.-N.z);
              m += vec3(1.,.93,.86)*(pow(V, 38.)*.62 + pow(V, 9.)*.07)*(1.+hot*.6); m += wax*hot*.22; m *= .94 + .10*n(q*42.);
              c = mix(c, m, smoothstep(0., .006, e)); }
            // The brass stamp, seen from above.
            float down = ease((T-1.35)/.5), lift = ease((T-2.45)/.55), z = (1.-down) + lift, vis = step(1.35, T)*(1.-step(3., T));
            if(vis > .5){ float al = 1.-smoothstep(.55, 1., z), S = 1.+z*.55; vec2 o = q - vec2(z*.25, z*.45); float r = length(o)/S;
              c *= 1. - .35*al*smoothstep(.34, .20, length(q+L.xy*(.05+z*.2)));
              if(r < .262){ float ang = atan(o.y, o.x); vec3 g = mix(vec3(.42,.27,.10), vec3(1.,.86,.55), .5+.5*sin(ang*2.+r*9.+1.)); g *= .75+.35*smoothstep(.262,.235,r); float kn = smoothstep(.135,.128,r); g = mix(g, vec3(.20,.09,.07)*(1.+1.4*smoothstep(.12,0., length(o/S-vec2(-.04,.05)))), kn); c = mix(c, g, al*smoothstep(.262,.256,r)); } }
            gl_FragColor = vec4(c, 1.); }` })));
      let t0 = -1, aim = [-0.5, 0.7], calm = 0, clock = 0;
      const show = () => { u.T.value = t0 < 0 ? 99 : clock - t0; };
      api.current = {
        press: () => { t0 = reduce ? -1 : clock; },
        look: (s, w, p, nm) => { u.gl.value.dispose(); u.tx.value.dispose(); u.gl.value = stamp(s); u.tx.value = words(nm); u.wax.value = col(WAX[w]!); u.pap.value = col(PAPER[p]!); },
        save: () => { u.T.value = 99; const w = el.clientWidth, h = el.clientHeight, r = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(1080, 1350, false); u.asp.value = 0.8; renderer.render(scene, camera); const url = renderer.domElement.toDataURL("image/jpeg", 0.93); renderer.setPixelRatio(r); renderer.setSize(w, h, false); show(); return url; },
      };
      return {
        frame: (dt, t) => { clock = t; calm += dt; u.asp.value = el.clientWidth / Math.max(1, el.clientHeight); show(); if (calm > 2.5 && !reduce) aim = [Math.sin(t * 0.5) * 0.7, 0.45 + Math.cos(t * 0.37) * 0.35]; const k = Math.min(1, dt * 4); u.li.value.x += (aim[0]! - u.li.value.x) * k; u.li.value.y += (aim[1]! - u.li.value.y) * k; },
        point: (x, y) => { aim = [x * 1.1, y * 1.1]; calm = 0; },
        dispose: () => { u.gl.value.dispose(); u.tx.value.dispose(); api.current = null; },
      };
    }, { touch: "pan-y", fail: () => setOff(true) });
    return clean;
  }, []);
  const save = () => { const url = api.current?.save(); if (!url) return; const a = document.createElement("a"); a.href = url; a.download = "house-of-venus-letter.jpg"; a.click(); };
  if (off) return null;
  const dot = "h-11 w-11 rounded-full border-2 transition";
  return (
    <div data-sign-wait={ready ? undefined : ""} className="grid items-center gap-8 md:grid-cols-[minmax(0,460px)_minmax(0,1fr)] md:gap-16">
      <div ref={box} role="img" aria-label={t("title")} className="mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden rounded-[22px] shadow-[0_34px_70px_-30px_rgba(0,0,0,.6)]" />
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <div className="mt-6 grid max-w-md gap-5 sm:grid-cols-2">
          <label className="block"><span className="block text-sm text-muted">{t("to")}</span><input value={to} maxLength={28} placeholder={t("ph")} onChange={(e) => setTo(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg placeholder:text-muted/60 focus:outline-none" /></label>
          <label className="block"><span className="block text-sm text-muted">{t("sign")}</span><select value={sign} onChange={(e) => { setMine(true); setSign(e.target.value as Sign); }} className="h-12 w-full border-b border-ink bg-bg text-lg focus:outline-none">{SIGNS.map((s) => <option key={s} value={s}>{ts(s)}</option>)}</select></label>
        </div>
        <div className="mt-5 flex flex-wrap gap-x-8 gap-y-4">
          <div role="group" aria-label={t("wax")}><p className="mb-2 text-sm text-muted">{t("wax")}</p><div className="flex gap-2">{WAX.map((w, i) => <button key={w} type="button" aria-label={`${t("wax")} ${i + 1}`} aria-pressed={wax === i} onClick={() => setWax(i)} className={cn(dot, wax === i ? "border-gold ring-2 ring-gold/40" : "border-hairline")} style={{ background: w }} />)}</div></div>
          <div role="group" aria-label={t("paper")}><p className="mb-2 text-sm text-muted">{t("paper")}</p><div className="flex gap-2">{PAPER.map((w, i) => <button key={w} type="button" aria-label={`${t("paper")} ${i + 1}`} aria-pressed={paper === i} onClick={() => setPaper(i)} className={cn(dot, paper === i ? "border-gold ring-2 ring-gold/40" : "border-hairline")} style={{ background: w }} />)}</div></div>
        </div>
        <div className="mt-7 flex flex-wrap gap-2"><button type="button" onClick={() => api.current?.press()} className="min-h-12 rounded-full bg-ink px-8 text-[15px] text-bg">{t("press")}</button><button type="button" onClick={save} className="min-h-12 rounded-full border border-ink px-7 text-[15px]">{t("save")}</button></div>
        <span ref={face} aria-hidden className="absolute font-display opacity-0">A</span>
      </div>
    </div>
  );
}
