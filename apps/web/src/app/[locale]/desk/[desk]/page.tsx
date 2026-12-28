import { setRequestLocale } from "next-intl/server";
import { DeskHome } from "@/components/desk/DeskHome";
import { redirect } from "@/i18n/navigation";
import { getDesks } from "@/lib/desk-server";
import { normalizeMediaPicks } from "@/lib/media-picks";
import { getUiMedia } from "@/lib/site-media";

export default async function DeskPage({ params }: { params: Promise<{ locale: string; desk: string }> }) {
  const { locale, desk } = await params;
  setRequestLocale(locale);
  const { supabase, mine, lang, profile, role } = await getDesks(), d = mine.find((x) => x.id === desk);
  if (!d) return redirect({ href: "/desk", locale });
  const [{ data }, media, { data: mp }] = await Promise.all([supabase.rpc("desk_todo" as never), getUiMedia(), supabase.from("site_settings").select("value").eq("key", "media_picks").maybeSingle()]);
  return <DeskHome own={role === "admin"} old={normalizeMediaPicks((mp as { value?: unknown } | null)?.value).old[`desk.${d.id}`]} desk={d} cover={media[`desk.${d.id}`]} todo={((data as Record<string, Record<string, number>> | null) ?? {})[d.id] ?? {}} lang={lang} name={((profile as { full_name?: string | null } | null)?.full_name ?? "").trim().split(/\s+/)[0] ?? ""} />;
}
