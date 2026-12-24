"use client";
// «What has changed since the last time» (idea 16, 24/12): new pieces, new articles and the sky, in the Home of the site and in Today of the app.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useConsent } from "@/lib/consent";
import { lightImg } from "@/lib/light-img";
import type { SkyChange } from "@/lib/sky";
import { closeVisit, touchVisit } from "@/lib/visit";
import { useFeature } from "@/components/ui/SiteUi";

type Item = [slug: string, title: string, image: string, at: number];
type News = { from: number; p: Item[]; a: Item[]; sky: SkyChange[] };

export function SinceLast({ app = false }: { app?: boolean }) {
  const on = useFeature("sinceLast"), ok = useConsent("preferences"), locale = useLocale(), fmt = useFormatter();
  const t = useTranslations("Since"), tin = useTranslations("SignsIn");
  const [v, setV] = useState<News | null>(null);
  useEffect(() => {
    if (!on || !ok) { setV(null); return; }
    const me = touchVisit();
    if (!me?.p || me.x) return;
    const from = me.p;
    let live = true;
    void (async () => {
      const [r, sky] = await Promise.all([
        fetch(`/api/since?locale=${locale}`).then((x) => (x.ok ? (x.json() as Promise<{ p: Item[]; a: Item[] }>) : null)).catch(() => null),
        import("@/lib/sky").then((m) => (Date.now() - from > 864e5 ? m.skyBetween(new Date(from)) : [])).catch(() => []),
      ]);
      const fresh = (l?: Item[]) => (l ?? []).filter((x) => x[3] * 1000 > from);
      if (live) setV({ from, p: fresh(r?.p), a: fresh(r?.a), sky: sky.slice(0, 2) });
    })();
    return () => { live = false; };
  }, [on, ok, locale]);
  if (!v || !(v.p.length + v.a.length + v.sky.length)) return null;
  const rows: { key: string; href: string; icon: IconName; text: string; images?: string[]; shop?: boolean }[] = [];
  if (v.p.length) rows.push({ key: "p", href: v.p.length === 1 ? `/shop/${v.p[0]![0]}` : "/shop", icon: "bag", shop: true, text: v.p.length === 1 ? t("piece", { title: v.p[0]![1] }) : t("pieces", { n: v.p.length }), images: v.p.map((x) => x[2]).filter(Boolean).slice(0, 3) });
  if (v.a.length) rows.push({ key: "a", href: v.a.length === 1 ? `/journal/${v.a[0]![0]}` : "/journal", icon: "journal", text: v.a.length === 1 ? t("article", { title: v.a[0]![1] }) : t("articles", { n: v.a.length }) });
  for (const s of v.sky) rows.push({ key: s.body + s.kind, href: app ? "/hovapp/sky" : "/astrology", icon: s.body === "Venus" ? "venus" : s.body === "Moon" ? "moon" : s.body === "Sun" ? "sun" : "star", text: t(`sky.${s.body}.${s.kind}` as "sky.Venus.ingress", { sign: tin(s.sign) }) });
  const close = () => { closeVisit(); setV(null); };
  return (
    <section aria-label={t("title")} className={app ? "relative rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur" : "mx-auto max-w-[1440px] hov-x pt-5"}>
      <div className={app ? "" : "relative rounded-[22px] border border-hairline p-5 md:px-8 md:py-6"}>
        <p className="flex flex-wrap items-baseline gap-x-2.5 pr-10 leading-snug">
          <span className={cn("font-display", app ? "text-xl" : "text-2xl")}>{t("title")}</span>
          <span className={cn("text-[14px]", app ? "text-[color:var(--app-ink)]/60" : "text-muted")}>{fmt.relativeTime(new Date(v.from), new Date())}</span>
        </p>
        <button type="button" onClick={close} aria-label={t("close")} className={cn("absolute top-2 right-2 grid h-11 w-11 place-items-center rounded-full text-lg", app ? "text-[color:var(--app-ink)]/60 hover:text-[color:var(--app-ink)]" : "text-muted hover:text-ink")}>✕</button>
        <ul className={cn("mt-3 grid gap-2", !app && "sm:grid-cols-2", !app && rows.length > 2 && "xl:grid-cols-4", !app && rows.length === 3 && "xl:grid-cols-3")}>
          {rows.map((r) => (
            <li key={r.key} data-shop={r.shop || undefined}>
              <Link href={r.href} className={cn("group flex h-full min-h-14 items-center gap-3 rounded-2xl border px-4 py-2.5 transition-colors", app ? "border-white/10 bg-black/20 hover:border-[color:var(--app-gold)]" : "border-hairline hover:border-gold")}>
                {r.images?.length ? (
                  <span className="flex shrink-0 -space-x-3">
                    {r.images.map((src) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={src} {...lightImg(src, 64)} alt="" width={40} height={40} loading="lazy" className={cn("h-10 w-10 rounded-full border object-cover", app ? "border-[color:var(--app-panel)]" : "border-bg")} />
                    ))}
                  </span>
                ) : <Icon name={r.icon} className={cn("h-6 w-6 shrink-0", app ? "text-[color:var(--app-glow)]" : "text-gold")} />}
                <span className="min-w-0 flex-1 text-[15px] leading-snug">{r.text}</span>
                <span aria-hidden className={cn("shrink-0 transition-transform group-hover:translate-x-1", app ? "text-[color:var(--app-ink)]/50" : "text-muted")}>→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
