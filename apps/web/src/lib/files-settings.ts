/**
 * Where new files are saved (Admin › File manager › «Where to save»), setting `site_settings.files`.
 * ai: images made or uploaded in the AI studios; vault: the private vault (both read by the edge function hov-ai);
 * site: uploads of the dashboard for the site; app: uploads for the HOV APP.
 * "supabase" = Supabase Storage; "server" = the site's own server, in folders. If the server does not answer, a file
 * meant for it is saved in Supabase instead (nothing is lost) and can be moved later in the File manager.
 */
export type FileStore = "supabase" | "server";
export const FILE_AREAS = ["ai", "vault", "site", "app"] as const;
export type FileArea = (typeof FILE_AREAS)[number];
/** New pictures (Admin › File manager › «New pictures»): "original" keeps the file as uploaded (default), "light"
 *  saves the lighter WebP as the main file. Both ways a light copy «name.light.webp» is saved next to it. */
export type ImageMode = "original" | "light";
export type FilesSettings = Record<FileArea, FileStore> & { images?: ImageMode };
export const FILES_DEFAULT: FilesSettings = { ai: "supabase", vault: "supabase", site: "supabase", app: "supabase", images: "original" };
export function normalizeFiles(v: unknown): FilesSettings {
  const o = (v ?? {}) as Partial<FilesSettings>;
  return { ai: o.ai === "server" ? "server" : "supabase", vault: o.vault === "server" ? "server" : "supabase", site: o.site === "server" ? "server" : "supabase", app: o.app === "server" ? "server" : "supabase", images: o.images === "light" ? "light" : "original" };
}
/** The light copy of a picture: same path, «.light.webp» in place of the extension. */
export const lightPath = (path: string) => path.replace(/\.[a-z0-9]+$/i, "") + ".light.webp";

/** Which copy the site and the app show, per category (Admin › File manager › «Use the files from»).
 *  supabase = always the Supabase copy; server = the server copy (Supabase only for a file that is not there);
 *  mix = files really come from both places (some only in Supabase): server copy first, else Supabase.
 *  «Mix» is also set by itself when a switch to «Server» finds files that exist only in Supabase. */
export type UseStore = FileStore | "mix";
export const USE_AREAS = ["site", "app", "ai", "social"] as const;
export type UseArea = (typeof USE_AREAS)[number];
export type FilesUse = Record<UseArea, UseStore>;
export const USE_DEFAULT: FilesUse = { site: "supabase", app: "supabase", ai: "supabase", social: "supabase" };
export function normalizeUse(v: unknown): FilesUse {
  const o = (v ?? {}) as Partial<Record<UseArea, string>>;
  return Object.fromEntries(USE_AREAS.map((k) => [k, o[k] === "server" ? "server" : o[k] === "mix" ? "mix" : "supabase"])) as FilesUse;
}
/** The category of a file of a Supabase bucket, from its path. */
export function useAreaOf(bucket: string, path: string): UseArea {
  if (bucket === "social") return "social";
  if (/^ai\//.test(path)) return "ai";
  if (/^(gen\/tryon|gen\/app|app|tryon|fitting|hovapp)\//.test(path)) return "app";
  return "site";
}
