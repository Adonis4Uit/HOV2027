import { ReadingStats } from "@/components/admin/ReadingStats";
import { getAdmin } from "@/lib/admin";
import { getDesks } from "@/lib/desk-server";
import { DeskHead, l } from "../kit";

const T = { t: l("Moje liczby", "My figures", "Le mie statistiche"), d: l("Odczyty napisane przez Ciebie, ile czasu zajęły i które osoby prosiły o nie najczęściej.", "The readings you wrote, how long they took and which kinds were asked for most.", "Le letture che hai scritto, quanto tempo hanno richiesto e quali vengono chieste di più.") };
export default async function StatsPage() {
  const { supabase, user, lang } = await getDesks(), { d } = await getAdmin();
  const { data } = await supabase.from("readings").select("number, kind, status, price, currency, created_at, body, body_at, written_by, is_test").eq("written_by", user!.id).order("created_at", { ascending: false }).limit(1000);
  const rows = (data ?? []) as { number: number; kind: string; status: string; price: number; currency: string; created_at: string; body: string | null; body_at: string | null; written_by: string | null; is_test: boolean | null }[];
  return (
    <div>
      <DeskHead title={T.t[lang]} lead={T.d[lang]} />
      <ReadingStats now={new Date().toISOString()} kinds={d.readings.kinds as Record<string, string>} names={{}} rows={rows.map((r) => ({ number: r.number, kind: r.kind, status: r.status, price: Number(r.price), currency: r.currency, created: r.created_at, done: r.body ? (r.body_at ?? r.created_at) : null, words: r.body ? r.body.replace(/<[^>]+>|[#*_>`]/g, " ").trim().split(/\s+/).length : 0, by: r.written_by, test: !!r.is_test }))} />
    </div>
  );
}
