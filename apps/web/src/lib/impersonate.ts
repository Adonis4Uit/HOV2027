"use client";
import { supabaseBrowser } from "@/lib/supabase/client";

/**
 * "Enter as" a test account in this same browser and come back to the administrator with one click.
 * The administrator's own session is kept aside (this browser only); the test account is signed in with a
 * one-time sign-in token made by the admin edge function (test accounts only).
 */
const KEY = "hov.admin.back";
export type Back = { access_token: string; refresh_token: string; email: string; as: string; at: number };

export function readBack(): Back | null {
  try {
    const b = JSON.parse(localStorage.getItem(KEY) ?? "null") as Back | null;
    return b && b.refresh_token ? b : null;
  } catch {
    return null;
  }
}

export async function enterAs(userId: string, name: string, next: string): Promise<"ok" | "error" | "auth"> {
  const sb = supabaseBrowser();
  const { data: s } = await sb.auth.getSession();
  if (!s.session) return "auth";
  const { data, error } = await sb.functions.invoke("hov-admin", { body: { action: "link", user: userId, next } });
  const url = (data as { url?: string } | null)?.url;
  if (error || !url) return "error";
  const token = new URL(url).searchParams.get("token_hash");
  if (!token) return "error";
  // Keep the administrator's session only if we are not already inside another test account.
  if (!readBack()) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ access_token: s.session.access_token, refresh_token: s.session.refresh_token, email: s.session.user.email ?? "", as: name, at: Date.now() } satisfies Back));
    } catch {
      return "error";
    }
  } else {
    const b = readBack()!;
    localStorage.setItem(KEY, JSON.stringify({ ...b, as: name }));
  }
  const v = await sb.auth.verifyOtp({ token_hash: token, type: "magiclink" });
  if (v.error) return "error";
  location.href = next;
  return "ok";
}

export async function backToAdmin(go = "/admin/settings#tests"): Promise<boolean> {
  const b = readBack();
  const sb = supabaseBrowser();
  if (!b) return false;
  const r = await sb.auth.setSession({ access_token: b.access_token, refresh_token: b.refresh_token });
  try { localStorage.removeItem(KEY); localStorage.removeItem("hov.admin.back.hidden"); } catch { /* storage blocked */ }
  if (r.error) {
    await sb.auth.signOut({ scope: "local" });
    location.href = `/${location.pathname.split("/")[1] || "pl"}/login?next=/admin`;
    return false;
  }
  location.href = `/${location.pathname.split("/")[1] || "pl"}${go}`;
  return true;
}

/* ——— Hiding the test bar (to simulate a real session) ——— */
const HIDE = "hov.admin.back.hidden";
const EV = "hov:impersonate";
export function barHidden(): boolean {
  try { return localStorage.getItem(HIDE) === "1"; } catch { return false; }
}
export function setBarHidden(v: boolean) {
  try { if (v) localStorage.setItem(HIDE, "1"); else localStorage.removeItem(HIDE); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(EV));
}
/** Clears the hide flag when we go back to the administrator, so the next test session starts with the bar. */
export function clearTestUi() {
  try { localStorage.removeItem(HIDE); } catch { /* storage blocked */ }
}
export const TEST_EVENT = EV;
