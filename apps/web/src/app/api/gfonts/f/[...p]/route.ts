/** Font files of /api/gfonts/css, streamed from Google by our server (cached by the browser for a year). */
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ p: string[] }> }) {
  const rel = (await params).p.join("/");
  if (!/^s\/[a-z0-9/_.-]+\.(woff2|woff|ttf)$/i.test(rel) || rel.includes("..")) return new Response("not found", { status: 404 });
  const r = await fetch(`https://fonts.gstatic.com/${rel}`).catch(() => null);
  if (!r?.ok || !r.body) return new Response("not found", { status: 404 });
  const type = rel.endsWith(".woff2") ? "font/woff2" : rel.endsWith(".woff") ? "font/woff" : "font/ttf";
  return new Response(r.body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "Access-Control-Allow-Origin": "*" } });
}
