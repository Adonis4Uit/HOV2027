"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

/** «It costs less now»: a notification when a piece of the wishlist goes down in price (public.price_drop_tick, every hour). On until switched off. */
export function PriceAlert() {
  const t = useTranslations("PriceAlert");
  const feature = useFeature("priceDrop");
  const { user } = useAuth();
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => { if (user && feature) supabaseBrowser().from("profiles").select("price_alerts").eq("id", user.id).single().then(({ data }) => setOn(data?.price_alerts !== false)); }, [user, feature]);
  if (!feature || !user) return null;
  return (
    <label className="mb-8 flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl border border-hairline px-5 py-3">
      <Icon name="heart" className={cn("h-5 w-5 shrink-0", on ? "text-gold" : "text-muted")} />
      <span className="min-w-0 flex-1"><span className="block text-[16px] leading-snug">{t("title")}</span><span className="block text-[13px] leading-snug text-muted">{t("lead")}</span></span>
      <input type="checkbox" role="switch" disabled={on === null} checked={!!on} onChange={async (e) => { const v = e.target.checked; setOn(v); const { error } = await supabaseBrowser().from("profiles").update({ price_alerts: v }).eq("id", user.id); if (error) setOn(!v); }} className="h-6 w-6 shrink-0 accent-[#C9A46A]" />
    </label>
  );
}
