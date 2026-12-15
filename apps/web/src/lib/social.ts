import type { Contact } from "./settings";
import type { SocialNetwork } from "@/components/icons/SocialIcons";
import { createPublicClient } from "./supabase/public";

export type SocialPost = {
  id: string;
  network: "instagram" | "tiktok" | "facebook";
  url: string;
  kind: "post" | "reel" | "video" | "carousel" | "story";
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
      .select("id, network, url, kind, image, caption, posted_at, pinned")
      .eq("visible", true)
      .not("image", "is", null)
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
