"use client";
import { lightImg } from "@/lib/light-img";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { areaOf } from "@/lib/app-areas";
import { mediaPic } from "@/lib/tile-pics";
import { useAppPic } from "./useAppPic";
import { APP_CATS, APP_ITEMS, type AppCat, type AppItem } from "@/lib/app-catalog";
import { cn } from "@/lib/cn";
import { FEATURES_DEFAULT } from "@/lib/features";
import { finder } from "@/lib/find";
import { pageOn } from "@/lib/places";
import { useAppConfig } from "./AppConfig";
import { AppTile } from "./AppTile";

export type ShownItem = AppItem & { title: string; text: string; badge?: string; pic?: string };

/** The features of the app that are switched on and not hidden, with their texts and pictures. */
export function useAppItems(): ShownItem[] {
  const ui = useSiteUi();
  const { areas } = useAppConfig();
  const tt = useTranslations("HovApp.today.tools");
  const tm = useTranslations("Extras.app.more");
  const th = useTranslations("AppHub.items");
  const ta = useTranslations("HovApp.area.badge"), ppic = useAppPic();
  return useMemo(() => {
    const f = ui.features ?? FEATURES_DEFAULT;
    const out: ShownItem[] = [];
    for (const x of APP_ITEMS) {
      if (x.feature && f[x.feature] === false && !(x.key === "studio" && f.wallpaper !== false)) continue;
      if (!pageOn(x.href, f, ui.placeOff)) continue;
      if (x.site && areas.siteLinks !== "all") continue;
      const area = areaOf(x.href.split("#")[0]!);
      const mode = area ? areas.rules[area.key]?.mode ?? "open" : "open";
      if (mode === "hidden") continue;
      const [ns, k] = x.t.split(".") as [string, string];
      const title = ns === "tools" ? tt(`${k}.title` as "tarot.title") : ns === "more" ? tm(`${k}.t` as "rituals.t") : th(`${k}.t` as "fitting.t");
      const text = ns === "tools" ? tt(`${k}.text` as "tarot.text") : ns === "more" ? tm(`${k}.s` as "rituals.s") : th(`${k}.s` as "fitting.s");
      out.push({ ...x, title, text, badge: mode === "open" || mode === "account" ? undefined : ta(mode), pic: ppic(x.key) ?? mediaPic(ui.media, x.img) });
    }
    return out;
  }, [ui.features, ui.placeOff, ui.media, areas, tt, tm, th, ta, ppic]);
}

/** A big card with a picture, for the highlighted features. */
function Spot({ x, i }: { x: ShownItem; i: number }) {
  return (
    <Link href={x.href} className="group relative block h-56 w-[72%] max-w-[17rem] shrink-0 snap-start overflow-hidden rounded-[1.6rem] border border-white/10 bg-[color:var(--app-panel)] sm:w-60" style={{ animation: `hov-app-in .6s ${i * 70}ms backwards` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {x.pic && <img {...lightImg(x.pic, 256)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]" />}
      <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--app-deep)/.05)_0%,rgb(var(--app-deep)/.5)_48%,rgb(var(--app-deep)/.95)_100%)]" />
      <span className="relative flex h-full flex-col justify-between p-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/35 text-[color:var(--app-glow)] ring-1 ring-[color:var(--app-gold)]/40 backdrop-blur">
          <Icon name={x.icon} className="h-[18px] w-[18px]" />
        </span>
        <span>
          {x.badge && <span className="mb-1.5 inline-block rounded-full border border-[color:var(--app-gold)]/50 bg-black/35 px-2 py-0.5 text-[10px] tracking-[0.10em] text-[color:var(--app-glow)] uppercase">{x.badge}</span>}
          <span className="block font-display text-xl leading-[1.08] text-balance">{x.title}</span>
          <span className="mt-1 block line-clamp-2 text-[11.5px] leading-snug text-[color:var(--app-ink)]/72">{x.text}</span>
        </span>
      </span>
    </Link>
  );
}

function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div data-hscroll aria-label={label} className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-1 hov-noscrollbar">
      {children}
    </div>
  );
}

