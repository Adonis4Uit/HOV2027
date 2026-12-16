import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { AppAuth } from "@/components/hovapp/AppAuth";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

/** HOV APP › sign in / create account / forgotten password (the same House of Venus account as the site). */
export default async function AppLoginPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; mode?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/hovapp/me";
  const [{ user }, settings] = await Promise.all([getSession(), getSettings()]);
  if (user) redirect(`/${locale}${next}`);
  // Switched off in Admin › HOV APP › Features: the site's own pages are used instead.
  if (!settings.features.appAuth) redirect(`/${locale}/${sp.mode === "register" ? "register" : "login"}?next=${encodeURIComponent(next)}`);
  return (
    <Suspense>
      <AppAuth />
    </Suspense>
  );
}
