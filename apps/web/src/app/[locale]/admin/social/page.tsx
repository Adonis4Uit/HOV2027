import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { LinksCard } from "@/components/admin/LinksCard";
import { isScopeRole } from "@/lib/team";
import { SkyLinesCard } from "@/components/admin/SkyLinesCard";
import { SocialManager } from "@/components/admin/SocialManager";
import { PageHead } from "@/components/admin/ui";
import { skyDays } from "@/components/oracle/SkySentence";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { getSocialSettings, type SocialPost } from "@/lib/social";

const LEAD: Record<string, string> = {
  pl: "Instagram i TikTok House of Venus: linki do profili, posty pokazywane na stronie /social i w pasie na stronie głównej, synchronizacja z Instagramem.",
  en: "House of Venus's Instagram and TikTok: profile links, the posts shown on /social and in the home band, and the Instagram sync.",
  it: "Instagram e TikTok di House of Venus: link dei profili, i post mostrati su /social e nella fascia della home, la sincronizzazione con Instagram.",
};

export default async function AdminSocial({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, supabase, role } = await getAdmin();
  if (!allowed("social")) return <NoAccess text={d.common.noAccess} />;
  const [settings, posts, status, config, days] = await Promise.all([
    getSettings(),
    supabase.from("social_posts").select("id, network, url, kind, image, caption, posted_at, pinned, visible, sort, source, media, title, link").order("pinned", { ascending: false }).order("sort", { ascending: true }).order("posted_at", { ascending: false }).limit(200),
    supabase.rpc("admin_social_status"),
    getSocialSettings(),
    skyDays(),
  ]);
  return (
    <>
      <PageHead title={d.nav.social ?? "Social"} lead={LEAD[locale] ?? LEAD.en} />
      <LinksCard initial={settings.linksPage} on={settings.features.linksPage !== false} ai={!isScopeRole(role)} />
      <SkyLinesCard own={settings.skyLines.own} days={days} />
      <SocialManager contact={settings.contact} posts={(posts.data as SocialPost[]) ?? []} status={(status.data as never) ?? null} isAdmin={role === "admin"} config={config} />
    </>
  );
}
