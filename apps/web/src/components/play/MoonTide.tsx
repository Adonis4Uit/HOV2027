"use client";
// 3D idea 62 (23/12; made again the same evening after the owner's notes): the tide of the Moon. The real face of the Moon with its true phase, a sea that
// reflects it wave by wave, the shore that is covered and uncovered. The month plays by itself at three speeds; the finger moves the water; + and − come closer.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { planetMap } from "@/lib/light-img";
import { mountStage, PLANET_MAPS } from "@/lib/stage3d";

type Day = { date: Date; angle: number; lit: number };
const KEYS = ["new", "waxingCrescent", "firstQuarter", "waxingGibbous", "full", "waningGibbous", "lastQuarter", "waningCrescent"] as const, LAST = 30, SPEED = [0.4, 1.1, 3] as const;
const keyOf = (a: number) => KEYS[Math.floor((((a + 22.5) % 360) + 360) % 360 / 45)]!, HZ = 0.02, LENS = 1.35;
/** The point of the sea under a point of the picture. */
const sea = (x: number, y: number): [number, number] => { const z = 0.42 / Math.max(0.012, HZ - y); return [(x * z) / LENS, z]; };

export function MoonTide() {
  const t = useTranslations("MoonTide"), fmt = useFormatter();
  const [days, setDays] = useState<Day[] | null>(null), [i, setI] = useState(0), [play, setPlay] = useState(false), [speed, setSpeed] = useState(1), [zoom, setZoom] = useState(1), [off, setOff] = useState(false);
  const box = useRef<HTMLDivElement>(null), live = useRef({ at: 0, play: false, speed: 1, zoom: 1, days: null as Day[] | null }), tell = useRef<(n: number) => void>(() => {});
  live.current.play = play; live.current.speed = speed; live.current.zoom = zoom; live.current.days = days; tell.current = (n) => { setI(n); if (n >= LAST) setPlay(false); };
  useEffect(() => { void import("@hov/astro").then((A) => { const now = new Date(); setDays(Array.from({ length: LAST + 1 }, (_, k) => { const date = new Date(now.getTime() + k * 864e5), m = A.moonPhase(date); return { date, angle: m.angle, lit: m.illumination }; })); }); }, []);
  const d = days?.[i], ready = !!days, tide = d ? 0.5 + 0.5 * Math.cos((d.angle * Math.PI) / 90) : 0;
  const go = (n: number) => { live.current.at = n; setI(n); };
  useEffect(() => {
    const el = box.current;
    if (!el || !ready) return;
    return mountStage(el, ({ THREE, scene, reduce }) => {
      const u = { asp: { value: 1 }, t: { value: 0 }, ph: { value: 0 }, lv: { value: 0 }, zm: { value: 1 }, map: { value: null as InstanceType<typeof THREE.Texture> | null }, has: { value: 0 }, rp: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 0, 99)) } };
      new THREE.TextureLoader().setCrossOrigin("anonymous").load(planetMap(`${PLANET_MAPS}moon.jpg`), (x) => { x.colorSpace = THREE.SRGBColorSpace; u.map.value = x; u.has.value = 1; });
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: `varying vec2 v; uniform float asp, t, ph, lv, zm, has; uniform sampler2D map; uniform vec3 rp[8];
          const float HZ = ${HZ.toFixed(3)}, LENS = ${LENS.toFixed(3)}, R = .19; const vec2 M = vec2(0., .54);
          float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          float f3(vec2 p){ return n(p)*.55 + n(p*2.1+3.)*.3 + n(p*4.3+7.)*.15; }
          float lamp(){ return .5 - .5*cos(ph); }
          vec3 air(vec2 p){ vec3 c = mix(vec3(.105,.135,.29), vec3(.012,.016,.05), smoothstep(-.05, 1.05, p.y)); c += vec3(.24,.13,.20)*exp(-abs(p.y-HZ)*6.5)*(.55+.45*lamp()); float r = length(p-M); c += vec3(.72,.78,1.)*lamp()*(.30*exp(-r*3.4)+.42*exp(-max(r-R,0.)*13.));
            float cl = smoothstep(.50, .86, f3(vec2(p.x*1.5+t*.012, p.y*5.+2.))); c = mix(c, c*.72+vec3(.20,.22,.32)*(.12+.85*lamp()*exp(-r*2.2)), cl*.55*smoothstep(HZ, .22, p.y)); return c; }
          vec3 stars(vec2 p){ vec3 c = vec3(0.); for(int k=0;k<2;k++){ float q = k==0 ? 24. : 46.; vec2 g = p*q, id = floor(g); float s = step(.91, h(id+float(k)*7.)); vec2 o = fract(g)-.5-(vec2(h(id+3.), h(id+9.))-.5)*.6; c += mix(vec3(1.,.9,.75), vec3(.75,.85,1.), h(id+5.))*s*smoothstep(.10, 0., length(o))*(k==0 ? .85 : .4)*(.6+.4*sin(t*(1.+h(id)*2.)+h(id)*40.)); } return c*smoothstep(HZ+.02, .30, p.y)*(1.-.55*lamp()); }
          vec3 moon(vec2 q, vec3 back){ float r = length(q)/R; if(r >= 1.) return back; vec3 N = vec3(q/R, sqrt(1.-r*r)); vec2 uv = vec2(.5+atan(N.x, N.z)/6.28318, .5+asin(N.y)/3.14159); vec3 s = has > .5 ? pow(texture2D(map, uv).rgb, vec3(.8))*1.55 : mix(vec3(.96,.93,.86), vec3(.62,.62,.66), smoothstep(.42,.68,f3(N.xy*4.)));
            float l = dot(N, vec3(sin(ph), 0., -cos(ph))), k = smoothstep(-.03, .22, l); vec3 c = s*vec3(1.,.965,.90)*k*(.72+.36*max(l,0.)) + s*vec3(.045,.06,.10); return mix(c, back, smoothstep(.985, 1., r)); }
          // The slope of the water: long waves, short ones, the wind, and the rings made by the finger.
          vec2 slope(vec2 w, float far){ vec2 g = vec2(0.); float a = 1.; for(int i=0;i<8;i++){ float k = float(i), q = .75*pow(1.66, k), an = 1.2+sin(k*2.3)*.85; vec2 d = vec2(cos(an), sin(an)); float fade = 1./(1.+q*far*.085); g += d*cos(dot(d, w)*q*2.1 + t*(.8+.42*k) + sin(dot(w, vec2(d.y, -d.x))*q*.7)*.8)*.088*a*fade; a *= .9; }
            float e = .05; vec2 z = w*vec2(1.5, 1.1)+vec2(t*.10, t*.28); g += vec2(n(z*2.6+vec2(e,0.))-n(z*2.6-vec2(e,0.)), n(z*2.6+vec2(0.,e))-n(z*2.6-vec2(0.,e)))*.62/(1.+far*.22); vec2 y = w*vec2(9., 6.5)+vec2(t*.35, t*.8); g += vec2(n(y+vec2(.3,0.))-n(y-vec2(.3,0.)), n(y+vec2(0.,.3))-n(y-vec2(0.,.3)))*.30/(1.+far*.9);
            for(int i=0;i<8;i++){ float age = rp[i].z; if(age < 4.){ vec2 d = w-rp[i].xy; float m = length(d)+1e-3, c = age*.78; g += d/m*cos((m-c)*15.)*exp(-abs(m-c)*4.2)*exp(-age*1.05)*.85; } } return g; }
          void main(){ vec2 p = (vec2(v.x*asp, v.y)-vec2(0., .24))/zm+vec2(0., .24); vec3 c;
            if(p.y > HZ){ c = air(p); c += stars(p)*step(R, length(p-M)); c = moon(p-M, c); }
            else { float z = .42/max(.012, HZ-p.y); vec2 w = vec2(p.x*z/LENS, z), g = slope(w, z); vec3 V = normalize(vec3(p.x, p.y-HZ, LENS)), N = normalize(vec3(-g.x, 1., -g.y)), r = reflect(V, N); r.y = abs(r.y); vec2 s = vec2(r.x/max(r.z,.05)*LENS, r.y/max(r.z,.05)*LENS+HZ);
              float fr = .03+.97*pow(1.-max(dot(-V, N), 0.), 5.); vec3 sk = air(s); float m = length(s-M); vec3 deep = mix(vec3(.004,.030,.052), vec3(.010,.075,.095), clamp((HZ-p.y)*1.1, 0., 1.)); c = deep*(.55+.9*lamp()) + sk*fr*1.05;
              c += vec3(1.,.95,.84)*lamp()*(1.7*smoothstep(R*1.12, R*.35, m)*(.20+fr) + .16*exp(-m*3.2)*(.25+fr)); c = mix(c, air(vec2(p.x, HZ+.01)), exp(-(HZ-p.y)*26.)*.75);
              // The shore.
              float wash = .040*sin(t*.62+p.x*1.4)+.012*sin(t*1.3+p.x*4.), bank = -.90+(1.-lv)*.52+.10*sin(p.x*1.6+.7)+.045*sin(p.x*3.7), e = p.y-bank-wash; vec2 sp = vec2(p.x, (p.y+1.4)*2.2);
              float gr = f3(sp*vec2(7.,9.)), rip = sin(sp.y*46.+sin(sp.x*6.)*2.4+gr*5.)*.5+.5; vec3 sand = mix(vec3(.155,.125,.125), vec3(.40,.335,.285), gr*.75+rip*.18)*(.42+.75*lamp()); sand *= .86+.22*h(floor(p*330.)); float wet = smoothstep(-.20, .0, e); sand = mix(sand, sand*.42+air(vec2(p.x*.8, .5))*.34+vec3(1.,.95,.85)*lamp()*.16*exp(-p.x*p.x*9.), wet*.9);
              float shell = step(.9965, h(floor(p*46.)))*smoothstep(.34,.2,length(fract(p*46.)-.5)); sand += vec3(.75,.65,.6)*shell*(.3+.6*lamp())*(1.-wet); float thin = smoothstep(.0, .13, e); vec3 water = mix(sand*vec3(.55,.80,.85)+c*.35, c, thin); c = mix(sand, water, smoothstep(-.003, .006, e));
              float q = n(vec2(p.x*9., t*.35)), lace = f3(vec2(p.x*26., e*60.-t*.5)); float foam = smoothstep(.030, .0, abs(e-.006-(q-.5)*.018)) + .75*smoothstep(.020, 0., abs(e-.070-(q-.5)*.05-.012*sin(t*.9)))*smoothstep(.40,.62,lace) + .5*smoothstep(.014,0.,abs(e-.13-(n(vec2(p.x*6.+4.,t*.25))-.5)*.07))*smoothstep(.46,.66,lace); c = mix(c, vec3(.90,.94,1.)*(.34+.66*lamp()), clamp(foam*(.55+.6*lace), 0., 1.)*.92); }
            c *= 1.-.20*smoothstep(.7, 1.6, length(v)); gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(.86)), 1.); }` })));
      let k = 0, last = [9, 9], said = -1; const age = Array.from({ length: 8 }, () => 99);
      return {
        frame: (dt, time) => {
          const L = live.current, D = L.days!; u.t.value = reduce && !L.play ? 4 : time; u.asp.value = el.clientWidth / Math.max(1, el.clientHeight); u.zm.value += (L.zoom - u.zm.value) * Math.min(1, dt * 5);
          if (L.play) { L.at = Math.min(LAST, L.at + dt * SPEED[L.speed]!); const n = Math.round(L.at); if (n !== said) { said = n; tell.current(n); } } else said = -1;
          const a = Math.min(LAST - 1, Math.floor(L.at)), f = L.at - a, x = D[a]!.angle, y = D[a + 1]!.angle, to = ((x + ((((y - x) % 360) + 360) % 360) * f) * Math.PI) / 180, e = Math.min(1, dt * (L.play ? 9 : 2.6)); let q = to - u.ph.value; q = Math.atan2(Math.sin(q), Math.cos(q)); u.ph.value += q * e; u.lv.value += (0.5 + 0.5 * Math.cos(to * 2) - u.lv.value) * e;
          for (let j = 0; j < 8; j++) { age[j]! += dt; u.rp.value[j]!.z = age[j]!; }
        },
        point: (x, y, down) => { if (!down) return; const z = u.zm.value, px = (x * u.asp.value) / z, py = (y - 0.24) / z + 0.24; if (py > HZ - 0.03 || Math.hypot(px - last[0]!, py - last[1]!) < 0.07) return; last = [px, py]; const w = sea(px, py); u.rp.value[k]!.set(w[0], w[1], 0); age[k] = 0; k = (k + 1) % 8; },
        release: () => { last = [9, 9]; },
        dispose: () => u.map.value?.dispose(),
      };
    }, { touch: "pan-y", fail: () => setOff(true) });
  }, [ready]);
  const k = d ? keyOf(d.angle) : null, round = "grid h-12 w-12 place-items-center rounded-full border border-white/40 bg-black/35 text-xl backdrop-blur-sm disabled:opacity-35";
  return (
    <div className="overflow-hidden rounded-[22px] bg-[#070A14] text-[#EEF1FF]">
      <div className="relative h-[460px] md:h-[600px]">
        {!off && <div ref={box} role="img" aria-label={t("title")} className="absolute inset-0" />}
        {off && <div aria-hidden className="absolute inset-0 bg-[linear-gradient(#0a1026_0_48%,#0b2433_52%,#1a3a45_80%,#4a3f38)]" />}
        {!off && <div className="absolute top-3 right-3 flex flex-col gap-2"><button type="button" disabled={zoom >= 2.6} onClick={() => setZoom((z) => Math.min(2.6, z * 1.28))} aria-label={t("in")} className={round}>+</button><button type="button" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z / 1.28))} aria-label={t("out")} className={round}>−</button></div>}
      </div>
      <div className="grid gap-6 p-6 md:grid-cols-2 md:gap-14 md:p-10">
        <div>
          <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")} {t("touch")}</p>
          <label className="mt-5 block"><span className="flex justify-between text-[15px]"><span>{d ? fmt.dateTime(d.date, { weekday: "long", day: "numeric", month: "long" }) : " "}</span>{i > 0 && <button type="button" onClick={() => { setPlay(false); go(0); }} className="text-[#E8C27A] underline underline-offset-4">{t("today")}</button>}</span><input type="range" min={0} max={LAST} value={i} aria-label={t("day")} onChange={(e) => { setPlay(false); go(Number(e.target.value)); }} className="mt-3 h-8 w-full accent-[#E8C27A]" /></label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" aria-pressed={play} onClick={() => { if (!play && live.current.at >= LAST - 0.01) go(0); setPlay(!play); }} className={cn("flex min-h-12 items-center gap-2.5 rounded-full px-6 text-[15px]", play ? "border border-[#E8C27A] text-[#E8C27A]" : "bg-[#E8C27A] text-[#1a1408]")}><svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">{play ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4l13 8-13 8z" />}</svg>{t(play ? "pause" : "play")}</button>
            <div role="group" aria-label={t("speed")} className="flex rounded-full border border-white/25 p-1">{(["slow", "normal", "fast"] as const).map((s, n) => <button key={s} type="button" aria-pressed={speed === n} onClick={() => setSpeed(n)} className={cn("min-h-10 rounded-full px-4 text-[14px]", speed === n ? "bg-white/20" : "text-white/70")}>{t(s)}</button>)}</div>
          </div>
        </div>
        {k && d && <div key={k} aria-live="polite" className="animate-[hov-fade-in_.6s_both]"><p className="font-display text-2xl leading-tight">{t(`p.${k}.t`)}</p><p className="mt-1 text-[15px] text-[#E8C27A]">{t("tide", { n: Math.round(tide * 100) })} · {t("lit", { n: Math.round(d.lit * 100) })}</p><p className="mt-3 max-w-md text-[16px] leading-relaxed text-white/85">{t(`p.${k}.d`)}</p></div>}
      </div>
    </div>
  );
}
