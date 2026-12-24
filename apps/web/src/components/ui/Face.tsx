"use client";
import Image from "next/image";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { FACE_FILL, parseFace, safeFace, type FaceBg } from "@/lib/face";
import { PALETTES } from "@/lib/style";
import { useEmblem } from "./SignGlyph";
import { useFeature } from "./SiteUi";

export const faceFill = (sign: Sign, bg: FaceBg) => (bg === "own" ? `radial-gradient(circle at 50% 30%, ${PALETTES[sign][0]}, ${PALETTES[sign][1]} 70%, ${PALETTES[sign][2]})` : FACE_FILL[bg]);

/** The golden medallion of a sign on its colour. It fills the round box that holds it. */
export function EmblemFace({ sign, bg, sizes = "160px", className }: { sign: Sign; bg: FaceBg; sizes?: string; className?: string }) {
  const src = useEmblem(sign);
  return (
    <span aria-hidden className={cn("relative block h-full w-full overflow-hidden rounded-full", className)} style={{ background: faceFill(sign, bg) }}>
      <Image src={src} alt="" fill sizes={sizes} className="scale-[0.94] object-contain" />
    </span>
  );
}

/** The picture the member chose for the account, or null (then the place shows the initial). */
export function useMyFace(): string | null {
  const { user } = useAuth();
  const on = useFeature("signFace");
  const v = safeFace((user?.user_metadata as { avatar?: unknown } | undefined)?.avatar);
  return v && (on || !parseFace(v)) ? v : null;
}

/** Fills a round button or a round box: the chosen picture, else `children`. */
export function MyFace({ children, sizes }: { children: React.ReactNode; sizes?: string }) {
  const v = useMyFace();
  const e = parseFace(v);
  if (e) return <EmblemFace {...e} sizes={sizes} />;
  // eslint-disable-next-line @next/next/no-img-element
  if (v) return <img src={v} alt="" className="h-full w-full rounded-full object-cover" />;
  return <>{children}</>;
}
