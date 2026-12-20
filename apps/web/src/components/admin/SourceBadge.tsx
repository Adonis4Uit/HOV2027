/** A tiny label on a picture: where it is loaded from (Supabase, the site server, the site's own files). */
export function sourceOf(src: unknown): "supabase" | "server" | "gen" | "site" | "other" {
  const u = typeof src === "string" ? src : (src as { src?: string } | null)?.src ?? "";
  if (/supabase\.co\/storage\//.test(u)) return "supabase";
  if (/^(https:\/\/houseofvenus\.pl)?\/gen\//.test(u)) return "gen";
  if (/^(https:\/\/houseofvenus\.pl)?\/files\//.test(u)) return "server";
  if (u.startsWith("/") || /^https:\/\/houseofvenus\.pl\//.test(u)) return "site";
  return "other";
}
const LABEL = { supabase: "Supabase", server: "Server", gen: "Auto", site: "Sito / Site", other: "Web" } as const;
const CLS = { supabase: "bg-emerald-600/85", server: "bg-[#8A6A33]/90", gen: "bg-violet-700/85", site: "bg-black/60", other: "bg-sky-700/80" } as const;
export function SourceBadge({ src, className }: { src: unknown; className?: string }) {
  const k = sourceOf(src);
  return <span title={typeof src === "string" ? src : undefined} className={`pointer-events-none absolute z-10 rounded px-1.5 py-0.5 text-[9px] font-medium tracking-wide text-white uppercase ${CLS[k]} ${className ?? "bottom-1.5 left-1.5"}`}>{LABEL[k]}</span>;
}
