import { getFormatter, setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { ReadingRow } from "@/components/admin/ReadingRow";
import { Empty, PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";

export default async function AdminReadings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("readings")) return <NoAccess text={d.common.noAccess} />;
  const fmt = await getFormatter();
  const { data } = await supabase.from("readings").select("id, number, kind, status, price, currency, subject, created_at, astrologer_note, body, contact_email, note, is_test, profiles(email, full_name)").order("created_at", { ascending: false }).limit(300);
  return (
    <>
      <PageHead title={d.readings.title} lead={d.readings.lead} />
      {!data?.length ? (
        <Empty>{d.common.none}</Empty>
      ) : (
        <ul className="divide-y divide-black/5 rounded-xl border border-black/[0.06] bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">
          {data.map((r) => {
            const p = (Array.isArray(r.profiles) ? r.profiles[0] : r.profiles) as { email: string; full_name: string } | null;
            const s = (r.subject ?? {}) as Record<string, string>;
            return (
              <ReadingRow
                key={r.id}
                r={{ test: !!r.is_test, id: r.id, number: r.number, kind: r.kind, status: r.status, price: fmt.number(Number(r.price), { style: "currency", currency: r.currency, maximumFractionDigits: 0 }), email: r.contact_email || p?.email || "", name: p?.full_name ?? "", subject: [s.name, s.date, s.time, s.city, s.lang ? `⟶ ${String(s.lang).toUpperCase()}` : "", r.note ? `“${r.note}”` : ""].filter(Boolean).join(" · "), date: fmt.dateTime(new Date(r.created_at), { dateStyle: "medium" }), note: r.astrologer_note ?? "", body: (r as { body?: string | null }).body ?? "", lang: String(s.lang ?? "") }}
                d={{ kinds: d.readings.kinds, status: d.status, markPaid: d.readings.markPaid, markCancelled: d.readings.markCancelled, note: d.readings.note, save: d.common.save, saved: d.common.saved }}
              />
            );
          })}
        </ul>
      )}
    </>
  );
}
