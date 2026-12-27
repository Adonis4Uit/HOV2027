/** G44 (switch «drawnSpreads»): the drawing a spread lies on. Lines in the units of the spread (1 = the step from a card to the next); no imports: also the studio of the readings can use it. */
export type Figure = "bridge" | "door" | "path" | "tree";
export const FIGURES: Record<Figure, { /** What stands out. */ main: string[]; /** Fainter lines behind. */ soft: string[]; /** Small lights. */ dots: [number, number][] }> = {
  bridge: {
    main: ["M-.75 1.72C.1 1.62.9.5 2 .5S3.9 1.62 4.75 1.72", "M-.75 1.94C.3 1.84 1 .86 2 .86S3.7 1.84 4.75 1.94"],
    soft: ["M.55 1.52v.42M1.25.86v.36M2 .5v.36M2.75.86v.36M3.45 1.52v.42", "M-.1 2.02q.18-.09.36 0t.36 0 .36 0 .36 0M2.66 2.02q.18-.09.36 0t.36 0 .36 0 .36 0", "M.2 2.14q.16-.07.32 0t.32 0 .32 0M2.84 2.14q.16-.07.32 0t.32 0 .32 0", "M-.75 1.72v.36M4.75 1.72v.36"],
    dots: [[2, 0.5], [0.55, 1.5], [3.45, 1.5]],
  },
  door: {
    main: ["M.44 2.6V.92C.44.1.68-.42 1-.42S1.56.1 1.56.92V2.6", "M-.62 2.6H2.62"],
    soft: ["M.34 2.6V.9C.34-.02.62-.56 1-.56S1.66-.02 1.66.9V2.6", "M1 .5v2.1M.44 1.55h1.12", "M.44 2.6h-.3v.1h1.72v-.1h-.3"],
    dots: [[1, -0.42], [1.42, 1.6]],
  },
  path: {
    main: ["M-.72 2.5C.2 2.6.9 2.42 1.5 2.2 2.4 1.88 2.95 1.62 2.5 1.18 2.1.8.9 1.02.42.62-.02.2.5-.22 1.1-.62 1.3-.72 1.4-.86 1.45-1.12"],
    soft: ["M-.72 2.72C.3 2.84 1.05 2.66 1.68 2.42 2.6 2.06 3.3 1.56 2.72 1.02 2.25.6 1.2.8.72.5.45.28.8.02 1.4-.4 1.62-.56 1.74-.82 1.78-1.12", "M-.2 1.3l.24-.32.24.32M2.75.25l.2-.28.2.28M.9 1.52l.16-.22.16.22"],
    dots: [[2.62, 1.3], [0.35, 0.5]],
  },
  tree: {
    main: ["M1.5 2.36V.5", "M1.5 1.75C1.46 1.3.75 1.35.25.82M1.5 1.75c.04-.45.75-.4 1.25-.93", "M1.5 2.2C1.42 2.5 1.05 2.6.7 2.72M1.5 2.2c.08.3.45.4.8.52"],
    soft: ["M1.5 1C1.42.65 1 .6.72.1M1.5 1c.08-.35.5-.4.78-.9", "M-.42.95C-.6.3-.2-.25.45-.32.85-.58 2.15-.58 2.55-.32 3.2-.25 3.6.3 3.42.95", "M-.35 2.5h3.7", "M1.45 2.5c-.1.12-.15.14-.24.2M1.55 2.5c.1.12.15.14.24.2"],
    dots: [[0.45, -0.32], [2.55, -0.32], [-0.42, 0.95], [3.42, 0.95]],
  },
};
/** The same line on a table where a step is sx × sy pixels. */
export function drawnAt(d: string, sx: number, sy: number, ox: number, oy: number) {
  return d.replace(/([a-zA-Z])([^a-zA-Z]*)/g, (_, c: string, rest: string) => {
    const rel = c === c.toLowerCase(), one = c.toLowerCase(), n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    return c + n.map((v, i) => { const x = one === "h" || (one !== "v" && i % 2 === 0); return (v * (x ? sx : sy) + (rel ? 0 : x ? ox : oy)).toFixed(1); }).join(" ");
  });
}
