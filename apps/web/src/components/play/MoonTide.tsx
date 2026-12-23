"use client";
// 3D idea 62 (23/12): the tide of the Moon. The sea follows the phase of the chosen day: high at new and full Moon, low at the quarters. The shore says what to
// leave to the water (waning) or what to gather (waxing).
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { mountStage } from "@/lib/stage3d";

type Day = { date: Date; angle: number; lit: number };
const KEYS = ["new", "waxingCrescent", "firstQuarter", "waxingGibbous", "full", "waningGibbous", "lastQuarter", "waningCrescent"] as const;
const keyOf = (a: number) => KEYS[Math.floor((((a + 22.5) % 360) + 360) % 360 / 45)]!;

export function MoonTide() {
  const t = useTranslations("MoonTide"), fmt = useFormatter();
  const [days, setDays] = useState<Day[] | null>(null), [i, setI] = useState(0), [off, setOff] = useState(false);
  const box = useRef<HTMLDivElement>(null), aim = useRef({ a: 0, l: 0 });
  useEffect(() => { void import("@hov/astro").then((A) => { const now = new Date(); setDays(Array.from({ length: 30 }, (_, k) => { const date = new Date(now.getTime() + k * 864e5), m = A.moonPhase(date); return { date, angle: m.angle, lit: m.illumination }; })); }); }, []);
  const d = days?.[i];
  if (d) aim.current = { a: d.angle, l: 0.5 + 0.5 * Math.cos((d.angle * Math.PI) / 90) };
  const ready = !!days;
  useEffect(() => {
    const el = box.current;
    if (!el || !ready) return;
    return mountStage(el, ({ THREE, scene, reduce }) => {
      const u = { asp: { value: 1 }, t: { value: 0 }, ph: { value: (aim.current.a * Math.PI) / 180 }, lv: { value: aim.current.l } };
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: `varying vec2 v; uniform float asp, t, ph, lv;
          float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          float f3(vec2 p){ return n(p)*.55 + n(p*2.1+3.)*.3 + n(p*4.3+7.)*.15; }
          float lamp(){ return .5 - .5*cos(ph); }
          vec3 sky(vec2 p, float disc){
            vec3 c = mix(vec3(.10,.13,.27), vec3(.015,.02,.06), smoothstep(-.1, 1., p.y)); c += vec3(.20,.12,.20)*exp(-max(p.y,0.)*7.);
            vec2 g = p*26., id = floor(g); float s = step(.93, h(id)); vec2 o = fract(g)-.5-(vec2(h(id+3.), h(id+9.))-.5)*.6; c += s*smoothstep(.09, 0., length(o))*(.45+.35*sin(t*1.4+h(id)*40.))*smoothstep(.02,.3,p.y);
            vec2 m = p-vec2(0., .52); float R = .165, r = length(m);
            c += vec3(.75,.80,1.)*(.05+.22*lamp())*exp(-max(r-R,0.)*5.);
            if(disc > .5 && r < R){ float z = sqrt(R*R-r*r); vec3 q = vec3(m, z)/R, L = vec3(sin(ph), 0., -cos(ph)); float k = smoothstep(-.06, .16, dot(q, L)); float cr = f3(q.xy*4.+vec2(3.,1.)); vec3 b = mix(vec3(.96,.93,.86), vec3(.62,.62,.66), smoothstep(.42,.68,cr)); c = mix(vec3(.05,.06,.11), b, k)*smoothstep(R, R-.006, r) + c*(1.-smoothstep(R, R-.006, r)); }
            return c; }
          void main(){
            vec2 p = vec2(v.x*asp, v.y); float hz = .04; vec3 c;
            if(p.y > hz) c = sky(p, 1.);
            else {
              float z = 1./(hz-p.y+.045), x = p.x*z; // the plane of the sea
              float w = f3(vec2(x*1.1, z*1.9 + t*.55)) + .5*f3(vec2(x*2.7 - t*.22, z*4.1 + t*.8));
              float slope = (w-.72)*.5;
              vec3 re = sky(vec2(p.x + slope*.35, clamp(2.*hz-p.y + abs(slope)*.55, .06, 1.2)), 0.);
              float fr = .25 + .75*exp(-(hz-p.y)*2.6);
              c = mix(vec3(.01,.045,.075), re, fr*.8);
              float path = exp(-pow(p.x/(.06+.42*(hz-p.y)), 2.))*smoothstep(.60,.98,w); c += vec3(1.,.93,.78)*path*(.15+1.25*lamp());
              // The shore: the sand comes up from below, the tide decides how much of it is seen.
              float bank = -.92 + (1.-lv)*.46 + .10*sin(p.x*1.6+.7) + .05*sin(p.x*3.7) + .035*sin(t*.65 + p.x*1.3);
              float e = p.y - bank;
              vec3 sand = mix(vec3(.17,.14,.15), vec3(.36,.30,.27), f3(p*vec2(9.,22.))) * (.55+.65*lamp()); sand *= .75 + .25*n(p*170.);
              float wet = smoothstep(-.17, 0., e); sand = mix(sand, sand*.5 + sky(vec2(p.x, .35), 0.)*.22, wet);
              c = mix(sand, c, smoothstep(-.004, .02, e));
              float foam = smoothstep(.055, 0., abs(e-.012 - (n(vec2(p.x*13., t*.3))-.5)*.05))*smoothstep(.36,.62, f3(vec2(p.x*22., e*46.-t*.25))); c = mix(c, vec3(.88,.92,.98)*(.45+.55*lamp()), foam*.85);
            }
            gl_FragColor = vec4(pow(c, vec3(.88)), 1.); }` })));
      return { frame: (dt, now) => { u.t.value = reduce ? 4 : now; u.asp.value = el.clientWidth / Math.max(1, el.clientHeight); const k = Math.min(1, dt * 2.2), to = (aim.current.a * Math.PI) / 180; let q = to - u.ph.value; q = Math.atan2(Math.sin(q), Math.cos(q)); u.ph.value += q * k; u.lv.value += (aim.current.l - u.lv.value) * k; } };
    }, { touch: "pan-y", fail: () => setOff(true) });
  }, [ready]);
  const k = d ? keyOf(d.angle) : null;
  return (
    <div className="overflow-hidden rounded-[22px] bg-[#070A14] text-[#EEF1FF]">
      <div className="relative h-[420px] md:h-[520px]">
        {!off && <div ref={box} role="img" aria-label={t("title")} className="absolute inset-0" />}
        {off && <div aria-hidden className="absolute inset-0 bg-[linear-gradient(#0a1026_0_48%,#0b2433_52%,#1a3a45_80%,#4a3f38)]" />}
      </div>
      <div className="grid gap-6 p-6 md:grid-cols-2 md:gap-14 md:p-10">
        <div>
          <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
          <label className="mt-5 block"><span className="flex justify-between text-[15px]"><span>{d ? fmt.dateTime(d.date, { weekday: "long", day: "numeric", month: "long" }) : " "}</span>{i > 0 && <button type="button" onClick={() => setI(0)} className="text-[#E8C27A] underline underline-offset-4">{t("today")}</button>}</span><input type="range" min={0} max={29} value={i} aria-label={t("day")} onChange={(e) => setI(Number(e.target.value))} className="mt-3 h-8 w-full accent-[#E8C27A]" /></label>
        </div>
        {k && d && <div key={k} aria-live="polite" className="animate-[hov-fade-in_.6s_both]"><p className="font-display text-2xl leading-tight">{t(`p.${k}.t`)}</p><p className="mt-1 text-[15px] text-[#E8C27A]">{t("tide", { n: Math.round(aim.current.l * 100) })} · {t("lit", { n: Math.round(d.lit * 100) })}</p><p className="mt-3 max-w-md text-[16px] leading-relaxed text-white/85">{t(`p.${k}.d`)}</p></div>}
      </div>
    </div>
  );
}
