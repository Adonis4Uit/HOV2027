/**
 * Public Supabase settings. The publishable key is meant to ship to browsers: every table
 * is protected by row-level security. Secret keys never belong in this repository.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://kwtphyuywrnlxulanqsd.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_UO0mfMtzyrDJkda0l8x5lA__AQvhtFd";
export const STORAGE_HOST = new URL(SUPABASE_URL).host;
