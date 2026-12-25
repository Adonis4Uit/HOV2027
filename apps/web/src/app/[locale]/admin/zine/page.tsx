import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { ZineManager } from "@/components/admin/ZineManager";
import { getAdmin } from "@/lib/admin";
import { getZine } from "@/lib/zine-server";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "La rivista di House of Venus, a numeri: copertina, pagine (lettera, articoli, citazioni, look, elenchi, dodici segni, foto, ultima pagina), immagini e ogni testo in polacco, inglese e italiano. Pubblica un numero per renderlo visibile su /zine.",
  en: "The House of Venus magazine, in issues: cover, pages (letter, features, quotes, looks, lists, twelve signs, pictures, back page), pictures and every text in Polish, English and Italian. Publish an issue to show it on /zine.",
  pl: "Magazyn House of Venus w numerach: okładka, strony (list, artykuły, cytaty, looki, listy, dwanaście znaków, zdjęcia, ostatnia strona), zdjęcia i każdy tekst po polsku, angielsku i włosku. Opublikuj numer, aby był widoczny na /zine.",
};

export default async function AdminZine({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("zine")) return <NoAccess text={d.common.noAccess} />;
  return (
    <>
      <PageHead title="Zine" lead={LEAD[locale] ?? LEAD.en} />
      <ZineManager initial={await getZine()} />
    </>
  );
}
