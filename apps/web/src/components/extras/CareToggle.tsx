"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Seasonal care reminders (1 March, June, September, December), as a notification. */
export function CareToggle() {
  const t = useTranslations("Extras.care");
  const { user } = useAuth();
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    if (!user) return;
    supabaseBrowser().from("profiles").select("care_reminders").eq("id", user.id).single().then(({ data }) => setOn(!!data?.care_reminders));
  }, [user]);
  if (!user)
    return <Link href="/login?next=/care" className="inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.16em] uppercase hover:border-ink"><Icon name="lock" className="h-4 w-4" /> {t("signIn")}</Link>;
  return (
    <button
      type="button"
      disabled={on === null}
      onClick={async () => {
        const v = !on;
        setOn(v);
        await supabaseBrowser().from("profiles").update({ care_reminders: v }).eq("id", user.id);
      }}
      className={cn("inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2 text-center text-[11px] leading-snug tracking-[0.16em] uppercase transition-colors", on ? "bg-gold text-[#0C0B0D]" : "border border-hairline hover:border-ink")}
    >
      <Icon name={on ? "check" : "star"} className="h-4 w-4 shrink-0" /> {on ? t("remindOn") : t("remind")}
    </button>
  );
}
