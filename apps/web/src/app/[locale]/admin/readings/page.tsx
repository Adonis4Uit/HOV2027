import { getFormatter, setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { ReadingStats } from "@/components/admin/ReadingStats";
import { getSettings } from "@/lib/settings";
import { GiftReading } from "@/components/admin/GiftReading";
import { ReadingRow } from "@/components/admin/ReadingRow";
import { Empty, PageHead } from "@/components/admin/ui";
import { cityById } from "@/lib/cities";
import { signNames } from "@/lib/i18n-helpers";
import { libSheets } from "@/lib/library";
import { pickLang } from "@/lib/tarot";
import { openSpreads } from "@/lib/tarot-rooms";
import { getAdmin } from "@/lib/admin";
import { ReadingQueue } from "@/components/desk/reader/ReadingQueue";
import { readingQueue } from "@/lib/reading-queue";

export default async function AdminReadings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("readings")) return <NoAccess text={d.common.noAccess} />;
  const fmt = await getFormatter(), queue = await readingQueue();
  // `profiles!…user_id…`: a reading points at two profiles, the client and who wrote it (written_by).
  // `*`: gifted_by, voice_path and voice_secs are read as soon as the database has them. The gifts have their own limit: a group can be 500 people.
  const pick = () => supabase.from("readings").select("*, profiles!readings_user_id_fkey(email, full_name)").order("created_at", { ascending: false });
  const [{ data: bought }, { data: free }, { features, tarotRooms }, { signs }] = await Promise.all([
    pick().gt("price", 0).limit(300),
    pick().eq("price", 0).limit(60),
    getSettings(),
    signNames(),
  ]);
  const data = [...(bought ?? []), ...(free ?? [])].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const L = pickLang(locale), table = features.astroTable === false ? undefined : { cards: libSheets(L, signs).filter((x) => x.group === "tarot").map((x) => x.name), spreads: (["classic", "couture"] as const).flatMap((r) => (tarotRooms[r].on ? openSpreads(tarotRooms, r).filter((x) => !x.grow).map((x) => ({ id: x.id, room: r, name: x.name[L], n: x.pos.length, duo: !!x.duo })) : [])) };
  const when = (x: string) => fmt.dateTime(new Date(x), { dateStyle: "medium" }), kindNames = d.readings.kinds as Record<string, string>;
  const writers = [...new Set((data ?? []).map((r) => r.written_by as string | null).filter((x): x is string => !!x))];
  const { data: names } = writers.length ? await supabase.from("profiles").select("id, full_name, email").in("id", writers) : { data: [] };
  return (
    <>
      <PageHead title={d.readings.title} lead={d.readings.lead} />
      {features.readingQueue !== false && !!queue.rows.length && <section className="mb-8 [--desk:#4A1732]"><h2 className="mb-1 font-display text-[1.7rem] leading-tight">{({ pl: "Do napisania", en: "To be written", it: "Da scrivere" } as Record<string, string>)[L]}</h2><ReadingQueue {...queue}/></section>}
      {features.readingStats !== false && !!data?.length && (
        <ReadingStats now={new Date().toISOString()} kinds={d.readings.kinds as Record<string, string>} names={Object.fromEntries((names ?? []).map((n) => [n.id, n.full_name || n.email || ""]))}
          rows={data.filter((r) => !r.gifted_by).map((r) => ({ number: r.number, kind: r.kind, status: r.status, price: Number(r.price), currency: r.currency, created: r.created_at, done: r.body ? ((r.body_at as string | null) ?? r.created_at) : null, words: r.body ? r.body.replace(/<[^>]+>|[#*_>`]/g, " ").trim().split(/\s+/).length : 0, by: r.written_by as string | null, test: !!r.is_test }))} />
      )}
      {features.readingGift !== false && <GiftReading kinds={kindNames} signs={signs} />}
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
                r={{ who, past, ask: r.note ?? "", test: !!r.is_test, gift: !!r.gifted_by, voice: features.readingVoice === false ? undefined : { path: (r.voice_path as string | null | undefined) ?? null, secs: (r.voice_secs as number | null | undefined) ?? null }, id: r.id, number: r.number, kind: r.kind, status: r.status, price: fmt.number(Number(r.price), { style: "currency", currency: r.currency, maximumFractionDigits: 0 }), email: r.contact_email || p?.email || "", name: p?.full_name ?? "", subject: [s.name, s.date, s.time, s.city, s.lang ? `⟶ ${String(s.lang).toUpperCase()}` : "", r.note ? `“${r.note}”` : ""].filter(Boolean).join(" · "), date: fmt.dateTime(new Date(r.created_at), { dateStyle: "medium" }), note: r.astrologer_note ?? "", body: (r as { body?: string | null }).body ?? "", lang: String(s.lang ?? "") }}
                d={{ kinds: d.readings.kinds, status: d.status, markPaid: d.readings.markPaid, markCancelled: d.readings.markCancelled, note: d.readings.note, save: d.common.save, saved: d.common.saved }}
              />
            );
          })}
        </ul>
      )}
    </>
  );
}
