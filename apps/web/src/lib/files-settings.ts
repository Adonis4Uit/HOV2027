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
export type FilesSettings = Record<FileArea, FileStore>;
export const FILES_DEFAULT: FilesSettings = { ai: "supabase", vault: "supabase", site: "supabase", app: "supabase" };
export function normalizeFiles(v: unknown): FilesSettings {
  const o = (v ?? {}) as Partial<FilesSettings>;
  return { ai: o.ai === "server" ? "server" : "supabase", vault: o.vault === "server" ? "server" : "supabase", site: o.site === "server" ? "server" : "supabase", app: o.app === "server" ? "server" : "supabase" };
}
