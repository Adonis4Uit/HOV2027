"use client";
import Image, { type StaticImageData } from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type RailPiece = { slug: string; title: string; price: React.ReactNode; image: string | StaticImageData; state: "held" | "free"; at: string };

/** A brass rail with the pieces hanging from it. The hours are the visitor's own; a hold that ends while she looks turns into «free again». */
export function RailList({ pieces }: { pieces: RailPiece[] }) {
  const t = useTranslations("Rail"), locale = useLocale(), [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = window.setInterval(() => setNow(Date.now()), 30_000); return () => window.clearInterval(id); }, []);
  const say = (p: RailPiece) => {
    if (now === null) return "";
    const at = Date.parse(p.at), h = Math.floor((now - at) / 3_600_000);
    if (p.state === "held" && at > now) { const d = new Date(at), same = d.toDateString() === new Date(now).toDateString(); return t("held", { time: d.toLocaleString(locale, same ? { hour: "2-digit", minute: "2-digit" } : { weekday: "short", hour: "2-digit", minute: "2-digit" }) }); }
    return h < 1 ? t("now") : h < 24 ? t("hours", { n: h }) : t("days", { n: Math.floor(h / 24) });
  };
  return (
    <div className="hov-noscrollbar -mx-5 mt-7 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
      <div className="relative w-max min-w-full pt-9">
        <span aria-hidden className="absolute inset-x-0 top-[7px] h-[5px] rounded-full bg-[linear-gradient(#F3DDA8,#B98A45_55%,#7d5a26)] shadow-[0_6px_12px_-4px_rgba(0,0,0,.45)]" />
        <ul className="flex snap-x gap-4 md:gap-6">{pieces.map((p) => { const held = p.state === "held" && now !== null && Date.parse(p.at) > now; return (
          <li key={p.slug} className="group/rail relative w-[min(58vw,230px)] shrink-0 snap-start md:w-[240px]">
            <svg aria-hidden viewBox="0 0 60 40" className="absolute -top-9 left-1/2 h-10 w-[60px] -translate-x-1/2 text-[#C9A46A]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M25 9a5.5 5.5 0 1 1 7.6 5C30.6 15 30 16.6 30 19.5M30 19.5 6 36.5M30 19.5 54 36.5" /></svg>
            <Link href={`/shop/${p.slug}`} className="block origin-[50%_-28px] transition-transform duration-700 ease-out group-hover/rail:rotate-[1.6deg] motion-reduce:transform-none">
              <span className="relative block aspect-[3/4] overflow-hidden rounded-[18px] bg-[#0C0B0D]"><Image src={p.image} alt={p.title} fill sizes="(min-width:768px) 240px, 58vw" className={cn("object-cover transition duration-700", held && "opacity-75 saturate-[.6]")} /></span>
              <span className="mt-3 flex min-h-[42px] items-center gap-2 text-[14.5px] leading-snug"><span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-full", held ? "bg-[#B98A45]" : "bg-emerald-600")} /><span suppressHydrationWarning>{say(p)}</span></span>
              <span className="mt-1 block font-display text-[21px] leading-tight">{p.title}</span>
              <span className="mt-1 block text-[15px] text-muted">{p.price}</span>
            </Link>
          </li>
        ); })}</ul>
      </div>
    </div>
  );
}
