import { setRequestLocale } from "next-intl/server";
import { FileManager } from "@/components/admin/FileManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD = {
  pl: "Wszystkie pliki House of Venus: serwer strony (foldery, szybki dostęp) i Supabase Storage. Wybierz, gdzie zapisywać nowe pliki, przenieś stare bez duplikatów, pobieraj ZIP i udostępniaj.",
  en: "Every file of House of Venus: the site server (folders, fast) and Supabase Storage. Choose where new files are saved, move the old ones without duplicates, download ZIPs and share.",
  it: "Tutti i file di House of Venus: il server del sito (cartelle, veloce) e Supabase Storage. Scegli dove salvare i nuovi file, sposta i vecchi senza doppioni, scarica ZIP e condividi.",
} as const;

const CARDS = {
  explorer: { t: { pl: "Zaawansowany menedżer plików", en: "Advanced file manager", it: "File manager avanzato" }, d: { pl: "Pełny ekran w nowej karcie: drzewo folderów, podgląd i edytor każdego pliku, informacje i miejsca użycia.", en: "Full screen in a new tab: folder tree, viewer and editor for every file, info and where it is used.", it: "A tutto schermo in una nuova scheda: albero delle cartelle, anteprima ed editor di ogni file, informazioni e dove è usato." } },
  overview: { t: { pl: "Przegląd miejsca", en: "Space overview", it: "Panoramica dello spazio" }, d: { pl: "Zajęte miejsce, największe pliki, duplikaty i nieużywane zdjęcia (w nowej karcie).", en: "Space used, biggest files, duplicates and unused pictures (in a new tab).", it: "Spazio occupato, file più grandi, doppioni e foto non usate (in una nuova scheda)." } },
} as const;

export default async function AdminFiles({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, role } = await getAdmin();
  if (!allowed("files")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  const L = (["pl", "en", "it"].includes(locale) ? locale : "en") as "pl" | "en" | "it";
  return (
    <>
      <PageHead title={d.nav.files ?? "Files"} lead={LEAD[(locale in LEAD ? locale : "en") as keyof typeof LEAD]} />
      {role === "admin" && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {([["/admin/files/explorer", "▦", CARDS.explorer], ["/admin/files/overview", "◔", CARDS.overview]] as const).map(([href, icon, c]) => (
            <a key={href} href={`/${locale}${href}`} target="_blank" rel="noopener" className="group flex items-center gap-4 rounded-2xl border border-black/10 bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#B08D57] dark:border-white/10 dark:bg-white/[0.03]">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0C0B0D] text-xl text-[#C6A15B]">{icon}</span>
              <span className="min-w-0">
                <span className="block font-display text-xl leading-tight">{c.t[L]} <span aria-hidden className="text-sm text-[#B08D57]">↗</span></span>
                <span className="mt-1 block text-sm leading-snug text-black/55 dark:text-white/55">{c.d[L]}</span>
              </span>
            </a>
          ))}
        </div>
      )}
      <FileManager initial={s.files} use={s.filesUse} admin={role === "admin"} />
    </>
  );
}
