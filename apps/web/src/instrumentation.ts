/**
 * After each deploy the server's cache of resized pictures starts empty, so the first visitor of every page
 * waited while the big hero images were resized. A minute after the server starts, it asks itself for the
 * page covers at the usual widths, one at a time, so they are ready before anyone visits.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  // The file store: every deploy rebuilds public_html, so its /files link to ~/hov-files/public is made again.
  void import("@/lib/files/store").then((m) => m.linkPublic()).catch(() => null);
  const port = process.env.PORT || "3000";
  const base = `http://127.0.0.1:${port}`;
  const GEN = `${(process.env.NEXT_PUBLIC_SITE_URL || "https://houseofvenus.pl").replace(/\/$/, "")}/gen/hero`;
  const pages = ["astrology", "matrix", "numerology", "tarot", "readings", "gifts", "scanner", "drops", "shop", "journal", "auth", "mirror", "social", "calculator", "account", "checkout", "newsletter", "venus", "warsaw"];
  setTimeout(async () => {
    const urls: string[] = pages.map((k) => `${GEN}/${k}.png`);
    try {
      // Covers the owner replaced in Admin › Images.
      const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://kwtphyuywrnlxulanqsd.supabase.co"}/rest/v1/site_media?select=url&key=like.page.*`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_UO0mfMtzyrDJkda0l8x5lA__AQvhtFd" } });
      if (r.ok) for (const x of (await r.json()) as { url: string }[]) if (x.url) urls.unshift(x.url);
    } catch {}
    for (const u of [...new Set(urls)]) {
      for (const w of [828, 1080, 1920]) {
        try {
          await fetch(`${base}/_next/image?url=${encodeURIComponent(u)}&w=${w}&q=75`, { headers: { accept: "image/webp,image/*" } });
        } catch {}
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }, 60_000);
}
