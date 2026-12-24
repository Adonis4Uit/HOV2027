import { setRequestLocale } from "next-intl/server";
import { NewsManager } from "@/components/admin/NewsManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings, savedFeatures } from "@/lib/settings";

export const dynamic = "force-dynamic";

const T = {
  title: { pl: "Nowości", en: "What's new", it: "Novità" },
  lead: {
    pl: "Wszystko, co nowego dodaliśmy do strony: co robi, gdzie jest i jak tam dojść, link do strony, link do ustawień i włącznik.",
    en: "Everything new added to the site: what it does, where it is and how to get there, a link to the page, a link to its settings and its switch.",
    it: "Tutto ciò che di nuovo è stato aggiunto al sito: cosa fa, dove si trova e come ci arrivi, il link alla pagina, il link all'impostazione e l'interruttore.",
  },
} as const;

/** Admin › What's new: the catalogue of new pages and tools (lib/whats-new.ts) with their live switches. */
export default async function AdminNews({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, supabase } = await getAdmin();
  if (!allowed("news")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  const { data } = await supabase.from("site_settings").select("key, value").in("key", ["capsule", "piece_day"]);
  const raw = Object.fromEntries((data ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value])) as Record<string, Record<string, unknown> | undefined>;
  const L = (locale in T.title ? locale : "en") as "pl" | "en" | "it";
  return (
    <>
      <PageHead title={T.title[L]} lead={T.lead[L]} />
      <NewsManager plus={s.plus} lab={s.lab} podcast={s.podcast} capsule={raw.capsule ?? {}} pieceDay={raw.piece_day ?? {}} features={await savedFeatures()} client={s.clientNews} />
    </>
  );
}
