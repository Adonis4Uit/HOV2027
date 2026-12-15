import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/** Revalidation window (seconds) for public catalogue and settings reads. */
export const PUBLIC_REVALIDATE = 60;

/**
 * Anonymous client for public reads in server components. It carries no session, so pages
 * stay cacheable; reads are cached by Next and refreshed every PUBLIC_REVALIDATE seconds
 * or at once when the admin saves (revalidatePath).
 */
export function createPublicClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, next: { revalidate: PUBLIC_REVALIDATE, tags: ["db"] } }),
    },
  });
}
