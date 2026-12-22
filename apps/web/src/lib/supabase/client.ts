"use client";
import { createBrowserClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { appFetch, isOffline, onAppPage, readMe } from "@/lib/offline/net";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

let client: SupabaseClient | null = null;
let away: SupabaseClient | null = null;

/** One browser client per tab. */
export function supabaseBrowser(): SupabaseClient {
  // The app without internet, for a member already signed in on this phone: a client that does not try to renew the
  // session (it would wait half a minute at every question) and answers with what the phone keeps (lib/offline/net.ts).
  if (onAppPage() && isOffline() && readMe()) {
    away ??= createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "hov-away" }, global: { fetch: appFetch } });
    return away;
  }
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_KEY, { global: { fetch: appFetch } });
  return client;
}
