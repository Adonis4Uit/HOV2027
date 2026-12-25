// hov-links (D54): once a week it walks through the site like a visitor. It opens every page of the sitemap in Polish and one in eight in the
// other two languages, follows the links it meets, and writes in `site_links` what is broken, slow or too heavy, and on which page.
//   { op: "start" }            a new walk (cron «hov-links» with x-hov-key, or an administrator from Admin › Today › Links)
//   { op: "next", id }         the next piece of the same walk (it calls itself: one call lasts at most ~100 seconds)
// Nothing is changed here: «Fix it» is the database function admin_fix_link.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { type Finding, guess, links, pathOf, SITE, SKIP } from "./walk.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type, x-hov-key", "access-control-allow-methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "content-type": "application/json" } });
const UA = "HOV-links/1 (+https://houseofvenus.pl)", BUDGET = 95_000, AT_ONCE = 3, SLOW = 3000, HEAVY = 1200, FROM = 6;
type Src = { page: string; text: string };
/** todo: pages still to open; seen: opened or waiting; met: links met on the way that no page of the sitemap has, with where; out: addresses of others. */
type Todo = { pages: string[]; known: string[]; met: Record<string, Src[]>; out: Record<string, Src[]>; again: string[]; asked: number };

async function secret() { return ((await db.rpc("mail_secret", { p_name: "hov_mail_key" })).data as string | null) ?? null; }
async function allowed(req: Request): Promise<boolean> {
  const key = req.headers.get("x-hov-key");
  if (key) return key === (await secret());
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return false;
  const { data: u } = await db.auth.getUser(jwt);
  if (!u?.user) return false;
  const { data: p } = await db.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
  return p?.role === "admin";
}
async function open(url: string, body = true, ms = 20_000): Promise<{ status: number; ms: number; html: string }> {
  const t = Date.now();
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,*/*" }, signal: AbortSignal.timeout(ms), redirect: "follow" });
    const type = r.headers.get("content-type") ?? "";
    if (body && type.includes("html")) { const html = await r.text(); return { status: r.status, ms: Date.now() - t, html }; }
    await r.body?.cancel();
    return { status: r.status, ms: Date.now() - t, html: "" };
  } catch (e) { return { status: /dns|resolve|lookup/i.test(String(e)) ? -1 : 0, ms: Date.now() - t, html: "" }; }
}
async function pool<T>(xs: T[], n: number, f: (x: T) => Promise<void>, stop: () => boolean) {
  await Promise.all(Array.from({ length: n }, async () => { while (xs.length && !stop()) await f(xs.shift()!); }));
}
const note = (o: Record<string, Src[]>, k: string, s: Src) => { const a = (o[k] ??= []); if (a.length < FROM && !a.some((x) => x.page === s.page)) a.push(s); };

async function step(id: number) {
  const { data: row } = await db.from("site_links").select("todo, results, pages, total, done_at").eq("id", id).maybeSingle();
  if (!row || row.done_at) return;
  const todo = row.todo as Todo, res = row.results as Finding[], end = Date.now() + BUDGET, over = () => Date.now() > end;
  let pages = row.pages as number;
  const known = new Set(todo.known);
  const look = (page: string, html: string) => {
    for (const l of links(html)) {
      const p = pathOf(l.href), s = { page, text: l.text };
      if (p !== null) { if (!SKIP.test(p) && !known.has(p)) note(todo.met, p, s); }
      else if (/^https:\/\//.test(l.href) && Object.keys(todo.out).length < 120) note(todo.out, l.href.replace(/&amp;/g, "&"), s);
    }
  };
  await pool(todo.pages, AT_ONCE, async (p) => {
    const r = await open(SITE + p), kb = Math.round(r.html.length / 1024), me = { page: p, text: "sitemap" };
    pages++;
    if (r.status !== 200) { if (r.status >= 500 || r.status <= 0) todo.again.push(p); else res.push({ k: "dead", url: p, status: r.status, from: [me] }); return; }
    if (r.ms > SLOW) todo.again.push(p);
    if (kb > HEAVY) res.push({ k: "heavy", url: p, kb, from: [] });
    look(p, r.html);
  }, over);
  if (!todo.pages.length && !over()) {
    // One at a time, to be sure: a page is slow (or down) only when it is so again without company.
    await pool(todo.again, 1, async (p) => {
      const r = await open(SITE + p);
      if (r.status !== 200) res.push({ k: "dead", url: p, status: r.status, from: [{ page: p, text: "sitemap" }] });
      else { if (r.ms > SLOW) res.push({ k: "slow", url: p, ms: r.ms, from: [] }); look(p, r.html); }
    }, over);
    // The links that no sitemap names.
    const met = Object.keys(todo.met), list = [...known];
    await pool(met, AT_ONCE, async (p) => {
      const lang = todo.met[p]![0]!.page.match(/^\/(pl|en|it)/)?.[0] ?? "/pl", file = /^\/(media|gen|files|feeds|icons|fonts|_)/.test(p) || /\.[a-z0-9]{2,5}$/i.test(p);
      const r = await open(SITE + (file ? p : p === "/" ? lang : lang + p), false);
      pages++;
      if (r.status === 404 || r.status === 410) res.push({ k: "dead", url: p, status: r.status, from: todo.met[p]!, guess: guess(p, list) });
      known.add(p); delete todo.met[p];
    }, over);
    // The addresses of others: only what is surely gone counts, many sites close the door to robots.
    if (!Object.keys(todo.met).length) await pool(Object.keys(todo.out), AT_ONCE, async (u) => {
      const r = await open(u, false, 10_000);
      if (r.status === 404 || r.status === 410 || r.status === -1) res.push({ k: "out", url: u, status: r.status, from: todo.out[u]! });
      delete todo.out[u];
    }, over);
  }
  todo.known = [...known];
  const left = todo.pages.length + todo.again.length + Object.keys(todo.met).length + Object.keys(todo.out).length, asked = (todo.asked ?? 0) + 1;
  // Twelve pieces at most: a walk can never go on for ever.
  const done = !left || asked >= 12, dead = res.filter((x) => x.k === "dead" || x.k === "out").length, slow = res.filter((x) => x.k === "slow" || x.k === "heavy").length;
  await db.from("site_links").update({ pages, results: res, dead, slow, todo: done ? {} : { ...todo, asked }, ...(done ? { done_at: new Date().toISOString() } : {}) }).eq("id", id);
  if (done) { if (dead) await db.rpc("admin_event", { p_kind: "site_links", p_label: String(dead), p_href: "/admin/today?tab=links" }); return; }
  await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/hov-links`, { method: "POST", headers: { "content-type": "application/json", "x-hov-key": (await secret()) ?? "" }, body: JSON.stringify({ op: "next", id }) }).then((r) => r.body?.cancel()).catch(() => undefined);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (!(await allowed(req))) return json({ ok: false, error: "forbidden" }, 403);
  const body = await req.json().catch(() => ({})) as { op?: string; id?: number };
  // deno-lint-ignore no-explicit-any
  const later = (p: Promise<unknown>) => (globalThis as any).EdgeRuntime?.waitUntil ? (globalThis as any).EdgeRuntime.waitUntil(p) : void p;
  if (body.op === "next" && req.headers.get("x-hov-key") && body.id) { later(step(Number(body.id))); return json({ ok: true }); }
  if (body.op !== "start") return json({ ok: false, error: "op" }, 400);
  const { data: on } = await db.from("site_links").select("id").is("done_at", null).gt("started_at", new Date(Date.now() - 30 * 60_000).toISOString()).limit(1).maybeSingle();
  if (on) return json({ ok: false, error: "wait" }, 409);
  const map = await fetch(`${SITE}/sitemap.xml`, { headers: { "user-agent": UA } }).then((r) => r.text()).catch(() => "");
  const all = [...new Set([...map.matchAll(/(?:<loc>|href=")https:\/\/houseofvenus\.pl(\/[^<"]*)/g)].map((m) => m[1]!.replace(/\/+$/, "")))];
  if (!all.length) return json({ ok: false, error: "sitemap" }, 502);
  const pl = all.filter((p) => /^\/pl(\/|$)/.test(p)).slice(0, 900), rest = all.filter((p) => /^\/(en|it)(\/|$)/.test(p)).filter((_, i) => i % 8 === 0).slice(0, 200), pages = [...pl, ...rest];
  const todo: Todo = { pages, known: [...new Set(all.map((p) => pathOf(p)!))], met: {}, out: {}, again: [], asked: 0 };
  const { data, error } = await db.from("site_links").insert({ total: pages.length, todo }).select("id").single();
  if (error) return json({ ok: false, error: error.message }, 500);
  later(step(data.id));
  return json({ ok: true, id: data.id, total: pages.length });
});
