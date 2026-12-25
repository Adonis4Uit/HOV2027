"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Table = "forum_threads" | "forum_posts" | "wall_posts";
const TYPE: Record<Table, string> = { forum_threads: "thread", forum_posts: "post", wall_posts: "wall" };

/** Under a thread, a reply or a wall note: report for everyone, edit/delete for the author, hide/pin/close for moderators. */
export function Actions({ table, id, body, mine, mod, state, after }: { table: Table; id: string; body?: string; mine: boolean; mod: boolean; state: { hidden?: boolean; pinned?: boolean; locked?: boolean }; after?: string }) {
  const t = useTranslations("Salon");
  const router = useRouter();
  const sb = supabaseBrowser();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(body ?? "");
  const [msg, setMsg] = useState("");
  const set = async (patch: Record<string, unknown>) => {
    await sb.from(table).update(patch).eq("id", id);
    router.refresh();
  };
  const btn = "text-[11px] tracking-[0.14em] uppercase text-muted transition-colors hover:text-ink";
  return (
    <div className="mt-3">
      {editing && (
        <div className="mb-3 space-y-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className="w-full border border-hairline bg-transparent p-3 text-sm focus:border-gold focus:outline-none" />
          <div className="flex gap-3">
            <button type="button" className="h-9 bg-ink px-4 text-[11px] tracking-[0.16em] text-bg uppercase" onClick={async () => { await set({ body: text }); setEditing(false); }}>{t("save")}</button>
            <button type="button" className={btn} onClick={() => setEditing(false)}>{t("cancel")}</button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {mine && body !== undefined && table !== "wall_posts" && !editing && <button type="button" className={btn} onClick={() => setEditing(true)}>{t("edit")}</button>}
        {(mine || mod) && (
          <button type="button" className={cn(btn, "hover:text-red-600")} onClick={async () => { if (!confirm(t("sure"))) return; await sb.from(table).delete().eq("id", id); if (after) router.push(after); else router.refresh(); }}>{t("del")}</button>
        )}
        {mod && <button type="button" className={btn} onClick={() => set({ hidden: !state.hidden })}>{state.hidden ? t("show") : t("hide")}</button>}
        {mod && table === "forum_threads" && <button type="button" className={btn} onClick={() => set({ pinned: !state.pinned })}>{state.pinned ? t("unpin") : t("pin")}</button>}
        {mod && table === "forum_threads" && <button type="button" className={btn} onClick={() => set({ locked: !state.locked })}>{state.locked ? t("unlock") : t("lock")}</button>}
        {!mine && (
          <button type="button" className={btn} onClick={async () => { const { data: u } = await sb.auth.getUser(); if (!u.user) return router.push("/login"); await sb.from("reports").insert({ reporter_id: u.user.id, target_type: TYPE[table], target_id: id }); setMsg(t("reported")); }}>⚑ {t("report")}</button>
        )}
        {msg && <span className="text-[11px] text-gold">{msg}</span>}
      </div>
    </div>
  );
}
