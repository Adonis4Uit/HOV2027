import { minorSlug, RANKS, SUITS } from "@/lib/minor";
import { minorBase } from "@/lib/minor-server";
import { getSettings, savedFeatures } from "@/lib/settings";
import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { OracleEditor } from "@/components/admin/OracleEditor";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import type { Deck } from "@/lib/decks";

export const dynamic = "force-dynamic";

export default async function AdminOracle({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("oracle")) return <NoAccess text={d.common.noAccess} />;
  const [{ data }, { data: decks }] = await Promise.all([
    supabase.from("site_content").select("key, value"),
    supabase.from("tarot_decks").select("*").order("sort").order("slug"),
  ]);
  const patches = Object.fromEntries((data ?? []).map((r) => [r.key, r.value as Record<string, unknown>]));
  const minor = Object.fromEntries(SUITS.flatMap((s) => RANKS.map((r) => [minorSlug(s, r), { pl: minorBase(s, r, "pl"), en: minorBase(s, r, "en"), it: minorBase(s, r, "it") }])));
  const s = await getSettings();
  return (
    <>
      <PageHead title={d.oracle.title} lead={d.oracle.lead} />
      <OracleEditor patches={patches} minor={minor} d={d} decks={(decks ?? []) as Deck[]} rooms={s.tarotRooms} sheets={s.readingRooms} decksLimit={s.decksLimit} cardBack={s.cardBack} features={await savedFeatures()} />
    </>
  );
}
