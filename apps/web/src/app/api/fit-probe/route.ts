import { NextResponse } from "next/server";
import { asciiFront, plausible, readBody, summary } from "@/lib/fit/body";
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

let cache: Record<string, string> = {};
export async function GET(req: Request) {
  const g = new URL(req.url).searchParams.get("g") === "m" ? "m" : "f";
  if (cache[g]) return new NextResponse(cache[g], { headers: { "content-type": "text/plain; charset=utf-8" } });
  try {
    const s = await getSettings(), url = g === "m" ? s.hovApp.scanMale : s.hovApp.scanFemale;
    const buf = await (await fetch(url, { cache: "no-store" })).arrayBuffer(), dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error("not a GLB");
    const jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))) as Json, bin = 28 + jl;
    const P: number[] = [], I: number[] = [];
    const read = (ai: number) => { const a = json.accessors[ai]!, bv = json.bufferViews[a.bufferView]!, n = a.type === "VEC3" ? 3 : 1, size = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1, stride = bv.byteStride || n * size, o = bin + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), out: number[] = []; for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) { const p = o + i * stride + k * size; out.push(a.componentType === 5126 ? dv.getFloat32(p, true) : a.componentType === 5125 ? dv.getUint32(p, true) : a.componentType === 5123 ? dv.getUint16(p, true) : dv.getUint8(p)); } return out; };
    const walk = (ni: number, parent: number[]) => {
      const n = json.nodes![ni]!, m = mul(parent, local(n));
      if (n.mesh !== undefined) for (const pr of json.meshes[n.mesh]!.primitives) {
        const pos = read(pr.attributes.POSITION), base = P.length / 3;
        for (let i = 0; i < pos.length; i += 3) { const x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!; P.push(m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, m[2]! * x + m[6]! * y + m[10]! * z + m[14]!); }
        if (pr.indices !== undefined) for (const v of read(pr.indices)) I.push(base + v); else for (let i = 0; i < pos.length / 3; i++) I.push(base + i);
      }
      for (const c of n.children ?? []) walk(c, m);
    };
    const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    for (const r of json.scenes?.[json.scene ?? 0]?.nodes ?? []) walk(r, id);
    const t = Date.now(), map = readBody(P, I, g === "m" ? 1.86 : 1.76);
    cache[g] = JSON.stringify({ used: plausible(map) ? "standin" : "scan", why: plausible(map), ms: Date.now() - t, tris: I.length / 3, ext: json.extensionsUsed ?? [], ...summary(map) }) + "\n" + asciiFront(map, 46, 60);
    if (Object.keys(cache).length > 4) cache = {};
    return new NextResponse(cache[g], { headers: { "content-type": "text/plain; charset=utf-8" } });
  } catch (e) {
    return new NextResponse("error: " + (e instanceof Error ? e.message : "?"), { status: 200, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}
