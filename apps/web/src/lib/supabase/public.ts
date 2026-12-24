import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/** Revalidation window (seconds) for public catalogue and settings reads. */
export const PUBLIC_REVALIDATE = 60;

const WAIT = 10_000;

/**
 * One read of the public database: it waits ten seconds at most and asks once more if the line dropped. The library's own
 * four tries, one second, two and four apart, kept a page waiting for half a minute when the database was away; now the
 * page comes out at once with what is saved here or with the site's own texts.
 */
async function ask(input: Parameters<typeof fetch>[0], init: RequestInit | undefined, again = true): Promise<Response> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<"late">((r) => { timer = setTimeout(() => r("late"), WAIT); });
  // No abort signal: with one, React no longer joins the identical reads of a page.
  const res = await Promise.race([fetch(input, { ...init, next: { revalidate: PUBLIC_REVALIDATE, tags: ["db"] } }).catch((e: unknown) => ({ e })), late]);
  clearTimeout(timer);
  if (res === "late") throw new Error("The database did not answer in time");
  const failed = "e" in res || res.status === 503 || res.status === 520;
  if (failed && again && (init?.method ?? "GET") === "GET") {
    await new Promise((r) => setTimeout(r, 300));
    return ask(input, init, false);
  }
  if ("e" in res) throw res.e;
  return res;
}

/**
 * Anonymous client for public reads in server components. It carries no session, so pages
 * stay cacheable; reads are cached by Next and refreshed every PUBLIC_REVALIDATE seconds
 * or at once when the admin saves (revalidatePath).
 */
export function createPublicClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { retry: false },
    global: { fetch: (input, init) => ask(input, init) },
  });
}
