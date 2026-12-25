import { setRequestLocale } from "next-intl/server";
import { HoldSettings } from "@/components/admin/HoldSettings";
import { LabManager, type LabRequest } from "@/components/admin/LabManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { ShopPerks } from "@/components/admin/ShopPerks";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "Gli esperimenti di stile di House of Venus: ruota del guardaroba, tensione, decani, profumo, palette, suono, luce, story, oggi, date night, certificati, misure, caccia al tesoro, permuta, club e capsula di compleanno. Ognuno si accende e si spegne qui.",
  en: "House of Venus's styling experiments: wardrobe wheel, tension, decans, scent, palette, sound, light, story, today, date night, certificates, measures, treasure hunt, trade-in, club and birthday capsule. Each one is switched here.",
  pl: "Stylowe eksperymenty House of Venus: koło garderoby, napięcie, dekany, zapach, paleta, dźwięk, światło, story, dziś, randka, certyfikaty, wymiary, poszukiwania, wymiana, klub i kapsuła urodzinowa. Każdy włącza się tutaj.",
};

export default async function AdminLab({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, supabase } = await getAdmin();
  if (!allowed("lab")) return <NoAccess text={d.common.noAccess} />;
  const [settings, { data }] = await Promise.all([getSettings(), supabase.from("house_requests").select("*").order("created_at", { ascending: false }).limit(300)]);
  const rows = (data as LabRequest[] | null) ?? [];
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const { data: people } = ids.length ? await supabase.from("profiles").select("id, email, full_name").in("id", ids) : { data: [] };
  const who = new Map((people ?? []).map((p) => [p.id as string, p]));
  return (
    <>
      <PageHead title="Venus Lab" lead={LEAD[locale] ?? LEAD.en} />
      <HoldSettings initial={settings.hold} />
      <ShopPerks look={settings.lookPrice} bag={settings.bagMail} club={settings.clubGifts} gifts={settings.pointGifts} feast={settings.signFeast} />
      <LabManager initial={settings.lab} requests={rows.map((r) => ({ ...r, email: who.get(r.user_id)?.email as string | null, name: who.get(r.user_id)?.full_name as string | null }))} />
    </>
  );
}
