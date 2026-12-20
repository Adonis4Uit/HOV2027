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

/** The «New pictures» choice of Admin › File manager, read once per page. */
let modeP: Promise<"original" | "light"> | null = null;
function imageMode(): Promise<"original" | "light"> {
  modeP ??= import("@/lib/supabase/client")
    .then(({ supabaseBrowser }) => supabaseBrowser().from("site_settings").select("value").eq("key", "files").maybeSingle())
    .then(({ data }) => ((data?.value as { images?: string } | null)?.images === "light" ? "light" : "original"))
    .catch(() => "original" as const);
  return modeP;
}

/**
 * Uploads a picture in two versions: the main file (the original as it is, or the lighter WebP when «New pictures»
 * is on «light») and a light copy «name.light.webp» (max 1600 px, WebP) for PDFs, e-mails and light loading.
 * A file over 10 MB is always made lighter first (the upload limit). Not a picture: uploaded as it is.
 * `path` is the main path; its extension is fixed to the file that is really saved.
 */
export async function uploadImage(path: string, file: File, opts: { area?: "site" | "app" } = {}): Promise<{ ok: true; url: string; light?: string } | { ok: false; error: string }> {
  const { shrinkImage } = await import("@/lib/shrink-image");
  const { lightPath } = await import("@/lib/files-settings");
  const isPic = /^image\/(jpeg|png|webp)$/.test(file.type);
  if (!isPic) return uploadMedia(path, file, opts);
  const mode = await imageMode();
  let main: File = mode === "light" ? await shrinkImage(file) : file;
  if (main.size > 10 * 1024 * 1024) main = await shrinkImage(file, 2560, 0.92);
  if (main.size > 10 * 1024 * 1024) return { ok: false, error: `${file.name}: > 10 MB` };
  const ext = (main.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const mainPath = path.replace(/\.[a-z0-9]+$/i, "") + "." + ext;
  const up = await uploadMedia(mainPath, main, opts);
  if (!up.ok) return up;
  // The light copy: only when it is really lighter than the main file.
  const light = await shrinkImage(file, 1600, 0.82);
  if (light !== file && light.size < main.size * 0.8) {
    const l = await uploadMedia(lightPath(mainPath), light, opts);
    if (l.ok) return { ok: true, url: up.url, light: l.url };
  }
  return up;
}
