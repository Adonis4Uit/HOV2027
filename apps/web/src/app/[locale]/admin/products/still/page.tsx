import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { STILL_TEXT, StillList } from "@/components/admin/StillList";
import { btnGhost, Empty, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { type PieceI18n, pieceMissing, pieceText } from "@/lib/piece-i18n";
import { getSettings } from "@/lib/settings";
import { type Interest, stillPieces, type StillRow } from "@/lib/still-pieces";

export const dynamic = "force-dynamic";

/** Admin › Pieces › Still in the window (idea 48, switch «stillPieces»). */
export default async function AdminStill({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ d?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(), s = await getSettings();
  if (!allowed("products") || s.features.stillPieces === false) return <NoAccess text={d.common.noAccess} />;
  const span = (await searchParams).d === "90" ? 90 : 30, t = STILL_TEXT[locale as "it"] ?? STILL_TEXT.en;
  const [{ data: rows }, { data: seen }] = await Promise.all([supabase.from("products").select("*").eq("status", "available").limit(1000), supabase.rpc("piece_interest" as never, { p_days: span } as never)]);
  const list = (rows ?? []).map((r) => ({ ...r, title: pieceText("title", r.title, r.i18n as PieceI18n | null, locale as "it") }));
  const all = stillPieces(list as StillRow[], (seen ?? []) as unknown as Interest[], (r) => !!(r as unknown as { i18n?: unknown }).i18n && pieceMissing(r as never).length > 0);
  return (
    <>
      <PageHead title={t.title} lead={t.lead} action={<Link href="/admin/products" className={btnGhost}>{t.all}</Link>} />
      {all.length ? <StillList all={all} span={span} locale={locale} /> : <Empty>{d.common.none}</Empty>}
    </>
  );
}
