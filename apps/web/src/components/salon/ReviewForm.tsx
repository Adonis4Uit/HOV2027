"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Stars that light up under the finger, a title, a few words; published after moderation. */
export function ReviewForm({ productId }: { productId?: string | null }) {
  const t = useTranslations("Reviews");
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  if (!user)
    return (
      <Link href="/login" className="inline-flex h-11 items-center border border-ink px-6 text-[11px] tracking-[0.22em] uppercase hover:bg-ink hover:text-bg">{t("login")}</Link>
    );
  if (state === "done") return <p className="animate-[hov-fade_.5s_both] font-display text-2xl italic">{t("pending")}</p>;
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) return;
        setState("busy");
        const { error } = await supabaseBrowser().from("reviews").insert({ author_id: user.id, product_id: productId ?? null, rating, title: title || null, body: body || null });
        setState(error ? "error" : "done");
      }}
    >
      <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{t("rating")}</p>
      <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" onMouseEnter={() => setHover(i)} onClick={() => setRating(i)} aria-label={`${i}`} className={cn("text-3xl leading-none transition-transform duration-200 active:scale-90", (hover || rating) >= i ? "scale-110 text-gold" : "text-hairline")}>
            ★
          </button>
        ))}
      </div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={t("titlePh")} className="h-11 w-full border-b border-hairline bg-transparent focus:border-gold focus:outline-none" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={3000} rows={4} placeholder={t("bodyPh")} className="w-full border border-hairline bg-transparent p-3 text-sm focus:border-gold focus:outline-none" />
      <button type="submit" disabled={!rating || state === "busy"} className="inline-flex h-11 items-center bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum disabled:opacity-40">{state === "busy" ? "…" : t("submit")}</button>
      {state === "error" && <p className="text-sm text-red-600">!</p>}
    </form>
  );
}
