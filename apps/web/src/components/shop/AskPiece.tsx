"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

/** The form of «The piece answers»: three questions ready to touch, or your own. */
export function AskPiece({ productId, slug }: { productId: string; slug: string }) {
  const t = useTranslations("PieceAnswers"), locale = useLocale(), { user, profile } = useAuth();
  const [q, setQ] = useState(""), [msg, setMsg] = useState<"sent" | "many" | "error" | null>(null), [busy, setBusy] = useState(false);
  if (!user) return <p className="mt-6 text-[15px] leading-relaxed">{t("signIn")} <Link href={`/login?next=/shop/${slug}`} className="underline underline-offset-4">{t("login")}</Link></p>;
  if (msg === "sent") return <p role="status" className="mt-6 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-4 text-[15px] leading-relaxed">{t("sent")}</p>;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim().length < 3) return;
    setBusy(true); setMsg(null);
    // Only the first name is shown under the question.
    const name = (profile?.full_name ?? "").trim().split(/\s+/)[0] ?? "";
    const { error } = await supabaseBrowser().rpc("ask_piece" as never, { p_product: productId, p_question: q.trim(), p_name: name, p_locale: locale } as never);
    setBusy(false); setMsg(error ? (error.message.includes("too_many") ? "many" : "error") : "sent");
  };
  return (
    <form onSubmit={send} className="mt-6">
      <div className="flex flex-wrap gap-2">{(t.raw("ready") as string[]).map((x) => <button key={x} type="button" onClick={() => setQ(x)} className="min-h-11 rounded-full border border-hairline px-4 text-left text-[14px] transition-colors hover:border-gold">{x}</button>)}</div>
      <label className="mt-4 block text-[14px]">{t("yours")}
        <textarea value={q} onChange={(e) => setQ(e.target.value)} maxLength={600} rows={3} className="mt-2 block w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-[16px] outline-none focus:border-gold" />
      </label>
      <button type="submit" disabled={busy || q.trim().length < 3} className="mt-3 min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg transition-opacity disabled:opacity-40">{t("send")}</button>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">{t("public")}</p>
      {msg && <p role="alert" className="mt-3 text-[14px] text-plum dark:text-gold">{t(msg)}</p>}
    </form>
  );
}
