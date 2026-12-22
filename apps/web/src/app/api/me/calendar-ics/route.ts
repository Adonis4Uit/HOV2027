import { getTranslations } from "next-intl/server";
import { myEvents, sayEvent, type Me, type Say } from "@/lib/my-calendar";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\r?\n/g, "\\n");

/** The member's own calendar for the next twelve months, as a file for the calendar of the phone. */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("locale");
  const locale = l === "en" || l === "it" ? l : "pl";
  if ((await getSettings()).features.myCalendar === false) return new Response("off", { status: 404 });
  const { supabase, user, profile } = await getSession();
  if (!user) return new Response("login", { status: 401 });
  const [t, ts, tb, tr] = await Promise.all([getTranslations({ locale, namespace: "MyCalendar" }), getTranslations({ locale, namespace: "SignsIn" }), getTranslations({ locale, namespace: "Astrology.bodies" }), getTranslations({ locale, namespace: "MyTransits" })]);
  const say = { t, sign: ts, body: tb, tr } as unknown as Say;
  const now = new Date();
  const ev = await myEvents(supabase, user.id, (profile ?? {}) as Me, now, new Date(now.getTime() + 365 * 86_400_000));
  const next = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//House of Venus//My calendar//${locale.toUpperCase()}`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${esc(`House of Venus · ${t("title")}`)}`,
    ...ev.flatMap((e, i) => {
      const s = sayEvent(e, say), whole = e.k === "birthday" || e.k === "parcel";
      return ["BEGIN:VEVENT", `UID:${e.k}-${e.day}-${i}-${user.id.slice(0, 8)}@houseofvenus.pl`, `DTSTAMP:${stamp(now)}`, whole ? `DTSTART;VALUE=DATE:${e.day.replace(/-/g, "")}` : `DTSTART:${stamp(new Date(e.at))}`, whole ? `DTEND;VALUE=DATE:${next(e.day).replace(/-/g, "")}` : `DTEND:${stamp(new Date(Date.parse(e.at) + 3_600_000))}`, `SUMMARY:${esc(`${s.icon} ${s.title}`)}`, `DESCRIPTION:${esc(`${s.note}\nhouseofvenus.pl/${locale}/account/calendar`)}`, "END:VEVENT"];
    }), "END:VCALENDAR"];
  return new Response(lines.join("\r\n"), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="house-of-venus-calendar-${locale}.ics"`, "Cache-Control": "private, no-store" } });
}
