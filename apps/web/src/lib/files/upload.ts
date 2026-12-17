"use client";
/**
 * One upload for every field of the dashboard: the site decides where the file goes (Admin › File manager ›
 * «Where to save»: Supabase or the server, per area) and gives back its public address.
 * area "app" for the HOV APP fields, otherwise "site".
 */
export async function uploadMedia(path: string, file: Blob, opts: { area?: "site" | "app"; name?: string } = {}): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const fd = new FormData();
  fd.set("path", path);
  fd.set("area", opts.area ?? (/^(app|hovapp|tryon|fitting)\//.test(path) ? "app" : "site"));
  fd.append("file", file, opts.name ?? path.split("/").pop() ?? "file");
  try {
    const r = await fetch("/api/files/admin?op=auto", { method: "POST", body: fd });
    const j = (await r.json().catch(() => ({ ok: false, error: `http${r.status}` }))) as { ok: boolean; url?: string; error?: string };
    return j.ok && j.url ? { ok: true, url: j.url } : { ok: false, error: j.error ?? "upload" };
  } catch {
    return { ok: false, error: "net" };
  }
}
