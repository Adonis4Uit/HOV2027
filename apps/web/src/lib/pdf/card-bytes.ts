"use client";
/** A picture of the site as a small JPEG, to put inside a PDF. Null when it cannot be read: the document is made without it. */
export async function pictureBytes(src: string, width = 260): Promise<Uint8Array | null> {
  if (!src || !src.startsWith("/")) return null;
  try {
    const im = new window.Image(); im.decoding = "async"; im.src = src; await im.decode();
    const c = document.createElement("canvas"), k = Math.min(1, width / im.naturalWidth); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.86));
    return b ? new Uint8Array(await b.arrayBuffer()) : null;
  } catch { return null; }
}
/** One card of a booklet: its picture on the left, the words beside it (block «@img» of markdown-pdf). What a person wrote cannot break the block. */
export const cardBlock = (o: { img?: string; k?: string; t: string; lines: (string | false | undefined)[] }) => [o.img && `@img ${o.img}`, o.k && `@k ${o.k}`, `@t ${o.t}`, ...o.lines.map((x) => x && x.replace(/\n\s*\n+/g, "\n"))].filter(Boolean).join("\n");
export const own = (s: string) => s.replace(/^\s*@/gm, "·@");
