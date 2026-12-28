import "server-only";
// Admin › Notice centre (idea 52): everything the team should know, from every part of the house, in one list. What each person may
// read is decided by the database (RLS): a table that answers nothing simply adds nothing. «Seen» marks: table admin_seen.
import type { SupabaseClient } from "@supabase/supabase-js";

export type Notice = { id: string; kind: string; title: string; note?: string; href: string; at: string; urgent?: boolean };
export async function loadInbox(db: SupabaseClient, uid: string): Promise<{ list: Notice[]; seen: string[] }> {
  const since = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
  const [ev, qs, gen, err, rq, wd, rem, seen] = await Promise.all([
    db.from("admin_events").select("id, kind, label, href, created_at").gte("created_at", since(60)).order("id", { ascending: false }).limit(300),
    db.from("page_feedback").select("id, page, question, created_at").eq("status", "open").is("passage" as never, null).order("created_at", { ascending: false }).limit(100),
    db.from("gen_orders").select("id, number, title, product, status, error, refund_due, updated_at").or("status.eq.failed,refund_due.eq.true").is("resolved_at", null).order("updated_at", { ascending: false }).limit(60),
    db.from("client_errors").select("id, at, path, message").gte("at", since(14)).order("id", { ascending: false }).limit(200),
    db.from("house_requests").select("id, kind, title, created_at").eq("status", "open").order("created_at", { ascending: false }).limit(60),
    db.from("withdrawals").select("*").order("created_at", { ascending: false }).limit(20),
    db.from("team_reminders").select("id, body, due, created_at").is("done_at", null).order("due").limit(40),
    db.from("admin_seen").select("item").eq("user_id", uid).limit(3000),
  ]);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  const errs = new Map<string, { id: number; at: string; path: string; n: number }>();
  for (const e of err.data ?? []) { const k = String(e.message ?? "").slice(0, 140), x = errs.get(k); if (x) x.n++; else errs.set(k, { id: e.id, at: e.at, path: e.path, n: 1 }); }
  const list: Notice[] = [
    ...(ev.data ?? []).filter((e) => !["request", "question"].includes(e.kind)).map((e) => ({ id: `e${e.id}`, kind: e.kind, title: e.label, href: e.href ?? "/admin", at: e.created_at })),
    ...(qs.data ?? []).map((q) => ({ id: `q${q.id}`, kind: "question", title: q.question ?? "", note: q.page, href: "/admin/help?tab=questions", at: q.created_at, urgent: true })),
    ...(gen.data ?? []).map((o) => ({ id: `g${o.id}`, kind: "gen", title: `#${o.number} ${o.title || o.product}`, note: String(o.error ?? "").slice(0, 160) || undefined, href: "/admin/reports?tab=problems", at: o.updated_at, urgent: true })),
    ...[...errs].map(([m, e]) => ({ id: `x${e.id}`, kind: "error", title: m, note: `${e.path}${e.n > 1 ? ` · ×${e.n}` : ""}`, href: "/admin/today?tab=health", at: e.at })),
    ...(rq.data ?? []).map((r) => ({ id: `r${r.id}`, kind: "request", title: r.title, href: "/admin/lab", at: r.created_at, urgent: true })),
    ...((wd.data ?? []) as { id: string; order_number?: string | number; name?: string; status?: string; created_at: string }[]).filter((w) => !["done", "closed", "refunded"].includes(String(w.status))).map((w) => ({ id: `w${w.id}`, kind: "withdrawal", title: [w.order_number, w.name].filter(Boolean).join(" · ") || String(w.id).slice(0, 8), href: "/admin/legal", at: w.created_at, urgent: true })),
    ...(rem.data ?? []).filter((r) => r.due && r.due <= today).map((r) => ({ id: `m${r.id}`, kind: "reminder", title: r.body, href: "/admin/today?tab=todo", at: `${r.due}T08:00:00Z`, urgent: true })),
  ];
  return { list: list.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)), seen: (seen.data ?? []).map((s) => s.item as string) };
}
