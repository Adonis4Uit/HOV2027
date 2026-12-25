"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

/** A private link to your wishlist (for a birthday, a partner…); switch it off any time. */
export function WishlistShare() {
  const on = useFeature("wishlistShare");
  const t = useTranslations("Extras.wishShare");
  const locale = useLocale();
  const { user } = useAuth();
  const [row, setRow] = useState<{ token: string; active: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!user || !on) return;
    supabaseBrowser().from("wishlist_shares").select("token, active").maybeSingle().then(({ data }) => setRow(data));
  }, [user, on]);
  if (!on || !user) return null;
  const url = row ? `${location.origin}/${locale}/w/${row.token}` : "";
  const make = async () => {
    const sb = supabaseBrowser();
    const { data } = row ? await sb.from("wishlist_shares").update({ active: true }).eq("user_id", user.id).select("token, active").single() : await sb.from("wishlist_shares").insert({ user_id: user.id }).select("token, active").single();
    if (data) setRow(data);
    track("wishlistShare");
  };
  const share = async () => {
    if (navigator.share) return navigator.share({ title: t("shareTitle"), url }).catch(() => undefined);
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="mb-10 flex flex-wrap items-center gap-4 rounded-3xl border border-hairline p-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold"><Icon name="gift" className="h-5 w-5" /></span>
      <div className="min-w-[200px] flex-1">
        <p className="text-sm font-medium">{t("title")}</p>
        <p className="text-xs leading-relaxed text-muted">{row?.active ? t("on") : t("text")}</p>
        {row?.active && <p className="mt-1 truncate font-mono text-[11px] text-muted">{url}</p>}
      </div>
      {row?.active ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void share()} className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[11px] tracking-[0.16em] text-bg uppercase">
            <Icon name={copied ? "check" : "external"} className="h-4 w-4" /> {copied ? t("copied") : t("share")}
          </button>
          <button type="button" onClick={async () => { await supabaseBrowser().from("wishlist_shares").update({ active: false }).eq("user_id", user.id); setRow({ ...row, active: false }); }} className="inline-flex h-10 items-center rounded-full border border-hairline px-4 text-[11px] tracking-[0.16em] uppercase hover:border-ink">
            {t("stop")}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => void make()} className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[11px] tracking-[0.16em] text-bg uppercase">
          <Icon name="plus" className="h-4 w-4" /> {t("create")}
        </button>
      )}
    </div>
  );
}
