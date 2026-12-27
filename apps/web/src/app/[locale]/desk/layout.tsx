import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AdminPhrases } from "@/components/admin/AdminPhrases";
import { DeskShell } from "@/components/desk/DeskShell";
import { ScrollHintsCore } from "@/components/layout/ScrollHints";
import { SiteUiProvider } from "@/components/ui/SiteUi";
import { redirect } from "@/i18n/navigation";
import { getDesks } from "@/lib/desk-server";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { tintsOf } from "@/lib/venus-traits-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "House of Venus", robots: { index: false, follow: false } };

/** The panels of the team (N90): separate from the administration, each with its address, menu and colours. */
export default async function DeskLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user, profile, role, lang, mine } = await getDesks();
  if (!user) return redirect({ href: "/login?next=/desk", locale });
  if (!mine.length) return redirect({ href: "/account", locale });
  const [st, media, { data: prefs }] = await Promise.all([getSettings(), getUiMedia(), supabase.from("admin_prefs").select("phrases").eq("user_id", user.id).maybeSingle()]);
  return (
    <SiteUiProvider value={{ pay: st.pay, media, tints: tintsOf(st.venusTraits), zodiacStyle: st.zodiacStyle, sections: st.sections, mobileNav: st.mobileNav, features: st.features, delicate: st.delicate }}>
      <DeskShell desks={mine} admin={role === "admin"} lang={lang} user={(profile as { full_name?: string | null } | null)?.full_name || user.email || ""} notices={st.notices}>
        {children}
        <ScrollHintsCore peek={false} />
        {st.features.adminPhrases !== false && <AdminPhrases uid={user.id} first={(prefs as { phrases?: unknown } | null)?.phrases ?? null} lang={lang} />}
      </DeskShell>
    </SiteUiProvider>
  );
}
