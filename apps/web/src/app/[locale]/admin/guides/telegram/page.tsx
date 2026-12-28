import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { TelegramGuide } from "@/components/admin/TelegramGuide";
import { getAdmin } from "@/lib/admin";

/** Admin › Guides › Telegram: from zero to the first message (N99). */
export default async function TelegramGuidePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("guides")) return <NoAccess text={d.common.noAccess} />;
  return <TelegramGuide />;
}
