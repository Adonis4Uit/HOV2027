import "server-only";
import type { QueueRow } from "@/components/desk/reader/ReadingQueue";
import { getAdmin } from "./admin";

/** The paid readings without a text, with their deadline (seven days when nobody chose one). */
export async function readingQueue(): Promise<{ rows: QueueRow[]; uid: string; today: string }> {
  const { supabase, user, d } = await getAdmin(), kinds = d.readings.kinds as Record<string, string>;
  const [{ data }, { data: team }] = await Promise.all([
    supabase.from("readings").select("*, profiles!readings_user_id_fkey(full_name)").eq("status", "paid").is("body", null).order("created_at").limit(300),
    supabase.from("staff_cards" as never).select("user_id, name"),
  ]);
  const names = Object.fromEntries(((team ?? []) as { user_id: string; name: string }[]).map((x) => [x.user_id, x.name])), day = (x: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(x);
  const rows = ((data ?? []) as Record<string, unknown>[]).map((r) => {
    const s = (r.subject ?? {}) as Record<string, string>, p = (Array.isArray(r.profiles) ? r.profiles[0] : r.profiles) as { full_name?: string } | null, at = String(r.created_at);
    return { id: String(r.id), n: Number(r.number), kind: kinds[String(r.kind)] ?? String(r.kind), who: s.name || p?.full_name || "", ask: String(r.note ?? s.question ?? "").slice(0, 400), at, due: (r.due_on as string | null) ?? day(new Date(+new Date(at) + 7 * 86_400_000)), own: !!r.due_on, started: (r.started_at as string | null) ?? null, by: (r.taken_by as string | null) ?? null, byName: names[String(r.taken_by)] ?? "", test: !!r.is_test };
  });
  return { rows, uid: user?.id ?? "", today: day(new Date()) };
}
