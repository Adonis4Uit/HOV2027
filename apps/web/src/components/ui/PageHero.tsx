import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { pageVideoOf, type PageVideoPage } from "@/lib/page-videos";
import { getSettings } from "@/lib/settings";
import { COVER_FOCUS } from "@/lib/site-media";
import { PageVideo } from "./PageVideo";
import { HeroBack } from "./HeroBack";
import { Tilt } from "./Tilt";

/**
 * The cinematic page opening shared by the inner pages: a full-bleed editorial picture (replaceable in
 * Admin › Images › Page covers) that slowly drifts, a dark veil so the title always reads, the title with
 * its mask reveal, a lead, optional actions and an optional aside (cards, stats…).
 */
export async function PageHero({
  image,
  kicker,
  title1,
  title2,
  lead,
  children,
  aside,
  align = "left",
  focus = "center",
  className,
  page,
}: {
  image: string | import("next/image").StaticImageData;
  kicker: ReactNode;
  title1: ReactNode;
  title2?: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
  align?: "left" | "center";
  focus?: string;
  className?: string;
  /** Lets Admin lay a video loop over the photo of this page (default: photo only). */
  page?: PageVideoPage;
}) {
  const center = align === "center";
  const own = typeof image === "string" ? /\/hero\/([a-z]+)\.jpg$/.exec(image)?.[1] : undefined, spot = COVER_FOCUS[own as keyof typeof COVER_FOCUS] as number | undefined;
  const st = await getSettings();
  const video = page ? pageVideoOf(st.pageVideos, page, st.videoSet) : null;
  const back = st.features.heroBack !== false;
  const tilt = st.features.heroTilt !== false;
  return (
    <header className={cn("relative isolate overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]", className)}>
      {tilt && <Tilt />}
      <div aria-hidden className={cn("absolute inset-0 -z-10", tilt && "hov-px")}>
        <Image src={image} alt="" fill preload sizes="100vw" quality={75} className={cn("hov-kenburns object-cover opacity-75", spot !== undefined && "object-[var(--spot)_50%] md:object-center")} style={spot !== undefined ? ({ "--spot": `${spot}%` } as React.CSSProperties) : { objectPosition: focus }} />
        {video && <PageVideo src={video.src} focus={video.focus} opacity={video.opacity} />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/55 to-[#0C0B0D]/25" />
        <div className={cn("absolute inset-0", center ? "bg-[radial-gradient(ellipse_at_center,rgba(12,11,13,.55),transparent_70%)]" : "bg-gradient-to-r from-[#0C0B0D]/85 via-[#0C0B0D]/35 to-transparent")} />
      </div>
      {back && <HeroBack />}
      <div className={cn("mx-auto grid min-h-[min(66svh,720px)] max-w-[1440px] items-end gap-10 hov-x pb-14 md:pb-20", back ? "pt-10 md:pt-16" : "pt-20 md:pt-28", aside ? "lg:grid-cols-[1fr_auto]" : "", center && "justify-items-center text-center")}>
        <div className={cn(center ? "max-w-[1000px]" : "max-w-[880px]", tilt && "hov-px-near")}>
          <p className="hov-rise flex items-center gap-3 text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase" style={center ? { justifyContent: "center" } : undefined}>
            <span aria-hidden className="h-px w-8 bg-[#C9A46A]/70" />
            {kicker}
          </p>
          <h1 className="mt-6 font-display hov-h1-cover [text-shadow:0_2px_30px_rgba(0,0,0,.35)]">
            <span className="hov-mask"><span>{title1}</span></span>{" "}
            {title2 && <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{title2}</em></span>}
          </h1>
          {lead && <p className={cn("hov-rise mt-7 max-w-2xl text-[16px] leading-relaxed text-[#EDE6DA]/80 [animation-delay:300ms]", center && "mx-auto")}>{lead}</p>}
          {children && <div className={cn("hov-rise mt-9 flex flex-wrap gap-3 [animation-delay:420ms]", center && "justify-center")}>{children}</div>}
        </div>
        {aside && <div className="hov-rise hidden [animation-delay:500ms] lg:block">{aside}</div>}
      </div>
      <div aria-hidden className="pointer-events-none absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] tracking-[0.17em] text-[#EDE6DA]/45 uppercase md:flex">
        <span className="h-10 w-px animate-[hov-scrollcue_2.4s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-[#C9A46A] to-transparent" />
      </div>
    </header>
  );
}

/** Buttons used inside PageHero. */
export const heroBtn = "inline-flex h-12 items-center gap-3 bg-[#EDE6DA] px-7 text-[11px] tracking-[0.24em] text-[#0C0B0D] uppercase transition-colors hover:bg-[#C9A46A]";
export const heroBtnGhost = "inline-flex h-12 items-center gap-3 border border-[#EDE6DA]/35 px-7 text-[11px] tracking-[0.24em] text-[#EDE6DA] uppercase backdrop-blur-sm transition-colors hover:border-[#C9A46A] hover:text-[#C9A46A]";

/** The video layer alone, for pages that draw their own header (Venus, Astrology…). Renders nothing by default. */
export async function PageVideoLayer({ page }: { page: PageVideoPage }) {
  const st2 = await getSettings();
  const video = pageVideoOf(st2.pageVideos, page, st2.videoSet);
  return video ? <PageVideo src={video.src} focus={video.focus} opacity={video.opacity} /> : null;
}

/** «Back» for pages that draw their own header (Venus, Astrology…), with the same switch (Admin › Features). */
export async function HeroBackSlot() {
  return (await getSettings()).features.heroBack !== false ? <HeroBack /> : null;
}
