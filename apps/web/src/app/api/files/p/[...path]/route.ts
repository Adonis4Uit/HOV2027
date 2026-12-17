/** GET /api/files/p/<path>?e=<unix>&s=<hmac> — a private file (vault), only with a valid signed link. */
import { signOk } from "@/lib/files/auth";
import { clean, mimeOf, read } from "@/lib/files/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = clean((await params).path.map(decodeURIComponent).join("/"));
  const u = new URL(req.url);
  if (!(await signOk(rel, Number(u.searchParams.get("e")), u.searchParams.get("s") ?? ""))) return new Response("forbidden", { status: 403 });
  try {
    const b = await read("private", rel);
    return new Response(b as unknown as BodyInit, { headers: { "Content-Type": mimeOf(rel), "Cache-Control": "private, max-age=3000", "X-Robots-Tag": "noindex" } });
  } catch {
    return new Response("not found", { status: 404 });
  }
}
