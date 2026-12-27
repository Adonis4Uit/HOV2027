import { PhrasePage } from "@/components/admin/AdminPhrases";
import { OftenPhrases } from "./OftenPhrases";
import { getDesks } from "@/lib/desk-server";

export default async function PhrasesPage() {
  const { supabase, user, lang } = await getDesks(), { data } = await supabase.from("admin_prefs").select("phrases").eq("user_id", user!.id).maybeSingle();
  return <><PhrasePage uid={user!.id} first={(data as { phrases?: unknown } | null)?.phrases ?? null} lang={lang} /><OftenPhrases /></>;
}
