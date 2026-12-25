"use client";
// D19: the Moon as the third voice, inside the page of a pair Sun × Ascendant. All twelve Moons can be read; the visitor's own opens by itself.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { H2, useBorn } from "@/components/cycles/kit";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { cn } from "@/lib/cn";
import type { ThreeRead } from "@/lib/three";
import { useSky } from "./Mine";

export function ThreeVoices({ sun, rising, signs, signsIn, moons, app }: { sun: Sign; rising: Sign; signs: Record<Sign, string>; signsIn: Record<Sign, string>; moons: Record<Sign, ThreeRead>; app?: boolean }) {
  const t = useTranslations("SunRising"), b = useBorn(), sky = useSky(b.born), mine = sky && sky.rising?.sign === rising && sky.sun.sign === sun ? sky.moon.sign : null, [pick, setPick] = useState<Sign | null>(null);
  // Whose Moon it is waits for the birth date: until then nothing is shown as chosen.
  const wait = !b.ready || Boolean(b.born && !sky), now = pick ?? mine ?? "aries", line = app ? "border-white/15" : "border-hairline", r = moons[now];
  const rows: [string, string][] = [[t("three.night"), r.night], [t("three.hidden"), r.hidden], [t("three.sun", { sun: signs[sun], moon: signs[now] }), r.sun], [t("three.asc", { asc: signs[rising], moon: signs[now] }), r.asc], ...(r.odd ? [[t("three.odd"), r.odd] as [string, string]] : []), [t("three.mode"), r.mode]];
  return (
    <section data-sign-wait={wait ? "" : undefined}>
      <h2 className={H2}>{t("three.t")}</h2>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("three.x")}</p>
      <div className="@container mt-8"><div role="tablist" aria-label={t("three.pick")} className="grid grid-cols-4 gap-2 @lg:grid-cols-6 @min-[1040px]:grid-cols-12">{SIGNS.map((x) => <button key={x} type="button" role="tab" id={`moon-${x}`} aria-selected={!wait && x === now} aria-controls="three-voices" onClick={() => setPick(x)} className={cn("flex min-h-[5.25rem] flex-col items-center justify-center gap-2 rounded-2xl border px-1 text-[13.5px] leading-tight transition-colors", !wait && x === now ? "border-gold bg-gold/12 text-gold" : `${line} hover:border-gold`)}><SignGlyph sign={x} variant="line" className="h-7 w-7" /><span className="max-w-full truncate">{signs[x]}</span></button>)}</div></div>
      <div id="three-voices" role="tabpanel" aria-labelledby={`moon-${now}`} className={cn("mt-9 transition-opacity", wait && "opacity-0")}>
        <h3 className="text-[17px] text-gold">{t("three.of", { moon: signsIn[now] })}{now === mine ? `. ${t("three.yours")}` : ""}</h3>
        <p className="mt-3 max-w-3xl font-display text-[clamp(1.45rem,4.2vw,2.1rem)] leading-snug text-balance">{r.mix}</p>
        <dl className="mt-8 grid gap-x-14 md:grid-cols-2">{rows.map(([h, x]) => <div key={h} className={cn("border-t py-6", line)}><dt className="font-display text-xl leading-tight">{h}</dt><dd className="mt-2.5 text-[17px] leading-relaxed">{x}</dd></div>)}</dl>
        <div className={cn("border-t pt-6", line)}><h4 className="font-display text-xl leading-tight">{t("three.wear")}</h4><p className="mt-2.5 max-w-3xl text-[17px] leading-relaxed">{r.style} {r.wear}</p></div>
      </div>
    </section>
  );
}
