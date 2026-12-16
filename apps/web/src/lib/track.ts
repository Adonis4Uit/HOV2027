"use client";
import { supabaseBrowser } from "@/lib/supabase/client";

/**
 * Counts one use of an extra feature (Admin › Extras › Usage). Anonymous visitors count too;
 * the same signed-in member is counted at most once every 30 seconds per feature.
 */
export function track(key: string) {
  if (!/^[A-Za-z0-9:_.-]{1,60}$/.test(key)) return;
  try {
    void supabaseBrowser().rpc("track_feature", { p_key: key }).then(() => undefined, () => undefined);
  } catch { /* never break the page for a counter */ }
}
