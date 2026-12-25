import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PhotoReport } from "@/components/admin/PhotoCheck";
import { btnGhost, Empty, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { PHOTO_PAGE } from "@/lib/photo-check";
import { type PieceI18n, pieceText } from "@/lib/piece-i18n";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** Admin › Pieces › Photo check (idea B45, switch «photoCheck»). */
export default async function AdminPhotos({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(), s = await getSettings();
  if (!allowed("products") || s.features.photoCheck === false) return <NoAccess text={d.common.noAccess} />;
  const t = PHOTO_PAGE[locale as "it"] ?? PHOTO_PAGE.en;
  const { data } = await supabase.from("products").select("id, title, i18n, images").in("status", ["available", "reserved", "draft"]).order("sort").order("created_at", { ascending: false }).limit(600);
  const pieces = (data ?? []).map((r) => ({ id: r.id as string, title: pieceText("title", r.title, r.i18n as PieceI18n | null, locale as "it"), images: [...new Set((r.images ?? []) as string[])] }));
  return (
    <>
      <PageHead title={t.title} lead={t.lead} action={<Link href="/admin/products" className={btnGhost}>{t.all}</Link>} />
      {pieces.length ? <PhotoReport pieces={pieces} /> : <Empty>{d.common.none}</Empty>}
    </>
  );
}