/** Home › Explore: the four rooms of the app and the highlighted features, so nothing stays hidden in «More». */
export function AppExploreBlock() {
  const t = useTranslations("AppHub");
  const items = useAppItems();
  const ui = useSiteUi();
  const stars = items.filter((x) => x.star && x.pic);
  if (!items.length) return null;
  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
          <h2 className="mt-1 font-display text-[1.7rem] leading-none">{t("homeTitle")}</h2>
          <p className="mt-1.5 text-xs text-[color:var(--app-ink)]/60">{t("homeLead")}</p>
        </div>
        <Link href="/hovapp/more" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3.5 text-[11px] tracking-[0.14em] whitespace-nowrap uppercase hover:border-[color:var(--app-gold)]">
          {t("all")} <Icon name="arrow" className="h-3 w-3" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {APP_CATS.map((c, i) => {
          const n = items.filter((x) => x.cat === c.key).length;
          if (!n) return null;
          const pic = ui.media?.[c.img];
          return (
            <Link key={c.key} href={`/hovapp/more#cat-${c.key}`} className="group relative flex min-h-[5.6rem] items-end overflow-hidden rounded-2xl border border-white/10 bg-[color:var(--app-panel)] p-3 transition-colors hover:border-[color:var(--app-gold)]/55" style={{ animation: `hov-app-in .6s ${i * 60}ms backwards` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pic && <img {...lightImg(pic, 256)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-[1200ms] group-hover:scale-105" />}
              <span aria-hidden className="absolute inset-0 bg-[linear-gradient(120deg,rgb(var(--app-deep)/.92),rgb(var(--app-deep)/.35))]" />
              <span className="relative flex w-full items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)] ring-1 ring-[color:var(--app-gold)]/30 ring-inset">
                  <Icon name={c.icon} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-display text-[1.02rem] leading-tight">{t(`cats.${c.key}.t`)}</span>
                  <span className="block font-mono text-[11px] text-[color:var(--app-ink)]/55">{n}</span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      {stars.length > 0 && (
        <>
          <p className="pt-1 text-[11px] tracking-[0.24em] text-[color:var(--app-ink)]/55 uppercase">{t("featured")}</p>
          <Rail label={t("featured")}>{stars.map((x, i) => <Spot key={x.key} x={x} i={i} />)}</Rail>
        </>
      )}
    </section>
  );
}

/** HOV APP › More (now «Explore»): search, highlighted features, then every feature room by room. */
export function AppHubView() {
  const t = useTranslations("AppHub"), ppic = useAppPic();
  const items = useAppItems();
  const ui = useSiteUi();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<AppCat | "all">("all");
  const hit = finder(q);
  const found = hit ? items.filter((x) => hit(`${x.title} ${x.text}`)) : null;
  const stars = items.filter((x) => x.star && x.pic);
  return (
    <div className="space-y-7">
      <header className="text-center">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.4rem)] leading-[0.95]">{t("title")}</h1>
        <p className="mt-2 text-sm text-[color:var(--app-ink)]/60">{t("lead")}</p>
      </header>
      <label className="relative block">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[color:var(--app-ink)]/45" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-12 w-full rounded-full border border-white/12 bg-white/[0.04] pr-4 pl-11 text-sm outline-none placeholder:text-[color:var(--app-ink)]/40 focus:border-[color:var(--app-gold)]/60" />
      </label>
      {found ? (
        found.length ? (
          <div className="hov-app-tiles grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">{found.map((x) => <AppTile key={x.key} href={x.href} icon={x.icon} title={x.title} text={x.text} external={x.site} pic={ppic(x.key)} badge={x.badge} />)}</div>
        ) : (
          <p className="py-10 text-center text-sm text-[color:var(--app-ink)]/55">{t("none")}</p>
        )
      ) : (
        <>
          {stars.length > 0 && (
            <section className="space-y-3">
              <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("featured")}</p>
              <Rail label={t("featured")}>{stars.map((x, i) => <Spot key={x.key} x={x} i={i} />)}</Rail>
            </section>
          )}
          <div data-hscroll className="-mx-5 flex gap-1.5 overflow-x-auto px-5 hov-noscrollbar">
            {(["all", ...APP_CATS.map((c) => c.key)] as const).map((k) => (
              <button key={k} type="button" onClick={() => setCat(k)} className={cn("h-9 shrink-0 rounded-full border px-4 text-xs whitespace-nowrap transition", cat === k ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]" : "border-white/12 text-[color:var(--app-ink)]/70")}>
                {k === "all" ? t("all") : t(`cats.${k}.t`)}
              </button>
            ))}
          </div>
          {APP_CATS.filter((c) => cat === "all" || cat === c.key).map((c) => {
            const list = items.filter((x) => x.cat === c.key);
            if (!list.length) return null;
            const pic = ui.media?.[c.img];
            return (
              <section key={c.key} id={`cat-${c.key}`} className="scroll-mt-32 space-y-3">
                <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-white/10 p-3.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {pic && <img {...lightImg(pic, 256)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-35" />}
                  <span aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgb(var(--app-deep)/.95),rgb(var(--app-deep)/.45))]" />
                  <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)] ring-1 ring-[color:var(--app-gold)]/30 ring-inset">
                    <Icon name={c.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <span className="relative min-w-0">
                    <span className="block font-display text-xl leading-tight">{t(`cats.${c.key}.t`)}</span>
                    <span className="block text-[11.5px] leading-snug text-[color:var(--app-ink)]/62">{t(`cats.${c.key}.s`)}</span>
                  </span>
                </div>
                <div className="hov-app-tiles grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                  {list.map((x, i) => <AppTile key={x.key} href={x.href} icon={x.icon} title={x.title} text={x.text} external={x.site} pic={ppic(x.key)} badge={x.badge} style={{ animation: `hov-app-in .5s ${i * 40}ms backwards` }} />)}
                </div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}

/**
 * «Related»: at the bottom of an app page, the features of the same rooms (and the others), so the reader always knows
 * where to go next. Same cards as Home › Explore, without the page itself.
 */
export function AppRelated({ cats, here }: { cats: AppCat[]; here: string }) {
  const t = useTranslations("AppHub");
  const items = useAppItems().filter((x) => x.href.split("#")[0] !== here);
  const first = items.filter((x) => cats.includes(x.cat));
  const rest = items.filter((x) => !cats.includes(x.cat) && x.pic);
  if (!first.length && !rest.length) return null;
  return (
    <section className="space-y-4 pt-4">
      <div>
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
        <h2 className="mt-1 font-display text-[1.6rem] leading-none">{t("relTitle")}</h2>
      </div>
      {first.length > 0 && <Rail label={t("relTitle")}>{first.map((x, i) => <Spot key={x.key} x={x} i={i} />)}</Rail>}
      {rest.length > 0 && (
        <>
          <p className="pt-1 text-[11px] tracking-[0.24em] text-[color:var(--app-ink)]/55 uppercase">{t("relMore")}</p>
          <Rail label={t("relMore")}>{rest.map((x, i) => <Spot key={x.key} x={x} i={i} />)}</Rail>
        </>
      )}
    </section>
  );
}
