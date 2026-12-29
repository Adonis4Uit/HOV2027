import { setRequestLocale } from "next-intl/server";
import { MonthEditor } from "@/components/admin/MonthEditor";
import { NoAccess } from "@/components/admin/NoAccess";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { type PieceI18n, pieceText } from "@/lib/piece-i18n";
import { getSettings } from "@/lib/settings";
import { isScopeRole } from "@/lib/team";

export const dynamic = "force-dynamic";
const T: Record<string, [string, string, string]> = { pl: ["Rzecz miesiąca", "Jedna rzecz opowiedziana na długiej, pięknej stronie. Przykład na styczeń jest już gotowy.", "Rzeczy"], en: ["The piece of the month", "One piece told on a long, beautiful page. The example for January is ready.", "Pieces"], it: ["Il capo del mese", "Un capo raccontato in una pagina lunga e bella. L'esempio di gennaio è già pronto.", "Capi"] };
/** Admin › Pieces › Piece of the month (H41). */
export default async function AdminPieceMonth({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { supabase, d, allowed, role } = await getAdmin(), s = await getSettings(), t = T[locale] ?? T.en!;
  if (!allowed("products")) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("products").select("id, slug, title, i18n, images, price, category, status").neq("status", "draft").order("sort").limit(1000), rows = data ?? [];
  return <><PageHead title={t[0]} lead={t[1]} action={<Link href="/admin/products" className={btnGhost}>{t[2]}</Link>} /><MonthEditor initial={s.pieceMonth} slugs={Object.fromEntries(rows.map((r) => [r.id, r.slug]))} pieces={rows.map((r) => ({ id: r.id, title: pieceText("title", r.title, r.i18n as PieceI18n | null, locale as "it"), image: r.images?.[0] ?? null, category: r.category, price: Number(r.price), status: r.status })) as never} ai={!isScopeRole(role)} /></>;
}
