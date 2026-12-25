"use client";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { useFeature } from "@/components/ui/SiteUi";
import { PALETTES } from "@/lib/style";

/** The four fabrics of the element of a Venus sign, in the colours of the sign: tap to turn them. Under the passport and on the page of the sign. */
export function FabricAtelier({ sign, className }: { sign: Sign; className?: string }) {
  const t = useTranslations("Dossier"), on = useFeature("fabricAtelier");
  if (!on) return null;
  return (
    <div className={className}>
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("fabricsKicker")}</p>
      <h3 className="mt-3 font-display text-[clamp(2rem,4vw,3.4rem)] leading-[0.95]">{t("fabricsTitle")}</h3>
      <p className="mt-3 max-w-xl text-sm text-muted">{t("fabricsLead")}</p>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {(t.raw(`fab.${ELEMENT_OF[sign]}`) as { n: string; t: string; f: string; s: string; k: string }[]).map((f, i) => (
          <Swatch key={f.n} f={f} color={PALETTES[sign][i % 3] ?? PALETTES[sign][0]} labels={{ feel: t("feel"), season: t("season"), keep: t("keep") }} />
        ))}
      </div>
    </div>
  );
}

/** A fabric swatch that flips in 3D: the texture on the front, feel / season / care on the back. */
function Swatch({ f, color, labels }: { f: { n: string; t: string; f: string; s: string; k: string }; color: string; labels: { feel: string; season: string; keep: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" onClick={() => setOpen((o) => !o)} aria-pressed={open} className="group aspect-[3/4] w-full text-left [perspective:900px]">
      <span className={cn("relative block h-full w-full transition-transform duration-700 ease-[var(--hov-ease)] [transform-style:preserve-3d]", open && "[transform:rotateY(180deg)]")}>
        <span className={`hov-fab hov-fab-${f.t} absolute inset-0 flex items-end p-4 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] [backface-visibility:hidden] group-hover:[filter:brightness(1.08)]`} style={{ ["--c" as string]: color }}>
          <span className="bg-[#0C0B0D]/70 px-3 py-1.5 font-display text-lg text-[#F3E3BC] backdrop-blur-sm">{f.n}</span>
        </span>
        <span className="absolute inset-0 flex flex-col justify-center gap-3 border border-hairline bg-surface p-4 [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="font-display text-xl">{f.n}</span>
          {[[labels.feel, f.f], [labels.season, f.s], [labels.keep, f.k]].map(([l, v]) => (
            <span key={l} className="block">
              <span className="block text-[11px] tracking-[0.12em] text-muted uppercase">{l}</span>
              <span className="block text-[13px] leading-snug">{v}</span>
            </span>
          ))}
        </span>
      </span>
    </button>
  );
}
