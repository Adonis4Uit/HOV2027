import { setRequestLocale } from "next-intl/server";
import { HelpManager } from "@/components/admin/HelpManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { QuestionsManager, type Feedback } from "@/components/admin/QuestionsManager";
import { UnclearList } from "@/components/admin/UnclearList";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { cn } from "@/lib/cn";
import { getHelp } from "@/lib/help-server";

export const dynamic = "force-dynamic";
const TITLE: Record<string, string> = { pl: "Centrum pomocy", en: "Help centre", it: "Centro assistenza" };
const LEAD: Record<string, string> = {
  pl: "Pytania i odpowiedzi strony /help w grupach, po polsku, angielsku i włosku. Każde pytanie można ukryć, przenieść lub usunąć. Google dostaje je jako dane FAQ.",
  en: "The questions and answers of /help in groups, in Polish, English and Italian. Each question can be hidden, moved or deleted. Google receives them as FAQ data.",
  it: "Le domande e risposte di /help a gruppi, in polacco, inglese e italiano. Ogni domanda si può nascondere, spostare o eliminare. Google le riceve come dati FAQ.",
};
const TAB: Record<string, [string, string, string]> = { pl: ["Pomoc", "Pytania odwiedzających", "Niejasne fragmenty"], en: ["Help pages", "Visitors' questions", "Unclear passages"], it: ["Assistenza", "Domande dei visitatori", "Passaggi poco chiari"] };

export default async function AdminHelp({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params, at = (await searchParams).tab, u = at === "unclear", q = at === "questions" || u;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("help")) return <NoAccess text={d.common.noAccess} />;
  const rows = q ? (((await supabase.from("page_feedback").select("*").order("created_at", { ascending: false }).limit(2000)).data ?? []) as Feedback[]) : [];
  const tab = (on: boolean) => cn("inline-flex min-h-11 items-center rounded-full px-5 text-sm", on ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "bg-black/5 dark:bg-white/10"), names = TAB[locale] ?? TAB.en!;
  return (
    <>
      <PageHead title={TITLE[locale] ?? "Help centre"} lead={LEAD[locale] ?? LEAD.en ?? ""} />
      <nav className="mb-5 flex flex-wrap gap-2"><Link href="/admin/help" className={tab(!q)}>{names[0]}</Link><Link href="/admin/help?tab=questions" className={tab(q && !u)}>{names[1]}</Link><Link href="/admin/help?tab=unclear" className={tab(u)}>{names[2]}</Link></nav>
      {u ? <UnclearList rows={rows} /> : q ? <QuestionsManager rows={rows} /> : <HelpManager initial={await getHelp()} />}
    </>
  );
}
