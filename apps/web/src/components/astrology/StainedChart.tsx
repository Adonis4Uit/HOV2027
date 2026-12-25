"use client";
// New idea 61 (22/12): your natal chart as a rose window. Twelve panes in the colours of the signs, the planets as round jewels where they stood
// at your birth; the light of today's Sun goes round behind the glass and falls coloured on the floor.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SIGNS, toZodiac, type Sign } from "@hov/astro/zodiac";
import { offerBirth } from "@/components/auth/useBirth";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { cn } from "@/lib/cn";
import { mountStage } from "@/lib/stage3d";
import { paint } from "@/lib/stage3d-kit";
import { PALETTES } from "@/lib/style";

const BODY = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const;
const GLYPH = ["☉", "☽", "☿", "♀", "♂", "♃", "♄"], TINT = ["#FFC94D", "#DDE6FF", "#9FD8C8", "#FF8FB0", "#FF5A3C", "#C08BFF", "#B59A62"];
type P = { lon: number; sign: Sign; degree: number };
/** Every planet on a ring of its own when two are close, so that none covers another. */
const LANES = [0.66, 0.46, 0.84, 0.3];
function rings(pos: P[]): number[] { const at = (l: number, r: number) => [Math.cos((l * Math.PI) / 180) * r, Math.sin((l * Math.PI) / 180) * r] as const, put: (readonly [number, number])[] = []; return pos.map((p) => { const room = (r: number) => { const [x, y] = at(p.lon, r); return Math.min(9, ...put.map(([a, b]) => Math.hypot(a - x, b - y))); }, r = LANES.find((k) => room(k) > 0.24) ?? [...LANES].sort((a, b) => room(b) - room(a))[0]!; put.push(at(p.lon, r)); return r; }); }
/** The whole window and a strip of floor always fit, whatever the shape of the box. */
const frame = (asp: number) => { const W = Math.max(asp, 1), H = Math.max(1 / asp, 1), K = Math.max(1.13 / W, 1.3 / H); return { K, up: Math.min(0.34, H * K - 1.13) }; };

