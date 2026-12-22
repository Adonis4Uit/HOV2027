"use client";
/**
 * Account data of the HOV APP without internet. Only on the app's pages (never in its dashboard):
 * - what the database answered last is kept on the phone («hov-mine») and shown again when the network is gone;
 * - the diary, the course and the card of the day written offline wait here and leave when the network is back.
 * Everything is deleted at sign-out (forgetMine).
 */
import { SUPABASE_KEY } from "@/lib/supabase/config";

const MINE = "hov-mine", BOX = "hov.outbox", ME = "hov.me";
/** Database functions that only read. */
const READS = /\/rpc\/(app_join|am_tester|my_test_money|venus_twin_count|venus_twin_list)\b/;
/** Tables whose changes can wait. */
const WAITS = /\/rest\/v1\/(card_diary|course_progress|app_daily_cards)\b/;

export const onAppPage = () => typeof location !== "undefined" && /^\/(?:(?:pl|en|it)\/)?hovapp(?:\/(?!admin(?:\/|$))|$)/.test(location.pathname);
let downAt = 0;
/** No network: the phone says so, or the last call failed a moment ago. */
export const isOffline = () => typeof navigator !== "undefined" && (navigator.onLine === false || Date.now() - downAt < 20_000);

type Waiting = { url: string; method: string; headers: Record<string, string>; body: string; at: number; u: string };
const readBox = (): Waiting[] => { try { return JSON.parse(localStorage.getItem(BOX) ?? "[]"); } catch { return []; } };
const writeBox = (l: Waiting[]) => { try { if (l.length) localStorage.setItem(BOX, JSON.stringify(l.slice(-200))); else localStorage.removeItem(BOX); } catch { /* storage blocked */ } window.dispatchEvent(new Event("hov:outbox")); };
export const waiting = () => readBox().length;

export type Me = { user: { id: string; email?: string }; profile: unknown };
export const readMe = (): Me | null => { try { return JSON.parse(localStorage.getItem(ME) ?? "null"); } catch { return null; } };
export const keepMe = (m: Me) => { try { localStorage.setItem(ME, JSON.stringify(m)); } catch { /* storage blocked */ } };
/** Signing out: nothing of the account stays on the phone. `box` = keep what was written offline and has not left yet (the session ended by itself): it leaves when the same member signs in again. */
export async function forgetMine(box = false) {
  try { localStorage.removeItem(ME); if (!box) localStorage.removeItem(BOX); } catch { /* storage blocked */ }
  try { await caches.delete(MINE); } catch { /* no storage */ }
  try { navigator.serviceWorker?.controller?.postMessage({ type: "hov-forget" }); } catch { /* no worker */ }
}

const keyFor = (url: string, accept: string, body: string) => `/__mine?u=${encodeURIComponent(url)}&a=${encodeURIComponent(accept)}&b=${encodeURIComponent(body)}`;

/** The `fetch` of the browser's database client. Away from the app it is the ordinary one. */
export const appFetch: typeof fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!url.includes("/rest/v1/") || !onAppPage()) return fetch(input, init);
  const method = (init?.method ?? "GET").toUpperCase(), h = new Headers(init?.headers), body = typeof init?.body === "string" ? init.body : "";
  const reads = method === "GET" || (method === "POST" && READS.test(url));
  const key = reads && "caches" in window ? keyFor(url, h.get("accept") ?? "", method === "GET" ? "" : body) : "";
  try {
    if (navigator.onLine === false) throw new TypeError("offline");
    const res = await fetch(input, init);
    downAt = 0;
    if (key && res.ok && localStorage.getItem(ME)) {
      const copy = res.clone();
      void copy.text().then(async (t) => { if (t.length < 400_000) await (await caches.open(MINE)).put(key, new Response(t, { headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json", "Content-Range": res.headers.get("Content-Range") ?? "" } })); }).catch(() => undefined);
    }
    return res;
  } catch (e) {
    if (init?.signal?.aborted) throw e;
    downAt = Date.now();
    if (key) {
      const hit = await caches.open(MINE).then((c) => c.match(key)).catch(() => undefined);
      if (hit) return hit;
    } else if (WAITS.test(url) && method !== "GET") {
      const headers: Record<string, string> = {};
      for (const k of ["content-type", "prefer", "accept", "content-profile"]) if (h.get(k)) headers[k] = h.get(k)!;
      writeBox([...readBox(), { url, method, headers, body, at: Date.now(), u: readMe()?.user.id ?? "" }]);
      return new Response(null, { status: 204 });
    }
    throw e;
  }
};

let sending = false;
/** Sends what waited, in order, with the member's own session. */
export async function sendWaiting(token: () => Promise<{ id: string; token: string } | null>) {
  if (sending || navigator.onLine === false || !readBox().length) return;
  sending = true;
  try {
    const me = await token();
    if (!me) return;
    for (;;) {
      const box = readBox(), w = box[0];
      if (!w) break;
      if (w.u === me.id) {
        const res = await fetch(w.url, { method: w.method, headers: { ...w.headers, apikey: SUPABASE_KEY, authorization: `Bearer ${me.token}` }, body: w.body || undefined });
        if (res.status === 401 || res.status >= 500) break; // later
      }
      writeBox(readBox().slice(1));
    }
  } catch {
    /* the network went away again: later */
  } finally {
    sending = false;
  }
}
