import "server-only";
import { draftMode } from "next/headers";
import { cache } from "react";
import { setDraftReader, type Drafts } from "@/lib/draft-keys";
import { getSession } from "@/lib/supabase/server";

/** The draft is open in this browser (Next draft mode: pages are then made on the spot and never kept in the cache). */
export async function draftOn(): Promise<boolean> { try { return (await draftMode()).isEnabled; } catch { return false; } }

/** The same, and who looks is the administrator (after signing out the browser may still have it open). */
export const draftMine = async () => (await draftOn()) && (await getSession()).profile?.role === "admin";

export type DraftRow = { what: "text" | "setting" | "media"; key: string; lang: string; value: unknown; updated_at: string };

/** Rows of the draft: the database gives them only to an administrator. */
export const draftRows = cache(async (): Promise<DraftRow[]> => {
  const { supabase, profile } = await getSession();
  if (profile?.role !== "admin") return [];
  const { data } = await supabase.from("site_drafts" as never).select("what, key, lang, value, updated_at").order("updated_at", { ascending: false }).limit(5000);
  return (data ?? []) as unknown as DraftRow[];
});

const read = cache(async (): Promise<Drafts | null> => {
  if (!(await draftOn())) return null;
  const rows = await draftRows();
  if (!rows.length) return null;
  const out: Drafts = { text: {}, setting: {}, media: {} };
  for (const r of rows) {
    if (r.what === "text") (out.text[r.lang] ??= {})[r.key] = (r.value as string | null) || null;
    else if (r.what === "media") out.media[r.key] = (r.value as string | null) || null;
    else if (r.value !== null) out.setting[r.key] = r.value;
  }
  return out;
});
setDraftReader(read);
export const getDrafts = read;

type Db = Awaited<ReturnType<typeof getSession>>["supabase"];
/** Puts one change into the draft; an empty value means «back to the original». */
export async function putDraft(db: Db, by: string, what: DraftRow["what"], key: string, lang: string, value: unknown): Promise<string | null> {
  const { error } = await db.from("site_drafts" as never).upsert({ what, key, lang, value: value ?? null, updated_by: by, updated_at: new Date().toISOString() } as never);
  return error?.message ?? null;
}
