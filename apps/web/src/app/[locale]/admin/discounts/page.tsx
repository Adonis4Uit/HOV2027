import { setRequestLocale } from "next-intl/server";
import { DiscountsManager, type DiscountRow } from "@/components/admin/DiscountsManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  pl: "Kody rabatowe, polecenia i nagrody: twórz, ustaw limity i daty, sprawdzaj użycia.",
  en: "Discount codes, referrals and rewards: create them, set limits and dates, follow their use.",
  it: "Codici sconto, inviti e premi: creali, imposta limiti e date, segui gli utilizzi.",
};

export default async function AdminDiscounts({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("discounts")) return <NoAccess text={d.common.noAccess} />;
  const [{ data: codes }, { data: red }, { data: ref }] = await Promise.all([
    supabase.from("discount_codes").select("*").order("created_at", { ascending: false }).limit(1000),
    supabase.from("discount_redemptions").select("code_id, amount, currency"),
    supabase.from("site_settings").select("value").eq("key", "referral").maybeSingle(),
  ]);
  const ids = [...new Set((codes ?? []).flatMap((c) => [c.owner_id, c.only_user]).filter(Boolean))] as string[];
  const { data: people } = ids.length ? await supabase.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const name = (id: string | null) => {
    const p = (people ?? []).find((x) => x.id === id);
    return p ? p.full_name || p.email : null;
  };
  const saved: Record<string, number> = {};
  for (const r of red ?? []) saved[r.code_id] = (saved[r.code_id] ?? 0) + Number(r.amount) * (r.currency === "EUR" ? 4.3 : 1);
  const rows: DiscountRow[] = (codes ?? []).map((c) => ({
    id: c.id, code: c.code, kind: c.kind, value: Number(c.value), min_subtotal: Number(c.min_subtotal), starts_at: c.starts_at, ends_at: c.ends_at,
    max_uses: c.max_uses, per_user: c.per_user, first_order_only: c.first_order_only, active: c.active, note: c.note ?? "",
    uses: c.uses, source: c.source, gift: (c as { gift?: { from?: string; to?: string } | null }).gift ?? null, owner_name: name(c.owner_id), only_name: name(c.only_user), saved: Math.round(saved[c.id] ?? 0), created_at: c.created_at,
  }));
  const r = (ref?.value ?? {}) as { enabled?: boolean; friend_percent?: number; owner_percent?: number };
  return (
    <>
      <PageHead title={d.nav.discounts} lead={LEAD[locale] ?? LEAD.en} />
      <DiscountsManager
        rows={rows}
        referral={{ enabled: r.enabled !== false, friend_percent: Number(r.friend_percent ?? 10), owner_percent: Number(r.owner_percent ?? 10) }}
        savedLabel={d.common.saved}
        errorLabel={d.common.error}
        canSettings={allowed("settings")}
      />
    </>
  );
}
