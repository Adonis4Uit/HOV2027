/**
 * Google Fonts served from our own domain (EU privacy: the visitor's browser never contacts Google).
 * /api/gfonts/css?family=… → Google's stylesheet fetched by the server, its font files rewritten to /api/gfonts/f/….
 */
export const runtime = "nodejs";
const cache = new Map<string, { css: string; at: number }>();
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

export async function GET(req: Request) {
  const q = new URL(req.url).search.slice(1);
  if (!q || q.length > 1500 || !/^[A-Za-z0-9+:;,@=&.%_-]+$/.test(q)) return new Response("bad request", { status: 400 });
  const hit = cache.get(q);
  let css = hit && Date.now() - hit.at < 86_400_000 ? hit.css : "";
  if (!css) {
    const r = await fetch(`https://fonts.googleapis.com/css2?${q}`, { headers: { "User-Agent": UA } }).catch(() => null);
    if (!r?.ok) return new Response("/* fonts unavailable */", { status: 200, headers: { "Content-Type": "text/css" } });
    css = (await r.text()).replaceAll("https://fonts.gstatic.com/", "/api/gfonts/f/");
    cache.set(q, { css, at: Date.now() });
  }
  return new Response(css, { headers: { "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
