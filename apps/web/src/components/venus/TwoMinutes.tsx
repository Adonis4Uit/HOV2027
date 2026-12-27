"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";

const SECONDS = 15;
/** «Venus in two minutes»: eight cards that go on by themselves (15 s each); tap, swipe or arrow keys to move, pause to stay. */
export function TwoMinutes({ pics, app }: { pics: string[]; app?: boolean }) {
  const t = useTranslations("TwoMinutes");
  const steps = t.raw("steps") as { icon: IconName; t: string; x: string }[];
  const [i, setI] = useState(0), [play, setPlay] = useState(false), [x0, setX0] = useState<number | null>(null);
  const n = steps.length, last = i === n - 1, go = (d: number) => setI((v) => Math.min(n - 1, Math.max(0, v + d)));
  useEffect(() => { if (!play || last) return; const id = window.setTimeout(() => setI((v) => v + 1), SECONDS * 1000); return () => clearTimeout(id); }, [play, i, last]);
  useEffect(() => { if (last) setPlay(false); }, [last]);
  const s = steps[i]!, btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-[15px] transition-colors hover:border-[#C9A46A] disabled:opacity-30";
  return (
    <section tabIndex={0} aria-roledescription="carousel" aria-label={t("title")} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
      onPointerDown={(e) => setX0(e.clientX)} onPointerUp={(e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) go(e.clientX < x0 ? 1 : -1); setX0(null); }}
      className="relative isolate flex min-h-[560px] touch-pan-y flex-col overflow-hidden rounded-[26px] bg-[#0C0B0D] text-[#F3E9DD] md:min-h-[600px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pics.map((p, k) => <img key={k} {...lightImg(p, 1080)} alt="" loading={k < 2 ? "eager" : "lazy"} className={cn("absolute inset-0 -z-10 h-full w-full object-cover object-[50%_18%] transition-opacity duration-1000", k === i ? "opacity-70" : "opacity-0")} />)}
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/65 to-[#0C0B0D]/10" />
      <ol className="flex gap-1.5 p-5 md:p-7">{steps.map((_, k) => <li key={k} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"><span key={`${i}${play}`} className="block h-full rounded-full bg-[#E3C287]" style={k < i || (k === i && !play) ? { width: "100%" } : k === i ? { animation: `hov-two ${SECONDS}s linear both` } : { width: 0 }} /></li>)}</ol>
      <div key={i} aria-live="polite" className="hov-two-in mt-auto px-5 pb-5 md:px-10 md:pb-8">
        <Icon name={s.icon} className="h-11 w-11 text-[#E3C287]" />
        <h2 className="mt-4 max-w-3xl font-display text-[clamp(2.2rem,7vw,4.4rem)] leading-[0.98]">{s.t}</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-white/85 md:text-lg">{s.x}</p>
        {last && <p className="mt-6 flex flex-wrap gap-3"><Link href={app ? "/hovapp/venus/mine" : "/calculator"} className="inline-flex h-12 items-center rounded-full bg-[#7A1E4E] px-6 text-[15px] hover:bg-[#8f2a5e]">{t("calc")}</Link><Link href={app ? "/hovapp/sheet" : "/venus/style"} className={btn}>{t("sheet")}</Link></p>}
      </div>
      <div className="flex items-center gap-2 border-t border-white/15 p-4 md:px-10">
        <button type="button" disabled={!i} onClick={() => go(-1)} className={btn}>{t("prev")}</button>
        <button type="button" onClick={() => { if (last) { setI(0); setPlay(true); } else setPlay((v) => !v); }} className={btn}>{last ? t("again") : play ? t("pause") : t("play")}</button>
        <button type="button" disabled={last} onClick={() => go(1)} className={cn(btn, "ml-auto border-[#C9A46A] text-[#F3E3BC]")}>{t("next")}</button>
      </div>
      <p className="sr-only">{t("of", { n: i + 1, total: n })}</p>
    </section>
  );
}
