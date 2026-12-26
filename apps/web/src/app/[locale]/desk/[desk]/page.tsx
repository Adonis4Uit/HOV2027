import { setRequestLocale } from "next-intl/server";
import { DeskHome } from "@/components/desk/DeskHome";
import { redirect } from "@/i18n/navigation";
import { getDesks } from "@/lib/desk-server";
import { getUiMedia } from "@/lib/site-media";

export default async function DeskPage({ params }: { params: Promise<{ locale: string; desk: string }> }) {
  const { locale, desk } = await params;
  setRequestLocale(locale);
  const { supabase, mine, lang, profile } = await getDesks(), d = mine.find((x) => x.id === desk);
  if (!d) return redirect({ href: "/desk", locale });
  const [{ data }, media] = await Promise.all([supabase.rpc("desk_todo" as never), getUiMedia()]);
  return <DeskHome desk={d} cover={media[`desk.${d.id}`]} todo={((data as Record<string, Record<string, number>> | null) ?? {})[d.id] ?? {}} lang={lang} name={((profile as { full_name?: string | null } | null)?.full_name ?? "").trim().split(/\s+/)[0] ?? ""} />;
}
