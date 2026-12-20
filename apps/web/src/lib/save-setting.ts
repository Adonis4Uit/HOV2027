"use client";
/**
 * Save a site setting from the dashboard through /api/admin/setting (stable across new versions of the site, unlike a
 * server action, whose page reloads when the site was published while it was open). After a save the current page
 * gets fresh server data softly (AdminRefresh listens to «hov:refresh»), without losing what is typed.
 */
export type SaveResult = { ok: true; id?: string } | { ok: false; error: string };
export async function setSetting(key: string, value: unknown): Promise<SaveResult> {
  try {
    const r = await fetch("/api/admin/setting", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key, value }), cache: "no-store" });
    const j = (await r.json().catch(() => null)) as SaveResult | null;
    const out: SaveResult = j ?? { ok: false, error: `http ${r.status}` };
    if (out.ok) window.dispatchEvent(new Event("hov:refresh"));
    return out;
  } catch {
    return { ok: false, error: "net" };
  }
}
