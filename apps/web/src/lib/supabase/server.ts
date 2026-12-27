import { applyViewAs, VIEW_COOKIE } from "@/lib/view-as";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/** Session-aware client for server components, server actions and route handlers. */
export async function createClient() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a server component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

export type Role = "customer" | "editor" | "admin";

/**
 * The signed-in user and their profile, or nulls. Shared by the layout and the page of one request (React cache),
 * and never left waiting on a slow auth server: after 6 s the session in the cookie is used (the database still
 * checks the token on every query).
 */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const SLOW = Symbol("slow");
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<typeof SLOW>((r) => { timer = setTimeout(() => r(SLOW), 6000); });
  const checked = await Promise.race([supabase.auth.getUser().then((x) => x.data.user).catch(() => null), slow]);
  clearTimeout(timer);
  const user = checked === SLOW ? (await supabase.auth.getSession()).data.session?.user ?? null : checked;
  const data = { user };
  if (!data.user) return { supabase, user: null, profile: null } as const;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
  return { supabase, user: data.user, profile: applyViewAs(profile, (await cookies()).get(VIEW_COOKIE)?.value) } as const;
});
