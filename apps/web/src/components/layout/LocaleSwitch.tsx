"use client";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { setMyLocale } from "@/lib/actions/account";
import { cn } from "@/lib/cn";

export function LocaleSwitch() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-2 font-mono text-[11px] uppercase">
      {routing.locales.map((l, i) => (
        <span key={l} className="flex items-center gap-2">
          {i > 0 && <span className="text-hairline">/</span>}
          <button
            type="button"
            onClick={() => { void setMyLocale(l).catch(() => {}); router.replace(pathname, { locale: l }); }}
            className={cn("transition-colors", l === locale ? "text-ink" : "text-muted hover:text-ink")}
            aria-current={l === locale}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
