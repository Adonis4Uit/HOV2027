"use client";
import { KeepColour } from "@/components/mine/KeepColour";
import { lightImg } from "@/lib/light-img";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { useMemo, useRef, useState } from "react";
import { useNotice } from "@/components/ui/Notices";
import { cn } from "@/lib/cn";
import { clothOf } from "@/lib/fabrics";
import { swatchStyle, type LocalTraits } from "@/lib/venus-traits";
import { FabricCard } from "./FabricCard";

const FabricStage = dynamic(() => import("@/components/shop/FabricStage").then((m) => m.FabricStage), { ssr: false });
export type TraitPartKey = "palette" | "fabrics" | "silhouette";

/**
 * «Wardrobe edition» of a Venus sign: colours and patterns with their names, ready-made mixes, living fabrics and silhouette.
 * The same block on the page of the sign, under the passport and in the HOV APP (owner's request 22/12). Texts, colours and
 * pictures come from Admin › Venus features. `parts` lets a page place the three parts where it wants.
 */
export function VenusTraits({ from, traits, parts = ["palette", "fabrics", "silhouette"], anchors, app, className }: { /** The sign, for the drawer of colours. */ from?: string; traits: LocalTraits; parts?: TraitPartKey[]; anchors?: boolean; app?: boolean; className?: string }) {
  const t = useTranslations("Traits"), tk = useTranslations("ColourDrawer");
  const notice = useNotice();
  const [copied, setCopied] = useState<number | null>(null);
  const [stage, setStage] = useState<number | null>(null), cloth3d = useFeature("fabric3d");
  const pool = traits.pool ?? traits.colours;
  const box = useRef<HTMLDivElement>(null);
  const copy = async (hex: string, i: number) => {
    try { await navigator.clipboard.writeText(hex); notice("copied", { value: hex }); setCopied(i); setTimeout(() => setCopied(null), 1400); } catch { /* clipboard refused */ }
  };
  const on = stage !== null ? traits.fabrics[stage] : null;
  const cloth = useMemo(() => (on ? clothOf(on) : undefined), [on]);
  const hang = (i: number, go = true) => { setStage(i); if (go) setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 80); };
  const h = cn("font-display leading-none", app ? "text-3xl" : "text-[clamp(2rem,4vw,3.4rem)]");
  const sub = "mt-3 max-w-xl text-sm leading-relaxed text-muted";
  const line = app ? "border-white/15" : "border-hairline";
  return (
    <div className={cn(app ? "space-y-12" : "space-y-16 md:space-y-24", className)}>
      {parts.includes("palette") && (
        <section id={anchors ? "palette" : undefined} className="scroll-mt-32">
          <h2 className={h}>{t("palette")}</h2>
          {traits.quote && <p className="mt-4 max-w-2xl font-display text-xl leading-snug italic">{traits.quote}</p>}
          <ul className={cn("mt-8 grid grid-cols-3 gap-x-3 gap-y-5", !app && "md:grid-cols-6 md:gap-x-5")}>
            {traits.colours.map((c, i) => (
              <li key={i} className="relative">
                {!c.img && !c.fx && <KeepColour hex={c.hex} name={c.name || c.hex} from={from ? tk("place", { sign: from }) : undefined} className="absolute top-1 right-1 z-10" />}
                <button type="button" onClick={() => void copy(c.hex, i)} title={c.hex} className="group block w-full text-left">
                  <span className={cn("block aspect-[3/4] rounded-[12px] border transition-transform duration-500 group-hover:-translate-y-1.5", line)} style={swatchStyle(c)} />
                  <span className="mt-2 block text-[13px] leading-tight md:text-sm">{c.name || c.hex}</span>
                  <span className="mt-0.5 block font-mono text-[11px] text-muted">{copied === i ? t("copied") : c.name ? c.hex : ""}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className={sub}>{traits.text ? `${traits.text} ` : ""}{t("paletteHint")}</p>
          {traits.mixes.length > 0 && (
            <div className="mt-10">
              <h3 className="font-display text-2xl leading-tight">{t("mixes")}</h3>
              <p className="mt-1 text-sm text-muted">{t("mixesHint")}</p>
              <ul className={cn("mt-5 grid grid-cols-2 gap-3", !app && "lg:grid-cols-4 lg:gap-5")}>
                {traits.mixes.map((m, i) => (
                  <li key={i} className={cn("overflow-hidden rounded-[14px] border", line)}>
                    <span aria-hidden className="flex h-28 md:h-36">{m.map((k, n) => <span key={n} style={{ ...swatchStyle(pool[k]!), flexGrow: [6, 3, 1.4, 1][n] ?? 1, flexBasis: 0 }} />)}</span>
                    <span className="block px-3 py-3 text-[13px] leading-snug">{m.map((k) => pool[k]!.name || pool[k]!.hex).join(" + ")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      {parts.includes("fabrics") && (
        <section id={anchors ? "fabrics" : undefined} className="scroll-mt-32">
          <h2 className={h}>{t("fabrics")}</h2>
          <p className={sub}>{traits.fabricText ? `${traits.fabricText} ` : ""}{t("fabricsHint")}</p>
          <div className={cn("mt-8 grid grid-cols-2 gap-3", !app && "sm:grid-cols-3 lg:grid-cols-6 lg:gap-4")}>
            {traits.fabrics.map((f, i) => (
              <FabricCard key={`${f.name}${i}`} name={f.name} kind={f.kind} img={f.img} hex={f.hex} index={i} stageOn={stage === i} onStage={cloth3d ? () => hang(i) : undefined} />
            ))}
          </div>
          {cloth3d && on && cloth && (
            <div ref={box} className="relative mx-auto mt-6 max-w-2xl scroll-mt-32">
              <FabricStage spec={cloth} label={on.name} hint={t("stageHint")} />
              <button type="button" onClick={() => setStage(null)} aria-label={t("close")} className="absolute top-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm">✕</button>
              {/* The other fabrics, without going back up. */}
              <div role="group" aria-label={t("fabrics")} className="mt-3 grid grid-cols-6 gap-2">
                {traits.fabrics.map((f, i) => (
                  <button key={`${f.name}${i}`} type="button" aria-pressed={stage === i} aria-label={f.name} title={f.name} onClick={() => hang(i, false)} className={cn("relative aspect-square overflow-hidden rounded-[10px] border-2 transition-transform", stage === i ? "scale-105 border-gold" : "border-transparent opacity-80 hover:opacity-100")} style={{ background: f.hex }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {f.img && <img {...lightImg(f.img, 256)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
      {parts.includes("silhouette") && traits.silhouette && (
        <section id={anchors ? "silhouette" : undefined} className="scroll-mt-32">
          <h2 className={h}>{t("silhouette")}</h2>
          <p className={cn("mt-5 max-w-3xl font-display leading-tight text-gold", app ? "text-2xl" : "text-[clamp(1.6rem,3.2vw,2.6rem)]")}>{traits.silhouette}</p>
          {traits.silText && <p className={cn("mt-5 max-w-2xl border-l-2 pl-5 text-[15px] leading-relaxed md:text-base", app ? "border-white/25" : "border-gold/60")}>{traits.silText}</p>}
        </section>
      )}
    </div>
  );
}
