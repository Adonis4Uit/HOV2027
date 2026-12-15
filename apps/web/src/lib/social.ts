import type { Contact } from "./settings";
import type { SocialNetwork } from "@/components/icons/SocialIcons";
import { createPublicClient } from "./supabase/public";

export type SocialMedia = { url: string; type: "image" | "video" | "gif"; poster?: string; w?: number; h?: number };
export type SocialPost = {
  id: string;
  network: "instagram" | "tiktok" | "facebook" | "house";
  url: string | null;
  kind: "post" | "reel" | "video" | "carousel" | "story" | "gallery" | "gif";
  media?: SocialMedia[];
  title?: string | null;
  link?: string | null;
  image: string | null;
  caption: string | null;
  posted_at: string;
  pinned: boolean;
  visible?: boolean;
  sort?: number;
  source?: string;
};

/** Visible posts with a picture, pinned first, then newest. */
export async function getSocialPosts(limit = 24): Promise<SocialPost[]> {
  try {
    const { data } = await createPublicClient()
      .from("social_posts")
      .select("id, network, url, kind, image, caption, posted_at, pinned, media, title, link")
      .eq("visible", true)
      // Instagram posts added by link may have no cover (Instagram hides it): they show through its official embed.
      .or("image.not.is.null,network.eq.instagram")
      .order("pinned", { ascending: false })
      .order("sort", { ascending: true })
      .order("posted_at", { ascending: false })
      .limit(limit);
    return (data ?? []) as SocialPost[];
  } catch {
    return [];
  }
}

/** The profiles to show, from the contact settings (Admin › Social / Site editor). */
export function socialProfiles(contact: Contact): { network: SocialNetwork; url: string; handle: string }[] {
  const list: [SocialNetwork, string][] = [
    ["instagram", contact.instagram],
    ["tiktok", contact.tiktok],
    ["facebook", contact.facebook],
    ["pinterest", contact.pinterest],
  ];
  return list
    .filter(([, url]) => !!url)
    .map(([network, url]) => ({ network, url, handle: handleOf(url) }));
}

export function handleOf(url: string) {
  try {
    const seg = new URL(url).pathname.split("/").filter(Boolean)[0] ?? "";
    return seg ? (seg.startsWith("@") ? seg : `@${seg}`) : "@houseofvenus.pl";
  } catch {
    return "@houseofvenus.pl";
  }
}

/** Short caption without hashtags for cards. */
export const shortCaption = (c: string | null, n = 120) => {
  const t = (c ?? "").replace(/#[\p{L}\p{N}_]+/gu, "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

/** Where a post leads: its original on the network, or the link set on a house post. */
/** Instagram's official embed for one post (works for any public post, no token). */
export const igEmbed = (p: Pick<SocialPost, "network" | "url">) => {
  const m = p.network === "instagram" && p.url ? p.url.match(/instagram\.com\/(p|reel|tv)\/([\w-]+)/) : null;
  return m ? `https://www.instagram.com/${m[1]}/${m[2]}/embed/captioned/` : null;
};
/** TikTok's official embed player for a video added by link (plays inside the page). */
export const ttEmbed = (p: Pick<SocialPost, "network" | "url">) => {
  const m = p.network === "tiktok" && p.url ? p.url.match(/\/video\/(\d{8,})/) : null;
  return m ? `https://www.tiktok.com/player/v1/${m[1]}?autoplay=1&loop=1&description=1&music_info=1&rel=0` : null;
};
export const postHref = (p: SocialPost) => p.link || p.url || null;

export const SOCIAL_BLOCKS = ["profiles", "live", "liveIg", "feed", "tag"] as const;
export type SocialBlock = (typeof SOCIAL_BLOCKS)[number];
export type SocialSettings = {
  /** Which posts appear: the house's own, Instagram, TikTok. */
  sources: { house: boolean; instagram: boolean; tiktok: boolean };
  /** TikTok's official profile widget on /social (shows the latest videos by itself). */
  tiktokEmbed: boolean;
  /** Instagram's official profile embed on /social (kept for older saved settings). */
  instagramEmbed: boolean;
  /**
   * The Instagram block on /social: "house" = the posts added by link (cover + caption) as a sideways strip;
   * "live" = Instagram's official frames, automatic (beta); "off" = hidden. Only one at a time.
   */
  instagramMode: "off" | "house" | "live";
  /** The TikTok block: "live" = TikTok's profile widget; "house" = the videos added by link, as a strip; "off". */
  tiktokMode: "off" | "house" | "live";
  /** Order and switches of the /social page sections. */
  blocks: { key: SocialBlock; visible: boolean }[];
  /** How many previews the home band shows. */
  homeCount: number;
};
export const SOCIAL_DEFAULT: SocialSettings = {
  sources: { house: true, instagram: true, tiktok: true },
  tiktokEmbed: true,
  instagramEmbed: true,
  instagramMode: "house",
  tiktokMode: "live",
  blocks: SOCIAL_BLOCKS.map((key) => ({ key, visible: true })),
  homeCount: 12,
};
export function normalizeSocial(v: unknown): SocialSettings {
  const o = (v && typeof v === "object" ? v : {}) as Partial<SocialSettings>;
  const saved = Array.isArray(o.blocks) ? o.blocks.filter((b) => b && (SOCIAL_BLOCKS as readonly string[]).includes(b.key)) : [];
  const seen = new Set(saved.map((b) => b.key));
  return {
    sources: { ...SOCIAL_DEFAULT.sources, ...(o.sources ?? {}) },
    tiktokEmbed: typeof o.tiktokEmbed === "boolean" ? o.tiktokEmbed : SOCIAL_DEFAULT.tiktokEmbed,
    instagramEmbed: typeof o.instagramEmbed === "boolean" ? o.instagramEmbed : SOCIAL_DEFAULT.instagramEmbed,
    tiktokMode: o.tiktokMode === "off" || o.tiktokMode === "live" || o.tiktokMode === "house" ? o.tiktokMode : o.tiktokEmbed === false ? "off" : "live",
    instagramMode: o.instagramMode === "off" || o.instagramMode === "live" || o.instagramMode === "house" ? o.instagramMode : SOCIAL_DEFAULT.instagramMode,
    // A section added later lands right after its neighbour in the default order.
    blocks: SOCIAL_DEFAULT.blocks.filter((b) => !seen.has(b.key)).reduce(
      (list, b) => {
        const i = SOCIAL_BLOCKS.indexOf(b.key);
        const prev = SOCIAL_BLOCKS.slice(0, i).reverse().find((k) => list.some((x) => x.key === k));
        const at = prev ? list.findIndex((x) => x.key === prev) + 1 : 0;
        return [...list.slice(0, at), b, ...list.slice(at)];
      },
      saved.map((b) => ({ key: b.key, visible: b.visible !== false })),
    ),
    homeCount: Math.min(24, Math.max(3, Number(o.homeCount) || SOCIAL_DEFAULT.homeCount)),
  };
}
export async function getSocialSettings(): Promise<SocialSettings> {
  try {
    const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "social").maybeSingle();
    return normalizeSocial(data?.value);
  } catch {
    return SOCIAL_DEFAULT;
  }
}

/** Visible posts filtered by the sources switched on. */
export async function getFeed(limit = 24): Promise<SocialPost[]> {
  const [posts, cfg] = await Promise.all([getSocialPosts(limit * 2), getSocialSettings()]);
  return posts.filter((p) => (p.network === "house" ? cfg.sources.house : p.network === "tiktok" ? cfg.sources.tiktok : cfg.sources.instagram)).slice(0, limit);
}
