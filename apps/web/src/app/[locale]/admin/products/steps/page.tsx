import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PieceStepsBoard } from "@/components/admin/PieceSteps";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { type PieceI18n, pieceText } from "@/lib/piece-i18n";
import type { StepsRow } from "@/lib/piece-steps";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T: Record<string, [string, string, string]> = { pl: ["Droga do sklepu", "Pięć kroków każdej nowej rzeczy: wyprana, sprawdzona, zmierzona, sfotografowana, opublikowana. Najdłużej czekające są na górze.", "Rzeczy"], en: ["The way to the shop", "The five steps of every new piece: washed, checked, measured, photographed, published. Those waiting longest come first.", "Pieces"], it: ["La strada verso il negozio", "I cinque passaggi di ogni capo nuovo: lavato, controllato, misurato, fotografato, pubblicato. In alto quelli che aspettano da più tempo.", "Capi"] };

/** Admin › Pieces › The way to the shop (G13, switch «pieceSteps»). */
export default async function AdminPieceSteps({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(), s = await getSettings(), t = T[locale] ?? T.en!;
  if (!allowed("products") || s.features.pieceSteps === false) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("products").select("id, title, i18n, images, status, created_at, measurements").eq("status", "draft").order("created_at").limit(500), ids = (data ?? []).map((r) => r.id), { data: rows } = ids.length ? await supabase.from("piece_steps" as never).select("product_id, steps, note, updated_at").in("product_id", ids) : { data: [] };
  return (
    <>
      <PageHead title={t[0]} lead={t[1]} action={<Link href="/admin/products" className={btnGhost}>{t[2]}</Link>} />
      <PieceStepsBoard rows={(rows ?? []) as unknown as StepsRow[]} pieces={(data ?? []).map((r) => ({ id: r.id, title: pieceText("title", r.title, r.i18n as PieceI18n | null, locale as "it"), image: r.images?.[0] ?? null, status: r.status, created_at: r.created_at, measurements: r.measurements, photos: r.images?.length ?? 0 }))} />
    </>
  );
}
