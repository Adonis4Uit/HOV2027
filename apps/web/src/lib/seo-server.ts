import { normalizeSeo, SEO_DEFAULT, type SeoSettings } from "./seo";
import { createPublicClient } from "./supabase/public";

export async function getSeo(): Promise<SeoSettings> {
  try {
    const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "seo").maybeSingle();
    return data ? normalizeSeo(data.value) : SEO_DEFAULT;
  } catch {
    return SEO_DEFAULT;
  }
}
