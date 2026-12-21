import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { skyNow } from "@/lib/sky";

export const runtime = "nodejs";
export const revalidate = 3600;

/**
 * GET /api/sky/card?l=pl|en|it — «Today's sky» as a 1200×630 picture, for the Lettere da Venere and social posts
 * (an e-mail cannot run a widget, a picture it shows everywhere). The Moon and its phase, and where each planet is.
 * The copy-ready HTML is in Admin › E-mails › Newsletter.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const l = ["pl", "en", "it"].includes(u.searchParams.get("l") ?? "") ? u.searchParams.get("l")! : "pl";
  const [ta, ts, tc] = await Promise.all([getTranslations({ locale: l, namespace: "Astrology" }), getTranslations({ locale: l, namespace: "Signs" }), getTranslations({ locale: l, namespace: "SkyCard" })]);
  const sky = skyNow();
  const moon = sky.planets.find((p) => p.body === "Moon")!;
  const phases = ta.raw("phases") as string[];
  const date = new Intl.DateTimeFormat(l === "pl" ? "pl-PL" : l === "it" ? "it-IT" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Warsaw" }).format(new Date());
  const lit = Math.round(sky.moon.illumination * 100);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(135deg,#0F0C16 0%,#1B1426 60%,#2A1A2E 100%)", color: "#F3ECE0", padding: "56px 64px", fontFamily: "serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 22, letterSpacing: 6, color: "#C6A15B", textTransform: "uppercase" }}>
          <span>House of Venus · {tc("title")}</span>
          <span style={{ fontSize: 20, color: "#F3ECE0", opacity: 0.7, letterSpacing: 2, textTransform: "none" }}>{date}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 40, gap: 40 }}>
          <div style={{ width: 170, height: 170, borderRadius: 999, background: `radial-gradient(circle at ${30 + (1 - sky.moon.illumination) * 40}% 40%, #F3ECE0 0%, #CFC6DA ${Math.max(10, lit * 0.7)}%, #2A2238 ${Math.max(20, lit)}%)`, boxShadow: "0 0 80px rgba(198,161,91,0.35)", display: "flex" }} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 26, color: "#C6A15B", letterSpacing: 4, textTransform: "uppercase" }}>{ta("bodies.Moon")}</span>
            <span style={{ fontSize: 76, lineHeight: 1.05 }}>{ts(moon.sign)}</span>
            <span style={{ fontSize: 30, opacity: 0.8 }}>{phases[sky.moon.step]} · {lit}%</span>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 44, gap: 14 }}>
          {sky.planets.filter((p) => p.body !== "Moon").map((p) => (
            <div key={p.body} style={{ display: "flex", flexDirection: "column", padding: "14px 22px", borderRadius: 18, border: "1px solid rgba(198,161,91,0.45)", background: "rgba(255,255,255,0.04)", minWidth: 160 }}>
              <span style={{ fontSize: 18, color: "#C6A15B", letterSpacing: 3, textTransform: "uppercase" }}>{ta(`bodies.${p.body}` as "bodies.Sun")}{p.retro ? " · R" : ""}</span>
              <span style={{ fontSize: 34 }}>{ts(p.sign)} {p.degree}°</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: "auto", fontSize: 20, opacity: 0.6 }}>houseofvenus.pl · {tc("footer")}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=1800, s-maxage=3600" } },
  );
}
