"use client";
// 3D idea 59 (23/12): the scales of Venus on the page of a piece: «I need it» on one side, «I love it» on the other. It never pushes to buy: it helps to choose.
import { useTranslations } from "next-intl";
import { useState } from "react";

const L = ["wear", "gap", "occasion", "size"] as const, R = ["smile", "me", "touch", "year"] as const;
export function WishBalance() {
  const t = useTranslations("WishBalance"), [on, setOn] = useState<string[]>([]);
  const l = L.filter((k) => on.includes(k)).length, r = R.filter((k) => on.includes(k)).length, tilt = Math.max(-16, Math.min(16, (r - l) * 5)), say = l + r < 2 ? null : l >= 3 && r >= 3 ? "both" : l >= 2 && r >= 2 ? "good" : r > l ? "love" : "need";
  const rad = (tilt * Math.PI) / 180, end = (s: 1 | -1) => [200 + s * Math.cos(rad) * 122, 74 + s * Math.sin(rad) * 122] as const, pan = (s: 1 | -1, n: number) => { const [x, y] = end(s); return (
    <g style={{ transform: `translate(${x}px,${y}px)`, transition: "transform .9s cubic-bezier(.3,1.5,.5,1)" }}><path d="M0 0L-46 96M0 0L46 96M0 0V96" stroke="#B88A45" strokeWidth="1.4" /><circle r="4.5" fill="url(#wb-g)" />
      {Array.from({ length: n }, (_, i) => <circle key={i} cx={[-17, 17, 0, 0][i]} cy={[86, 86, 84, 64][i]} r="13" fill={s < 0 ? "url(#wb-n)" : "url(#wb-l)"} className="animate-[hov-fade-in_.4s_both]" />)}<path d="M-56 96H56C50 124-50 124-56 96Z" fill="url(#wb-g)" /></g>); };
  const list = (keys: readonly string[], title: string) => <fieldset className="min-w-0"><legend className="font-display text-xl">{title}</legend><div className="mt-2 space-y-1">{keys.map((k) => <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] leading-snug"><input type="checkbox" checked={on.includes(k)} onChange={() => setOn((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]))} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{t(`q.${k}`)}</label>)}</div></fieldset>;
  return (
    <details className="group border-t border-hairline">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[15px] [&::-webkit-details-marker]:hidden"><span>{t("title")}</span><span aria-hidden className="text-gold transition-transform group-open:rotate-45">+</span></summary>
      <div className="pb-6">
        <p className="text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <svg viewBox="0 0 400 270" aria-hidden className="mx-auto mt-2 block w-full max-w-[420px]">
          <defs><linearGradient id="wb-g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#FFF0C8" /><stop offset=".45" stopColor="#C6964C" /><stop offset="1" stopColor="#80591F" /></linearGradient><radialGradient id="wb-n" cx=".35" cy=".3"><stop offset="0" stopColor="#C9DCEB" /><stop offset="1" stopColor="#3E6485" /></radialGradient><radialGradient id="wb-l" cx=".35" cy=".3"><stop offset="0" stopColor="#FFC7D3" /><stop offset="1" stopColor="#A32A4A" /></radialGradient></defs>
          <path d="M196 74h8l5 168h-18z" fill="url(#wb-g)" /><path d="M148 254C160 238 240 238 252 254Z" fill="url(#wb-g)" />
          <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: "200px 74px", transition: "transform .9s cubic-bezier(.3,1.5,.5,1)" }}><path d="M78 72Q200 52 322 72V77Q200 66 78 77Z" fill="url(#wb-g)" /></g>
          {pan(-1, l)}{pan(1, r)}<circle cx="200" cy="66" r="11" fill="url(#wb-g)" /><path d="M200 34a8 8 0 1 0 .01 0M200 50v14M194 57h12" fill="none" stroke="url(#wb-g)" strokeWidth="2.6" />
        </svg>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">{list(L, t("need"))}{list(R, t("love"))}</div>
        <p aria-live="polite" className="mt-5 min-h-12 border-l-2 border-gold pl-4 text-[16px] leading-relaxed">{t(say ? `say.${say}` : "say.none")}</p>
      </div>
    </details>
  );
}
