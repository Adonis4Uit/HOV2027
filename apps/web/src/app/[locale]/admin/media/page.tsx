import { getTranslations, setRequestLocale } from "next-intl/server";
import { MediaOptimizer } from "@/components/admin/MediaOptimizer";
import { MediaManager } from "@/components/admin/MediaManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { MEDIA_SLOTS, SIGN_KEYS } from "@/lib/site-media";
import { normalizeMediaDefaults } from "@/lib/media-defaults";

export const dynamic = "force-dynamic";

export default async function AdminMedia({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("media")) return <NoAccess text={d.common.noAccess} />;
  const ts = await getTranslations("Signs");
  const { data } = await supabase.from("site_media").select("key, url");
  const overrides = Object.fromEntries((data ?? []).map((r) => [r.key, r.url as string]));
  const { data: def } = await supabase.from("site_settings").select("value").eq("key", "media_defaults").maybeSingle();
  return (
    <>
      <PageHead title={d.media.title} lead={d.media.lead} />
      <MediaOptimizer locale={locale} />
      <MediaManager slots={MEDIA_SLOTS} overrides={overrides} signNames={Object.fromEntries(SIGN_KEYS.map((s) => [s, ts(s)]))} d={d} defaults={normalizeMediaDefaults(def?.value)} />
    </>
  );
}
