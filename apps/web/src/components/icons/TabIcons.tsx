/**
 * Icon sets for the phone tab bar, chosen by the owner in Admin › Sections (settings key "bottom_icon_set").
 * Each set draws every tab; "classic" keeps the house's line icons except for Extra, which has its own mark.
 */
import type { ReactNode } from "react";

export const TAB_SETS = ["classic", "celeste", "deco", "solid", "orbit", "duo", "gold", "enamel", "onyx", "pearl", "thread", "cameo", "gem", "powder"] as const;
/** Picture sets (made with Higgsfield): full-colour icons in /public/media/tabs/<set>/<tab>.webp. */
export const RASTER_SETS: readonly string[] = ["gold", "enamel", "onyx", "pearl", "thread", "cameo", "gem", "powder"];
/** Sets that also have the two tabs only the app has: the fitting room (mannequin) and the scanner (eye). */
export const FULL_SETS: readonly string[] = ["onyx", "pearl", "thread", "cameo", "gem", "powder"];
export type TabSet = (typeof TAB_SETS)[number];
export const TAB_KEYS = ["today", "venus", "oracle", "extra", "readings", "shop", "profile"] as const;

// Shared outlines (24 × 24).
const P = {
  star: "M12 2.8l1.9 6.3 6.3 1.9-6.3 1.9L12 19.2l-1.9-6.3L3.8 11l6.3-1.9L12 2.8Z",
  venusRing: "M12 3.5a5.2 5.2 0 1 1 0 10.4 5.2 5.2 0 0 1 0-10.4Z",
  venusCross: "M12 13.9v7M8.8 17.8h6.4",
  card: "M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z",
  eye: "M8 12s1.6-2.6 4-2.6 4 2.6 4 2.6-1.6 2.6-4 2.6S8 12 8 12Z",
  constellation: "M5 17.5l5-4.5 4 2.5 5-9",
  page: "M7 3.5h7l4.5 4.5v11A1.5 1.5 0 0 1 17 20.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z",
  lines: "M8.5 11.5h7M8.5 14.5h7M8.5 17.5h4.5",
  hanger: "M12 7.2a1.9 1.9 0 1 1 1.9-1.9M12 7.2v1.6L3.5 15a1.2 1.2 0 0 0 .7 2.1h15.6a1.2 1.2 0 0 0 .7-2.1L12 8.8",
  head: "M12 3.8a3.9 3.9 0 1 1 0 7.8 3.9 3.9 0 0 1 0-7.8Z",
  shoulders: "M4.5 20.2c.9-3.8 3.9-6 7.5-6s6.6 2.2 7.5 6",
};
const dots = (r = 1.25) => (
  <>
    <circle cx="5" cy="17.5" r={r} fill="currentColor" stroke="none" />
    <circle cx="10" cy="13" r={r} fill="currentColor" stroke="none" />
    <circle cx="14" cy="15.5" r={r} fill="currentColor" stroke="none" />
    <circle cx="19" cy="6.5" r={r * 1.5} fill="currentColor" stroke="none" />
  </>
);

type Draw = (k: (typeof TAB_KEYS)[number]) => ReactNode;

const line: Draw = (k) => ({
  today: <path d={P.star} />,
  venus: <><path d={P.venusRing} /><path d={P.venusCross} /></>,
  oracle: <><path d={P.card} /><path d={P.eye} /><circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" /></>,
  extra: <><path d={P.constellation} strokeDasharray="0.1 0" />{dots()}</>,
  readings: <><path d={P.page} /><path d="M14 3.5V8h4.5" /><path d={P.lines} /></>,
  shop: <path d={P.hanger} />,
  profile: <><path d={P.head} /><path d={P.shoulders} /></>,
})[k];

const SETS: Record<Exclude<TabSet, "gold" | "enamel" | "onyx" | "pearl" | "thread" | "cameo" | "gem" | "powder">, { draw: Draw; stroke?: number; fill?: boolean; duo?: boolean; ring?: boolean }> = {
  classic: { draw: line },
  celeste: {
    stroke: 1,
    draw: (k) => (
      <>
        {line(k)}
        <path d="M19.5 2.5v2M18.5 3.5h2" strokeWidth="0.8" />
      </>
    ),
  },
  deco: {
    stroke: 1.2,
    draw: (k) => ({
      today: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.6 2.6M16.1 16.1l2.6 2.6M18.7 5.3l-2.6 2.6M7.9 16.1l-2.6 2.6" /></>,
      venus: <><path d="M12 3.5a5.2 5.2 0 1 1 0 10.4 5.2 5.2 0 0 1 0-10.4Z" /><path d="M12 6.2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z" /><path d={P.venusCross} /></>,
      oracle: <><path d="M6 21V9a6 6 0 0 1 12 0v12Z" /><path d="M9 21v-9a3 3 0 0 1 6 0v9" /></>,
      extra: <><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z" /><path d="M12 8.5v7M8.5 12h7" /></>,
      readings: <><path d="M5.5 4.5h13v15h-13Z" /><path d="M8 7.5h8M8 16.5h8" /><path d="M12 9.8l1.2 2.2-1.2 2.2-1.2-2.2Z" /></>,
      shop: <><path d={P.hanger} /><path d="M8 17.1v3.4h8v-3.4" /></>,
      profile: <><path d="M12 3.5l4 4-4 4-4-4Z" /><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6Z" /></>,
    })[k],
  },
  solid: { fill: true, draw: line },
  orbit: {
    stroke: 1.1,
    ring: true,
    draw: (k) => <g transform="translate(4.2 4.2) scale(0.65)" strokeWidth="1.7">{line(k)}</g>,
  },
  duo: { duo: true, draw: line },
};

export function TabIcon({ set, name, className }: { set: TabSet; name: string; className?: string }) {
  if (FULL_SETS.includes(set) && (name === "fitting" || name === "scanner")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/media/tabs/${set}/${name}.webp`} alt="" aria-hidden draggable={false} className={`${className ?? ""} object-contain`} />;
  }
  const k = (TAB_KEYS as readonly string[]).includes(name) ? (name as (typeof TAB_KEYS)[number]) : name === "fitting" ? "shop" : "extra";
  if (RASTER_SETS.includes(set)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/media/tabs/${set}/${k}.webp`} alt="" aria-hidden draggable={false} className={`${className ?? ""} object-contain`} />;
  }
  const s = SETS[set as keyof typeof SETS] ?? SETS.classic;
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={s.stroke ?? 1.3} strokeLinecap="round" strokeLinejoin="round">
      {s.ring && <><circle cx="12" cy="12" r="10.2" strokeWidth="0.8" opacity="0.55" /><circle cx="20.6" cy="7.5" r="1.1" fill="currentColor" stroke="none" /></>}
      {s.duo && <g fill="var(--color-gold)" fillOpacity="0.28" stroke="none">{s.draw(k)}</g>}
      {s.fill ? <g fill="currentColor" fillOpacity="0.9">{s.draw(k)}</g> : s.draw(k)}
    </svg>
  );
}
