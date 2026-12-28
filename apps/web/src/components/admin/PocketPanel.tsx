import { getAdmin } from "@/lib/admin";
import { PocketTiles } from "./PocketTiles";

/** The panel in the pocket (idea B40, switch «pocketPanel»): on the phone, four big things to do before anything else. */
export async function PocketPanel({ locale }: { locale: string }) {
  const { supabase, allowed } = await getAdmin();
  const orders = allowed("orders"), answers = allowed("inbox"), from = new Date(Date.now() - 30 * 864e5).toISOString();
  const count = { count: "exact" as const, head: true };
  const [send, qs, rq, sold] = await Promise.all([
    orders ? supabase.from("orders").select("id", count).eq("status", "paid").not("is_test", "is", true) : null,
    answers ? supabase.from("page_feedback").select("id", count).eq("status", "open").is("passage" as never, null) : null,
    answers ? supabase.from("house_requests").select("id", count).eq("status", "open") : null,
    orders ? supabase.from("orders").select("total, currency, fx_rate, created_at").in("status", ["paid", "shipped", "delivered"]).not("is_test", "is", true).gte("created_at", from).limit(2000) : null,
  ]);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  const sum = (ok: (at: Date) => boolean) => (sold?.data ?? []).filter((o) => ok(new Date(o.created_at as string))).reduce((s, o) => s + Number(o.total) * (o.currency === "EUR" ? Number(o.fx_rate) || 4.3 : 1), 0);
  return (
    <PocketTiles
      locale={locale}
      ship={orders ? (send?.count ?? 0) : null}
      reply={answers ? (qs?.count ?? 0) + (rq?.count ?? 0) : null}
      photo={allowed("products")}
      sales={orders ? [sum((d) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" }) === today), sum((d) => d.getTime() > Date.now() - 7 * 864e5), sum(() => true)] : null}
    />
  );
}
