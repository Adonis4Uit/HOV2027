import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PhotoSeries } from "@/components/admin/PhotoSeries";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getAdmin } from "@/lib/admin";
import { type PieceI18n, pieceText } from "@/lib/piece-i18n";

export const dynamic = "force-dynamic";
const T: Record<string, string[]> = { pl: ["Zdjęcia w serii", "Dwadzieścia zdjęć na raz, już podzielonych na rzeczy.", "Rzeczy"], en: ["Photos in series", "Twenty photos at once, already divided by piece.", "Pieces"], it: ["Foto in serie", "Venti foto insieme, già divise per capo.", "Capi"] };
/** Admin › products/series (N102, block H). */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(), t = T[locale] ?? T.en!;
  if (!allowed("products") || (await getSettings()).features.photoSeries === false) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("products").select("id, title, i18n, images, price, category, status").neq("status", "sold").order("created_at", { ascending: false }).limit(1000);
  const pieces = (data ?? []).map((r) => ({ id: r.id, title: pieceText("title", r.title, r.i18n as PieceI18n | null, locale as "it"), status: r.status, price: Number(r.price), sale: null, image: r.images?.[0] ?? "", category: r.category ?? "" }));
  return <><PageHead title={t[0]!} lead={t[1]!} action={<Link href="/admin/products" className={btnGhost}>{t[2]}</Link>} /><PhotoSeries pieces={pieces} /></>;
}
