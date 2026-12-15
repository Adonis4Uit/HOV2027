import { cookies } from "next/headers";
import { adminDict, can, type ACCESS } from "./admin-i18n";
import { getSession } from "./supabase/server";

/** Session, role and dashboard copy for an admin page (the layout already checked access). */
export async function getAdmin() {
  const { supabase, user, profile } = await getSession();
  const lang = (await cookies()).get("hov-admin-lang")?.value ?? "it";
  const role = (profile?.role as string | undefined) ?? "customer";
  return { supabase, user, profile, role, lang, d: adminDict(lang), allowed: (s: keyof typeof ACCESS) => can(role, s) };
}
