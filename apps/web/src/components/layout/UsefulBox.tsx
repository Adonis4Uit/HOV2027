"use client";
// «Was this page useful?» at the bottom of the guides (idea 51). The answer is anonymous for guests; questions arrive in
// Admin › Help centre › Questions, and a signed-in member gets the reply in the bell.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { usePathname } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

const WHERE = /^\/(venus|matrix|tarot|numerology|numbers|astrology|horoscope|calculators?|care|journal|help|shipping|wardrobe|scanner|zine)(\/|$)/;
const asked = new Set<string>();
const send = (a: Record<string, unknown>) => supabaseBrowser().rpc("send_feedback" as never, a as never) as unknown as Promise<{ data: string | null; error: unknown }>;

export function UsefulBox() {
  const t = useTranslations("Useful"), path = usePathname(), locale = useLocale(), { user } = useAuth();
  const [st, setSt] = useState<"ask" | "yes" | "no" | "done">("ask"), [id, setId] = useState<string | null>(null), [q, setQ] = useState(""), [err, setErr] = useState(false);
  useEffect(() => { setSt("ask"); setId(null); setQ(""); setErr(false); }, [path]);
  const page = path.toLowerCase().replace(/[^a-z0-9/_-]/g, "").slice(0, 160);
  if (!WHERE.test(page) || (st === "ask" && asked.has(page))) return null;
  const vote = async (useful: boolean) => { asked.add(page); setSt(useful ? "yes" : "no"); const { data } = await send({ p_page: page, p_useful: useful, p_locale: locale }); setId(data); };
  const btn = "min-h-11 min-w-20 rounded-full border border-hairline px-6 text-[15px] transition-colors hover:border-gold hover:text-gold";
  return (
    <aside data-noprint aria-label={t("q")} className="mx-auto max-w-[1440px] hov-x pt-16">
      <div className="border-t border-hairline pt-7">
        {st === "ask" ? <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><p className="font-display text-2xl leading-tight">{t("q")}</p><span className="flex gap-2"><button type="button" onClick={() => void vote(true)} className={btn}>{t("yes")}</button><button type="button" onClick={() => void vote(false)} className={btn}>{t("no")}</button></span></div>
        : st === "done" ? <p role="status" className="font-display text-2xl leading-tight">{t("thanks")}</p> : (
          <form className="max-w-xl" onSubmit={async (e) => { e.preventDefault(); if (q.trim().length < 3) return; const { data } = id ? await send({ p_page: page, p_useful: st === "yes", p_locale: locale, p_id: id, p_question: q.trim() }) : { data: null }; if (data) setSt("done"); else setErr(true); }}>
            <label className="block font-display text-2xl leading-tight">{st === "no" ? t("missing") : t("glad")}<textarea rows={3} maxLength={500} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ph")} className="mt-3 w-full rounded-xl border border-hairline bg-transparent px-4 py-3 font-sans text-[16px] leading-normal outline-none focus:border-gold" /></label>
            <div className="mt-3 flex flex-wrap items-center gap-4"><button type="submit" disabled={q.trim().length < 3} className="min-h-11 rounded-full bg-[#7A1E4E] px-6 text-[15px] text-white disabled:opacity-50">{t("send")}</button><p className="min-w-0 flex-1 text-[14px] text-muted">{err ? t("err") : user ? t("bell") : t("guest")}</p></div>
          </form>
        )}
      </div>
    </aside>
  );
}
