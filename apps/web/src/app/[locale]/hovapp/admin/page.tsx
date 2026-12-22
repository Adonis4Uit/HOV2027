import { setRequestLocale } from "next-intl/server";
import type { AdminAppMember, AdminAppOrder } from "@/components/admin/HovAppData";
import { HovAppManager } from "@/components/admin/HovAppManager";
import { AiQuick } from "@/components/aistudio/AiControl";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { appFontClass } from "@/lib/app-fonts";
import { getSettings } from "@/lib/settings";
import { getAllGarments } from "@/lib/tryon";

export const dynamic = "force-dynamic";

const T: Record<string, { kicker: string; title: string; lead: string; full: string; no: string }> = {
  it: { kicker: "Admin · HOV APP", title: "Pannello dell'app", lead: "Le stesse impostazioni di Admin › HOV APP sul sito: quello che salvi qui cambia subito anche lì, e viceversa.", full: "Apri il pannello completo", no: "Questa pagina è solo per gli amministratori." },
  en: { kicker: "Admin · HOV APP", title: "App dashboard", lead: "The same settings as Admin › HOV APP on the site: what you save here changes there at once, and the other way round.", full: "Open the full dashboard", no: "This page is for administrators only." },
  pl: { kicker: "Admin · HOV APP", title: "Panel aplikacji", lead: "Te same ustawienia co Admin › HOV APP na stronie: to, co zapiszesz tutaj, od razu zmienia się tam i odwrotnie.", full: "Otwórz pełny panel", no: "Ta strona jest tylko dla administratorów." },
};

/** /hovapp/admin: the HOV APP dashboard inside the app (phone, tablet, desktop), for admins only. */
export default async function HovAppAdmin({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params;
  const tab = (await searchParams).tab;
  setRequestLocale(locale);
  const t = T[locale] ?? T.en!;
  const { d, allowed, supabase, role, profile, user } = await getAdmin();
  if (!user || !allowed("hovapp")) {
    return (
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <Icon name="lock" className="mx-auto h-8 w-8 text-[color:var(--app-glow)]" />
        <p className="mt-4 font-display text-2xl">{t.no}</p>
        <Link href="/hovapp" className="mt-6 inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-[10px] tracking-[0.2em] uppercase">← HOV APP</Link>
      </div>
    );
  }
  const [s, g, o, m] = await Promise.all([
    getSettings(),
    getAllGarments(),
    supabase.from("app_orders").select("id, user_id, email, kind, credits, amount_pln, method, status, created_at, paid_at, is_test").order("created_at", { ascending: false }).limit(200),
    supabase.from("app_profiles").select("id, email, display_name, locale, origin, credits, premium_until, sync_site, venus_sign, created_at").order("created_at", { ascending: false }).limit(500),
  ]);
  return (
    <div className="space-y-6">
      <header>
        <p className="text-[10px] tracking-[0.3em] text-[color:var(--app-gold)] uppercase">{t.kicker}</p>
        <h1 className="mt-2 font-display text-[clamp(2rem,6vw,3rem)] leading-[1]">{t.title}</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[color:var(--app-ink)]/70">{t.lead}</p>
        <Link href="/admin/hovapp" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-white/20 px-4 text-[10px] tracking-[0.18em] uppercase">{t.full} ↗</Link>
      </header>
      {allowed("ai") && <details className="rounded-3xl border border-white/10 bg-white/[0.02] p-4"><summary className="cursor-pointer font-display text-xl">✦ AI · House of Venus</summary><div className="mt-4"><AiQuick ai={s.ai} vision={s.vision} /></div></details>}
      <div className="hov-app-admin">
        <HovAppManager inApp startTab={tab ?? "design"} fontClass={appFontClass} initial={{ brand: s.appBrand, features: s.features, app: s.hovApp, plans: s.appPlans, areas: s.appAreas, promo: s.appPromo, offline: s.appOffline, files: s.files, garments: g.list, saved: g.saved, providers: s.authProviders, testMode: s.testMode, myEmail: profile?.email ?? user?.email ?? "", admin: role === "admin", orders: (o.data ?? []) as AdminAppOrder[], members: (m.data ?? []) as AdminAppMember[] }} savedLabel={d.common.saved} errorLabel={d.common.error} eurRate={s.fx.eur_pln} />
      </div>
    </div>
  );
}
