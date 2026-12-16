// House of Venus admin helper (Supabase Edge Function `hov-admin`, verify_jwt on).
// Only signed-in administrators. Creates and manages TEST accounts ("puppets") through the official
// Auth Admin API: they are real accounts (visible like everybody else) flagged in `testers` (puppet = true),
// with play money in `test_wallets` and, if wanted, app credits / Premium.
// Actions: create | link (sign-in link for a puppet) | password | delete (puppets only).

import { createClient } from "jsr:@supabase/supabase-js@2";

const SITE = "https://houseofvenus.pl";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "").slice(0, 16) || "test";
function password() {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = crypto.getRandomValues(new Uint8Array(14));
  return Array.from(b, (x) => a[x % a.length]).join("") + "!7";
}
const num = (v: unknown, max: number) => Math.max(0, Math.min(max, Number(v) || 0));
const safeNext = (n: unknown) => (typeof n === "string" && /^\/(pl|en|it)(\/[A-Za-z0-9\-_/]*)?$/.test(n) ? n : "/pl/account");

async function puppet(id: string) {
  const { data } = await db.from("testers").select("puppet").eq("user_id", id).maybeSingle();
  return data?.puppet === true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: me } = await db.auth.getUser(jwt);
    if (!me.user) return json({ error: "auth" }, 401);
    const { data: prof } = await db.from("profiles").select("role, email").eq("id", me.user.id).maybeSingle();
    if (prof?.role !== "admin") return json({ error: "forbidden" }, 403);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    if (body.action === "create") {
      const name = String(body.name ?? "").trim().slice(0, 60) || "Test";
      const locale = ["pl", "en", "it"].includes(String(body.locale)) ? String(body.locale) : "pl";
      // Default address: the admin's own mailbox with a +tag, so every test e-mail arrives to the admin.
      const own = String(prof.email ?? me.user.email ?? "");
      const [local, domain] = own.split("@");
      let email = String(body.email ?? "").trim().toLowerCase();
      if (!email) email = local && domain ? `${local}+hovtest-${slug(name)}${Math.floor(Math.random() * 900 + 100)}@${domain}` : "";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "email" }, 400);
      const pass = String(body.password ?? "").length >= 8 ? String(body.password) : password();
      const { data: cu, error } = await db.auth.admin.createUser({ email, password: pass, email_confirm: true, user_metadata: { full_name: name, locale } });
      if (error || !cu.user) return json({ error: error?.message?.includes("registered") ? "exists" : error?.message ?? "create" }, 400);
      const id = cu.user.id;
      await db.from("testers").upsert({ user_id: id, site: body.site !== false, app: body.app !== false, puppet: true, simulate: body.simulate !== false, label: String(body.label ?? "").slice(0, 60) || null, added_by: me.user.id });
      await db.from("test_wallets").upsert({ user_id: id, pln: num(body.pln, 10_000_000), eur: num(body.eur, 10_000_000) });
      const credits = num(body.credits, 1_000_000), days = num(body.premiumDays, 3660);
      if (body.app !== false) {
        await db.from("app_profiles").upsert({ id, email, display_name: name, locale, credits, premium_until: days ? new Date(Date.now() + days * 86400000).toISOString() : null, origin: "web" });
      }
      return json({ ok: true, id, email, password: pass });
    }

    const id = String(body.user ?? "");
    if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "user" }, 400);
    if (!(await puppet(id))) return json({ error: "not_puppet" }, 403);

    if (body.action === "link") {
      const { data: u } = await db.auth.admin.getUserById(id);
      if (!u.user?.email) return json({ error: "user" }, 404);
      const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
      if (error || !data.properties?.hashed_token) return json({ error: error?.message ?? "link" }, 400);
      const next = safeNext(body.next);
      return json({ ok: true, url: `${SITE}/api/auth/confirm?token_hash=${data.properties.hashed_token}&type=magiclink&next=${encodeURIComponent(next)}` });
    }
    if (body.action === "password") {
      const pass = String(body.password ?? "").length >= 8 ? String(body.password) : password();
      const { error } = await db.auth.admin.updateUserById(id, { password: pass });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, password: pass });
    }
    if (body.action === "delete") {
      const { error } = await db.auth.admin.deleteUser(id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    return json({ error: "action" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
