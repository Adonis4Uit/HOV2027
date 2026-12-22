"use client";
// HOV APP › Me › «To do now»: only what waits for the member, the same list as in the account of the site. It hides when all is done.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SiteLink } from "./SiteLink";

type Row = { icon: IconName; text: string; cta: string; href: string };

export function AppTodo() {
  const t = useTranslations("Account.todo");
  const tk = useTranslations("Readings.kinds");
  const on = useFeature("appTodo");
  const { user, profile } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const id = user?.id, noTime = !!profile?.birth_date && !profile?.birth_time;
  useEffect(() => {
    if (!id || !on) return setRows([]);
    let stop = false;
    void (async () => {
      const sb = supabaseBrowser();
      const [o, r, g, m] = await Promise.all([
        sb.from("orders").select("id, number, status").eq("user_id", id).in("status", ["pending", "shipped"]).order("created_at", { ascending: false }).limit(4),
        sb.from("readings").select("id, kind").eq("user_id", id).eq("status", "pending").limit(3),
        sb.from("gen_orders").select("id, number, title, status, ready_at").eq("user_id", id).in("status", ["pending", "paid", "generating", "retry", "ready"]).order("created_at", { ascending: false }).limit(12),
        sb.from("direct_messages").select("id", { count: "exact", head: true }).eq("recipient_id", id).is("read_at", null),
      ]);
      if (stop) return;
      const fresh = Date.now() - 3 * 864e5, out: Row[] = [];
      for (const x of o.data ?? []) out.push(x.status === "pending" ? { icon: "bag", text: t("payOrder", { n: String(x.number) }), cta: t("pay"), href: `/account/orders#o-${x.number}` } : { icon: "bag", text: t("shipped", { n: String(x.number) }), cta: t("follow"), href: `/account/orders#o-${x.number}` });
      for (const x of r.data ?? []) out.push({ icon: "reading", text: t("payReading", { title: tk(`${x.kind}.title` as "matrix.title") }), cta: t("pay"), href: "/account/readings" });
      for (const x of g.data ?? []) {
        const title = (x.title as string | null) || `#${x.number}`, href = `/hovapp/reports/${x.id}`;
        if (x.status === "pending") out.push({ icon: "journal", text: t("payReport", { title }), cta: t("pay"), href });
        else if (x.status !== "ready") out.push({ icon: "journal", text: t("writing", { title }), cta: t("follow"), href });
        else if (x.ready_at && Date.parse(x.ready_at as string) > fresh) out.push({ icon: "journal", text: t("ready", { title }), cta: t("read"), href });
      }
      if (m.count) out.push({ icon: "mail", text: t("messages", { n: m.count }), cta: t("read"), href: "/account/messages" });
      if (noTime) out.push({ icon: "moon", text: t("time"), cta: t("add"), href: "/account/profile" });
      setRows(out.slice(0, 6));
    })().catch(() => {}); // without internet the list simply does not show
    return () => { stop = true; };
  }, [id, on, noTime]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!rows.length) return null;
  return (
    <section className="rounded-3xl border border-[color:var(--app-gold)]/40 bg-[color:var(--app-gold)]/[0.07] p-5">
      <h2 className="font-display text-2xl">{t("title")}</h2>
      <ul className="mt-2 divide-y divide-white/10">
        {rows.map((x, i) => (
          <li key={i}><SiteLink keep href={x.href} className="flex min-h-14 items-center gap-3 py-2.5"><Icon name={x.icon} className="h-5 w-5 shrink-0 text-[color:var(--app-glow)]" /><span className="min-w-0 flex-1 text-[15px] leading-snug">{x.text}</span><span className="shrink-0 rounded-full border border-white/25 px-3.5 py-2 text-[13px]">{x.cta}</span></SiteLink></li>
        ))}
      </ul>
    </section>
  );
}
