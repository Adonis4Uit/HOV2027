/** E28: a short text (button, label, menu) has room for the longest of its three originals and a little more. Returns how much it goes over, in per cent, or 0. Works in the browser and, roughly, on the server. */
const NARROW = /[iljtfr.,:;'’!|() ]/, WIDE = /[mwMW@%&—]/;
let pen: CanvasRenderingContext2D | null | undefined;
const width = (s: string) => {
  if (pen === undefined) { pen = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d"); if (pen) pen.font = `500 16px ${getComputedStyle(document.body).fontFamily}`; }
  return pen ? pen.measureText(s).width : Array.from(s).reduce((n, c) => n + (NARROW.test(c) ? 4.6 : WIDE.test(c) ? 13 : c === c.toUpperCase() && c !== c.toLowerCase() ? 10.6 : 8.4), 0);
};
export function overBy(originals: string[], text: string): number {
  const long = Math.max(...originals.map((s) => s.trim().length)), t = text.trim();
  if (!t || long > 36 || originals.some((s) => /[\n{<]|\. /.test(s))) return 0;
  const room = Math.max(...originals.map((s) => width(s.trim()))) * 1.15 + 6, w = width(t);
  return w > room ? Math.max(1, Math.round((w / room - 1) * 100)) : 0;
}
