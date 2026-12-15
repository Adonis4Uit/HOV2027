import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { TextsEditor, type TextEntry } from "@/components/admin/TextsEditor";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import en from "../../../../../messages/en.json";
import it from "../../../../../messages/it.json";
import pl from "../../../../../messages/pl.json";

type Tree = { [k: string]: string | Tree };
function flat(t: Tree, p = "", out: Record<string, string> = {}) {
  for (const [k, v] of Object.entries(t)) typeof v === "string" ? (out[p + k] = v) : flat(v as Tree, `${p}${k}.`, out);
  return out;
}

export const dynamic = "force-dynamic";

export default async function AdminContent({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ ns?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("content")) return <NoAccess text={d.common.noAccess} />;
  const base = { pl: flat(pl as unknown as Tree), en: flat(en as unknown as Tree), it: flat(it as unknown as Tree) };
  const { data } = await supabase.from("site_messages").select("locale, key, value");
  const edits: Record<string, Record<string, string>> = {};
  for (const r of data ?? []) (edits[r.key] ??= {})[r.locale] = r.value;
  const entries: TextEntry[] = Object.keys(base.en).map((key) => ({
    key,
    base: { pl: base.pl[key] ?? "", en: base.en[key] ?? "", it: base.it[key] ?? "" },
    edit: edits[key] ?? {},
  }));
  const { ns } = await searchParams;
  return (
    <>
      <PageHead title={d.content.title} lead={d.content.lead} />
      <TextsEditor entries={entries} d={d} lang={locale} initialNs={ns && entries.some((e) => e.key.startsWith(`${ns}.`)) ? ns : "all"} />
    </>
  );
}
