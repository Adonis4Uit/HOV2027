// hov-social — the house's social feed (Admin › Social, the /social page and the home band).
//
//   { action: "add", url, image?, caption?, posted_at? }  add or update one Instagram / TikTok post from its link.
//        TikTok: title + cover from the public oEmbed. Instagram: the og:image of the public page when it can be
//        read, otherwise the admin uploads a cover. Every preview is copied into Storage (media/social/…),
//        because the networks' picture links expire.
//   { action: "sync" }     Instagram (API with Instagram Login): last 24 posts, with a long-lived token kept in
//                          Vault as instagram_token (pasted in Admin › Social). Also refreshes the token.
//   { action: "refresh", id }  copy the preview again.
//
// Called by staff (JWT, role editor / shop_manager / admin) or by the database cron (header x-hov-key).
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type, x-hov-key", "access-control-allow-methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "content-type": "application/json" } });
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36";

const secret = async (name: string) => ((await db.rpc("mail_secret", { p_name: name })).data as string | null) ?? null;

async function allowed(req: Request): Promise<boolean> {
  const key = req.headers.get("x-hov-key");
  if (key) return key === (await secret("hov_mail_key"));
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return false;
  const { data: u } = await db.auth.getUser(jwt);
  if (!u?.user) return false;
  const { data: p } = await db.from("profiles").select("role, team_scope, blocked, desks").eq("id", u.user.id).maybeSingle();
  return ["admin", "editor", "shop_manager"].includes(p?.role ?? "") || (p?.role === "customer" && (p?.team_scope === "social" || (p?.desks ?? []).includes("content")) && !p?.blocked);
}

function parse(raw: string) {
  const u = new URL(raw.trim());
  const host = u.hostname.replace(/^www\.|^m\.|^vm\./, "");
  if (host.endsWith("instagram.com")) {
    const m = u.pathname.match(/^\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("instagram_link");
    const kind = m[1] === "p" ? "post" : "reel";
    return { network: "instagram" as const, url: `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/`, id: m[2], kind };
  }
  if (host.endsWith("tiktok.com")) {
    const m = u.pathname.match(/\/video\/(\d+)/) ?? u.pathname.match(/\/photo\/(\d+)/);
    return { network: "tiktok" as const, url: m ? `https://www.tiktok.com${u.pathname.split("?")[0]}` : raw.trim(), id: m?.[1] ?? null, kind: "video" };
  }
  throw new Error("network");
}

async function copy(src: string, path: string): Promise<string | null> {
  try {
    const r = await fetch(src, { headers: { "user-agent": UA } });
    if (!r.ok) return null;
    const type = r.headers.get("content-type") ?? "image/jpeg";
    if (!type.startsWith("image/")) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    const { error } = await db.storage.from("media").upload(path, buf, { contentType: type, upsert: true, cacheControl: "31536000" });
    if (error) return null;
    return `${db.storage.from("media").getPublicUrl(path).data.publicUrl}?v=${Date.now().toString(36)}`;
  } catch {
    return null;
  }
}

async function tiktokMeta(url: string) {
  const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { headers: { "user-agent": UA } });
  if (!r.ok) throw new Error("tiktok_oembed_" + r.status);
  const o = (await r.json()) as { title?: string; thumbnail_url?: string; embed_product_id?: string };
  return { caption: o.title ?? "", thumb: o.thumbnail_url ?? null, id: o.embed_product_id ?? null };
}

async function instagramOg(url: string) {
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "en" } });
    const html = await r.text();
    const pick = (p: string) => html.match(new RegExp(`<meta[^>]+property="${p}"[^>]+content="([^"]+)"`))?.[1]?.replace(/&amp;/g, "&") ?? null;
    const desc = pick("og:description") ?? pick("og:title");
    const caption = desc?.match(/:\s*[“"](.+)[”"]\s*$/s)?.[1] ?? null;
    return { thumb: pick("og:image"), caption };
  } catch {
    return { thumb: null, caption: null };
  }
}

async function add(b: { url: string; image?: string; caption?: string; posted_at?: string }) {
  const p = parse(b.url);
  let caption = b.caption ?? null;
  let image = b.image ?? null;
  let external = p.id;
  if (p.network === "tiktok") {
    const m = await tiktokMeta(p.url);
    caption ??= m.caption;
    external ??= m.id;
    if (!image && m.thumb) image = await copy(m.thumb, `social/tiktok-${external ?? crypto.randomUUID()}.jpg`);
  } else if (!image) {
    const m = await instagramOg(p.url);
    caption ??= m.caption;
    if (m.thumb) image = await copy(m.thumb, `social/instagram-${p.id}.jpg`);
  }
  const row = { network: p.network, url: p.url, external_id: external, kind: p.kind, caption, updated_at: new Date().toISOString(), ...(image ? { image } : {}), ...(b.posted_at ? { posted_at: b.posted_at } : {}) };
  const { data, error } = await db.from("social_posts").upsert(row, { onConflict: "url" }).select().single();
  if (error) throw error;
  return { post: data, needImage: !image };
}

async function sync() {
  let token = await secret("instagram_token");
  if (!token) return { error: "no_token" };
  // Keep the long-lived token alive (valid 60 days, renewable after 24 h).
  try {
    const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${token}`);
    if (r.ok) {
      const j = (await r.json()) as { access_token?: string };
      if (j.access_token && j.access_token !== token) {
        token = j.access_token;
        await db.rpc("service_set_social_token", { p_value: token });
      }
    }
  } catch { /* keep the old one */ }
  const r = await fetch(`https://graph.instagram.com/v22.0/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=24&access_token=${token}`);
  const j = (await r.json()) as { data?: { id: string; caption?: string; media_type: string; media_url?: string; thumbnail_url?: string; permalink: string; timestamp: string }[]; error?: { message: string } };
  if (!r.ok || !j.data) return { error: j.error?.message ?? `instagram_${r.status}` };
  const { data: have } = await db.from("social_posts").select("url, image").eq("network", "instagram");
  const known = new Map((have ?? []).map((h) => [h.url, h.image as string | null]));
  let added = 0;
  for (const m of j.data) {
    const url = m.permalink.split("?")[0];
    let image = known.get(url) ?? null;
    if (!image) {
      const src = m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url;
      if (src) image = await copy(src, `social/instagram-${m.id}.jpg`);
      added++;
    }
    const kind = m.media_type === "VIDEO" ? "reel" : m.media_type === "CAROUSEL_ALBUM" ? "carousel" : "post";
    await db.from("social_posts").upsert({ network: "instagram", url, external_id: m.id, kind, image, caption: m.caption ?? null, posted_at: m.timestamp, source: "sync", updated_at: new Date().toISOString() }, { onConflict: "url" });
  }
  return { ok: true, seen: j.data.length, added };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!(await allowed(req))) return json({ error: "forbidden" }, 403);
  try {
    const b = await req.json();
    if (b.action === "add") return json(await add(b));
    if (b.action === "sync") return json(await sync());
    if (b.action === "refresh") {
      const { data: p } = await db.from("social_posts").select("url, caption").eq("id", b.id).single();
      if (!p) return json({ error: "not_found" }, 404);
      return json(await add({ url: p.url, caption: p.caption ?? undefined }));
    }
    return json({ error: "action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 400);
  }
});
