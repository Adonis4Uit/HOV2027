import { type SentinelCfg, SentinelPanel } from "@/components/admin/control/SentinelPanel";
import { setRequestLocale } from "next-intl/server";
import { AiCapsPanel } from "@/components/admin/control/AiCapsPanel";
import { EmergencyPanel } from "@/components/admin/control/EmergencyPanel";
import { LaunchBoard } from "@/components/admin/control/LaunchBoard";
import { PretendClient } from "@/components/admin/control/PretendClient";
import { RestorePoints } from "@/components/admin/control/RestorePoints";
import { TrialsArchive } from "@/components/admin/control/TrialsArchive";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { cn } from "@/lib/cn";
import { launchRows } from "@/lib/launch";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const TABS = ["launch", "walk", "restore", "trials", "emergency", "ai", "watch"] as const;
type Tab = (typeof TABS)[number];
const T = {
  pl: { title: "Kontrola", tabs: { launch: "Gotowe do otwarcia", walk: "Klientka na niby", restore: "Punkty przywracania", trials: "Sprzątanie prób", emergency: "Wyłącznik awaryjny", ai: "Limit wydatków AI", watch: "Czujka" }, lead: { launch: "Wszystko, czego brakuje do prawdziwego otwarcia, z drogą do każdej poprawki.", walk: "Konto testowe przechodzi całą drogę klientki i mówi, gdzie się zatrzymało.", restore: "Kopia strony, do której zawsze możesz wrócić.", trials: "Zamówienia, odczyty i liczby powstałe z prób: do archiwum, a potem precz.", emergency: "Zamyka w jednym dotknięciu to, co się psuje, z miłym słowem dla klientek.", ai: "Ile najwięcej może kosztować każda funkcja z AI.", watch: "Co godzinę baza danych sprawdza, czy strona, e-maile, konta i pieniądze zachowują się jak zwykle." } },
  en: { title: "Control", tabs: { launch: "Ready to open", walk: "The pretend client", restore: "Restore points", trials: "Clean up the trials", emergency: "Emergency switch", ai: "Ceiling of the AI", watch: "Sentinel" }, lead: { launch: "Everything missing before the real opening, with the way to put each thing right.", walk: "A test account walks the whole road of a client and says where it stopped.", restore: "A copy of the site you can always go back to.", trials: "Orders, readings and numbers born from trials: into the archive, then away.", emergency: "Closes in one touch what is going wrong, with a kind word for the clients.", ai: "The most every function with AI may cost.", watch: "Every hour the database checks that the site, e-mails, accounts and money behave as usual." } },
  it: { title: "Controllo", tabs: { launch: "Pronti per aprire", walk: "La cliente finta", restore: "Punti di ripristino", trials: "Pulisci le prove", emergency: "Interruttore d'emergenza", ai: "Tetto di spesa dell'IA", watch: "Sentinella" }, lead: { launch: "Tutto quello che manca prima di aprire davvero, con la strada per sistemare ogni cosa.", walk: "Un account di prova fa tutta la strada di una cliente e dice dove si è fermato.", restore: "Una copia del sito a cui puoi sempre tornare.", trials: "Ordini, letture e numeri nati dalle prove: prima nell'archivio, poi via.", emergency: "Chiude con un tocco quello che non va, con una parola gentile per le clienti.", ai: "Quanto può costare al massimo ogni funzione che usa l'IA.", watch: "Ogni ora il database controlla che sito, e-mail, iscrizioni e soldi si comportino come al solito." } },
};
/** Admin, Control (N90: F1 to F5 and F14). */
export default async function AdminControl({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ t?: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("control")) return <NoAccess text={d.common.noAccess} />;
  const q = (await searchParams).t, tab: Tab = TABS.find((x) => x === q) ?? "launch", t = T[locale as "it"] ?? T.en, s = await getSettings();
  const { data } = tab === "launch" || tab === "walk" ? await supabase.from("site_settings").select("value").eq("key", "launch").maybeSingle() : { data: null };
  const raw = (data?.value as { done?: Record<string, unknown> } | null)?.done ?? {}, done = Object.fromEntries(Object.entries(raw).filter(([k, v]) => /^[a-zA-Z]{2,20}$/.test(k) && /^\d{4}-\d{2}-\d{2}$/.test(String(v)))) as Record<string, string>;
  return (
    <>
      <PageHead title={t.tabs[tab]} lead={t.lead[tab]} />
      <nav aria-label={t.title} className="mb-6 flex flex-wrap gap-2">{TABS.map((k) => <Link key={k} href={k === "launch" ? "/admin/control" : `/admin/control?t=${k}`} aria-current={k === tab ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-full border px-4 text-[15px]", k === tab ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#111014]" : "border-black/15 dark:border-white/20")}>{t.tabs[k]}</Link>)}</nav>
      {tab === "launch" ? <LaunchBoard rows={await launchRows(supabase, s, done)} done={done} /> : tab === "walk" ? <PretendClient testOn={s.testMode.site} done={done} /> : tab === "watch" ? <SentinelPanel on={s.features.sentinel !== false} first={((await supabase.from("site_settings").select("value").eq("key", "sentinel").maybeSingle()).data?.value ?? {}) as SentinelCfg} /> : tab === "restore" ? <RestorePoints /> : tab === "trials" ? <TrialsArchive /> : tab === "emergency" ? <EmergencyPanel initial={s.emergency} /> : <AiCapsPanel initial={s.aiCaps} />}
    </>
  );
}
