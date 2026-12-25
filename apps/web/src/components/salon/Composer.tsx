"use client";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { emojify, emojifyTyping } from "@/lib/emoji";
import { EmojiPicker } from "./EmojiPicker";
import { RichText } from "./RichText";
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
  const area = useRef<HTMLTextAreaElement>(null);
  const pick = (x: string) => {
    const el = area.current;
    const at = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? at;
    const next = body.slice(0, at) + x + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + x.length, at + x.length);
    });
  };
  const hasCode = /:[a-z_]{2,16}:/.test(body);
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const text = emojify(body.trim());
        if (!text) return setErr(t("needBody"));
        // A thread needs a title: if none was written, the first words of the message become it.
        let head = title.trim();
        if (withTitle && head.length < 3) head = text.replace(/\s+/g, " ").slice(0, 70).replace(/\s\S*$/, (m) => (text.length > 70 ? "…" : m));
        if (withTitle && head.length < 3) return setErr(t("needTitle"));
        setBusy(true);
        setErr("");
        const sb = supabaseBrowser();
        const q =
          kind === "thread" ? sb.from("forum_threads").insert({ category_id: target, author_id: userId, title: head, body: text }).select("id").single()
          : kind === "reply" ? sb.from("forum_posts").insert({ thread_id: target, author_id: userId, body: text }).select("id").single()
          : kind === "wall" ? sb.from("wall_posts").insert({ profile_id: target, author_id: userId, body: text }).select("id").single()
          : sb.from("direct_messages").insert({ sender_id: userId, recipient_id: target, body: text }).select("id").single();
        const { data, error } = await q;
        setBusy(false);
        if (error) return setErr(t("sendError"));
        setTitle("");
        setBody("");
        if (onSent) onSent(data?.id);
        else if (kind === "thread" && data?.id) router.push(`/salon/t/${data.id}`);
        else router.refresh();
      }}
    >
      {withTitle && <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder={t("titlePh")} className="h-12 w-full border-b border-hairline bg-transparent font-display text-xl focus:border-gold focus:outline-none" />}
      <textarea ref={area} value={body} onChange={(e) => { setBody(emojifyTyping(e.target.value)); setErr(""); }} rows={rows} placeholder={placeholder ?? t("bodyPh")} className="w-full resize-y border border-hairline bg-transparent p-3 text-[15px] leading-relaxed focus:border-gold focus:outline-none" />
      {hasCode && (
        <p className="rounded-xl bg-surface/60 px-3 py-2 text-[14px] leading-relaxed"><span className="mr-2 text-[11px] tracking-[0.16em] text-muted uppercase">{t("preview")}</span><RichText text={body} /></p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <EmojiPicker onPick={pick} />
        <button type="submit" disabled={busy || !body.trim()} className="inline-flex h-11 items-center bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-40">{busy ? "…" : kind === "reply" ? t("reply") : t("publish")}</button>
        {err && <span role="alert" className="animate-[hov-pop_.4s_ease-out] text-sm text-red-600">{err}</span>}
      </div>
    </form>
  );
}
