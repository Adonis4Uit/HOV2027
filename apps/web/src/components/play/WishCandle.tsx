"use client";
// New idea I4 (23/12): a candle for a wish. It goes out with a real breath near the microphone (only after a yes, listened to on the device, never recorded or
// sent) or by holding the button.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { mountStage } from "@/lib/stage3d";

export function WishCandle() {
  const t = useTranslations("WishCandle");
  const [out, setOut] = useState(false), [ear, setEar] = useState<"off" | "on" | "no">("off"), [flat, setFlat] = useState(false);
  const box = useRef<HTMLDivElement>(null), S = useRef({ blow: 0, life: 1, hold: false, out: false }), stop = useRef<(() => void) | null>(null);
  const hush = () => { stop.current?.(); stop.current = null; setEar((e) => (e === "on" ? "off" : e)); };
  useEffect(() => () => stop.current?.(), []);
  const listen = async () => {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), ac = new AudioContext(), an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(st).connect(an);
      const b = new Uint8Array(an.frequencyBinCount); let id = 0;
      // A breath is a strong, wide noise in the low notes; a voice has narrow peaks.
      const run = () => { an.getByteFrequencyData(b); let lo = 0, n = 0; for (let i = 1; i < 14; i++) { lo += b[i]!; if (b[i]! > 150) n++; } S.current.blow = n > 9 ? Math.min(1, lo / 13 / 215) : 0; id = requestAnimationFrame(run); }; run();
      stop.current = () => { cancelAnimationFrame(id); st.getTracks().forEach((x) => x.stop()); void ac.close(); S.current.blow = 0; }; setEar("on");
    } catch { setEar("no"); }
  };
  useEffect(() => {
    const el = box.current; if (!el) return;
    return mountStage(el, ({ THREE, scene, reduce }) => {
      const u = { asp: { value: 1 }, t: { value: 0 }, life: { value: 1 }, wind: { value: 0 }, smoke: { value: 9 } };
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: `varying vec2 v; uniform float asp, t, life, wind, smoke;
          float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          float f3(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15; }
          void main(){ vec2 p = vec2(v.x*asp, v.y); float L = life*(.93+.07*sin(t*9.)+.05*sin(t*23.)); vec3 c = vec3(.030,.018,.028);
            vec2 F = vec2(0., .02); float r = length((p-F-vec2(0.,.16))*vec2(1.,.82));
            c += vec3(1.,.50,.18)*L*(.34*exp(-r*2.3)+.30*exp(-r*7.)); c += vec3(.10,.03,.02)*L*exp(-abs(p.y+.95)*3.);
            // The candle: soft wax, lit from within near the flame.
            float w = .17 + .006*sin(p.y*17.) , top = -.14 + .022*cos(p.x*17.) ; float e = min(w-abs(p.x), min(top-p.y, p.y+.98));
            if(e > 0.){ float x = p.x/w, sh = sqrt(1.-x*x), dn = top-p.y; vec3 wx = vec3(.93,.82,.68)*(.055+.10*sh) + vec3(1.,.55,.24)*L*(1.05*exp(-dn*4.2)*(.45+.55*sh)+.16*sh*exp(-dn*1.2)); wx *= .92+.08*f3(p*vec2(30.,8.)); c = mix(c, wx, smoothstep(0., .008, e)); }
            float pool = smoothstep(.012, 0., length((p-vec2(0., -.137))*vec2(.28, 2.4))-.036); c += vec3(1.,.72,.40)*pool*L*.42;
            float drip = smoothstep(.022, .010, abs(p.x-.112))*smoothstep(-.52, -.49, p.y)*step(p.y, -.15); c += vec3(1.,.66,.40)*drip*.14*(.3+L);
            float wk = smoothstep(.0085, .004, abs(p.x - wind*.03*max(0., p.y+.14)*6.))*step(-.15, p.y)*step(p.y, -.035); c = mix(c, vec3(.05,.03,.03)+vec3(1.,.35,.08)*smoothstep(-.075, -.035, p.y)*(.35+.65*L+step(.01, 1.-L)*exp(-smoke*1.1)), wk);
            // The flame.
            if(L > .01){ vec2 q = p-vec2(0., -.085); float y = q.y/(.44*mix(.35, 1., L)); q.x -= (wind*.42*y*y + (n(vec2(t*1.6, y*1.2-t*1.4))-.5)*.13*max(y,0.)*(1.+wind*2.)); float hw = .074*mix(.55,1.,L)*sqrt(max(0., y+.10))*pow(max(0., 1.-y), .72)*2.05; float d = hw-abs(q.x), a = smoothstep(-.004, .030, d)*step(-.1, y)*step(y, 1.);
              vec3 f = mix(vec3(1.,.42,.07), vec3(1.,.93,.70), smoothstep(0., .062, d)); f = mix(vec3(.16,.32,1.)*.75, f, smoothstep(-.06, .20, y)); f *= mix(1., .55, smoothstep(.09,.0,abs(q.x))*smoothstep(.30,.08,y)*.6); c = mix(c, f*1.12, a*min(1., L*1.5)); }
            // The smoke, when it goes out.
            if(smoke < 6.){ float y = (p.y+.03); float up = smoke*.42; float x = p.x - .10*sin(y*5.-smoke*1.7)*y - (n(vec2(y*3.-smoke*1.2, smoke*.3))-.5)*.30*y; float a = exp(-pow(x/(.014+y*.075), 2.))*step(0., y)*smoothstep(up, up-.35, y)*(1.-smoothstep(3., 6., smoke)); c += vec3(.62,.60,.66)*a*.34*(.6+.6*f3(vec2(x*16., y*6.-smoke*1.6))); }
            gl_FragColor = vec4(pow(c, vec3(.86)), 1.); }` })));
      return { frame: (dt, now) => { const s = S.current; u.asp.value = el.clientWidth / Math.max(1, el.clientHeight); u.t.value = reduce ? 1.3 : now; const b = Math.max(s.blow, s.hold ? 0.85 : 0); u.wind.value += (b - u.wind.value) * Math.min(1, dt * 7);
        if (!s.out) { s.life = Math.max(0, Math.min(1, s.life + (b > 0.5 ? -dt * b * 0.95 : dt * 0.7))); if (s.life < 0.04) { s.out = true; u.smoke.value = 0; setOut(true); navigator.vibrate?.(25); } } else u.smoke.value += dt;
        u.life.value += ((s.out ? 0 : 0.25 + s.life * 0.75) - u.life.value) * Math.min(1, dt * 9); } };
    }, { fail: () => setFlat(true) });
  }, []);
  useEffect(() => { if (out) hush(); }, [out]);
  const light = () => { S.current = { blow: 0, life: 1, hold: false, out: false }; setOut(false); };
  const hold = (v: boolean) => () => { S.current.hold = v; };
  return (
    <div className="grid overflow-hidden rounded-[22px] bg-[#0B0709] text-[#F8EBDD] md:grid-cols-2">
      {!flat && <div ref={box} role="img" aria-label={t("title")} className="h-[400px] md:h-[560px]" />}
      <div className="flex flex-col justify-center p-6 md:p-12">
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        {out ? <div aria-live="polite" className="mt-5 animate-[hov-fade-in_1.6s_.6s_both]"><p className="max-w-md font-display text-2xl leading-tight text-[#F5D79A]">{t("done")}</p><button type="button" onClick={light} className="mt-6 min-h-12 rounded-full border border-white/40 px-7 text-[15px]">{t("again")}</button></div> : <>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onPointerDown={hold(true)} onPointerUp={hold(false)} onPointerLeave={hold(false)} onPointerCancel={hold(false)} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") S.current.hold = true; }} onKeyUp={hold(false)} onContextMenu={(e) => e.preventDefault()} className="min-h-12 touch-none rounded-full bg-[#E8C27A] px-7 text-[15px] text-[#24130C] select-none active:scale-95">{t("hold")}</button>
            <button type="button" onClick={() => (ear === "on" ? hush() : void listen())} className="min-h-12 rounded-full border border-white/40 px-7 text-[15px]">{t(ear === "on" ? "deaf" : "mic")}</button>
          </div>
          <p aria-live="polite" className="mt-4 max-w-md text-[14px] leading-relaxed text-white/60">{t(ear === "on" ? "now" : ear === "no" ? "no" : "private")}</p>
        </>}
      </div>
    </div>
  );
}
