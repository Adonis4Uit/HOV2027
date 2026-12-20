// House of Venus admin helper (Supabase Edge Function `hov-admin`, verify_jwt on).
// Only signed-in administrators. Creates and manages TEST accounts ("puppets") through the official
// Auth Admin API: they are real accounts (visible like everybody else) flagged in `testers` (puppet = true),
// with play money in `test_wallets` and, if wanted, app credits / Premium.
// Actions: create | update (edit a puppet: name, e-mail, password, label, flags, username, credits, Premium,
// wallet) | link (sign-in link for a puppet) | password | delete (puppets only).
// Real accounts: realCreate (name, email, role, locale, password or a «set your password» link) | realUpdate (name, e-mail,
// language, role) | realLink («set a new password» link to give the person). The super account only by itself.
// create accepts: name, handle (community username), community (visible in the community), emailMode
// (mine = the admin's own inbox with a +tag | fake = invented address @test.houseofvenus.pl, no e-mails are sent |
// custom = the typed address), password (empty = generated), locale, pln, eur, credits, premiumDays, site, app,
// simulate, label, birth (date, time, city and the chart already computed by the site's /api/chart).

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
const FAKE_DOMAIN = "test.houseofvenus.pl";
const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
const sign = (v: unknown) => (typeof v === "string" && SIGNS.includes(v) ? v : null);
const handleOf = (v: unknown) => String(v ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9._]+/g, "").replace(/^[._]+|[._]+$/g, "").slice(0, 24);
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
      const tag = `${slug(name)}${Math.floor(Math.random() * 900 + 100)}`;
      const mode = ["mine", "fake", "custom"].includes(String(body.emailMode)) ? String(body.emailMode) : body.email ? "custom" : "mine";
      let email = mode === "custom" ? String(body.email ?? "").trim().toLowerCase() : "";
      if (mode === "fake") email = `${handleOf(body.handle) || tag}.${Math.floor(Math.random() * 9000 + 1000)}@${FAKE_DOMAIN}`;
      if (!email) email = local && domain ? `${local}+hovtest-${tag}@${domain}` : "";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "email" }, 400);
      const pass = String(body.password ?? "").length >= 8 ? String(body.password) : password();
      const { data: cu, error } = await db.auth.admin.createUser({ email, password: pass, email_confirm: true, user_metadata: { full_name: name, locale } });
      if (error || !cu.user) return json({ error: error?.message?.includes("registered") ? "exists" : error?.message ?? "create" }, 400);
      const id = cu.user.id;
      await db.from("testers").upsert({ user_id: id, site: body.site !== false, app: body.app !== false, puppet: true, simulate: body.simulate !== false, label: String(body.label ?? "").slice(0, 60) || null, added_by: me.user.id });
      await db.from("test_wallets").upsert({ user_id: id, pln: num(body.pln, 10_000_000), eur: num(body.eur, 10_000_000) });
      const credits = num(body.credits, 1_000_000), days = num(body.premiumDays, 3660);
      // Birth data (optional): the chart was computed by the site (same code as a real member's profile).
      const b = (body.birth ?? null) as Record<string, unknown> | null;
      const bd = b && typeof b.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : null;
      const bt = b && typeof b.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) ? b.time : null;
      const chart = bd && b?.chart && typeof b.chart === "object" ? (b.chart as Record<string, { sign?: string } | string | null>) : null;
      const ch = (k: string) => sign((chart?.[k] as { sign?: string } | null)?.sign);
      const birth = bd
        ? {
            birth_date: bd, birth_time: bt, birth_city_id: Number.isInteger(b!.cityId) ? b!.cityId : null,
            birth_city_name: typeof b!.cityName === "string" ? b!.cityName.slice(0, 120) : null,
            birth_tz: typeof b!.tz === "string" ? b!.tz.slice(0, 60) : null,
            birth_lat: Number.isFinite(b!.lat) ? b!.lat : null, birth_lng: Number.isFinite(b!.lng) ? b!.lng : null,
          }
        : null;
      const signs = chart ? { sun_sign: ch("sun"), moon_sign: ch("moon"), venus_sign: ch("venus") } : {};
      await db.from("profiles").update({
        full_name: name, locale,
        ...(birth ? { ...birth, ...signs, ascendant_sign: ch("ascendant"), element: typeof chart?.dominantElement === "string" ? chart.dominantElement : null, chart, chart_updated_at: new Date().toISOString() } : {}),
      }).eq("id", id);
      if (body.app !== false) {
        await db.from("app_profiles").upsert({
          id, email, display_name: name, locale, credits, premium_until: days ? new Date(Date.now() + days * 86400000).toISOString() : null, origin: "web",
          ...(birth ? { birth_date: birth.birth_date, birth_time: birth.birth_time, birth_city_name: birth.birth_city_name, birth_tz: birth.birth_tz, birth_lat: birth.birth_lat, birth_lng: birth.birth_lng, ...signs } : {}),
        });
      }
      // Community username (optional): hidden from other members unless asked.
      let handle = handleOf(body.handle);
      if (handle) {
        for (let i = 0; i < 5; i++) {
          const { error: he } = await db.from("community_profiles").insert({ id, handle, display_name: name, visible: body.community === true, venus_sign: (signs as { venus_sign?: string | null }).venus_sign ?? null });
          if (!he) break;
          if (!String(he.message).includes("duplicate") || String(he.message).includes("pkey")) { handle = ""; break; }
          handle = `${handleOf(body.handle).slice(0, 20)}${Math.floor(Math.random() * 900 + 100)}`;
        }
      }
      return json({ ok: true, id, email, password: pass, handle, fake: mode === "fake" });
    }

    // ---------- REAL accounts (Admin › Users › «New user» and «Manage»): never puppets, the super account only by itself ----------
    const ROLES = ["customer", "moderator", "editor", "shop_manager", "astrologer", "admin"];
    const isSuperMe = await db.from("profiles").select("super").eq("id", me.user.id).maybeSingle().then((r) => r.data?.super === true);
    const linkFor = async (email: string, type: "magiclink" | "recovery", locale: string) => {
      const { data, error } = await db.auth.admin.generateLink({ type, email });
      if (error || !data.properties?.hashed_token) throw new Error(error?.message ?? "link");
      const next = type === "recovery" ? `/${locale}/reset-password` : `/${locale}/account`;
      return `${SITE}/api/auth/confirm?token_hash=${data.properties.hashed_token}&type=${type}&next=${encodeURIComponent(next)}`;
    };
    if (body.action === "realCreate") {
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "email" }, 400);
      const name = String(body.name ?? "").trim().slice(0, 80);
      const locale = ["pl", "en", "it"].includes(String(body.locale)) ? String(body.locale) : "pl";
      const role = ROLES.includes(String(body.role)) ? String(body.role) : "customer";
      const pass = String(body.password ?? "").trim();
      if (pass && pass.length < 8) return json({ error: "password" }, 400);
      const { data: cu, error } = await db.auth.admin.createUser({ email, password: pass || password(), email_confirm: true, user_metadata: { full_name: name, locale } });
      if (error || !cu.user) return json({ error: error?.message?.includes("registered") ? "exists" : error?.message ?? "create" }, 400);
      const nid = cu.user.id;
      // The profile row is made by the sign-up trigger: wait for it, then set name, language and role.
      for (let i = 0; i < 10; i++) { const { data } = await db.from("profiles").select("id").eq("id", nid).maybeSingle(); if (data) break; await new Promise((r) => setTimeout(r, 300)); }
      const { error: pe } = await db.from("profiles").update({ full_name: name || null, locale, role, email }).eq("id", nid);
      if (pe) return json({ error: pe.message, id: nid }, 400);
      const url = pass ? null : await linkFor(email, "recovery", locale).catch(() => null);
      return json({ ok: true, id: nid, email, role, url, password: pass ? null : undefined });
    }
    if (body.action === "realUpdate" || body.action === "realLink") {
      const rid = String(body.user ?? "");
      if (!/^[0-9a-f-]{36}$/.test(rid)) return json({ error: "user" }, 400);
      const { data: tp } = await db.from("profiles").select("id, email, role, super, locale").eq("id", rid).maybeSingle();
      if (!tp) return json({ error: "user" }, 404);
      if (tp.super && !isSuperMe) return json({ error: "super" }, 403);
      const locale = ["pl", "en", "it"].includes(String(body.locale ?? tp.locale)) ? String(body.locale ?? tp.locale) : "pl";
      if (body.action === "realLink") {
        // Only «set a new password»: a sign-in link to someone else's real account is never made (no impersonation).
        return json({ ok: true, url: await linkFor(String(tp.email), "recovery", locale) });
      }
      const upd: Record<string, unknown> = {};
      if (typeof body.name === "string") upd.full_name = body.name.trim().slice(0, 80) || null;
      if (body.locale) upd.locale = locale;
      if (typeof body.role === "string") {
        if (!ROLES.includes(body.role)) return json({ error: "role" }, 400);
        if (rid === me.user.id && body.role !== "admin") return json({ error: "self" }, 400);
        upd.role = body.role;
      }
      if (typeof body.email === "string" && body.email.trim().toLowerCase() !== String(tp.email ?? "").toLowerCase()) {
        const em = body.email.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return json({ error: "email" }, 400);
        const { error } = await db.auth.admin.updateUserById(rid, { email: em, email_confirm: true });
        if (error) return json({ error: error.message.includes("registered") || error.message.includes("exists") ? "exists" : error.message }, 400);
        upd.email = em;
      }
      if (typeof body.name === "string") await db.auth.admin.updateUserById(rid, { user_metadata: { full_name: upd.full_name ?? "" } }).catch(() => null);
      if (Object.keys(upd).length) { const { error } = await db.from("profiles").update(upd).eq("id", rid); if (error) return json({ error: error.message }, 400); }
      return json({ ok: true });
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
    if (body.action === "update") {
      // Only the fields sent change; an empty value leaves the field as it is.
      const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
      const locale = ["pl", "en", "it"].includes(String(body.locale)) ? String(body.locale) : null;
      const attrs: Record<string, unknown> = {};
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (email) {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "email" }, 400);
        attrs.email = email;
        attrs.email_confirm = true;
      }
      if (typeof body.password === "string" && body.password.length >= 8) attrs.password = body.password;
      if (name) attrs.user_metadata = { full_name: name, ...(locale ? { locale } : {}) };
      if (Object.keys(attrs).length) {
        const { error } = await db.auth.admin.updateUserById(id, attrs);
        if (error) return json({ error: error.message.includes("registered") || error.message.includes("exists") ? "exists" : error.message }, 400);
      }
      if (email) await db.from("profiles").update({ email }).eq("id", id);
      if (name || locale) await db.from("profiles").update({ ...(name ? { full_name: name } : {}), ...(locale ? { locale } : {}) }).eq("id", id);
      const flags: Record<string, unknown> = {};
      for (const k of ["site", "app", "simulate"]) if (typeof body[k] === "boolean") flags[k] = body[k];
      if (typeof body.label === "string") flags.label = body.label.trim().slice(0, 60) || null;
      if (Object.keys(flags).length) await db.from("testers").update(flags).eq("user_id", id);
      if (body.pln !== undefined || body.eur !== undefined) {
        const { data: w } = await db.from("test_wallets").select("pln, eur").eq("user_id", id).maybeSingle();
        await db.from("test_wallets").upsert({ user_id: id, pln: body.pln !== undefined ? num(body.pln, 10_000_000) : Number(w?.pln ?? 0), eur: body.eur !== undefined ? num(body.eur, 10_000_000) : Number(w?.eur ?? 0), updated_at: new Date().toISOString() });
      }
      const app: Record<string, unknown> = {};
      if (body.credits !== undefined) app.credits = num(body.credits, 1_000_000);
      if (body.premiumDays !== undefined) { const d = num(body.premiumDays, 3660); app.premium_until = d ? new Date(Date.now() + d * 86400000).toISOString() : null; }
      if (name) app.display_name = name;
      if (email) app.email = email;
      if (Object.keys(app).length) {
        const { data: ap } = await db.from("app_profiles").select("id").eq("id", id).maybeSingle();
        if (ap) await db.from("app_profiles").update(app).eq("id", id);
        else if ((body.credits !== undefined || body.premiumDays !== undefined) && body.app !== false) {
          const { data: u } = await db.auth.admin.getUserById(id);
          await db.from("app_profiles").insert({ id, email: u.user?.email ?? email, display_name: name || u.user?.user_metadata?.full_name || "Test", locale: locale ?? "pl", origin: "web", credits: 0, ...app });
        }
      }
      // Username in the community (empty = unchanged; "-" removes it).
      let handle: string | undefined;
      if (body.handle === "-") { await db.from("community_profiles").delete().eq("id", id); handle = ""; }
      else if (handleOf(body.handle)) {
        handle = handleOf(body.handle);
        const { data: cp } = await db.from("community_profiles").select("id").eq("id", id).maybeSingle();
        const { error: he } = cp
          ? await db.from("community_profiles").update({ handle, ...(name ? { display_name: name } : {}), ...(typeof body.community === "boolean" ? { visible: body.community } : {}) }).eq("id", id)
          : await db.from("community_profiles").insert({ id, handle, display_name: name || "Test", visible: body.community === true });
        if (he) return json({ error: String(he.message).includes("duplicate") ? "handle" : he.message }, 400);
      } else if (typeof body.community === "boolean") await db.from("community_profiles").update({ visible: body.community }).eq("id", id);
      return json({ ok: true, handle });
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
