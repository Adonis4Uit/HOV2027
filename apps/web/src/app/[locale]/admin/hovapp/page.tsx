import { setRequestLocale } from "next-intl/server";
import type { AdminAppMember, AdminAppOrder } from "@/components/admin/HovAppData";
import { HovAppManager } from "@/components/admin/HovAppManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings, savedFeatures } from "@/lib/settings";
import { getAiCalls } from "@/lib/ai-admin";
import { AiManager } from "@/components/admin/AiManager";
import { getAllGarments } from "@/lib/tryon";
import { appFontClass } from "@/lib/app-fonts";

export const dynamic = "force-dynamic";

// Kept here, not in the client component: a server page cannot call a function that lives in a "use client" file
// (that was the "This page couldn't load" on /admin/hovapp).
const LEAD: Record<string, string> = {
  it: "La seconda dashboard: tutto ciò che riguarda la HOV APP (/hovapp) e il camerino 3D. Ogni cosa qui si accende, si spegne e si modifica senza toccare il codice.",
  en: "The second dashboard: everything about the HOV APP (/hovapp) and the 3D fitting room. Each thing here can be switched on, off and edited without touching code.",
  pl: "Drugi panel: wszystko, co dotyczy HOV APP (/hovapp) i przymierzalni 3D. Każdą rzecz można tu włączyć, wyłączyć i edytować bez dotykania kodu.",
};

/** The second dashboard: everything that belongs to the HOV APP and its fitting room. */
export default async function AdminHovApp({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params;
  const tab = (await searchParams).tab;
  setRequestLocale(locale);
  const { d, allowed, supabase, role, profile, user } = await getAdmin();
  if (!allowed("hovapp")) return <NoAccess text={d.common.noAccess} />;
  const [s, g, o, m, ai] = await Promise.all([
    getSettings(),
    getAllGarments(),
    supabase.from("app_orders").select("id, user_id, email, kind, credits, amount_pln, method, status, created_at, paid_at, is_test").order("created_at", { ascending: false }).limit(200),
    supabase.from("app_profiles").select("id, email, display_name, locale, origin, credits, premium_until, sync_site, venus_sign, created_at").order("created_at", { ascending: false }).limit(500),
    tab === "ai" ? getAiCalls(supabase) : Promise.resolve([]),
  ]);
  return (
    <>
      <PageHead title={d.nav.hovapp ?? "HOV APP"} lead={LEAD[locale] ?? LEAD.en} />
      <HovAppManager startTab={tab} fontClass={appFontClass} initial={{ brand: s.appBrand, features: await savedFeatures(), app: s.hovApp, plans: s.appPlansSaved, areas: s.appAreas, promo: s.appPromo, offline: s.appOffline, files: s.files, garments: g.list, saved: g.saved, providers: s.authProviders, testMode: s.testMode, myEmail: profile?.email ?? user?.email ?? "", admin: role === "admin", orders: (o.data ?? []) as AdminAppOrder[], members: (m.data ?? []) as AdminAppMember[] }} savedLabel={d.common.saved} errorLabel={d.common.error} eurRate={s.fx.eur_pln} aiPanel={tab === "ai" ? <AiManager initial={s.vision} aiInitial={s.ai} calls={ai} genInitial={s.gen} /> : undefined} />
    </>
  );
}
