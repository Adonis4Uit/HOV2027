"use client";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

/** One event saved to the phone's or computer's calendar (.ics file made in the browser). */
export function AddToCalendar({ title, start, minutes = 60, description, className }: { title: string; start: string; minutes?: number; description?: string; className?: string }) {
  const t = useTranslations("Share");
  const make = () => {
    const s = new Date(start);
    const e = new Date(s.getTime() + minutes * 60_000);
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const esc = (x: string) => x.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//House of Venus//EN", "BEGIN:VEVENT", `UID:${f(s)}-${title.length}@houseofvenus.pl`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(`${description ?? ""}\n${location.href}`)}`, "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "house-of-venus.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return (
    <button type="button" onClick={make} className={cn("inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.16em] uppercase transition-colors hover:border-gold hover:text-gold", className)}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" /></svg>
      {t("calendar")}
    </button>
  );
}
