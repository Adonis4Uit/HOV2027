import { SITE_URL } from "@/lib/site-url";
import { CoverPick } from "@/components/admin/PictureChoices";
import { focusOf, normalizeMediaPicks } from "@/lib/media-picks";
import Image from "next/image";
import { Fragment } from "react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { AiStrip } from "@/components/admin/AiStrip";
import { PocketPanel } from "@/components/admin/PocketPanel";
import { MiniChart } from "@/components/admin/MiniChart";
import { ShopSwitch } from "@/components/admin/ShopSwitch";
import { Card } from "@/components/admin/ui";
import { StatusBadge } from "@/components/account/ui";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link, redirect } from "@/i18n/navigation";
import { getAdminNav } from "@/lib/admin-nav-server";
import { getAdmin } from "@/lib/admin";
import { gl } from "@/lib/gen";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { SIGNS, type Sign } from "@hov/astro/zodiac";

type Stats = {
  revenue_30: number; revenue_all: number; readings_revenue: number; orders_pending: number; orders_30: number; readings_pending: number;
  users: number; users_30: number; newsletter: number; products_available: number; products_reserved: number; products_sold: number;
  articles_published: number; venus: Record<string, number>; daily: { day: string; orders: number; users: number }[];
};

export default async function AdminOverview({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ home?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, profile, d, allowed, role } = await getAdmin();
  // The narrow roles have no overview: they start from their own part.
  // The first page chosen in Admin › Admin Panel Editor («home=1» = the Overview entry of the menu, always the overview).
  if (!(await searchParams).home) {
    // Coming in from outside, the dashboard opens in the language chosen in the profile (English unless another was chosen). Only here, never
    // in the layout: there, a tab open in another language was thrown back to the overview at every click of the menu.
    const mine = ["pl", "en", "it"].includes(profile?.locale) ? profile!.locale : "en";
    if (mine !== locale) return redirect({ href: "/admin", locale: mine });
    const n = await getAdminNav();
    const start = (n.mine ?? n.shared).start;
    if (start !== "overview" && n.sections.includes(start)) return redirect({ href: start === "aistudio" ? "/aistudio" : `/admin/${start}`, locale });
  }
  const ts = await getTranslations("Signs");
  const fmt = await getFormatter();
  const since7 = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const [{ data: s }, { data: recent }, settings, { data: hits }] = await Promise.all([
    supabase.rpc("admin_stats"),
    supabase.from("orders").select("id, number, email, status, total, currency, created_at").order("created_at", { ascending: false }).limit(6),
    getSettings(),
    allowed("stats") ? supabase.from("site_stats").select("day, kind, n").in("kind", ["view", "visit"]).gte("day", since7) : Promise.resolve({ data: [] as { day: string; kind: string; n: number }[] }),
  ]);
  const st = (s ?? {}) as Stats;
  const todayKey = new Date().toISOString().slice(0, 10);
  const hv = (hits ?? []) as { day: string; kind: string; n: number }[];
  const cnt = (kind: string, today?: boolean) => hv.filter((h) => h.kind === kind && (!today || h.day === todayKey)).reduce((a, h) => a + h.n, 0);
  const VIS = { pl: ["Odwiedziny dziś", "wyświetleń", "w 7 dni"], en: ["Visitors today", "page views", "in 7 days"], it: ["Visitatori oggi", "visualizzazioni", "in 7 giorni"] }[locale as "pl"] ?? ["Visitors today", "page views", "in 7 days"];
  const pln = (n: number) => fmt.number(Number(n ?? 0), { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
  const o = d.overview, cover = (await getUiMedia())["desk.admin"]!, old = normalizeMediaPicks((await supabase.from("site_settings").select("value").eq("key", "media_picks").maybeSingle()).data?.value).old["desk.admin"];
  const venusMax = Math.max(1, ...Object.values(st.venus ?? {}));
  const kpis: { label: string; value: string; sub?: string; href?: string; icon: Parameters<typeof Icon>[0]["name"]; alert?: boolean }[] = [
    { label: o.revenue30, value: pln(st.revenue_30), sub: `${o.revenueAll}: ${pln(st.revenue_all)}`, icon: "chart" },
    { label: o.ordersPending, value: String(st.orders_pending ?? 0), href: "/admin/orders?status=pending", icon: "orders", alert: (st.orders_pending ?? 0) > 0 },
    { label: o.readingsPending, value: String(st.readings_pending ?? 0), sub: `${o.readingsRevenue}: ${pln(st.readings_revenue)}`, href: "/admin/readings", icon: "reading", alert: (st.readings_pending ?? 0) > 0 },
    { label: o.users, value: String(st.users ?? 0), sub: `+${st.users_30 ?? 0} ${o.users30}`, href: "/admin/users", icon: "users" },
    { label: o.products, value: String(st.products_available ?? 0), sub: `${o.available} · ${st.products_reserved ?? 0} ${o.reserved} · ${st.products_sold ?? 0} ${o.sold}`, href: "/admin/products", icon: "shop" },
    { label: o.newsletter, value: String(st.newsletter ?? 0), sub: `${o.articles}: ${st.articles_published ?? 0}`, href: "/admin/newsletter", icon: "mail" },
    ...(allowed("stats") ? [{ label: VIS[0]!, value: String(cnt("visit", true)), sub: `${cnt("view", true)} ${VIS[1]} · ${cnt("visit")} / ${cnt("view")} ${VIS[2]}`, href: "/admin/stats", icon: "eye" as const }] : []),
  ];
  const strip = allowed("reports") ? <AiStrip locale={locale} titles={Object.fromEntries(Object.entries(settings.gen.products).map(([k, p]) => [k, gl(p.title, locale) || k]))} /> : null;
  return (
    <>
      {/* The cover of the administration (Admin › Images › Covers of the panels). */}
      <header className="relative isolate mb-8 overflow-hidden rounded-[24px] bg-[#17151A] text-[#FBF3E8]">
        <div aria-hidden className="hov-desk-pic relative h-52 sm:h-64 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[70%]"><Image src={cover} alt="" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="hov-desk-zoom object-cover" style={{ objectPosition: focusOf(cover) }} /></div>
        <div className="relative -mt-10 px-6 pb-7 sm:px-9 lg:mt-0 lg:flex lg:min-h-[21rem] lg:max-w-[58%] lg:flex-col lg:justify-end lg:p-10">
          <h1 className="hov-two-in font-display text-[clamp(2.2rem,5vw,3.4rem)] leading-[1.02] text-balance">{`${o.title}, ${(profile?.full_name ?? "").split(" ")[0] || ""}`.replace(/, $/, "")}</h1>
          <p className="hov-two-in mt-3 max-w-xl text-[16px] leading-relaxed text-[#FBF3E8]/85" style={{ animationDelay: "90ms" }}>{o.lead}</p>
        </div>
        {allowed("media") && <CoverPick slot="desk.admin" first={`${SITE_URL}/gen/desk/admin.jpg`} now={cover} old={old} className="absolute top-3 left-3 z-10 lg:top-auto lg:right-4 lg:bottom-4 lg:left-auto" />}
      </header>
      {settings.features.pocketPanel !== false && <PocketPanel locale={locale} />}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:flex xl:flex-wrap xl:[&>*]:min-w-0 xl:[&>*]:shrink-0 xl:[&>*]:grow xl:[&>*]:basis-[23%]">
        {!kpis.some((k) => k.icon === "eye") && strip}
        {kpis.map((k, i) => {
          const wide = i === kpis.length - 1 && kpis.length % 2 ? "max-xl:col-span-2 " : "";
          const inner = (
            <>
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 text-[11px] font-medium tracking-[0.06em] text-black/50 uppercase sm:tracking-[0.14em] dark:text-white/50">{k.label}</p>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${k.alert ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300" : "bg-black/[0.04] text-black/50 dark:bg-white/10 dark:text-white/60"}`}>
                  <Icon name={k.icon} className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-display text-[1.7rem] leading-tight sm:mt-4 sm:text-4xl">{k.value}</p>
              {k.sub && <p className="mt-1 text-xs text-black/45 dark:text-white/45">{k.sub}</p>}
            </>
          );
          return <Fragment key={k.label}>{k.icon === "eye" && strip}{k.href ? (
            <Link href={k.href} className={`${wide}rounded-xl border border-black/[0.06] bg-white p-4 transition sm:p-5 hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-white/[0.03]`}>{inner}</Link>
          ) : (
            <div className={`${wide}rounded-xl border border-black/[0.06] bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]`}>{inner}</div>
          )}</Fragment>;
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title={o.chart} className="xl:col-span-2">
          <MiniChart data={st.daily ?? []} labels={{ orders: o.chartOrders, users: o.chartUsers }} />
        </Card>
        <Card title={o.quick}>
          <div className="space-y-3">
            <Link href="/admin/today" className="flex items-center justify-between rounded-lg border border-[#B08D57]/60 bg-[#B08D57]/10 p-4 text-sm font-medium transition hover:border-[#B08D57]">{d.nav.today}<Icon name="check" className="h-4 w-4" /></Link>
            {allowed("settings") && <ShopSwitch initial={settings.shopEnabled} labels={{ on: o.shopOn, off: o.shopOff, action: o.qShop }} />}
            {allowed("products") && (
              <Link href="/admin/products/new" className="flex items-center justify-between rounded-lg border border-black/[0.06] p-4 text-sm font-medium transition hover:border-[#B08D57] dark:border-white/10">
                {o.qProduct} <Icon name="plus" className="h-4 w-4" />
              </Link>
            )}
            {allowed("journal") && (
              <Link href="/admin/journal/new" className="flex items-center justify-between rounded-lg border border-black/[0.06] p-4 text-sm font-medium transition hover:border-[#B08D57] dark:border-white/10">
                {o.qArticle} <Icon name="edit" className="h-4 w-4" />
              </Link>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title={o.recent} className="xl:col-span-2" action={allowed("orders") ? <Link href="/admin/orders" className="text-xs text-black/50 hover:text-black dark:text-white/50">{d.common.view} →</Link> : undefined}>
          {recent?.length ? (
            <table className="w-full text-sm">
              <tbody className="divide-y divide-black/5 dark:divide-white/10">
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 font-mono">{allowed("orders") ? <Link href={`/admin/orders/${r.id}`} className="hover:text-[#B08D57]">#{r.number}</Link> : `#${r.number}`}</td>
                    <td className="hidden truncate py-2.5 text-black/60 md:table-cell dark:text-white/60">{r.email}</td>
                    <td className="py-2.5"><StatusBadge status={r.status} label={d.status[r.status as keyof typeof d.status] ?? r.status} /></td>
                    <td className="py-2.5 text-right font-mono">{fmt.number(Number(r.total), { style: "currency", currency: r.currency, maximumFractionDigits: 0 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-black/45 dark:text-white/45">{d.common.none}</p>
          )}
        </Card>
        <Card title={o.venus}>
          <ul className="space-y-2">
            {SIGNS.map((sg: Sign) => {
              const n = st.venus?.[sg] ?? 0;
              return (
                <li key={sg} className="flex items-center gap-3 text-xs">
                  <Icon name={ZODIAC_ICONS[sg]} className="h-4 w-4 text-[#B08D57]" />
                  <span className="w-20 truncate">{ts(sg)}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                    <span className="block h-full rounded-full bg-[#B08D57]" style={{ width: `${(n / venusMax) * 100}%` }} />
                  </span>
                  <span className="w-6 text-right font-mono">{n}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </>
  );
}
