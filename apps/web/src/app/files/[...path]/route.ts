/**
 * /files/<path> — normally served by the web server straight from ~/hov-files/public (public_html/files link).
 * If the link is missing for a moment (right after a deploy), the request reaches the app: the file is sent from
 * disk and the link is made again, so pictures never break.
 */
import { clean, linkPublic, mimeOf, read } from "@/lib/files/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = clean((await params).path.map(decodeURIComponent).join("/"));
  void linkPublic();
  try {
    const b = await read("public", rel);
    return new Response(b as unknown as BodyInit, { headers: { "Content-Type": mimeOf(rel), "Cache-Control": "public, max-age=86400" } });
  } catch {
    return new Response("not found", { status: 404 });
  }
}
