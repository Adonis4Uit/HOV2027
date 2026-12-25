import { ImageResponse } from "next/og";
import { withDeck } from "@/lib/decks";
import { getOracle } from "@/lib/oracle";
import { arcanumIn } from "@/lib/tarot";

export const runtime = "nodejs";

const W = 1024, H = 512, STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 197 + 61) % W, y: (i * 131 + 23) % H, r: 1 + (i % 3) * 0.7, o: 0.25 + ((i * 7) % 10) / 16 }));

/**
 * GET /api/hovapp/card/image?n=7&d=<deck> — the wide picture of the notification (phones show it 2:1): the whole card in the middle,
 * nothing cut, on the night of the app. No writing: the name is already in the notification, in the member's language.
 */
export async function GET(req: Request) {
  const u = new URL(req.url), n = Number(u.searchParams.get("n"));
  if (!Number.isInteger(n) || n < 1 || n > 22) return new Response("card", { status: 400 });
  const o = await getOracle(), deck = o.decks.find((d) => d.slug === u.searchParams.get("d")) ?? o.decks[0];
  const img = arcanumIn(withDeck(o.arcana, deck), n).image, src = typeof img === "string" ? img : img.src;
  // Through the site's own optimiser: a small JPEG whatever the file is (WebP cannot be drawn here).
  const path = `/_next/image?url=${encodeURIComponent(src)}&w=640&q=75`;
  let data = "";
  for (const base of [u.origin, "https://houseofvenus.pl"]) {
    try {
      const r = await fetch(new URL(path, base), { headers: { Accept: "image/jpeg" }, signal: AbortSignal.timeout(6000) }), type = r.headers.get("content-type") ?? "";
      if (r.ok && /^image\/(jpeg|png)/.test(type)) { data = `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`; break; }
    } catch { /* the next address */ }
  }
  // ?v=card: the card alone, for the widget of the Android app (native/android, HomeWidgets.java).
  if (u.searchParams.get("v") === "card") return data ? new Response(Buffer.from(data.slice(data.indexOf(",") + 1), "base64"), { headers: { "Content-Type": data.slice(5, data.indexOf(";")), "Cache-Control": "public, max-age=86400" } }) : new Response("card", { status: 502 });
  if (!data) return Response.redirect(new URL("/brand/hovapp-512.png", "https://houseofvenus.pl"), 302);
  const ch = 456, cw = Math.round(ch * (deck?.slug === "rws" ? 0.57 : 2 / 3));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", background: "linear-gradient(120deg,#0A0710 0%,#2A0B1D 48%,#120D18 100%)" }}>
        <div style={{ position: "absolute", left: 262, top: 6, width: 500, height: 500, borderRadius: 999, background: "radial-gradient(circle at 50% 50%, rgba(227,194,126,0.42), rgba(122,30,78,0.25) 45%, rgba(10,7,16,0) 70%)", display: "flex" }} />
        {[232, 330, 440].map((r) => <div key={r} style={{ position: "absolute", left: W / 2 - r, top: H / 2 - r, width: r * 2, height: r * 2, borderRadius: 999, border: "1px solid rgba(227,194,126,0.28)", display: "flex" }} />)}
        {STARS.map((s, i) => <div key={i} style={{ position: "absolute", left: s.x, top: s.y, width: s.r * 2, height: s.r * 2, borderRadius: 99, background: "#FFE9C2", opacity: s.o, display: "flex" }} />)}
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={data} width={cw} height={ch} style={{ width: cw, height: ch, objectFit: "cover", borderRadius: 16, border: "2px solid rgba(227,194,126,0.75)", boxShadow: "0 18px 60px rgba(0,0,0,0.75)" }} />
      </div>
    ),
    { width: W, height: H, headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } },
  );
}
