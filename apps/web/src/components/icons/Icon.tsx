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
  social: <><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.6" /><circle cx="16.8" cy="7.2" r=".6" fill="currentColor" /></>,
  heart: <path d="M12 20s-7.5-4.3-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10c0 5.7-7.5 10-7.5 10Z" />,
  filter: <path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" />,
  arrow: <path d="M4 12h16M14 6l6 6-6 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  expand: <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />,
  star: <path d="M12 3.5 14 10l6.5 2-6.5 2-2 6.5-2-6.5L3.5 12 10 10Z" />,
  translate: (
    <path d="M3 5.5h10M8 3.5v2c0 4.8-2.300 7.7-5 9.5M5.200 9c1 2.600 3.400 4.600 6.300 5.600M11.5 20.5 16.200 10l4.8 10.5M13.200 17h6" />
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5Z" />
    </>
  ),
  truck: <path d="M3 6h11v10H3ZM14 9h4l3 3v4h-7M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />,
  shield: <path d="M12 3.5 19 6v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z" />,
  // Matrix: the destiny octagram (square + diamond)
  matrix: (
    <>
      <path d="M5.5 5.5h13v13h-13Z" />
      <path d="M12 2.8 21.2 12 12 21.2 2.8 12Z" />
      <circle cx="12" cy="12" r="1.6" />
    </>
  ),
  tarot: (
    <>
      <path d="M7 3.5h10v17H7Z" />
      <path d="M12 8.5l1.2 2.3 2.3 1.2-2.3 1.2-1.2 2.3-1.2-2.3-2.3-1.2 2.3-1.2Z" />
      <path d="M9 5.8h6M9 18.2h6" />
    </>
  ),
  numerology: <path d="M8 4 6 20M15 4l-2 16M4.5 9h15M3.5 15h15" />,
  reading: <path d="M6 3.5h9l3 3v14H6ZM15 3.5v3h3M9 11h6M9 14h6M9 17h4" />,
  lock: <path d="M6.5 10.5h11v9.5h-11ZM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14v2.5" />,
  logout: <path d="M14 4.5H5.5v15H14M10 12h10M16.5 8.5 20 12l-3.5 3.5" />,
  dashboard: <path d="M4 4h7v9H4ZM13 4h7v5h-7ZM13 11h7v9h-7ZM4 15h7v5H4Z" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19.5c.8-3.4 3.1-5 6-5s5.2 1.6 6 5M15.5 5.6a3 3 0 0 1 0 5.8M17.5 14.7c1.8.6 3 2.2 3.5 4.8" />
    </>
  ),
  orders: <path d="M5 4h14v16H5ZM8.5 8.5h7M8.5 12h7M8.5 15.5h4" />,
  edit: <path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5ZM14 7l3 3" />,
  trash: <path d="M5 7h14M10 7V4.5h4V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" />,
  upload: <path d="M12 16V4M7.5 8.5 12 4l4.5 4.5M4.5 15v5h15v-5" />,
  camera: <><path d="M4 8h3l1.5-2h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  check: <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />,
  bolt: <path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500z" />,
  clock: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7.200V12l3.200 2" /></>,
  phone: <><rect x="7" y="3" width="10" height="18" rx="2.200" /><path d="M10.700 18h2.600" /></>,
  pin: <><path d="M9 3.500h6l-.700 5.300 2.700 3v1.700H7v-1.700l2.700-3z" /><path d="M12 13.500V21" /></>,
  eye: (
    <>
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  chart: <path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3M20 16V6" />,
  mail: <path d="M3.5 6h17v12h-17ZM3.5 6l8.5 7 8.5-7" />,
  external: <path d="M14 4.5h5.5V10M19.5 4.5 11 13M17 13.5v6H4.5V7h6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
} as const;

export type IconName = keyof typeof PATHS;
/** Every icon of the house, for pickers in the dashboard. */
export const ICON_NAMES = Object.keys(PATHS) as IconName[];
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

/** The raw strokes of an icon, to place inside another SVG (24-unit grid). */
export const iconPaths = (name: IconName) => PATHS[name];
