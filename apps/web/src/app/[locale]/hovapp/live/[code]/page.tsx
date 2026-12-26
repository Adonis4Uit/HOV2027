import { setRequestLocale } from "next-intl/server";
import { LiveTable } from "@/components/live/LiveTable";
import { liveKit } from "@/lib/live-server";

export const dynamic = "force-dynamic";
export default async function AppLiveCode({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params; setRequestLocale(locale);
  return <LiveTable app code={code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8)} {...(await liveKit(locale))} leave="/hovapp/live" />;
}
