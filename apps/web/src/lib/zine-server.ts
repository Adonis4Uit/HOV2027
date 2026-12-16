import { createPublicClient } from "./supabase/public";
import { normalizeZine, ZINE_DEFAULT, type ZineSettings } from "./zine";

/** The Zine (site_settings key "zine"), read on its own so the shared settings stay light. */
export async function getZine(): Promise<ZineSettings> {
  try {
    const { data, error } = await createPublicClient().from("site_settings").select("value").eq("key", "zine").maybeSingle();
    if (error) throw error;
    return data?.value ? normalizeZine(data.value) : ZINE_DEFAULT;
  } catch {
    return ZINE_DEFAULT;
  }
}
