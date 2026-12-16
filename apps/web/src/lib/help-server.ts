import { HELP_DEFAULT, normalizeHelp, type HelpSettings } from "./help";
import { createPublicClient } from "./supabase/public";

export async function getHelp(): Promise<HelpSettings> {
  try {
    const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "help").maybeSingle();
    return data ? normalizeHelp(data.value) : HELP_DEFAULT;
  } catch {
    return HELP_DEFAULT;
  }
}
