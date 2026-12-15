import { createPublicClient } from "./supabase/public";

export type SitePage = { slug: string; title: Record<string, string>; body: Record<string, string>; updated_at: string };

/** Editable text pages (shipping, terms, privacy…), written from the dashboard. */
export async function getPage(slug: string): Promise<SitePage | null> {
  try {
    const { data } = await createPublicClient().from("site_pages").select("*").eq("slug", slug).maybeSingle();
    return (data as SitePage) ?? null;
  } catch {
    return null;
  }
}
