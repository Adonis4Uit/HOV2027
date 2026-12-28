"use client";
import Image from "next/image";
import { useFeature } from "@/components/ui/SiteUi";
import { usePathname } from "@/i18n/navigation";
import { APP_ITEMS } from "@/lib/app-catalog";
import { useAppPic } from "./useAppPic";

/** The rooms that open with a scene of their own (a clock, a globe, a mirror, a suitcase…): no picture behind them. */
const OWN = new Set(["/hovapp/sky", "/hovapp/venus", "/hovapp/scanner", "/hovapp/fitting", "/hovapp/suitcase", "/hovapp/oracle", "/hovapp/me", "/hovapp/starmap", "/hovapp/library", "/hovapp/play", "/hovapp/live", "/hovapp/widget"]);

/**
 * The picture of the tool, soft, behind the title of its page (N98, 28/12/2026): the same one of its tile in «Explore».
 * It goes away by itself where the page already opens with a picture (globals.css, .hov-app-back). Switch: Features › appHeadPics.
 */
export function AppBackdrop() {
  const path = usePathname(), on = useFeature("appHeadPics"), pic = useAppPic();
  const item = on && !OWN.has(path) ? APP_ITEMS.find((x) => x.href === path) : undefined, src = item && pic(item.key);
  if (!src) return null;
  return (
    <div key={src} aria-hidden className="hov-app-back pointer-events-none absolute top-0 right-0 -z-10 h-[27rem] w-full overflow-hidden lg:h-[30rem] lg:w-[46rem]">
      <Image src={src} alt="" fill priority sizes="(min-width: 1024px) 736px, 100vw" className="object-cover" />
    </div>
  );
}
