import { setRequestLocale } from "next-intl/server";
import { FeaturesEditor } from "@/components/admin/FeaturesEditor";
import { MendSheet } from "@/components/admin/MendSheet";
import { NoAccess } from "@/components/admin/NoAccess";
import { Card, PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { savedFeatures } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T: Record<string, [string, string, string]> = {
  pl: ["House of Venus nie prowadzi teraz krawiectwa. Wszystko, co dotyczy napraw i przeróbek, jest tutaj razem i wyłączone. Włącz tylko to, czego potrzebujesz.", "Co zostaje na stronie", "Ogólne porady w Pielęgnacji (jak prać, co zrobić ze zmechaceniem) zostają, bo klientka robi to sama w domu. Kategoria sklepu «Krawiectwo» to garnitury i żakiety, nie usługa."],
  en: ["House of Venus offers no tailoring for now. Everything about mending and alterations is here together, and switched off. Turn on only what you need.", "What stays on the site", "The general advice in Care (how to wash, what to do with pilling) stays, because the client does it herself at home. The shop category «Tailoring» means suits and jackets, not a service."],
  it: ["House of Venus per ora non fa sartoria. Tutto quello che riguarda rammendi e modifiche è raccolto qui, ed è spento. Accendi solo quello che ti serve.", "Che cosa resta sul sito", "I consigli generali della Cura (come lavare, che cosa fare con i pallini) restano, perché la cliente li segue da sola a casa. La categoria del negozio «Sartoria» indica completi e giacche, non un servizio."],
};

/** Admin › Tailoring (owner, 27/12/2026): everything about mending in one place, all off until he wants it. */
export default async function AdminTailoring({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("tailoring")) return <NoAccess text={d.common.noAccess} />;
  const f = await savedFeatures(), t = T[locale] ?? T.en!;
  return (
    <>
      <PageHead title={(d.nav as Record<string, string>).tailoring ?? "Tailoring"} lead={t[0]} />
      <div className="space-y-6">
        <FeaturesEditor initial={f} only={["tailoring"]} />
        {f.mendSheet && <MendSheet />}
        <Card title={t[1]}><p className="max-w-3xl text-[15px] leading-relaxed">{t[2]}</p></Card>
      </div>
    </>
  );
}