export function StainedChart() {
  const t = useTranslations("StainedChart");
  const tb = useTranslations("Astrology.bodies");
  const ts = useTranslations("Signs");
  const fmt = useFormatter();
  const { chart, birth } = useMyChart();
  const [date, setDate] = useState("");
  const [pos, setPos] = useState<P[] | null>(null);
  const [pick, setPick] = useState(3);
  const [off, setOff] = useState(false);
  const box = useRef<HTMLDivElement>(null), on = useRef(3), today = useRef(0), keep = useRef<(() => string | null) | null>(null), cb = useRef<(i: number) => void>(() => {});
  on.current = pick; cb.current = setPick;
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  useEffect(() => {
    if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(date)) return setPos(null);
    let stop = false;
    void import("@hov/astro").then((A) => {
      if (stop) return;
      today.current = A.eclipticLongitude("Sun", new Date());
      const when = new Date(`${date}T12:00:00Z`), mine = chart && date === birth.date ? (chart as unknown as Record<string, { longitude: number } | undefined>) : null;
      // The saved chart knows the hour: its places win over those of midday.
      setPos(BODY.map((b) => { const lon = mine?.[b.toLowerCase()]?.longitude ?? A.eclipticLongitude(b, when); const z = toZodiac(lon); return { lon, sign: z.sign as Sign, degree: Math.floor(z.degree) }; }));
    });
    return () => { stop = true; };
  }, [date, chart, birth.date]);
  const key = pos?.map((p) => p.lon.toFixed(1)).join() ?? "";
  useEffect(() => {
    const el = box.current;
    if (!el || !pos) return;
    return mountStage(el, ({ THREE, scene, camera, renderer, reduce }) => {
      const rad = rings(pos), col = (h: string) => new THREE.Color(h), sat = (c: InstanceType<typeof THREE.Color>) => { const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return c.setHSL(h.h, Math.min(1, h.s * 1.35 + 0.1), Math.min(0.62, Math.max(0.24, h.l))); };
      const u = {
        asp: { value: 1 }, t: { value: 0 }, sun: { value: 0 }, turn: { value: 0 }, on: { value: 3 },
        a: { value: SIGNS.map((s) => sat(col(PALETTES[s][0]))) }, b: { value: SIGNS.map((s) => sat(col(PALETTES[s][1]))) }, c: { value: SIGNS.map((s) => sat(col(PALETTES[s][2] ?? PALETTES[s][0]))) },
        lon: { value: pos.map((p) => (p.lon * Math.PI) / 180) }, tint: { value: TINT.map(col) }, rad: { value: rad }, K: { value: 1.2 }, up: { value: 0.12 },
        gl: { value: paint(THREE, 1792, 256, (x) => { x.clearRect(0, 0, 1792, 256); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "bold 190px 'HOV Signs', 'Noto Sans Symbols', 'Noto Sans Symbols 2', 'Segoe UI Symbol', 'Apple Symbols', serif"; GLYPH.forEach((g, i) => x.fillText(`${g}\uFE0E`, i * 256 + 128, 136)); }) },
      };
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: u, depthTest: false, vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: `varying vec2 v; uniform float asp, t, sun, turn, on, K, up; uniform float rad[7]; uniform sampler2D gl; uniform vec3 a[12], b[12], c[12], tint[7]; uniform float lon[7];
          const float PI = 3.14159265;
          float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          float line(float d, float w){ return smoothstep(w, w*.45, abs(d)); }
          // The window: colour of the glass at a point (radius 1) and how much lead there is.
          vec4 rose(vec2 p){
            float r = length(p), th = atan(p.y, p.x) - turn, lead = 0.; if(r > 1.) return vec4(0., 0., 0., 1.);
            float sec = mod(th/(2.*PI)*12., 12.), f = fract(sec); int id = int(floor(sec)); vec3 A, B, C;
            for(int i=0;i<12;i++) if(i==id){ A = a[i]; B = b[i]; C = c[i]; }
            vec3 g = A; float side = abs(f-.5);
            float petal = .60 + .27*sqrt(max(0., 1.-4.*side*side));           // the pointed arch of every sign
            float inner = .235, mid = .43;
            if(r < inner){ float k = mod(th/(2.*PI)*6., 1.); g = mix(vec3(1.,.78,.32), vec3(.75,.12,.22), step(.5, k)); lead = max(line(r-inner, .014), line(min(fract(k*2.), 1.-fract(k*2.))*r*.52, .006)); lead = max(lead, line(r-.085, .008)); if(r<.085) g = vec3(1.,.9,.6); }
            else if(r < mid){ g = mix(B, C, step(.5, fract(sec*2.))); lead = max(line(r-mid, .012), line(min(fract(sec*2.), 1.-fract(sec*2.))*r*.26, .006)); }
            else if(r < petal){ g = mix(A, B, smoothstep(mid, petal, r)); float dia = abs(f-.5)*r*1.05 + abs(r-.6)*.62; if(dia < .066) g = C; lead = max(line(dia-.066, .007), line(side*r*.52, .0055)); lead = max(lead, line(r-petal, .012)); }
            else { float q = fract(sec*3.); g = mix(vec3(.10,.16,.42), B, .3 + .25*step(.5, fract(sec*1.5))); lead = max(line(min(q,1.-q)*r*.17, .005), line(r-petal, .012)); lead = max(lead, line(r-.925, .009)); if(r > .925) g = mix(vec3(.95,.72,.28), vec3(.5,.08,.16), step(.5, fract(sec*2.))); }
            lead = max(lead, line(min(f,1.-f)*r*.52, .011)*step(inner, r)); lead = max(lead, line(r-.985, .02));
            // The pane of the chosen planet stays lit, the others step back.
            float home = 0.; for(int i=0;i<7;i++) if(abs(float(i)-on) < .5) home = floor(mod(lon[i]/(2.*PI)*12., 12.)); if(r >= inner) g *= abs(float(id)-home) < .5 ? 1.22 : .62; else g *= .72;
            g = max(vec3(0.), mix(vec3(dot(g, vec3(.3,.55,.15))), g, 1.42)); float grain = .82 + .32*n(p*26.) + .14*n(p*90.); return vec4(g*grain, lead);
          }
          // The planets: jewels in a gold setting, with their sign cut in, on a shadow that detaches them from the glass.
          vec4 jewel(vec2 p, out float shade){ vec4 o = vec4(0.); shade = 1.;
            for(int j=0;j<8;j++){ int i = j; float k = float(j); if(j == 7){ i = int(on); k = on; } else if(abs(k-on) < .5) continue; // the chosen one is drawn last, on top
              vec3 T = vec3(1.); float l = 0., R = .5; for(int q=0;q<7;q++) if(q==i){ T = tint[q]; l = lon[q]; R = rad[q]; }
              float sel = abs(k-on) < .5 ? 1. : 0., big = mix(.072, .108 + .005*sin(t*3.2), sel); vec2 d = p - R*vec2(cos(l+turn), sin(l+turn)); float m = length(d);
              shade *= 1. - .78*smoothstep(big+.085, big+.01, m); if(sel > .5){ float w = fract(t*.45); o.rgb += T*exp(-pow((m-big-.02-w*.16)/.012, 2.))*(1.-w)*1.3; o.rgb += T*.75*exp(-max(m-big, 0.)*13.); }
              if(m < big+.02){ float e = smoothstep(big+.02, big+.014, m); vec3 gold = mix(vec3(.62,.40,.13), vec3(1.6,1.25,.72), .5+.5*dot(normalize(d), vec2(-.55,.83))); vec3 c = gold; 
                if(m < big){ float z = sqrt(max(0., 1.-m*m/(big*big))); c = T*T*(.34 + .95*z) + T*.12; c += vec3(1.)*pow(max(0., 1.-length(d-big*vec2(-.34,.40))/(big*.42)), 2.)*.85; c += T*pow(max(0., 1.-length(d-big*vec2(.3,-.45))/(big*.7)), 2.)*.6; c *= mix(1., .55, smoothstep(.86, 1., m/big)); c *= mix(1., 1.35, sel);
                  vec2 uv = d/(big*1.55)+.5; if(uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.){ float a = texture2D(gl, vec2((float(i)+uv.x)/7., uv.y)).a; c = mix(c, vec3(.028,.012,.04), a*.93); } }
                o = mix(o, vec4(c, 1.), e); } }
            return o; }
          void main(){
            vec2 p = v*vec2(max(asp, 1.), max(1./asp, 1.))*K, w = p - vec2(0., up); float r = length(w); vec2 L = vec2(cos(sun), sin(sun));
            vec3 stone = vec3(.022,.015,.033)*(.7 + .6*n(p*7.)) ; vec3 col = stone;
            // The light behind: today's Sun, on its degree of the circle.
            float shade = 1.; vec4 jw = vec4(0.); if(r < 1.05) jw = jewel(w, shade);
            float beam = .5 + .75*exp(-dot(w-L*.62, w-L*.62)*2.2);
            if(r < 1.){ vec4 g = rose(w); col = g.rgb*g.rgb*beam*1.75 + g.rgb*.10; col += g.rgb*exp(-dot(w-L*.62, w-L*.62)*14.)*.9; col = mix(col, vec3(.035,.028,.04) + vec3(.35,.26,.14)*max(0., dot(normalize(w+1e-4), L))*.35, g.a); }
            else { float ring = smoothstep(1.075, 1.06, r); float q = (r-1.)/.07, li = dot(normalize(w), vec2(-.5,.86)); float bump = cos((q-.5)*3.1416)*.55 + .45; vec3 au = mix(vec3(.10,.055,.018), vec3(.62,.40,.15), clamp(bump*(.62+.5*li), 0., 1.)); au += vec3(1.,.82,.5)*pow(max(0., 1.-abs(q-.38-.12*li)*3.2), 3.)*(.18+.5*max(0., li)); au *= .7 + .3*smoothstep(.06, .10, abs(q-.78)); col = mix(col, au, ring); vec3 halo = rose(normalize(w)*.8).rgb; col += halo*.16*exp(-(r-1.)*4.5); }
            // Shafts of coloured light.
            vec3 ray = vec3(0.); for(int i=1;i<14;i++){ vec2 q = w*(1.-float(i)*.055) + L*float(i)*.012; if(length(q) < .97){ vec4 g = rose(q); ray += g.rgb*(1.-g.a)*(1.-float(i)/14.); } } col += ray*ray*.0045*smoothstep(1.5,.2,r);
            col = mix(col*shade + jw.rgb*(1.-jw.a), jw.rgb, jw.a);
            // On the floor.
            float fy = p.y - up + 1.10, fl = smoothstep(0., -.06, fy); if(fl > 0.){ vec2 q = vec2(p.x*.95 + fy*L.x*.5, (fy+.4)*2.6); float d = length(q); if(d < 1.){ vec4 g = rose(vec2(q.x, -q.y)); col += g.rgb*(1.-g.a*.8)*.42*fl*smoothstep(1.,.6,d); } col += vec3(.02,.014,.02)*fl; }
            col *= 1. - .35*smoothstep(1.1, 2., length(p*vec2(.8, 1.)));
            gl_FragColor = vec4(pow(clamp(col, 0., 1.), vec3(.4545)), 1.);
          }`,
      }));
      quad.frustumCulled = false; scene.add(quad);
      let v0 = 0, moved = 0; const at = { x: 0, y: 0 };
      u.sun.value = (today.current * Math.PI) / 180;
      keep.current = () => { const old = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(1080, 1350, false); u.asp.value = 0.8; { const q = frame(0.8); u.K.value = q.K; u.up.value = q.up; } renderer.render(scene, camera); let url: string | null = null; try { url = renderer.domElement.toDataURL("image/jpeg", 0.93); } catch { /* cannot be read */ } renderer.setPixelRatio(old); renderer.setSize(el.clientWidth || 300, el.clientHeight || 300, false); return url; };
      return {
        frame(dt, time) { u.asp.value = camera.aspect; { const q = frame(camera.aspect); u.K.value = q.K; u.up.value = q.up; } u.t.value = reduce ? 0.5 : time; u.on.value = on.current; v0 *= 0.95; u.turn.value += v0; u.sun.value = (today.current * Math.PI) / 180 + u.turn.value + (reduce ? 0 : Math.sin(time * 0.35) * 0.5); },
        drag(dx, dy) { v0 = (dx * 0.6 - dy * 0.3) * 0.006; moved += Math.abs(dx) + Math.abs(dy); },
        point(x, y) { at.x = x; at.y = y; },
        release() { if (moved < 7) { const asp = camera.aspect, { K, up } = frame(asp), px = at.x * Math.max(asp, 1) * K, py = at.y * Math.max(1 / asp, 1) * K - up; let b = -1, best = 0.16; pos.forEach((p, i) => { const rr = rad[i]!, th = (p.lon * Math.PI) / 180 + u.turn.value, d = Math.hypot(px - rr * Math.cos(th), py - rr * Math.sin(th)); if (d < best) { best = d; b = i; } }); if (b >= 0) cb.current(b); } moved = 0; },
        dispose() { keep.current = null; },
      };
    }, { fail: () => setOff(true) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const cur = pos?.[pick];
  const save = () => { const url = keep.current?.(); if (!url) return; const a = document.createElement("a"); a.href = url; a.download = "house-of-venus-window.jpg"; a.click(); };
  return (
    <div className="overflow-hidden rounded-[22px] bg-[#0B0811] text-[#F6EBD2] lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="relative h-[460px] bg-[radial-gradient(70%_60%_at_50%_45%,#24152f,#0B0811)] sm:h-[560px]">
        {pos && !off ? <div ref={box} role="img" aria-label={t("title")} className="absolute inset-0" /> : <p className="absolute inset-0 grid place-items-center px-8 text-center text-[15px] text-white/70">{off ? t("fail") : t("empty")}</p>}
      </div>
      <div className="flex flex-col justify-center px-5 py-7 md:px-10">
        <h2 className="font-display text-[clamp(2.1rem,4vw,3.2rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        <label className="mt-5 block max-w-xs"><span className="block text-sm text-white/65">{t("date")}</span><input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-white/40 bg-transparent text-lg [color-scheme:dark] focus:border-[#E8C27A] focus:outline-none" /></label>
        {pos && cur && (
          <>
            <ul className="mt-6 flex flex-wrap gap-2">{BODY.map((b, i) => <li key={b}><button type="button" aria-pressed={i === pick} aria-label={tb(b)} onClick={() => setPick(i)} className={cn("grid h-12 w-12 place-items-center rounded-full border-2 text-xl transition-transform", i === pick ? "scale-110 border-[#FFE3A3]" : "border-white/20 opacity-80")} style={{ background: `radial-gradient(circle at 35% 30%, #fff8, ${TINT[i]} 45%, color-mix(in srgb, ${TINT[i]} 45%, #000))`, color: "#1b1020" }}>{GLYPH[i]}{"\uFE0E"}</button></li>)}</ul>
            <p key={pick} aria-live="polite" className="mt-4 animate-[hov-fade-in_.4s_both] font-display text-2xl leading-tight">{tb(BODY[pick]!)} · {ts(cur.sign)} {cur.degree}°</p>
            <p className="mt-1 text-[15px] text-white/75">{t(`p.${pick}` as "p.0")}</p>
            <p className="mt-3 text-[14px] text-white/60">{t("light", { date: fmt.dateTime(new Date(), { day: "numeric", month: "long" }), sign: ts(toZodiac(today.current).sign as Sign) })}</p>
            {!off && <button type="button" onClick={save} className="mt-5 min-h-12 self-start rounded-full border border-[#E8C27A]/70 px-6 text-[15px] text-[#FFE9B8] hover:bg-[#E8C27A]/15">{t("save")}</button>}
          </>
        )}
      </div>
    </div>
  );
}
