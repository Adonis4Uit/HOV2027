/**
 * Before a photo goes to Storage, the browser makes it lighter: at most 2560 px on the long side and WebP at
 * high quality (transparency kept). Small files, SVG and GIF are sent as they are. Pictures from AI tools are
 * often 3–8 MB PNGs: this turns them into ~300–600 KB without visible loss, so the site loads them fast.
 */
export async function shrinkImage(f: File, max = 2560, quality = 0.9): Promise<File> {
  try {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 450 * 1024) return f;
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k);
    const h = Math.round(bmp.height * k);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return f;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", quality));
    if (!blob || blob.type !== "image/webp" || blob.size >= f.size * 0.9) return f;
    return new File([blob], f.name.replace(/\.[a-z0-9]+$/i, "") + ".webp", { type: "image/webp" });
  } catch {
    return f;
  }
}
