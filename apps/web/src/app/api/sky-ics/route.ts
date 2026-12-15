import { getTranslations } from "next-intl/server";
import { eclipticLongitude, toZodiac } from "@hov/astro";
import { ingresses, nextPhase, retrograde } from "@/lib/sky";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const day = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");
const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

/**
 * The house sky calendar (.ics): new and full moons, Venus changing sign and the next retrogrades of
 * Mercury, Venus and Mars, for about a year. Phones subscribe to it or import it once.
 */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("locale");
  const locale = l === "en" || l === "it" ? l : "pl";
  const [t, ts, tb] = await Promise.all([getTranslations({ locale, namespace: "SkyIcs" }), getTranslations({ locale, namespace: "SignsIn" }), getTranslations({ locale, namespace: "Astrology.bodies" })]);
  const now = new Date();
  const ev: { uid: string; start: Date; title: string; allDay?: boolean; end?: Date; desc?: string }[] = [];
  let from = now;
  for (let i = 0; i < 13; i++) {
    const n = nextPhase(0, from);
    const f = nextPhase(180, from);
    ev.push({ uid: `new-${n.toISOString()}`, start: n, title: `🌑 ${t("new", { sign: ts(toZodiac(eclipticLongitude("Moon", n)).sign) })}`, desc: t("newDesc") });
    ev.push({ uid: `full-${f.toISOString()}`, start: f, title: `🌕 ${t("full", { sign: ts(toZodiac(eclipticLongitude("Moon", f)).sign) })}`, desc: t("fullDesc") });
    from = new Date(Math.max(n.getTime(), f.getTime()) + 86_400_000);
  }
  let v = now;
  for (let i = 0; i < 12; i++) {
    const x = ingresses(v, ["Venus"])[0];
    if (!x || Date.parse(x.date) - now.getTime() > 400 * 86_400_000) break;
    ev.push({ uid: `venus-${x.date}`, start: new Date(x.date), title: `♀ ${t("venus", { sign: ts(x.sign) })}`, desc: t("venusDesc") });
    v = new Date(Date.parse(x.date) + 2 * 86_400_000);
  }
  for (const b of ["Mercury", "Venus", "Mars"] as const) {
    const r = retrograde(b, now);
    const s = r.retro ? r.start : r.nextStart;
    const e = r.retro ? r.end : r.nextEnd;
    if (s && e) ev.push({ uid: `retro-${b}-${s}`, start: new Date(`${s}T00:00:00Z`), end: new Date(`${e}T00:00:00Z`), allDay: true, title: `℞ ${t("retro", { body: tb(b) })}`, desc: t("retroDesc") });
  }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//House of Venus//Sky//" + locale.toUpperCase(),
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(t("name"))}`,
    "X-WR-TIMEZONE:Europe/Warsaw",
    "REFRESH-INTERVAL;VALUE=DURATION:P1D",
    ...ev.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.uid}@houseofvenus.pl`,
      `DTSTAMP:${stamp(now)}`,
      e.allDay ? `DTSTART;VALUE=DATE:${day(e.start)}` : `DTSTART:${stamp(e.start)}`,
      e.allDay ? `DTEND;VALUE=DATE:${day(e.end!)}` : `DTEND:${stamp(new Date(e.start.getTime() + 3_600_000))}`,
      `SUMMARY:${esc(e.title)}`,
      `DESCRIPTION:${esc(`${e.desc ?? ""}\n\nhouseofvenus.pl/${locale}/astrology`)}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return new Response(lines.join("\r\n"), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="house-of-venus-sky-${locale}.ics"`, "Cache-Control": "public, max-age=43200" },
  });
}
