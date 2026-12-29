import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { ChatIcon } from "@/components/icons/SocialIcons";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { GUIDES } from "@/lib/admin-guides";

const LEAD: Record<string, string> = {
  pl: "Krótkie instrukcje do każdej części Studio. Kliknij, aby rozwinąć.",
  en: "Short how-tos for every part of the Studio. Click to open.",
  it: "Brevi istruzioni per ogni parte dello Studio. Clicca per aprire.",
};
const START = { pl: ["Pierwsze pół godziny", "Dla nowej osoby w zespole: pięć kroków do swojej pracy, zależnie od roli."], en: ["The first half hour", "For somebody new in the team: five steps into the work, by role."], it: ["La prima mezz'ora", "Per chi è appena arrivato nel team: cinque passi dentro il lavoro, secondo il ruolo."] };
const TG = { pl: ["Telegram od zera", "Zainstaluj, stwórz bota, połącz telefon. Wszystkie polecenia i co zrobić, gdy coś nie działa."], en: ["Telegram from zero", "Install it, make the bot, connect the phone. All the commands, and what to do when something does not work."], it: ["Telegram da zero", "Installalo, crea il bot, collega il telefono. Tutti i comandi e che cosa fare quando qualcosa non va."] };
const OPEN: Record<string, string> = { pl: "Otwórz sekcję", en: "Open the section", it: "Apri la sezione" };

export default async function AdminGuides({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("guides")) return <NoAccess text={d.common.noAccess} />;
  const l = (["pl", "en", "it"].includes(locale) ? locale : "en") as "pl" | "en" | "it";
  return (
    <>
      <PageHead title={d.nav.guides} lead={LEAD[l]} />
      <Link href="/admin/guides/start" className="mb-4 flex items-center gap-5 rounded-xl bg-[#17151A] p-5 text-[#F3E9DD] transition-opacity hover:opacity-92 md:p-6"><span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#C6A15B] text-[#17151A]"><Icon name="star" className="h-6 w-6" /></span><span className="min-w-0"><span className="block font-display text-2xl leading-tight">{START[l][0]}</span><span className="mt-1 block text-[15px] leading-snug opacity-80">{START[l][1]}</span></span></Link>
      <Link href="/admin/guides/telegram" className="mb-4 flex items-center gap-5 rounded-xl bg-[#1F6F9A] p-5 text-white transition-opacity hover:opacity-92 md:p-6"><span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/15"><ChatIcon on="telegram" className="h-6 w-6" /></span><span className="min-w-0 flex-1"><span className="block font-display text-2xl leading-tight">{TG[l][0]}</span><span className="mt-1 block text-[15.5px] leading-relaxed text-white/85">{TG[l][1]}</span></span><Icon name="arrow" className="h-5 w-5 shrink-0" /></Link>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {GUIDES.map((g, i) => (
          <details key={g.slug} open={i === 0} className="group rounded-xl border border-black/[0.06] bg-white p-5 open:shadow-sm md:p-6 dark:border-white/10 dark:bg-white/[0.03]">
            <summary className="flex cursor-pointer list-none items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#B08D57]/15 text-[#8A6A33] dark:text-[#C6A15B]">
                <Icon name={g.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-2xl leading-tight">{g.title[l]}</span>
                <span className="mt-1 block text-sm text-black/55 dark:text-white/55">{g.intro[l]}</span>
              </span>
              <Icon name="plus" className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45" />
            </summary>
            <ol className="mt-5 space-y-3 border-t border-black/5 pt-5 dark:border-white/10">
              {g.steps[l].map((s, k) => (
                <li key={k} className="flex gap-3 text-sm leading-relaxed">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#17151A] font-mono text-[10px] text-white dark:bg-[#C6A15B] dark:text-black">{k + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            {g.href && (
              <Link href={g.href} className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-[#8A6A33] hover:underline dark:text-[#C6A15B]">
                {OPEN[l]} <Icon name="arrow" className="h-3.5 w-3.5" />
              </Link>
            )}
          </details>
        ))}
      </div>
    </>
  );
}
