import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/cn";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { Trail, type Crumb } from "./Trail";
import { headPic } from "@/lib/tile-pics";

/** Pages above, by name: address and label (Nav.*) in one word. */
const UP = { home: "/", shop: "/shop", venus: "/venus", astrology: "/astrology", planets: "/astrology/planets", houses: "/astrology/houses", horoscope: "/horoscope", tarot: "/tarot", journal: "/journal", zine: "/zine", salon: "/salon", help: "/help", readings: "/readings", extra: "/extra", atelier: "/atelier" } as const;
export type Up = keyof typeof UP | Crumb;

/** The one title of the inner pages: where you are, a small line, the title, two lines of text, the buttons. */
export async function PageTitle({ up, kicker, title, lead, tone = "light", center, className, children }: { up: Up[]; kicker?: React.ReactNode; title: React.ReactNode; lead?: React.ReactNode; tone?: "light" | "dark"; center?: boolean; className?: string; children?: React.ReactNode }) {
  const t = await getTranslations("Nav");
  const D = tone === "dark";
  return (
    <div className={cn("min-w-0", center && "text-center", className)}>
      <Trail to={up.map((x) => (typeof x === "string" ? { href: UP[x], label: t(x) } : x))} tone={tone} label={t("back")} className={center ? "justify-center" : undefined} />
      {kicker && <p className={cn("hov-rise mt-6 flex flex-wrap items-center gap-2 text-[11px] tracking-[0.3em] uppercase", D ? "text-[#C9A46A]" : "text-gold", center && "justify-center")}>{kicker}</p>}
      <h1 className={cn("hov-h1 font-display", kicker ? "mt-3" : "mt-6", center ? "mx-auto max-w-4xl" : "max-w-4xl")}><span className="hov-mask"><span>{title}</span></span></h1>
      {lead && <p className={cn("hov-rise mt-4 max-w-2xl text-[15px] leading-relaxed [animation-delay:140ms]", D ? "text-[#EDE6DA]/75" : "text-muted", center && "mx-auto")}>{lead}</p>}
      {children && <div className="hov-rise mt-7 [animation-delay:220ms]">{children}</div>}
    </div>
  );
}

const WIDTH = { full: "max-w-[1440px]", mid: "max-w-[1200px]", read: "max-w-[820px]" } as const;
type Glow = { bg?: string; /** One or more CSS gradients behind the text. */ light: string; opacity?: number };

/**
 * The opening of an inner page without a cover picture. Light: on the page's own colour. Dark (`glow`): the night band
 * of the sky and tarot pages, with its own light. `aside` sits on the right on computers and below on phones.
 `pic`: a picture of
 * Admin › Images › Openings on the right of a dark band (phone: above the title). Switch: Features › headPics.
 */
export async function InnerHead({ width = "full", glow: own, aside, asideWidth = "auto", className, extra, pic, ...head }: { pic?: string; width?: keyof typeof WIDTH; glow?: Glow; aside?: React.ReactNode; asideWidth?: string; className?: string; /** Decoration of the dark band. */ extra?: React.ReactNode } & Omit<Parameters<typeof PageTitle>[0], "tone" | "className">) {
  const src = pic && !aside && (await getSettings()).features.headPics !== false ? headPic(await getUiMedia(), pic) : undefined;
  const glow = own ?? (src ? { bg: "#0F0A10", light: "radial-gradient(60% 90% at 70% 0%, rgba(122,30,78,.35), transparent 70%)" } : undefined);
  const box = (
    <div className={cn("hov-x mx-auto", WIDTH[width], src ? "relative pb-12 max-md:-mt-8 md:flex md:min-h-[clamp(340px,34vw,470px)] md:flex-col md:justify-center md:pt-8 md:pb-14 [&>div]:md:max-w-[56%]" : glow ? "relative pt-6 pb-12 md:pt-8 md:pb-16" : "pt-6 pb-10 md:pt-8", !!aside && "grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_var(--hov-aside)]", className)} style={aside ? ({ "--hov-aside": asideWidth } as React.CSSProperties) : undefined}>
      <PageTitle {...head} tone={glow ? "dark" : "light"} />
      {aside}
    </div>
  );
  if (!glow) return <header>{box}</header>;
  return (
    <header data-theme={src ? "dark" : undefined} className={cn("relative overflow-hidden text-[#F3ECE0]", src && !own && "mb-8 md:mb-10")} style={{ background: glow.bg ?? "#07060A" }}>
      <div aria-hidden className="absolute inset-0" style={{ background: glow.light, opacity: glow.opacity ?? 0.6 }} />
      {src ? <div aria-hidden className="hov-head-pic relative aspect-[8/5] w-full overflow-hidden md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-[58%]"><Image src={src} alt="" fill priority sizes="(min-width: 768px) 58vw, 100vw" className="hov-desk-zoom object-cover" /></div> : extra}
      {box}
    </header>
  );
}
