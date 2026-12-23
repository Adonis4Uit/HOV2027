import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { Badge3D } from "@/components/ui/Badge3D";
import { lightUrl } from "@/lib/light-img";
import { PLANET_MAPS } from "@/lib/stage3d";
import { cn } from "@/lib/cn";
import { SkyDomeButton } from "./SkyDome";
import { SkyStageButton } from "./SkyStage";

/** A planet that turns, made only of a picture that slides behind a round window: light enough for a button. */
export function TurningBall({ map, className, ring, seconds = 16 }: { map: string; className?: string; ring?: boolean; seconds?: number }) {
  return (
    <span aria-hidden className={cn("relative block aspect-square", className)}>
      {ring && <span className="absolute top-1/2 left-1/2 h-[58%] w-[215%] -translate-x-1/2 -translate-y-1/2 -rotate-[14deg] rounded-[50%] border-[7px] border-[#e9d3a0]/75 shadow-[0_0_0_2px_rgba(120,90,50,.55),inset_0_0_0_2px_rgba(120,90,50,.5)] [clip-path:polygon(0_0,100%_0,100%_50%,0_50%)]" />}
      <span className="hov-ball absolute inset-0"><i style={{ backgroundImage: `url("${lightUrl(PLANET_MAPS + map, 640)}")`, animationDuration: `${seconds}s` } as CSSProperties} /></span>
      {ring && <span className="absolute top-1/2 left-1/2 h-[58%] w-[215%] -translate-x-1/2 -translate-y-1/2 -rotate-[14deg] rounded-[50%] border-[7px] border-[#f3e0b4] shadow-[0_0_0_2px_rgba(120,90,50,.55),inset_0_0_0_2px_rgba(120,90,50,.5)] [clip-path:polygon(0_50%,100%_50%,100%_100%,0_100%)]" />}
    </span>
  );
}

const ORBITS = [[34, 5, "#E8B7A0", 9], [58, 7, "#F3E3BE", 14], [84, 7, "#8FB6E8", 21], [112, 6, "#E08A5B", 30]] as const;
/** The solar system in small: flat rings seen from the side, a planet running on each. */
function SmallSystem() {
  return (
    <span aria-hidden className="absolute inset-0 grid place-items-center [perspective:520px]">
      <span className="relative block h-0 w-0 [transform:rotateX(66deg)_rotateZ(-12deg)] [transform-style:preserve-3d]">
        {ORBITS.map(([r, s, c, t]) => (
          <span key={r} className="absolute rounded-full border border-[#E3C27E]/40 motion-safe:animate-[hov-spin_linear_infinite]" style={{ width: r * 2, height: r * 2, left: -r, top: -r, animationDuration: `${t}s` }}>
            <i className="absolute left-1/2 rounded-full" style={{ width: s * 2, height: s * 2, marginLeft: -s, top: -s, background: `radial-gradient(circle at 35% 30%, #fff, ${c} 45%, #2a1a20)`, boxShadow: `0 0 10px ${c}` }} />
          </span>
        ))}
      </span>
      <span className="absolute h-11 w-11 rounded-full bg-[radial-gradient(circle_at_40%_35%,#fffbe6,#ffd36b_45%,#e07a1f)] shadow-[0_0_44px_14px_rgba(255,180,70,.55)]" />
    </span>
  );
}

/** «The sky today»: the live block at the top of Astrology, with the two 3D rooms side by side. */
export async function SkyToday({ signs, stage, dome }: { signs: Record<string, string>; stage: boolean; dome: boolean }) {
  const t = await getTranslations("Astrology"), s = await getTranslations("SkyToday");
  const tile = "group relative isolate flex min-h-[250px] w-full flex-col justify-between overflow-hidden rounded-[22px] border border-[#E3C27E]/45 p-3.5 text-left transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-[#E3C27E] active:scale-[.98] sm:min-h-[300px] sm:p-5";
  const words = (a: string, b: string) => <span className="relative"><span className="block font-display text-[1.42rem] leading-[1.05] sm:text-[1.9rem]">{a}</span><span className="mt-1.5 block text-[13px] leading-snug text-white/75 sm:text-[15px]">{b}</span></span>;
  return (
    <div className="relative isolate overflow-hidden rounded-[28px] bg-[#0d0914] bg-[image:radial-gradient(70%_90%_at_85%_0%,#4a2350,transparent_70%),radial-gradient(60%_80%_at_0%_100%,#1c2a55,transparent_70%)] px-4 py-8 text-[#F3EADB] sm:px-9 md:py-12">
      <span aria-hidden className="absolute inset-0 -z-10 opacity-80 [background:radial-gradient(1.4px_1.4px_at_12%_18%,#fff,transparent),radial-gradient(1.2px_1.2px_at_32%_9%,#f3e2b8,transparent),radial-gradient(1.6px_1.6px_at_61%_14%,#fff,transparent),radial-gradient(1.2px_1.2px_at_88%_26%,#fff,transparent),radial-gradient(1.4px_1.4px_at_74%_44%,#f3e2b8,transparent),radial-gradient(1.2px_1.2px_at_6%_52%,#fff,transparent),radial-gradient(1.6px_1.6px_at_46%_36%,#fff,transparent),radial-gradient(1.2px_1.2px_at_94%_72%,#fff,transparent)]" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-12">
        <div className="px-2 sm:px-0">
          <p className="inline-flex items-center gap-2.5 rounded-full bg-[#B3263A] py-1.5 pr-4 pl-3 text-[14px] leading-none font-medium text-white shadow-[0_0_26px_rgba(210,50,75,.5)]"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70 motion-reduce:animate-none" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" /></span>{s("live")}</p>
          <p className="mt-2.5 text-[14px] text-white/70">{s("every")}</p>
          <h2 className="mt-4 font-display text-[clamp(2.9rem,7vw,5.2rem)] leading-[0.92]">{t("skyTitle")}</h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-white/80">{t("skyLead")}</p>
        </div>
        {(stage || dome) && (
          <div className={cn("grid gap-3 sm:gap-5", stage && dome ? "grid-cols-2" : "grid-cols-1")}>
            {stage && (
              <SkyStageButton label={s("stage")} signs={signs} className={cn(tile, "bg-[radial-gradient(80%_60%_at_50%_42%,#2d1f45,#0a0711)]")}>
                <Badge3D className="relative self-start" />
                <span className="absolute inset-x-0 top-6 bottom-20 -z-10 overflow-hidden"><SmallSystem /></span>
                {words(s("stage"), s("stageText"))}
              </SkyStageButton>
            )}
            {dome && (
              <SkyDomeButton signs={signs} className={cn(tile, "bg-[radial-gradient(90%_60%_at_50%_40%,#17304f,#070912)]")}>
                <Badge3D className="relative self-start" />
                <span className="absolute inset-x-0 top-8 bottom-20 -z-10 grid place-items-center"><TurningBall map="saturn.jpg" ring className="w-[5.6rem] sm:w-28" /></span>
                {words(s("dome"), s("domeText"))}
              </SkyDomeButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
