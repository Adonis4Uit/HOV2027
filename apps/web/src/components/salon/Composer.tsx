"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Write a thread, a reply, a wall note or a private message. */
export function Composer({ kind, target, userId, placeholder, withTitle, rows = 4, onSent }: { kind: "thread" | "reply" | "wall" | "dm"; target: string; userId: string; placeholder?: string; withTitle?: boolean; rows?: number; onSent?: (id?: string) => void }) {
  const t = useTranslations("Salon");
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!body.trim() || (withTitle && title.trim().length < 3)) return;
        setBusy(true);
        setErr("");
        const sb = supabaseBrowser();
        const q =
          kind === "thread" ? sb.from("forum_threads").insert({ category_id: target, author_id: userId, title: title.trim(), body: body.trim() }).select("id").single()
          : kind === "reply" ? sb.from("forum_posts").insert({ thread_id: target, author_id: userId, body: body.trim() }).select("id").single()
          : kind === "wall" ? sb.from("wall_posts").insert({ profile_id: target, author_id: userId, body: body.trim() }).select("id").single()
          : sb.from("direct_messages").insert({ sender_id: userId, recipient_id: target, body: body.trim() }).select("id").single();
        const { data, error } = await q;
        setBusy(false);
        if (error) return setErr(error.message);
        setTitle("");
        setBody("");
        if (onSent) onSent(data?.id);
        else if (kind === "thread" && data?.id) router.push(`/salon/t/${data.id}`);
        else router.refresh();
      }}
    >
      {withTitle && <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder={t("titlePh")} className="h-12 w-full border-b border-hairline bg-transparent font-display text-xl focus:border-gold focus:outline-none" />}
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={rows} placeholder={placeholder ?? t("bodyPh")} className="w-full resize-y border border-hairline bg-transparent p-3 text-[15px] leading-relaxed focus:border-gold focus:outline-none" />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy || !body.trim()} className="inline-flex h-11 items-center bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-40">{busy ? "…" : kind === "reply" ? t("reply") : t("publish")}</button>
        {err && <span className="text-sm text-red-600">{err}</span>}
      </div>
    </form>
  );
}
