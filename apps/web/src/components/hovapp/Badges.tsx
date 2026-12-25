"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { BADGES, earned, streak, type BadgeKey } from "@/lib/app-badges";
import { cn } from "@/lib/cn";
import { Link } from "@/i18n/navigation";
import { Medal } from "./Medal";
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
        <span className="mt-0.5 block text-[15px] text-[color:var(--app-ink)]/70">{t("link")}</span>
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
  const [fresh, setFresh] = useState<BadgeKey | null>(null);
  const medals = useFeature("medals3d");
  const tm = useTranslations("Scenes.medal");
  useEffect(() => {
    const read = () => { setGot(earned()); setDays(streak()); };
    read();
    // The newest badge of the last week not yet seen here arrives as a medal.
    try {
      const seen = JSON.parse(localStorage.getItem("hov.app.badges.seen") ?? "[]") as string[];
      const g = earned();
      const n = BADGES.map((b) => b.key).filter((k) => { const d = Date.parse(g[k] ?? ""); return !seen.includes(k) && d > Date.now() - 7 * 86_400_000; }).sort((a, b) => Date.parse(g[b]!) - Date.parse(g[a]!))[0];
      if (n) { setFresh(n); setOpen(n); localStorage.setItem("hov.app.badges.seen", JSON.stringify([...seen, n])); }
    } catch { /* storage blocked */ }
    const won = (e: Event) => { read(); const k = (e as CustomEvent<BadgeKey>).detail; if (k) { setFresh(k); setOpen(k); } };
    window.addEventListener("hov-badge", won);
    return () => window.removeEventListener("hov-badge", won);
  }, []);
  if (!on || !got) return null;
  const has = (k: BadgeKey) => !!got[k] || (k === "chart" && !!chart);
  const n = BADGES.filter((b) => has(b.key)).length;
  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
          <h2 className="mt-1 font-display text-2xl leading-tight">{t("title", { n, total: BADGES.length })}</h2>
        </div>
        <p className="shrink-0 text-right text-[11px] tracking-[0.13em] text-[color:var(--app-ink)]/60 uppercase">{t("streak", { n: days })}</p>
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
                <span className={cn("line-clamp-2 text-[11px] leading-tight tracking-[0.06em] uppercase", ok ? "text-[color:var(--app-ink)]" : "text-[color:var(--app-ink)]/45")}>{t(`b.${b.key}.name`)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && medals && <div className="mt-6 rounded-3xl bg-[radial-gradient(60%_70%_at_50%_35%,rgba(201,164,106,.14),transparent)] py-6"><Medal key={`${open}-${fresh === open}`} icon={BADGES.find((b) => b.key === open)!.icon as IconName} won={has(open)} back={has(open) ? t(`b.${open}.name`) : tm("locked")} celebrate={fresh === open} label={t(`b.${open}.name`)} /><p className="mt-5 text-center text-xs text-[color:var(--app-ink)]/60">{fresh === open ? tm("new") : has(open) ? tm("won") : tm("locked")} · {tm("turn")}</p></div>}
      {open && <p className="mt-4 rounded-2xl border border-white/10 p-3 text-sm text-[color:var(--app-ink)]/80"><strong className="font-normal text-[color:var(--app-glow)]">{t(`b.${open}.name`)}:</strong> {t(`b.${open}.how`)}</p>}
    </section>
  );
}
