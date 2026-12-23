import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { Badge3D } from "@/components/ui/Badge3D";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Pic = string | StaticImageData | null | undefined;
type Base = { href: string; kicker?: string; title: string; text: string; cta: string; className?: string };

/**
 * The small bridges in the middle of the Venus page: each leads to another part of the house.
 * «big» stands out (dark, with something that moves), «line» is a quiet strip with a picture, «tile» goes two by two.
 */
export function VenusBannerBig({ href, kicker, title, text, cta, art, className }: Base & { art: ReactNode }) {
  return (
    <Link href={href} className={cn("group relative isolate grid overflow-hidden rounded-[28px] bg-[#170d1c] text-[#F5EBDC] sm:grid-cols-[minmax(0,1fr)_minmax(0,.8fr)]", className)}>
      <span aria-hidden className="absolute inset-0 -z-10 bg-[image:radial-gradient(60%_90%_at_82%_40%,#7a2f55,transparent_70%),radial-gradient(60%_80%_at_0%_100%,#2a1c4a,transparent_70%)]" />
      <span className="order-2 flex flex-col justify-center px-6 pt-2 pb-8 sm:order-1 sm:px-10 sm:py-12">
        {kicker && <span className="text-[14px] text-[#E9CF96]">{kicker}</span>}
        <span className="mt-2 block font-display text-[clamp(2rem,4.6vw,3.4rem)] leading-[0.98]">{title}</span>
        <span className="mt-3 block max-w-md text-[16px] leading-relaxed text-white/80">{text}</span>
        <span className="mt-6 inline-flex min-h-12 items-center gap-2 self-start rounded-full bg-[#E3C27E] px-6 text-[15px] font-medium text-[#1d110c] transition-transform group-hover:translate-x-1">{cta}<span aria-hidden>→</span></span>
      </span>
      <span className="relative order-1 grid min-h-[210px] place-items-center sm:order-2 sm:min-h-[320px]">{art}</span>
    </Link>
  );
}

export function VenusBannerLine({ href, title, text, cta, image, tall, className }: Base & { image: Pic; /** A card, shown whole. */ tall?: boolean }) {
  return (
    <Link href={href} className={cn("group flex items-center gap-4 overflow-hidden rounded-[22px] border border-gold/50 bg-surface p-3 pr-5 transition-colors hover:border-gold sm:gap-6 sm:p-4 sm:pr-8", className)}>
      {image && <span className={cn("relative shrink-0 overflow-hidden rounded-[14px]", tall ? "aspect-[2/3] w-[4.6rem] -rotate-3 shadow-[0_12px_24px_-10px_rgba(0,0,0,.6)] transition-transform duration-500 group-hover:rotate-0 sm:w-24" : "aspect-square w-24 sm:w-32")}><Image src={image} alt="" fill sizes="140px" className="object-cover transition-transform duration-700 group-hover:scale-105" /></span>}
      <span className="min-w-0 flex-1"><span className="block font-display text-[1.45rem] leading-tight sm:text-[1.9rem]">{title}</span><span className="mt-1.5 block text-[15px] leading-relaxed text-muted">{text}</span><span className="mt-2 inline-block border-b border-gold text-[15px]">{cta} →</span></span>
    </Link>
  );
}

export function VenusBannerTile({ href, title, text, cta, image, badge, className }: Base & { image: Pic; badge?: boolean }) {
  return (
    <Link href={href} className={cn("group relative isolate flex min-h-[270px] flex-col justify-end overflow-hidden rounded-[22px] bg-[#120b14] p-4 text-white sm:min-h-[340px] sm:p-6", className)}>
      {image && <Image src={image} alt="" fill sizes="(min-width: 768px) 50vw, 50vw" className="-z-10 object-cover transition-transform duration-[1400ms] group-hover:scale-105" />}
      <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(transparent_20%,rgba(12,6,14,.9)_78%)]" />
      {badge && <Badge3D className="absolute top-3.5 left-3.5" />}
      <span className="block font-display text-[1.5rem] leading-[1.05] sm:text-[2.1rem]">{title}</span><span className="mt-1.5 block text-[14px] leading-snug text-white/85 sm:text-[16px]">{text}</span><span className="mt-2.5 text-[14px] text-[#F0D79B] sm:text-[15px]">{cta} →</span>
    </Link>
  );
}
