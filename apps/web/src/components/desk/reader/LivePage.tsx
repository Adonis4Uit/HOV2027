import { LiveTable } from "@/components/live/LiveTable";
import { getDesks } from "@/lib/desk-server";
import { liveKit } from "@/lib/live-server";
import { getSettings } from "@/lib/settings";
import { STAFF_COLS, type StaffCard } from "@/lib/staff";
import { tableKit } from "@/lib/table-kit";
import { DeskHead, l } from "../kit";
import { LiveDesk } from "./LiveDesk";

const T = { t: l("Stół na żywo", "Live table", "Tavolo dal vivo"), d: l("Klientka tasuje, przekłada i wybiera karty u siebie, a Ty widzisz to w tej samej chwili i piszesz.", "The client shuffles, cuts and chooses the cards on her side; you see it at the same moment and write.", "La cliente mescola, taglia e sceglie le carte da lei; tu vedi tutto nello stesso momento e scrivi.") };
export default async function LivePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { supabase, user, lang } = await getDesks(), code = ((await searchParams).t ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  if (code) { const [kit, tool, s, { data: p }] = await Promise.all([liveKit(lang), tableKit(lang), getSettings(), supabase.from("admin_prefs").select("phrases").eq("user_id", user!.id).maybeSingle()]); return <LiveTable code={code} {...kit} leave="/desk/reader/live" tools={{ spreads: tool.spreads, cards: tool.cards, ai: s.ai.on !== false && s.features.liveDraft !== false, phrases: s.livePhrases, mine: (p as { phrases?: unknown } | null)?.phrases }} />; }
  const [{ data }, { data: p }] = await Promise.all([supabase.from("staff_cards" as never).select(STAFF_COLS).eq("user_id", user!.id).maybeSingle(), supabase.from("admin_prefs").select("live_off" as never).eq("user_id", user!.id).maybeSingle()]);
  return <div><DeskHead title={T.t[lang]} lead={T.d[lang]} /><LiveDesk card={(data as StaffCard | null) ?? null} off={(p as { live_off?: boolean } | null)?.live_off === true} /></div>;
}
