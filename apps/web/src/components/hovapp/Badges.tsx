"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { BADGES, earned, streak, type BadgeKey } from "@/lib/app-badges";
import { cn } from "@/lib/cn";
import { Link } from "@/i18n/navigation";
import { useMyChart } from "./useMyChart";

/** HOV app › Me › badges and milestones (switch: Admin › HOV APP › Features › Badges). */
export function WidgetLink() {
  const t = useTranslations("HovApp.homeWidget");
  const on = useFeature("homeWidget");
  if (!on) return null;
  return (
    <Link href="/hovapp/widget" className="flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-[color:var(--app-gold)]/60">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[color:var(--app-gold)]/50 font-display text-2xl text-[color:var(--app-glow)]">♀</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl leading-tight">{t("shortcut")}</span>
        <span className="block text-[11px] text-[color:var(--app-ink)]/60">{t("how.title")}</span>
      </span>
      <span aria-hidden>→</span>
    </Link>
  );
}

export function Badges() {
  const t = useTranslations("HovApp.badges");
  const on = useFeature("badges");
  const { chart } = useMyChart();
  const [got, setGot] = useState<Record<BadgeKey, string | null> | null>(null);
  const [days, setDays] = useState(0);
  const [open, setOpen] = useState<BadgeKey | null>(null);
  useEffect(() => {
    const read = () => { setGot(earned()); setDays(streak()); };
    read();
    window.addEventListener("hov-badge", read);
    return () => window.removeEventListener("hov-badge", read);
  }, []);
  if (!on || !got) return null;
  const has = (k: BadgeKey) => !!got[k] || (k === "chart" && !!chart);
  const n = BADGES.filter((b) => has(b.key)).length;
  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.3em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
          <h2 className="mt-1 font-display text-2xl leading-tight">{t("title", { n, total: BADGES.length })}</h2>
        </div>
        <p className="shrink-0 text-right text-[10px] tracking-[0.16em] text-[color:var(--app-ink)]/60 uppercase">{t("streak", { n: days })}</p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[color:var(--app-gold)] transition-all duration-700" style={{ width: `${(n / BADGES.length) * 100}%` }} /></div>
      <ul className="mt-5 grid grid-cols-4 gap-3 sm:grid-cols-6">
        {BADGES.map((b) => {
          const ok = has(b.key);
          return (
            <li key={b.key}>
              <button type="button" onClick={() => setOpen(open === b.key ? null : b.key)} aria-pressed={open === b.key} className="flex w-full flex-col items-center gap-1.5 text-center">
                <span className={cn("relative flex h-14 w-14 items-center justify-center rounded-full border transition-all duration-500", ok ? "border-[color:var(--app-gold)] bg-[radial-gradient(circle_at_35%_30%,var(--app-orb1),var(--app-orb2)_70%)] text-[color:var(--app-glow)] shadow-[0_0_22px_rgb(var(--app-halo)/.45)]" : "border-white/15 text-white/25")}>
                  <Icon name={b.icon as IconName} className="h-6 w-6" />
                  {!ok && <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/70"><Icon name="lock" className="h-3 w-3" /></span>}
                </span>
                <span className={cn("line-clamp-2 text-[9px] leading-tight tracking-[0.06em] uppercase", ok ? "text-[color:var(--app-ink)]" : "text-[color:var(--app-ink)]/45")}>{t(`b.${b.key}.name`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && <p className="mt-4 rounded-2xl border border-white/10 p-3 text-sm text-[color:var(--app-ink)]/80"><strong className="font-normal text-[color:var(--app-glow)]">{t(`b.${open}.name`)}:</strong> {t(`b.${open}.how`)}</p>}
    </section>
  );
}
