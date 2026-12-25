// C16: today's sentence as a quiet band (home, «What to wear today»). Switch «skyOneLine».
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { addDays, skySentence, warsawIso } from "@/lib/sky-sentence";
import { pickLang } from "@/lib/tarot";

/** The words of a day in the language of the page: the owner's own when she wrote them. */
export async function skyWords(iso = warsawIso()) {
  const [s, t, ts, locale] = await Promise.all([getSettings(), getTranslations("SkyLineDay"), getTranslations("SignsIn"), getLocale()]), k = skySentence(iso);
  return { ...k, words: s.skyLines.own[iso]?.[pickLang(locale)] ?? t(k.text as "back.0"), because: t(`why.${k.why}` as "why.moon", { sign: ts(k.sign) }) };
}
export async function SkySentence({ className }: { className?: string }) {
  const s = await getSettings();
  if (!pageOn("/astrology/one-line", s.features, s.placeOff) || !s.sections.astrology) return null;
  const [k, f, t] = await Promise.all([skyWords(), getFormatter(), getTranslations("SkyLineDay")]);
  return (
    <Link href="/astrology/one-line" className={cn("group block", className)}>
      <span className="text-[15px] text-gold">{f.dateTime(new Date(`${k.iso}T12:00:00Z`), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}, {k.because}</span>
      <span className="mt-2 block max-w-4xl font-display text-[clamp(1.9rem,4.6vw,3.4rem)] leading-[1.06] text-balance">{k.words}</span>
      <span className="mt-3 inline-block text-[15.5px] underline decoration-gold underline-offset-[6px]">{t("all")}</span>
    </Link>
  );
}

/** The next days with the house's sentence in the three languages (Admin › Social). */
export async function skyDays(count = 14) {
  const L = ["pl", "en", "it"] as const, first = warsawIso(), all = await Promise.all(L.map(async (l) => ({ l, t: await getTranslations({ locale: l, namespace: "SkyLineDay" }), ts: await getTranslations({ locale: l, namespace: "SignsIn" }) })));
  return Array.from({ length: count }, (_, i) => {
    const k = skySentence(addDays(first, i)), of = (f: (x: (typeof all)[number]) => string) => Object.fromEntries(all.map((x) => [x.l, f(x)])) as Record<(typeof L)[number], string>;
    return { iso: k.iso, angle: k.angle, date: of((x) => new Date(`${k.iso}T12:00:00Z`).toLocaleDateString(x.l, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })), text: of((x) => x.t(k.text as "back.0")), why: of((x) => x.t(`why.${k.why}` as "why.moon", { sign: x.ts(k.sign) })) };
  });
}
