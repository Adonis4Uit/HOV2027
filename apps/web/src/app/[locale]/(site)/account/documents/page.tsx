import { MyArchive } from "@/components/account/MyArchive";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { DocumentsList, type Doc } from "@/components/account/DocumentsList";
import { gl } from "@/lib/gen";
import { getSettings } from "@/lib/settings";
import { pieceNames } from "@/lib/catalog";
import { getSession } from "@/lib/supabase/server";

/** Account › My documents: reports, readings and orders (with their PDF) in one searchable list (idea 23). */
export default async function DocumentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [{ supabase, user }, t, ta, tr, fmt, s] = await Promise.all([getSession(), getTranslations("Documents"), getTranslations("Account"), getTranslations("Readings.kinds"), getFormatter(), getSettings()]);
  const uid = user?.id ?? "";
  const [{ data: reps }, { data: reads }, { data: ords }] = await Promise.all([
    supabase.from("gen_orders").select("id, number, product, status, title, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(200),
    supabase.from("readings").select("id, number, kind, status, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(200),
    supabase.from("orders").select("id, number, status, created_at, order_items(slug, title)").eq("user_id", uid).order("created_at", { ascending: false }).limit(200),
  ]);
  const names = await pieceNames(locale), day = (iso: string) => fmt.dateTime(new Date(iso), { dateStyle: "medium" });
  const st = (x: string) => { try { return ta(`status.${x}` as "status.paid"); } catch { return x; } };
  const docs: Doc[] = [
    ...((reps ?? []) as { id: string; number: number; product: string; status: string; title: string | null; created_at: string }[]).map((r) => ({ id: r.id, kind: "report" as const, title: r.title || gl(s.gen.products[r.product]?.title, locale) || r.product, number: String(r.number), date: r.created_at, dateLabel: day(r.created_at), href: `/account/reports/${r.id}`, status: r.status === "ready" ? "✓" : "…" })),
    ...((reads ?? []) as { id: string; number: number; kind: string; status: string; created_at: string }[]).map((r) => ({ id: r.id, kind: "reading" as const, title: tr(`${r.kind}.title` as "matrix.title"), number: String(r.number), date: r.created_at, dateLabel: day(r.created_at), href: ["paid", "delivered"].includes(r.status) ? `/readings/view/${r.id}` : "/account/readings", status: st(r.status) })),
    ...((ords ?? []) as { id: string; number: number; status: string; created_at: string; order_items: { slug: string | null; title: string }[] }[]).map((o) => ({ id: o.id, kind: "order" as const, title: o.order_items.map((i) => names.of(i.slug, i.title)).join(" · ") || `#${o.number}`, number: String(o.number), date: o.created_at, dateLabel: day(o.created_at), href: `/account/orders#o-${o.number}`, status: st(o.status) })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="space-y-12">
      <DocumentsList docs={docs} labels={{ search: t("search"), all: t("all"), kinds: { report: t("report"), reading: t("reading"), order: t("order") }, none: t("none"), open: t("open") }} />
      <SiteDeck><MyArchive /></SiteDeck>
    </div>
  );
}
