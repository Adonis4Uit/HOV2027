"use client";
// 3D idea 73 (23/12): the story of a sign as a pop-up book. When a page turns, the paper scenes fold down and the new ones stand up.
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { cn } from "@/lib/cn";
import { GUIDE_LOOKS } from "@/lib/imagery";
import { PALETTES } from "@/lib/style";

const GLYPH = [..."♈♉♊♋♌♍♎♏♐♑♒♓"], PAGES = ["essence", "fabrics", "signature"] as const;
export function PopUpBook({ sign: fixed }: { sign?: Sign }) {
  const t = useTranslations("PopUpBook"), ts = useTranslations("Signs"), st = useTranslations("Style");
  const [sign, setSign] = useState<Sign>(fixed ?? "taurus"), [page, setPage] = useState(0), [up, setUp] = useState(false), [seen, setSeen] = useState(false);
  useEffect(() => { if (fixed) setSign(fixed); }, [fixed]);
  useEffect(() => { if (!seen) return; const id = setTimeout(() => setUp(true), 350); return () => clearTimeout(id); }, [seen, page, sign]);
  const turn = (p: number, s = sign) => { setUp(false); setTimeout(() => { setPage(p); setSign(s); }, 620); };
  const c = PALETTES[sign], g = `${GLYPH[SIGNS.indexOf(sign)]}\uFE0E`, look = GUIDE_LOOKS[sign]!;
  // A sheet of paper standing on the page: `y` how far from the reader (0 back, 100 front), `x` and `w` in percent, `h` its height.
  const sheet = (k: string, x: number, y: number, w: number, h: number, delay: number, children: React.ReactNode, lean = 0) => (
    <div key={k} className="absolute [transform-style:preserve-3d]" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: 0 }}>
      <div className="absolute bottom-0 left-0 w-full origin-bottom" style={{ height: `${h}cqw`, transform: `rotateX(${up ? -90 + lean : 0}deg)`, transition: `transform ${up ? 1.05 : 0.5}s ${up ? "cubic-bezier(.2,1.35,.4,1)" : "ease-in"} ${up ? delay : 0}s`, filter: "drop-shadow(0 .5cqw .5cqw rgba(30,15,10,.35))" }}>{children}</div>
      <div aria-hidden className="absolute top-0 left-0 w-full origin-top bg-[linear-gradient(rgba(30,15,10,.34),transparent)] blur-[3px]" style={{ height: `${h * 0.35}cqw`, opacity: up ? 1 : 0, transition: "opacity .8s .3s" }} />
    </div>);
  const cut = (clip: string, bg: string, extra?: React.ReactNode) => <div className="relative h-full w-full overflow-hidden" style={{ clipPath: clip, background: bg }}>{extra}<span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,.14),transparent_30%_70%,rgba(0,0,0,.14))]" /></div>;
  const hill = "polygon(0 100%,0 46%,12% 30%,26% 42%,42% 16%,58% 38%,74% 12%,88% 36%,100% 24%,100% 100%)", arch = "polygon(0 100%,0 38%,4% 22%,14% 9%,30% 2%,50% 0,70% 2%,86% 9%,96% 22%,100% 38%,100% 100%)", star = "polygon(50% 0,58% 40%,100% 50%,58% 60%,50% 100%,42% 60%,0 50%,42% 40%)", drape = "polygon(0 0,100% 0,96% 30%,82% 58%,60% 78%,48% 100%,40% 70%,20% 50%,6% 26%)";
  const pic = <Image src={look} alt="" fill sizes="(min-width:768px) 320px, 46vw" className="object-cover object-top" />;
  const scenes = [
    [sheet("sun", 33, 16, 34, 34, 0, <div className="grid h-full w-full place-items-center rounded-full font-display text-[15cqw] leading-none" style={{ background: `radial-gradient(circle at 40% 35%,#FFF1C9,${c[1]})`, color: c[0] }}>{g}</div>), sheet("h1", 2, 34, 96, 20, 0.12, cut(hill, c[1])), sheet("fig", 34, 52, 32, 40, 0.24, <div className="h-full w-full rounded-t-full bg-[#FBF4E6] p-[1cqw]"><div className="relative h-full w-full overflow-hidden rounded-t-full">{pic}</div></div>), sheet("h2", 0, 72, 100, 12, 0.36, cut(hill, c[0])), sheet("s1", 9, 62, 10, 10, 0.5, <div className="h-full w-full bg-[#E2B466]" style={{ clipPath: star }} />), sheet("s2", 81, 62, 8, 8, 0.58, <div className="h-full w-full bg-[#E2B466]" style={{ clipPath: star }} />)],
    [sheet("wall", 8, 18, 84, 40, 0, cut(arch, c[2])), sheet("d1", 6, 34, 40, 34, 0.14, cut(drape, `repeating-linear-gradient(96deg,rgba(0,0,0,.2) 0 3%,transparent 5% 9%),${c[0]}`)), sheet("d2", 54, 34, 40, 34, 0.22, <div className="h-full w-full -scale-x-100">{cut(drape, `repeating-linear-gradient(96deg,rgba(0,0,0,.2) 0 3%,transparent 5% 9%),${c[1]}`)}</div>), ...[0, 1, 2].map((k) => sheet(`r${k}`, 20 + k * 22, 66 + (k % 2) * 8, 16, 17 - k * 1.5, 0.36 + k * 0.1, <div className="h-full w-full rounded-t-[40%]" style={{ background: `linear-gradient(90deg,rgba(0,0,0,.3),rgba(255,255,255,.35) 35%,transparent 60%,rgba(0,0,0,.3)),${c[(k + 1) % 3]}` }} />))],
    [sheet("arch", 14, 18, 72, 46, 0, cut(arch, c[0], <span aria-hidden className="absolute inset-[7%] rounded-t-full border border-[#E2B466]/70" />)), sheet("big", 27, 42, 46, 42, 0.16, <div className="relative h-full w-full overflow-hidden rounded-t-[50%] border-[1cqw] border-[#FBF4E6]">{pic}</div>), sheet("c1", 4, 60, 16, 30, 0.3, cut("polygon(20% 100%,24% 10%,8% 6%,8% 0,92% 0,92% 6%,76% 10%,80% 100%)", "#F3E8D3")), sheet("c2", 80, 60, 16, 30, 0.36, cut("polygon(20% 100%,24% 10%,8% 6%,8% 0,92% 0,92% 6%,76% 10%,80% 100%)", "#F3E8D3")), sheet("fr", 8, 82, 84, 9, 0.5, cut(hill, c[1]))],
  ][page]!;
  return (
    <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(80%_70%_at_50%_20%,#f6ead6,#cdb291)] text-[#2A1A14]">
      <div className="p-6 text-center md:pt-12"><h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title", { sign: ts(sign) })}</h2>
        {!fixed && <label className="mt-4 inline-block"><span className="sr-only">{t("sign")}</span><select value={sign} onChange={(e) => turn(0, e.target.value as Sign)} className="h-12 rounded-full border border-[#2A1A14]/30 bg-transparent px-5 text-[16px]">{SIGNS.map((s) => <option key={s} value={s}>{ts(s)}</option>)}</select></label>}</div>
      <div ref={(el) => { if (!el || seen) return; const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.4 }); io.observe(el); }} className="@container mx-auto w-full max-w-[820px] [perspective:150cqw]">
        <div className="relative mx-auto h-[74cqw] w-[92%] [transform-style:preserve-3d]">
          <div className="absolute inset-x-0 bottom-[9cqw] h-[56cqw] origin-bottom [transform:rotateX(54deg)] [transform-style:preserve-3d]">
            <span aria-hidden className="absolute -inset-[1.4cqw] rounded-[1cqw] bg-[#5b1f2c] shadow-[0_3cqw_5cqw_rgba(60,30,15,.55)]" />
            <span aria-hidden className="absolute inset-0 rounded-[.6cqw] bg-[linear-gradient(90deg,#fdf7ea,#f4e8d0_44%,#cdb793_50%,#f4e8d0_56%,#fdf7ea)]" /><span aria-hidden className="absolute inset-[2.4cqw] border border-[#b08d57]/45" />
            {scenes}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-xl px-6 pb-9 text-center md:pb-12">
        <div key={`${sign}${page}`} aria-live="polite" className="min-h-28 animate-[hov-fade-in_.6s_both]"><p className="font-display text-2xl leading-tight">{page === 0 ? st(`${sign}.archetype`) : t(`p.${PAGES[page]!}` as "p.fabrics")}</p><p className="mt-2 text-[17px] leading-relaxed">{st(`${sign}.${PAGES[page]!}` as "taurus.essence")}</p></div>
        <div className="mt-4 flex items-center justify-center gap-4"><button type="button" disabled={page === 0} onClick={() => turn(page - 1)} aria-label={t("prev")} className="grid h-12 w-12 place-items-center rounded-full border border-[#2A1A14]/40 disabled:opacity-30">←</button><span className="flex gap-2">{PAGES.map((p, k) => <span key={p} className={cn("h-2 w-2 rounded-full", k === page ? "bg-[#7A2338]" : "bg-[#2A1A14]/25")} />)}</span><button type="button" disabled={page === 2} onClick={() => turn(page + 1)} aria-label={t("next")} className="grid h-12 w-12 place-items-center rounded-full border border-[#2A1A14]/40 disabled:opacity-30">→</button></div>
      </div>
    </div>
  );
}
