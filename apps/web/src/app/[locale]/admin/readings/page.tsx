import { getFormatter, setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { ReadingStats } from "@/components/admin/ReadingStats";
import { getSettings } from "@/lib/settings";
import { ReadingRow } from "@/components/admin/ReadingRow";
import { Empty, PageHead } from "@/components/admin/ui";
import { cityById } from "@/lib/cities";
import { signNames } from "@/lib/i18n-helpers";
import { libSheets } from "@/lib/library";
import { pickLang } from "@/lib/tarot";
import { openSpreads } from "@/lib/tarot-rooms";
import { getAdmin } from "@/lib/admin";

export default async function AdminReadings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("readings")) return <NoAccess text={d.common.noAccess} />;
  const fmt = await getFormatter();
  // `profiles!…user_id…`: a reading points at two profiles, the client and who wrote it (written_by).
  const [{ data }, { features, tarotRooms }, { signs }] = await Promise.all([
    supabase.from("readings").select("id, number, kind, status, price, currency, subject, created_at, user_id, astrologer_note, body, body_at, written_by, contact_email, note, is_test, profiles!readings_user_id_fkey(email, full_name)").order("created_at", { ascending: false }).limit(300),
    getSettings(),
    signNames(),
  ]);
  const L = pickLang(locale), table = features.astroTable === false ? undefined : { cards: libSheets(L, signs).filter((x) => x.group === "tarot").map((x) => x.name), spreads: (["classic", "couture"] as const).flatMap((r) => (tarotRooms[r].on ? openSpreads(tarotRooms, r).filter((x) => !x.grow).map((x) => ({ id: x.id, room: r, name: x.name[L], n: x.pos.length, duo: !!x.duo })) : [])) };
  const when = (x: string) => fmt.dateTime(new Date(x), { dateStyle: "medium" }), kindNames = d.readings.kinds as Record<string, string>;
  const writers = [...new Set((data ?? []).map((r) => r.written_by as string | null).filter((x): x is string => !!x))];
  const { data: names } = writers.length ? await supabase.from("profiles").select("id, full_name, email").in("id", writers) : { data: [] };
  return (
    <>
      <PageHead title={d.readings.title} lead={d.readings.lead} />
      {features.readingStats !== false && !!data?.length && (
        <ReadingStats now={new Date().toISOString()} kinds={d.readings.kinds as Record<string, string>} names={Object.fromEntries((names ?? []).map((n) => [n.id, n.full_name || n.email || ""]))}
          rows={data.map((r) => ({ number: r.number, kind: r.kind, status: r.status, price: Number(r.price), currency: r.currency, created: r.created_at, done: r.body ? ((r.body_at as string | null) ?? r.created_at) : null, words: r.body ? r.body.replace(/<[^>]+>|[#*_>`]/g, " ").trim().split(/\s+/).length : 0, by: r.written_by as string | null, test: !!r.is_test }))} />
      )}
      {!data?.length ? (
        <Empty>{d.common.none}</Empty>
      ) : (
        <ul className="divide-y divide-black/5 rounded-xl border border-black/[0.06] bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">
          {data.map((r) => {
            const p = (Array.isArray(r.profiles) ? r.profiles[0] : r.profiles) as { email: string; full_name: string } | null;
            const s = (r.subject ?? {}) as Record<string, string>, city = s.cityId ? cityById(Number(s.cityId)) : null;
            const who = { name: s.name || p?.full_name || "", date: /^\d{4}-\d{2}-\d{2}$/.test(s.date ?? "") ? s.date! : "", time: city && /^\d{2}:\d{2}$/.test(s.time ?? "") ? s.time! : "", city: city ? { id: city.id, name: city.name, country: city.country, region: city.region, timeZone: city.timeZone } : null };
            const past = data.filter((x) => x.id !== r.id && x.user_id && x.user_id === r.user_id && x.status !== "cancelled" && x.created_at < r.created_at).map((x) => ({ number: x.number, kind: kindNames[x.kind] ?? x.kind, date: when(x.created_at), written: !!x.body }));
            return (
              <ReadingRow
                key={r.id}
                table={table}
                r={{ who, past, ask: r.note ?? "", test: !!r.is_test, id: r.id, number: r.number, kind: r.kind, status: r.status, price: fmt.number(Number(r.price), { style: "currency", currency: r.currency, maximumFractionDigits: 0 }), email: r.contact_email || p?.email || "", name: p?.full_name ?? "", subject: [s.name, s.date, s.time, s.city, s.lang ? `⟶ ${String(s.lang).toUpperCase()}` : "", r.note ? `“${r.note}”` : ""].filter(Boolean).join(" · "), date: fmt.dateTime(new Date(r.created_at), { dateStyle: "medium" }), note: r.astrologer_note ?? "", body: (r as { body?: string | null }).body ?? "", lang: String(s.lang ?? "") }}
                d={{ kinds: d.readings.kinds, status: d.status, markPaid: d.readings.markPaid, markCancelled: d.readings.markCancelled, note: d.readings.note, save: d.common.save, saved: d.common.saved }}
              />
            );
          })}
        </ul>
      )}
    </>
  );
}
