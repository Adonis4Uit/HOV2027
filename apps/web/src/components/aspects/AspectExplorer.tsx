"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { aspectSlug, DEG, kindsOf, pairOf, toneOf, type AspectKind } from "@/lib/aspects";
import { BODY, GLYPH, PLANETS, type PlanetSlug } from "@/lib/planets";
import { AspectCheck } from "./AspectCheck";
import { AspectDial } from "./AspectDial";

/** Choose two planets and the angle: the drawing turns and the text changes. On the site it leads to the page of the aspect. */
export function AspectExplorer({ app, pics }: { app?: boolean; pics?: Partial<Record<PlanetSlug, string>> }) {
  const t = useTranslations("Aspects"), tb = useTranslations("Astrology.bodies");
  const [a, setA] = useState<PlanetSlug>("venus"), [b, setB] = useState<PlanetSlug>("mars"), [want, setWant] = useState<AspectKind>("trine");
  const p = pairOf(a, b)!, k = p[0], kinds = kindsOf(k), kind = kinds.includes(want) ? want : kinds[0]!, nm = (s: PlanetSlug) => tb(BODY[s] as "Sun");
  const chip = (on: boolean) => cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A] text-[#160B14]" : "border-current/25 hover:border-[#C9A46A]");
  const Row = ({ v, set, no }: { v: PlanetSlug; set: (x: PlanetSlug) => void; no: PlanetSlug }) => <div role="group" aria-label={t("pick")} className="flex flex-wrap gap-2">{PLANETS.filter((x) => x !== no).map((x) => <button key={x} type="button" aria-pressed={x === v} onClick={() => set(x)} className={chip(x === v)}><span aria-hidden>{GLYPH[x]}</span>{nm(x)}</button>)}</div>;
  return (
    <div className="@container overflow-hidden rounded-[26px] bg-[radial-gradient(80%_90%_at_80%_30%,#3b1630,#120810)] text-[#F3E9DD]">
      <div className="grid items-center gap-8 p-5 sm:p-8 @[54rem]:grid-cols-[minmax(0,1fr)_minmax(0,400px)] @[54rem]:gap-12 @[54rem]:p-12">
        <div className="min-w-0">
          {Row({ v: a, set: setA, no: b })}
          <span aria-hidden className="my-3 block h-px bg-white/15" />
          {Row({ v: b, set: setB, no: a })}
          <div role="group" className="mt-6 flex flex-wrap gap-2">{kinds.map((x) => <button key={x} type="button" aria-pressed={x === kind} onClick={() => setWant(x)} className={chip(x === kind)}>{t(`a.${x}.name`)} <span className="opacity-60">{DEG[x]}°</span></button>)}</div>
          <div key={`${k}${kind}`} aria-live="polite" className="hov-two-in mt-7">
            <h2 className="font-display text-[clamp(1.9rem,4vw,3rem)] leading-tight">{t("name", { a: nm(p[1]), asp: t(`a.${kind}.link`), b: nm(p[2]) })}</h2>
            <p className="mt-4 text-[17px] leading-relaxed">{t(`p.${k}.${toneOf(kind)}` as "p.venusMars.m")}</p>
            <p className="mt-3 text-[16px] leading-relaxed text-white/75"><span className="text-[#E3C287]">{t("wear")}.</span> {t(`p.${k}.w` as "p.venusMars.w")}</p>
            {!app && <Link href={`/astrology/aspects/${aspectSlug(k, kind)}`} className="mt-5 inline-flex min-h-12 items-center rounded-full bg-[#C9A46A] px-6 text-[15px] text-[#1A0A14] hover:bg-[#d8b67e]">{t("open")}</Link>}
          </div>
        </div>
        <AspectDial a={p[1]} b={p[2]} kind={kind} pics={pics} label={t("dial", { a: nm(p[1]), b: nm(p[2]), deg: DEG[kind] })} className="mx-auto w-full max-w-[400px]" />
      </div>
      {app && <div className="border-t border-white/15 p-5 sm:p-8"><AspectCheck k={k} a={p[1]} b={p[2]} kind={kind} onFound={setWant} /></div>}
    </div>
  );
}
