import { FEED_LANGS, feedXml } from "@/lib/product-feed";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** /feeds/pl.xml, /feeds/en.xml, /feeds/it.xml: the pieces for Google Merchant Center and Pinterest (switch «productFeed»). */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params, want = FEED_LANGS.find((l) => file === `${l}.xml`);
  if (!want) return new Response("Not found", { status: 404 });
  const s = await getSettings();
  if (s.features.productFeed === false || !s.shopEnabled) return new Response("Off", { status: 404 });
  const xml = await feedXml(want).catch(() => null);
  if (!xml) return new Response("Try again later", { status: 503, headers: { "Retry-After": "900" } });
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=900, stale-while-revalidate=900", "X-Robots-Tag": "noindex" } });
}
