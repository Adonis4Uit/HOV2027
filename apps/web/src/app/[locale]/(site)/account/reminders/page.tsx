import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Reminders } from "@/components/account/Reminders";
import { getSettings } from "@/lib/settings";

export default async function RemindersPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const s = await getSettings();
  if (s.features.reminders === false) notFound();
  return <Reminders phone={s.features.phonePush !== false} off={[s.features.closet === false && "outfit", s.features.closet === false && "care", !s.sections.tarot && "card", s.features.cardDiary === false && "diary"].filter((x): x is string => !!x)} />;
}
