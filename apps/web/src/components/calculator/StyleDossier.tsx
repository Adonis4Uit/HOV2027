"use client";
import { useNotice } from "@/components/ui/Notices";
import Image from "next/image";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import type { AstroChart } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CapsuleMetals } from "@/components/venus/CapsuleMetals";
import { FabricAtelier } from "@/components/venus/FabricAtelier";
import { SignMore } from "@/components/venus/SignMore";
import { Orbits } from "@/components/ui/Orbits";
import { useEmblem } from "@/components/ui/SignGlyph";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { COLOURS, PALETTES } from "@/lib/style";

type Key = "venus" | "sun" | "moon" | "ascendant";

/**
 * The passport's deep reading: a 3D emblem card, the four placements as tabs (archetype, essence,
 * fabrics, palette), a 60/30/10 colour mix to copy, capsule wardrobe, metals, do/avoid and the sky in 3D.
 */
export function StyleDossier({ chart, names, shop }: { chart: AstroChart; names: Record<string, string>; shop?: boolean }) {
  const { planets } = useSiteUi(), orbits = useFeature("orbits3d");
  const t = useTranslations("Dossier");
  const tStyle = useTranslations("Style");
  const tAstro = useTranslations("Astrology");
  const tIn = useTranslations("SignsIn");
  const keys: Key[] = chart.ascendant ? ["venus", "sun", "moon", "ascendant"] : ["venus", "sun", "moon"];
  const [tab, setTab] = useState<Key>("venus");
  const [copied, setCopied] = useState("");
  const notice = useNotice();
  const signOf = (k: Key) => (k === "ascendant" ? chart.ascendant!.sign : chart[k].sign) as Sign;
  const s = signOf(tab);
  const venus = chart.venus.sign as Sign;
  const mix = [
    ...COLOURS[venus].map((c) => ({ c, w: 20 })),
    ...COLOURS[(chart.ascendant?.sign ?? chart.sun.sign) as Sign].map((c) => ({ c, w: 10 })),
    ...PALETTES[chart.moon.sign as Sign].slice(0, 2).map((c) => ({ c, w: 5 })),
  ];
  const copy = async (c: string) => {
    try {
      await navigator.clipboard.writeText(c);
      setCopied(c);
      notice("copied", { value: c });
      setTimeout(() => setCopied(""), 1500);
    } catch {
      /* clipboard refused */
    }
  };
  const bodyNames = Object.fromEntries(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Earth"].map((b) => [b, b === "Earth" ? tAstro("earth") : tAstro(`bodies.${b}`)]));

  return (
    <div className="col-span-12 border-t border-hairline pt-16">
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-4 font-display text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.95]">{t("title")}</h2>
      <p className="mt-4 max-w-xl text-[15px] text-muted">{t("lead")}</p>

      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,420px)_1fr]">
        {/* 3D emblem card */}
        <TiltCard sign={s} label={t("tilt")} title={names[s] ?? s} role={t(`roles.${tab}`)} />

        <div>
          <div className="flex flex-wrap gap-2">
            {keys.map((k) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={cn("flex items-center gap-2 border px-4 py-2.5 text-left transition-all duration-500", tab === k ? "border-gold bg-gold/10 shadow-[0_10px_30px_-15px_rgba(201,164,106,0.7)]" : "border-hairline hover:border-ink")}>
                <SignGlyph sign={signOf(k)} className="h-5 w-5 text-gold" />
                <span>
                  <span className="block text-[9px] tracking-[0.22em] text-muted uppercase">{t(`roles.${k}`)}</span>
                  <span className="block font-display text-lg leading-tight">{names[signOf(k)]}</span>
                </span>
              </button>
            ))}
          </div>
          <div key={tab} className="hov-swap mt-8 grid gap-8 sm:grid-cols-2">
            <div className="sm:col-span-2">
              {planets?.[tab] && (
                <span className="relative float-right ml-4 h-20 w-20 animate-[hov-float_7s_ease-in-out_infinite] drop-shadow-[0_8px_22px_rgba(201,164,106,.35)] md:h-24 md:w-24">
                  <Image src={planets[tab]!} alt="" fill sizes="96px" className="object-contain" />
                </span>
              )}
              <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{t("essence")}</p>
              <p className="mt-3 font-display text-[clamp(1.6rem,3vw,2.4rem)] leading-snug italic">“{tStyle(`${s}.essence`)}”</p>
              <p className="mt-3 text-[11px] tracking-[0.24em] uppercase">{tStyle(`${s}.archetype`)}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{t("fabrics")}</p>
              <p className="mt-3 font-display text-2xl leading-snug">{tStyle(`${s}.fabrics`)}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{t("signature")}</p>
              <p className="mt-3 font-display text-2xl leading-snug italic">{tStyle(`${s}.signature`)}</p>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              {PALETTES[s].map((c, i) => (
                <button key={c} type="button" onClick={() => copy(c)} className="group flex-1 animate-[hov-pop_0.5s_both]" style={{ animationDelay: `${i * 90}ms` }}>
                  <span className="block h-20 ring-1 ring-hairline transition-transform duration-500 group-hover:-translate-y-1" style={{ background: c }} />
                  <span className="mt-1 block font-mono text-[10px] text-muted uppercase">{copied === c ? t("copied") : c}</span>
                </button>
              ))}
            </div>
            <Link href={`/venus/${s}`} className="text-[10px] tracking-[0.28em] uppercase hover:text-gold sm:col-span-2">{names[s]} →</Link>
          </div>
        </div>
      </div>

      {/* Mars and Mercury */}
      {chart.mars && chart.mercury && (
        <div className="mt-20">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("twoKicker")}</p>
          <h3 className="mt-3 font-display text-[clamp(2rem,4vw,3.4rem)] leading-[0.95]">{t("twoTitle")}</h3>
          <p className="mt-3 max-w-xl text-sm text-muted">{t("twoLead")}</p>
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2" data-stagger>
            {(["mars", "mercury"] as const).map((k, i) => {
              const sg = chart[k]!.sign as Sign;
              return (
                <div key={k} style={{ ["--i" as string]: i }} className={cn("group relative overflow-hidden p-7 md:p-9", k === "mars" ? "bg-[radial-gradient(ellipse_at_80%_0%,#5a1f2a,#0C0B0D_65%)] text-[#EDE6DA]" : "border border-hairline bg-surface")}>
                  <SignGlyph sign={sg} className={cn("absolute -right-6 -bottom-6 h-44 w-44 opacity-10 transition-transform duration-[1.4s] ease-[var(--hov-ease)] group-hover:rotate-12 group-hover:scale-110", k === "mars" ? "text-[#C9A46A]" : "text-gold")} />
                  <p className={cn("text-[10px] tracking-[0.28em] uppercase", k === "mars" ? "text-[#C9A46A]" : "text-muted")}>{t(k === "mars" ? "marsRole" : "mercuryRole")}</p>
                  <p className="mt-4 flex items-center gap-3 font-display text-3xl leading-tight">
                    {planets?.[k] ? (
                      <span className="relative h-14 w-14 shrink-0 animate-[hov-float_6s_ease-in-out_infinite] drop-shadow-[0_6px_18px_rgba(201,164,106,.35)]">
                        <Image src={planets[k]!} alt="" fill sizes="56px" className="object-contain" />
                      </span>
                    ) : (
                      <span className={cn("font-sans text-2xl", k === "mars" ? "text-[#C9A46A]" : "text-gold")}>{k === "mars" ? "♂" : "☿"}</span>
                    )}
                    {t(k === "mars" ? "marsIn" : "mercuryIn", { sign: tIn(sg) })}
                    <span className="font-mono text-xs opacity-60">{Math.floor(chart[k]!.degree)}°</span>
                  </p>
                  <p className={cn("relative mt-5 max-w-md font-display text-xl leading-snug italic", k === "mars" ? "text-[#EDE6DA]/90" : "")}>“{t(`${k}.${sg}`)}”</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Palette mix */}
      <div className="mt-20">
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("mix")}</p>
        <p className="mt-2 max-w-xl text-sm text-muted">{t("mixLead")}</p>
        <div className="mt-6 flex h-28 overflow-hidden ring-1 ring-hairline">
          {mix.map(({ c, w }, i) => (
            <button key={`${c}-${i}`} type="button" onClick={() => copy(c)} title={c} className="group relative h-full transition-[flex-grow] duration-700 ease-[var(--hov-ease)] hover:grow-[3]" style={{ background: c, flexGrow: w, flexBasis: 0 }}>
              <span className="absolute inset-x-0 bottom-1 text-center font-mono text-[9px] text-white opacity-0 mix-blend-difference transition-opacity group-hover:opacity-100">{copied === c ? t("copied") : c}</span>
            </button>
          ))}
        </div>
      </div>

      <CapsuleMetals sign={venus} className="mt-20" />

      <FabricAtelier sign={venus} className="mt-20" />

      <SignMore sign={venus} shop={shop} className="mt-20 md:mt-28" />

      {/* The sky in 3D */}
      {orbits && <div className="mt-20 grid grid-cols-1 items-center gap-8 overflow-hidden bg-[#0C0B0D] p-6 text-[#EDE6DA] md:grid-cols-[1fr_1.4fr] md:p-10">
        <div>
          <p className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{t("sky")}</p>
          <p className="mt-4 font-display text-3xl leading-tight">{tAstro("title1")} <em className="text-[#C9A46A]">{tAstro("title2")}</em></p>
          <p className="mt-4 text-sm text-[#EDE6DA]/70">{t("skyLead")}</p>
        </div>
        <Orbits aspect="aspect-[3/2]" label interactive names={bodyNames} labels={{ open: tAstro("sky3d.open"), close: tAstro("sky3d.close"), hint: tAstro("sky3d.hint"), speed: tAstro("sky3d.speed") }} />
      </div>}
    </div>
  );
}

/** A tall card with the sign's emblem that tilts in 3D under the pointer, with a holographic sheen. */
function TiltCard({ sign, label, title, role }: { sign: Sign; label: string; title: string; role: string }) {
  const src = useEmblem(sign);
  return (
    <div
      className="group relative mx-auto aspect-[3/4] w-full max-w-[420px] [perspective:1100px]"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        e.currentTarget.style.setProperty("--rx", `${(-y * 16).toFixed(2)}deg`);
        e.currentTarget.style.setProperty("--ry", `${(x * 20).toFixed(2)}deg`);
        e.currentTarget.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
        e.currentTarget.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.setProperty("--rx", "0deg");
        e.currentTarget.style.setProperty("--ry", "0deg");
      }}
      title={label}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[18px] bg-[radial-gradient(ellipse_at_50%_30%,#3b1d2c,#0C0B0D_70%)] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] ring-1 ring-[#C9A46A]/40 transition-transform duration-300 ease-out [transform-style:preserve-3d] [transform:rotateX(var(--rx,0))_rotateY(var(--ry,0))]">
        <div className="absolute inset-3 rounded-[12px] border border-[#C9A46A]/40" />
        <div key={sign} className="hov-card-in absolute inset-[14%] [transform:translateZ(60px)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="h-full w-full object-contain drop-shadow-[0_20px_40px_rgba(201,164,106,0.45)]" />
        </div>
        <div className="absolute inset-x-0 bottom-8 text-center [transform:translateZ(40px)]">
          <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{role}</p>
          <p className="mt-1 font-display text-3xl text-[#F3E3BC] italic">{title}</p>
        </div>
        <div className="pointer-events-none absolute inset-0 opacity-60 mix-blend-color-dodge [background:radial-gradient(circle_at_var(--gx,50%)_var(--gy,30%),rgba(255,236,190,0.55),transparent_40%),linear-gradient(115deg,transparent_30%,rgba(180,140,255,0.18)_45%,rgba(120,220,255,0.14)_55%,transparent_70%)]" />
      </div>
    </div>
  );
}
