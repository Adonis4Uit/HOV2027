import { createClient } from "./supabase/server";

/** The Salon: forum, public member pages, walls, messages and reviews. Reads go through RLS with the visitor's session. */
export type Member = { id: string; handle: string; display_name: string; bio: string | null; avatar_url: string | null; cover_url: string | null; venus_sign: string | null; visible: boolean; banned: boolean; show_purchases: boolean; show_signs?: boolean; created_at: string };
export type Category = { id: string; slug: string; name: Record<string, string>; description: Record<string, string>; icon: string | null; image?: string | null; sort: number; visible: boolean; locked: boolean };
export type Signs = { sun: string | null; moon: string | null; venus: string | null; ascendant: string | null; element: string | null };
export type Thread = { id: string; category_id: string; author_id: string; title: string; body: string; pinned: boolean; locked: boolean; hidden: boolean; reply_count: number; last_post_at: string; created_at: string; edited_at: string | null; author?: Pick<Member, "handle" | "display_name" | "avatar_url" | "venus_sign"> | null };
export type Post = { id: string; thread_id: string; author_id: string; body: string; hidden: boolean; created_at: string; edited_at: string | null; author?: Thread["author"] };
export type Review = { id: string; author_id: string | null; product_id: string | null; rating: number; title: string | null; body: string | null; status: string; verified: boolean; reply: string | null; created_at: string; is_sample: boolean; sample_name: string | null; sample_sign: string | null; featured: boolean };

export const AUTHOR = "author:community_profiles!author_id(handle, display_name, avatar_url, venus_sign)";
export const tx = (o: Record<string, string> | null | undefined, l: string) => (o && (o[l] || o.en || o.pl || Object.values(o)[0])) || "";

export async function me() {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return { sb, user: null, member: null as Member | null, staff: false };
  const [{ data: member }, { data: prof }] = await Promise.all([
    sb.from("community_profiles").select("*").eq("id", auth.user.id).maybeSingle(),
    sb.from("profiles").select("role").eq("id", auth.user.id).maybeSingle(),
  ]);
  return { sb, user: auth.user, member: member as Member | null, staff: ["admin", "moderator"].includes(prof?.role ?? "") };
}

/** Average and count of the published reviews (of a piece, or of the whole house). */
export function summary(list: Pick<Review, "rating">[]) {
  const n = list.length;
  return { n, avg: n ? Math.round((list.reduce((s, r) => s + r.rating, 0) / n) * 10) / 10 : 0 };
}

type Sb = Awaited<ReturnType<typeof createClient>>;
export type AuthorCard = { id: string; handle: string; display_name: string; avatar_url: string | null; venus_sign: string | null };
/** Attach the public member card of each author (reviews point to the account, not to the Salon page). */
export async function withAuthors<T extends { author_id: string | null }>(sb: Sb, rows: T[]): Promise<(T & { author: AuthorCard | null })[]> {
  const ids = [...new Set(rows.map((r) => r.author_id).filter(Boolean))] as string[];
  const { data } = ids.length ? await sb.from("community_profiles").select("id, handle, display_name, avatar_url, venus_sign").in("id", ids) : { data: [] };
  const map = new Map((data ?? []).map((m) => [m.id, m as AuthorCard]));
  return rows.map((r) => ({ ...r, author: (r.author_id && map.get(r.author_id)) || null }));
}
