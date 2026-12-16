import { NextResponse } from "next/server";
import { fitAudit } from "@/lib/fit/audit";
import { asciiFront, plausible, readBody, summary, type BodyMap } from "@/lib/fit/body";
import { SAMPLE_GARMENTS } from "@/lib/tryon";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * How the fit engine reads the photographed mannequin (?g=f or ?g=m): the landmarks it found and a picture in
 * letters of the parts (T trunk, H head, a/b arms, L/R legs). Numbers only; used to check a new scan.
 */
type Json = { accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[]; bufferViews: { byteOffset?: number; byteStride?: number }[]; meshes: { primitives: { attributes: { POSITION: number }; indices?: number }[] }[]; nodes?: { mesh?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[]; scenes?: { nodes: number[] }[]; scene?: number; extensionsUsed?: string[] };
const mul = (a: number[], b: number[]) => { const o = new Array<number>(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] = o[c * 4 + r]! + a[k * 4 + r]! * b[c * 4 + k]!; return o; };
const local = (n: NonNullable<Json["nodes"]>[number]): number[] => {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [sx, sy, sz] = n.scale ?? [1, 1, 1], [tx, ty, tz] = n.translation ?? [0, 0, 0];
  return [(1 - 2 * (y! * y! + z! * z!)) * sx!, 2 * (x! * y! + z! * w!) * sx!, 2 * (x! * z! - y! * w!) * sx!, 0, 2 * (x! * y! - z! * w!) * sy!, (1 - 2 * (x! * x! + z! * z!)) * sy!, 2 * (y! * z! + x! * w!) * sy!, 0, 2 * (x! * z! + y! * w!) * sz!, 2 * (y! * z! - x! * w!) * sz!, (1 - 2 * (x! * x! + y! * y!)) * sz!, 0, tx!, ty!, tz!, 1];
};

const text = (t: string) => new NextResponse(t, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
let cache: Record<string, string> = {};
const maps: Record<string, BodyMap> = {};
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, g = q.get("g") === "m" ? "m" : "f", wear = (q.get("wear") ?? "").split(",").filter((x) => /^[a-z0-9-]{1,60}$/.test(x)).slice(0, 8), pic = q.get("pic");
  const key = `${g}|${wear.join(",")}|${pic ?? ""}`;
  if (cache[key]) return text(cache[key]);
  try {
    let map = maps[g];
    let head = "";
    if (!map) {
      const s = await getSettings(), url = g === "m" ? s.hovApp.scanMale : s.hovApp.scanFemale;
      const buf = await (await fetch(url, { cache: "no-store" })).arrayBuffer(), dv = new DataView(buf);
      if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("not a GLB");
      const jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))) as Json, bin = 28 + jl;
      const P: number[] = [], I: number[] = [];
      const read = (ai: number) => { const a = json.accessors[ai]!, bv = json.bufferViews[a.bufferView]!, n = a.type === "VEC3" ? 3 : 1, size = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1, stride = bv.byteStride || n * size, o = bin + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), out: number[] = []; for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) { const p = o + i * stride + k * size; out.push(a.componentType === 5126 ? dv.getFloat32(p, true) : a.componentType === 5125 ? dv.getUint32(p, true) : a.componentType === 5123 ? dv.getUint16(p, true) : dv.getUint8(p)); } return out; };
      const walk = (ni: number, parent: number[]) => {
        const n = json.nodes![ni]!, mm = mul(parent, local(n));
        if (n.mesh !== undefined) for (const pr of json.meshes[n.mesh]!.primitives) {
          const pos = read(pr.attributes.POSITION), base = P.length / 3;
          for (let i = 0; i < pos.length; i += 3) { const x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!; P.push(mm[0]! * x + mm[4]! * y + mm[8]! * z + mm[12]!, mm[1]! * x + mm[5]! * y + mm[9]! * z + mm[13]!, mm[2]! * x + mm[6]! * y + mm[10]! * z + mm[14]!); }
          if (pr.indices !== undefined) for (const v of read(pr.indices)) I.push(base + v); else for (let i = 0; i < pos.length / 3; i++) I.push(base + i);
        }
        for (const c of n.children ?? []) walk(c, mm);
      };
      const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
      for (const r of json.scenes?.[json.scene ?? 0]?.nodes ?? []) walk(r, id);
      const t = Date.now();
      map = maps[g] = readBody(P, I, g === "m" ? 1.86 : 1.76);
      head = `read in ${Date.now() - t} ms, ${I.length / 3} triangles\n`;
    }
    let body: string;
    if (wear.length) {
      const pieces = wear.map((slug) => SAMPLE_GARMENTS.find((x) => x.slug === slug)).filter((x) => !!x).map((x) => ({ category: x.category, shape: x.shape, slug: x.slug }));
      const t = Date.now(), r = fitAudit(map, pieces);
      body = `audit in ${Date.now() - t} ms\n` + r.pieces.map((p) => JSON.stringify(p)).join("\n") + (pic === "front" ? "\n" + r.front : pic === "side" ? "\n" + r.side : "");
    } else body = JSON.stringify({ used: plausible(map) ? "standin" : "scan", why: plausible(map), ...summary(map) }) + "\n" + asciiFront(map, 46, 60);
    if (Object.keys(cache).length > 24) cache = {};
    return text((cache[key] = head + body));
  } catch (e) {
    return text("error: " + (e instanceof Error ? e.message : "?"));
  }
}
