export const cn = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

/** The word under a tab of the phone bars: a long one (WYROCZNIA) closes its letters up instead of ending in dots. */
export const tabWord = (w: string) => (w.length > 8 && w.length < 12 ? "whitespace-nowrap tracking-[-0.03em] max-[365px]:text-[7.6px]" : w.length > 6 && w.length < 9 ? "whitespace-nowrap tracking-[-0.01em]" : "max-w-full truncate px-0.5");
