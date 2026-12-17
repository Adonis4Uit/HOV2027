import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AiVenusStudio } from "@/components/aistudio/AiVenusStudio";
import { redirect } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { getAiCalls } from "@/lib/ai-admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "AI Venus Studio · House of Venus", robots: { index: false, follow: false } };

/** AI Venus Studio: the big AI dashboard of the team (full screen, apart from the admin; staff only). */
export default async function AiStudioPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ s?: string }> }) {
  const { locale } = await params;
  const s0 = (await searchParams).s;
  setRequestLocale(locale);
  const { user, role, allowed, supabase } = await getAdmin();
  if (!user) return redirect({ href: "/login?next=/aistudio", locale });
  if (role === "customer" || !allowed("aistudio")) return redirect({ href: "/admin", locale });
  const [s, calls] = await Promise.all([getSettings(), getAiCalls(supabase)]);
  return <AiVenusStudio ai={s.ai} vision={s.vision} calls={calls} start={s0} />;
}
