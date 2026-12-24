"use client";
/** Shares a picture (phone) or downloads it (computer). */
export async function savePicture(c: HTMLCanvasElement, name: string, kind: "png" | "jpg" = "png") {
  const type = kind === "png" ? "image/png" : "image/jpeg", blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), type, 0.94)), file = new File([blob], `${name}.${kind}`, { type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
  download(blob, file.name);
}
export function download(blob: Blob, name: string) { const a = document.createElement("a"), url = URL.createObjectURL(blob); a.href = url; a.download = name; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 30_000); }
/** The serif of the site, for text drawn on a canvas. */
export const serifOf = (el: HTMLElement | null) => (el ? getComputedStyle(el).fontFamily : "Georgia, serif");
/** Text on more lines, centred. Returns the y after the last line. */
export function wrap(x: CanvasRenderingContext2D, s: string, cx: number, y: number, max: number, lead: number): number {
  let row = "";
  for (const w of s.split(/\s+/)) { const n = row ? `${row} ${w}` : w; if (row && x.measureText(n).width > max) { x.fillText(row, cx, y); y += lead; row = w; } else row = n; }
  x.fillText(row, cx, y); return y + lead;
}
