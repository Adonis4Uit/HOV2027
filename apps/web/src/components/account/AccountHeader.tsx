"use client";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Aura } from "@/components/ui/Aura";
import { useFeature } from "@/components/ui/SiteUi";
import { PALETTES } from "@/lib/style";
import { Link, usePathname } from "@/i18n/navigation";
import { accountTab, type AccountGroup } from "@/lib/account-page";

/**
 * One heading for every account page. The overview greets the member; the other pages show a slim line (who you are, back
 * to the overview) and then the page's own title and lead, always with the same look and close to the top on phones.
 */
export function AccountHeader({ kicker, hello, name, venus, venusIn, overview, heads, groups }: { kicker: string; hello: string; name: string; venus: Sign | null; venusIn: string | null; overview: string; heads: Record<string, { title: string; lead?: string }>; groups: Record<AccountGroup, string> }) {
  const path = usePathname();
  const tab = accountTab(path);
  const badge = venus && (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold bg-bg text-gold"><Icon name={ZODIAC_ICONS[venus]} className="h-5 w-5" /></span>
  );
  const aura = useFeature("aura");
  const halo = badge && (aura ? <Aura colours={PALETTES[venus!]} className="mr-2">{badge}</Aura> : badge);
  if (tab.key === "overview")
    return (
      <header className="flex flex-col gap-6 border-b border-hairline pb-10 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{kicker}</p>
          <h1 className="mt-4 font-display hov-h1"><span className="hov-mask"><span>{hello}</span></span></h1>
        </div>
        {venus && <p className="hov-rise flex items-center gap-3 text-[11px] tracking-[0.24em] uppercase">{halo}{venusIn}</p>}
      </header>
    );
  // A single report and «My year» have their own big title: only the slim line here.
  const own = tab.key === "year" || path !== tab.href;
  const head = heads[tab.key];
  return (
    <header className="border-b border-hairline pb-7">
      <Link href="/account" className="group flex w-fit max-w-full items-center gap-3 text-[11px] tracking-[0.2em] text-muted uppercase hover:text-ink">
        <span aria-hidden className="transition-transform group-hover:-translate-x-1">←</span>
        <span className="truncate">{overview}{name ? ` · ${name}` : ""}</span>
      </Link>
      {!own && head && (
        <div className="mt-6 flex items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{groups[tab.group]}</p>
            <h1 className="mt-3 font-display hov-h1 text-balance">{head.title}</h1>
            {head.lead && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{head.lead}</p>}
          </div>
          {badge && <span className="hidden md:block" title={venusIn ?? undefined}>{halo}</span>}
        </div>
      )}
    </header>
  );
}
