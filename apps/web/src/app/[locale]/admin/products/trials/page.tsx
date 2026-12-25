import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { TrialsManager } from "@/components/admin/TrialsManager";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { pieceKeys } from "@/lib/piece-words";
import { getSettings } from "@/lib/settings";
import type { Count } from "@/lib/trials";

export const dynamic = "force-dynamic";
const T = {
  pl: { title: "Dwie wersje", lead: "Dwa tytuły albo dwa zdjęcia tej samej rzeczy: strona mówi, które działa lepiej.", back: "Wszystkie rzeczy" },
  en: { title: "Two versions", lead: "Two titles or two photos of the same piece: the site says which works better.", back: "All the pieces" },
  it: { title: "Due versioni", lead: "Due titoli o due foto dello stesso capo: il sito dice quale funziona meglio.", back: "Tutti i capi" },
};
/** Admin › Products › Two versions (C47, switch «pieceTrials»). */
export default async function AdminTrials({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(), s = await getSettings(), t = T[locale as "it"] ?? T.en;
  if (!allowed("products") || s.features.pieceTrials === false) return <NoAccess text={d.common.noAccess} />;
  const [{ data: rows }, { data: st }] = await Promise.all([supabase.from("products").select("*").eq("status", "available").order("sort"), supabase.from("trial_stats" as never).select("trial, variant, seen, goal").limit(5000)]);
  const counts: Record<string, { a: Count; b: Count }> = {};
  for (const x of (st ?? []) as unknown as { trial: string; variant: "a" | "b"; seen: number; goal: number }[]) { const c = (counts[x.trial] ??= { a: { seen: 0, goal: 0 }, b: { seen: 0, goal: 0 } })[x.variant]; c.seen += x.seen; c.goal += x.goal; }
  return (
    <>
      <PageHead title={t.title} lead={t.lead} action={<Link href="/admin/products" className={btnGhost}>{t.back}</Link>} />
      <TrialsManager initial={s.trials} counts={counts} pieces={(rows ?? []).map((r) => ({ id: r.id, slug: r.slug, title: r.title, images: r.images ?? [], keys: pieceKeys({ ...r, venus: r.venus ?? [] } as never) }))} />
    </>
  );
}
