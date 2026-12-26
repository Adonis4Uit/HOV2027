import { setRequestLocale } from "next-intl/server";
import { AiMarks } from "@/components/admin/AiMarks";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { normalizeAiMarks } from "@/lib/ai-marks";
import { aiAnswers } from "@/lib/ai-marks-server";

export const dynamic = "force-dynamic";
const H = { pl: ["Oceny odpowiedzi AI", "Co tydzień strona czyta wszystko, co AI napisała dla klientek, i mówi, co przeczytać jeszcze raz. Bez AI i bez kosztów."], en: ["Marks of the AI answers", "Every week the site reads all the AI wrote for clients and says what to read again. With no AI and at no cost."], it: ["Pagella delle risposte IA", "Ogni settimana il sito legge tutto quello che l'IA ha scritto per le clienti e dice che cosa rileggere. Senza IA e senza costi."] };
/** Admin, AI, marks (N90, F15). */
export default async function AdminAiMarks({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin(); if (!allowed("ai")) return <NoAccess text={d.common.noAccess} />;
  const h = H[locale as "it"] ?? H.en, [{ rows, whole }, { data }] = await Promise.all([aiAnswers(supabase, 35), supabase.from("site_settings").select("value").eq("key", "ai_marks").maybeSingle()]);
  return <><PageHead title={h[0]!} lead={h[1]!} /><AiMarks rows={rows} whole={whole} now={Date.now()} initial={normalizeAiMarks(data?.value)} /></>;
}
