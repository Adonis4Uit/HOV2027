import type { Element, Sign } from "@hov/astro/zodiac";
import { cn } from "@/lib/cn";

/**
 * House of Venus hairline icon set: 24px grid, 1.2px stroke, round caps, drawn to sit
 * beside Bodoni and Inter Tight. Zodiac glyphs, planets, elements and the interface.
 */
const PATHS = {
  // Zodiac
  aries: <path d="M4 9c0-3 2-5 4.5-5S12 6 12 9v11M20 9c0-3-2-5-4.5-5S12 6 12 9" />,
  taurus: (
    <>
      <circle cx="12" cy="15" r="5" />
      <path d="M4.5 4c1 4 4 6 7.5 6s6.5-2 7.5-6" />
    </>
  ),
  gemini: <path d="M5 4c4 1.5 10 1.5 14 0M5 20c4-1.5 10-1.5 14 0M9 5v14M15 5v14" />,
  cancer: (
    <>
      <circle cx="7" cy="9.5" r="2.5" />
      <circle cx="17" cy="14.5" r="2.5" />
      <path d="M7 7c3.5-2.5 10.5-2.5 13 2M17 17C13.5 19.5 6.5 19.5 4 15" />
    </>
  ),
  leo: (
    <>
      <circle cx="7" cy="14.5" r="3" />
      <path d="M9.6 13C9 8.5 10.5 4 14 4c3.5 0 4.5 3.5 3 7s-3 6-1.5 8.5c1 1.5 3 1.5 4.5.5" />
    </>
  ),
  virgo: <path d="M4 6c1.5 0 2 1 2 2v11M6 8c0-1.4 1-2 2-2s2 .6 2 2v11M10 8c0-1.4 1-2 2-2s2 .6 2 2v8.5c0 2 1.5 3.5 3.5 3.5M14 13c1.6-2 4.6-2.2 5.6-.2S19 18 15.5 20" />,
  libra: <path d="M4 20h16M4 16h5.3a4.5 4.5 0 1 1 5.4 0H20" />,
  scorpio: <path d="M4 6c1.5 0 2 1 2 2v11M6 8c0-1.4 1-2 2-2s2 .6 2 2v11M10 8c0-1.4 1-2 2-2s2 .6 2 2v9c0 2 1 3 3 3h4M17.5 17.5 20 20l-2.5 2.5" />,
  sagittarius: <path d="M5 19 19 5M12.5 5H19v6.5M8 12l4 4" />,
  capricorn: <path d="M4 6c1.6 0 2.6 1 2.6 2.6V17M6.6 9c1-2.6 4.3-3.2 5.6-.8v9.2c0 2 1.5 3.3 3.2 3.3a3 3 0 1 0-3.2-3" />,
  aquarius: <path d="m3 10 3-2 3 2 3-2 3 2 3-2 3 2M3 16l3-2 3 2 3-2 3 2 3-2 3 2" />,
  pisces: <path d="M6 4c3 4 3 12 0 16M18 4c-3 4-3 12 0 16M5 12h14" />,
  // Planets and points
  sun: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </>
  ),
  moon: <path d="M15 3.5a8.5 8.5 0 1 0 5.5 13.5A7.2 7.2 0 0 1 15 3.5Z" />,
  venus: (
    <>
      <circle cx="12" cy="9" r="5" />
      <path d="M12 14v7M8.5 17.5h7" />
    </>
  ),
  ascendant: <path d="M3 17h18M6 17a6 6 0 0 1 12 0M12 4v5M9.5 6.5 12 4l2.5 2.5" />,
  // Elements (alchemical)
  fire: <path d="M12 4 20 19H4Z" />,
  earth: <path d="M4 5h16L12 20ZM6.7 10h10.6" />,
  air: <path d="M12 4 20 19H4ZM6.7 14h10.6" />,
  water: <path d="M4 5h16L12 20Z" />,
  // Interface
  shop: <path d="M12 6.5a2 2 0 1 1 2 2c-1.1 0-2 .7-2 1.8v.9M12 11.2 3.4 17.6c-.7.5-.3 1.4.5 1.4h16.2c.8 0 1.2-.9.5-1.4Z" />,
  drops: (
    <>
      <path d="M14.5 3.5a8 8 0 1 0 6 11 6.5 6.5 0 0 1-6-11Z" />
      <path d="M18 3v3M16.5 4.5h3" />
    </>
  ),
  atelier: <path d="M5 19 17.5 6.5M15.5 4.5l4 4M17 6l1 1M5 19c-2.5-3 .5-6.5 4-5.5s5.5-1 4.5-4" />,
  journal: <path d="M3 5.5c3-1 6-1 9 1 3-2 6-2 9-1V19c-3-1-6-1-9 1-3-2-6-2-9-1ZM12 6.5V20" />,
  calculator: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3.5v17M3.5 12h17M6 6l12 12" />
    </>
  ),
  account: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20c1-4 3.8-6 7.2-6s6.2 2 7.2 6" />
    </>
  ),
  bag: <path d="M5 8.5h14L18 20H6ZM9 8.5V7a3 3 0 0 1 6 0v1.5" />,
  sold: <path d="M4 7h16v13H4ZM4 7l2-3h12l2 3M9.5 11.5h5" />,
  gift: <path d="M4 10h16v10H4ZM3 7h18v3H3ZM12 7v13M12 7c-1-3-5-4-5-1.5S10 7 12 7c2 0 5 1 5-1.5S13 4 12 7" />,
  search: <path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20" />,
  heart: <path d="M12 20s-7.5-4.3-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10c0 5.7-7.5 10-7.5 10Z" />,
  filter: <path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" />,
  arrow: <path d="M4 12h16M14 6l6 6-6 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  star: <path d="M12 3.5 14 10l6.5 2-6.5 2-2 6.5-2-6.5L3.5 12 10 10Z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5Z" />
    </>
  ),
  truck: <path d="M3 6h11v10H3ZM14 9h4l3 3v4h-7M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />,
  shield: <path d="M12 3.5 19 6v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z" />,
} as const;

export type IconName = keyof typeof PATHS;
export const ZODIAC_ICONS: Record<Sign, IconName> = {
  aries: "aries", taurus: "taurus", gemini: "gemini", cancer: "cancer", leo: "leo", virgo: "virgo",
  libra: "libra", scorpio: "scorpio", sagittarius: "sagittarius", capricorn: "capricorn", aquarius: "aquarius", pisces: "pisces",
};
export const ELEMENT_ICONS: Record<Element, IconName> = { fire: "fire", earth: "earth", air: "air", water: "water" };

export function Icon({ name, className, title }: { name: IconName; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("h-5 w-5 shrink-0", className)}
    >
      {PATHS[name]}
    </svg>
  );
}
