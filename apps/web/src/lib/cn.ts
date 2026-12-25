export const cn = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

/** The word under a tab of the phone bars: a long one (WYROCZNIA) closes its letters up instead of ending in dots. */
export const tabWord = (w: string) => (w.length > 8 && w.length < 12 ? "normal-case whitespace-nowrap text-[11px] tracking-[-0.03em] max-[365px]:text-[9.5px]" : w.length > 6 && w.length < 9 ? "normal-case whitespace-nowrap text-[11.5px] tracking-[-0.01em] max-[365px]:text-[10.5px]" : "normal-case max-w-full truncate px-0.5 text-[11.5px] tracking-normal");
