import { FilesOverview } from "@/components/admin/FilesOverview";
import { setRequestLocale } from "next-intl/server";
import { FileManager } from "@/components/admin/FileManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD = {
  pl: "Wszystkie pliki domu: serwer strony (foldery, szybki dostęp) i Supabase Storage. Wybierz, gdzie zapisywać nowe pliki, przenieś stare bez duplikatów, pobieraj ZIP i udostępniaj.",
  en: "Every file of the house: the site server (folders, fast) and Supabase Storage. Choose where new files are saved, move the old ones without duplicates, download ZIPs and share.",
  it: "Tutti i file della casa: il server del sito (cartelle, veloce) e Supabase Storage. Scegli dove salvare i nuovi file, sposta i vecchi senza doppioni, scarica ZIP e condividi.",
} as const;

export default async function AdminFiles({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, role } = await getAdmin();
  if (!allowed("files")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  return (
    <>
      <PageHead title={d.nav.files ?? "Files"} lead={LEAD[(locale in LEAD ? locale : "en") as keyof typeof LEAD]} />
      {role === "admin" && <div className="mb-6"><FilesOverview /></div>}
      <FileManager initial={s.files} use={s.filesUse} admin={role === "admin"} />
    </>
  );
}
