"use client";
import { useNotice } from "@/components/ui/Notices";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Heart toggle; asks visitors to sign in first. */
export function WishlistButton({ productId }: { productId: string }) {
  const t = useTranslations("Account");
  const { user } = useAuth();
  const router = useRouter();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!user) return setOn(false);
    supabaseBrowser()
      .from("wishlist")
      .select("product_id")
      .eq("product_id", productId)
      .maybeSingle()
      .then(({ data }) => setOn(!!data));
  }, [user, productId]);
  const notice = useNotice();
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t("wishlistRemove") : t("wishlistAdd")}
      title={on ? t("wishlistRemove") : t("wishlistAdd")}
      onClick={async () => {
        if (!user) return router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        const sb = supabaseBrowser();
        setOn(!on);
        if (on) { await sb.from("wishlist").delete().eq("product_id", productId).eq("user_id", user.id); notice("wishlist_removed"); }
        else { await sb.from("wishlist").insert({ product_id: productId, user_id: user.id }); notice("wishlist_added"); }
      }}
      className={cn("flex h-14 w-14 shrink-0 items-center justify-center border transition-colors", on ? "border-gold bg-gold/10 text-gold" : "border-hairline hover:border-ink")}
    >
      <Icon name="heart" className={cn("h-5 w-5", on && "[&_path]:fill-current")} />
    </button>
  );
}
