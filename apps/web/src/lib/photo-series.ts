/** H56: twenty photos in one go, divided by garment. When it was taken and how much it looks like the one before decide; all on this device. */
export type Shot = { id: string; file: File; url: string; at: number; sig: number[] };
/** The hour of the shot from the EXIF of a JPEG; otherwise the date of the file. */
async function takenAt(f: File): Promise<number> {
  try {
    const v = new DataView(await f.slice(0, 256 * 1024).arrayBuffer()); if (v.getUint16(0) !== 0xffd8) return f.lastModified;
    for (let o = 2; o + 4 < v.byteLength; ) {
      const mark = v.getUint16(o), len = v.getUint16(o + 2); if ((mark & 0xff00) !== 0xff00) break;
      if (mark === 0xffe1 && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10, le = v.getUint16(t) === 0x4949, u16 = (p: number) => v.getUint16(p, le), u32 = (p: number) => v.getUint32(p, le);
        const find = (dir: number, tag: number) => { const n = u16(dir); for (let i = 0; i < n; i++) if (u16(dir + 2 + i * 12) === tag) return dir + 2 + i * 12; return 0; };
        const ifd = t + u32(t + 4), exif = find(ifd, 0x8769), e = exif ? find(t + u32(exif + 8), 0x9003) : find(ifd, 0x0132); if (!e) break;
        const s = Array.from({ length: 19 }, (_, i) => String.fromCharCode(v.getUint8(t + u32(e + 8) + i))).join(""), m = s.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/);
        if (m) return new Date(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!).getTime(); break;
      }
      o += 2 + len;
    }
  } catch { /* not a JPEG, or cut short */ }
  return f.lastModified;
}
/** The colours of the middle of the photo, where the garment is, in a few numbers. */
async function look(f: File): Promise<{ url: string; sig: number[] }> {
  const b = await createImageBitmap(f, { resizeWidth: 360, resizeQuality: "medium" }), c = document.createElement("canvas"); c.width = b.width; c.height = b.height;
  c.getContext("2d")!.drawImage(b, 0, 0); b.close();
  const s = document.createElement("canvas"); s.width = s.height = 24; const x = s.getContext("2d", { willReadFrequently: true })!; x.drawImage(c, c.width * 0.2, c.height * 0.15, c.width * 0.6, c.height * 0.7, 0, 0, 24, 24);
  const d = x.getImageData(0, 0, 24, 24).data, h = new Array<number>(64).fill(0); for (let i = 0; i < d.length; i += 4) { const k = (d[i]! >> 6) * 16 + (d[i + 1]! >> 6) * 4 + (d[i + 2]! >> 6); h[k] = h[k]! + 1 / 576; }
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.8)); return { url: URL.createObjectURL(blob ?? f), sig: h };
}
export async function readShots(files: File[], step: (n: number) => void): Promise<Shot[]> {
  const out: Shot[] = []; for (const [i, f] of files.entries()) { step(i + 1); try { const [at, l] = await Promise.all([takenAt(f), look(f)]); out.push({ id: crypto.randomUUID(), file: f, at, ...l }); } catch { /* a file that is not a picture */ } }
  return out.sort((a, b) => a.at - b.at || a.file.name.localeCompare(b.file.name, undefined, { numeric: true }));
}
const unlike = (a: number[], b: number[]) => a.reduce((n, x, i) => n + Math.abs(x - b[i]!), 0) / 2;
/** `how` 0 joins more, 2 divides more. A close-up of the cloth looks different from the whole dress: a short pause alone keeps it with the others. */
export function divide(s: Shot[], how: 0 | 1 | 2 = 1): Shot[][] {
  const wait = [240, 100, 45][how]! * 1000, far = [0.85, 0.7, 0.52][how]!, same = s.length > 2 && s.every((x) => Math.abs(x.at - s[0]!.at) < 3000), out: Shot[][] = [];
  for (const x of s) { const g = out.at(-1), last = g?.at(-1); if (!g || !last) { out.push([x]); continue; }
    const gap = x.at - last.at, near = Math.min(...g.slice(-4).map((y) => unlike(x.sig, y.sig)));
    if ((!same && gap > wait) || (near > far && (same || gap > 12_000)) || g.length >= 12) out.push([x]); else g.push(x); }
  return out;
}
