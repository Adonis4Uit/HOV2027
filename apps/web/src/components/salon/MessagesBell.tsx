"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Header envelope with the number of unread private messages (checked every minute and on each page). */
export function MessagesBell() {
  const { user } = useAuth();
  const { sections } = useSiteUi();
  const path = usePathname();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!user || sections?.community === false) return;
    const check = () =>
      supabaseBrowser().from("direct_messages").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null).then(({ count }) => setN(count ?? 0));
    check();
    const id = setInterval(check, 60000);
    return () => clearInterval(id);
  }, [user, path, sections?.community]);
  if (!user || !n) return null;
  return (
    <Link href="/account/messages" aria-label={`${n}`} className="relative flex h-9 w-8 items-center justify-center rounded-full transition-colors hover:text-gold sm:w-9">
      <Icon name="mail" className="h-[18px] w-[18px]" />
      <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 animate-[hov-pop_.5s_ease-out] items-center justify-center rounded-full bg-plum px-1 font-mono text-[10px] text-white">{n}</span>
    </Link>
  );
}
