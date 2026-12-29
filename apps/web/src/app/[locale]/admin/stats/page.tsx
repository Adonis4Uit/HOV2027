import { setRequestLocale } from "next-intl/server";
import { MiniChart } from "@/components/admin/MiniChart";
import { SaleSources } from "@/components/admin/SaleSources";
import { MonthReport } from "@/components/admin/MonthReport";
import { NoAccess } from "@/components/admin/NoAccess";
import { StatsSwitch } from "@/components/admin/StatsSwitch";
import { btnGhost, Card, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { gl } from "@/lib/gen";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
type Row = { day: string; kind: string; key: string; n: number };
const L = {
  pl: { title: "Statystyki", lead: "Odwiedziny strony bez ciasteczek i bez danych osobowych: tylko dzienne sumy dla stron, źródeł, urządzeń i języków.", views: "Wyświetlenia", visits: "Odwiedzający", pages: "Najczęściej oglądane strony", pieces: "Najczęściej oglądane rzeczy", refs: "Skąd przychodzą", devs: "Urządzenia", langs: "Języki", search: "Czego szukają w serwisie", none: "Jeszcze brak danych.", on: "Licz odwiedziny", saved: "Zapisano", range: "Okres", today: "Dziś", week: "7 dni", month: "30 dni", quarter: "90 dni", direct: "bezpośrednio", dev: { phone: "telefon", tablet: "tablet", desktop: "komputer", app: "aplikacja", other: "inne" } },
  en: { title: "Statistics", lead: "Site visits with no cookies and no personal data: only daily totals per page, source, device and language.", views: "Page views", visits: "Visitors", pages: "Most viewed pages", pieces: "Most viewed pieces", refs: "Where they come from", devs: "Devices", langs: "Languages", search: "What they search on the site", none: "No data yet.", on: "Count visits", saved: "Saved", range: "Period", today: "Today", week: "7 days", month: "30 days", quarter: "90 days", direct: "direct", dev: { phone: "phone", tablet: "tablet", desktop: "computer", app: "app", other: "other" } },
  it: { title: "Statistiche", lead: "Visite al sito senza cookie e senza dati personali: solo totali giornalieri per pagina, provenienza, dispositivo e lingua.", views: "Visualizzazioni", visits: "Visitatori", pages: "Pagine più viste", pieces: "Capi più visti", refs: "Da dove arrivano", devs: "Dispositivi", langs: "Lingue", search: "Cosa cercano nel sito", none: "Ancora nessun dato.", on: "Conta le visite", saved: "Salvato", range: "Periodo", today: "Oggi", week: "7 giorni", month: "30 giorni", quarter: "90 giorni", direct: "diretto", dev: { phone: "telefono", tablet: "tablet", desktop: "computer", app: "app", other: "altro" } },
};

export default async function AdminStats({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ d?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = L[locale as keyof typeof L] ?? L.en;
  const { d, allowed, role, supabase } = await getAdmin();
  if (!allowed("stats")) return <NoAccess text={d.common.noAccess} />;
  const days = Math.min(365, Math.max(1, Number((await searchParams).d) || 30));
  const since = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
  const [{ data }, { data: setting }] = await Promise.all([
    supabase.from("site_stats").select("day, kind, key, n").gte("day", since).limit(20000),
    supabase.from("site_settings").select("value").eq("key", "analytics").maybeSingle(),
  ]);
  const set = await getSettings(), src = set.features.saleSource !== false && allowed("orders") ? await supabase.from("orders").select("id, total, currency, order_sources(data)" as "*").gte("created_at", since).neq("status", "cancelled").limit(5000) : null;
  const sales = (src?.data ?? []) as unknown as { total: number; currency: string; order_sources: { data: unknown } | { data: unknown }[] | null }[];
  const rows = (data ?? []) as Row[];
  const sum = (kind: string) => {
    const m = new Map<string, number>();
    for (const r of rows) if (r.kind === kind) m.set(r.key, (m.get(r.key) ?? 0) + r.n);
    return [...m].sort((a, b) => b[1] - a[1]);
  };
  const chartDays = Math.max(days, 2);
  const series = Array.from({ length: chartDays }, (_, i) => {
    const day = new Date(Date.now() - (chartDays - 1 - i) * 864e5).toISOString().slice(0, 10);
    const of = (k: string) => rows.filter((r) => r.day === day && r.kind === k).reduce((s, r) => s + r.n, 0);
    return { day, orders: of("view"), users: of("visit") };
  });
  const paths = sum("path");
  const pieces = paths.filter(([p]) => /^\/(pl|en|it)\/shop\/[^/]+$/.test(p) && !p.endsWith("/sold")).map(([p, n]) => [p.split("/").pop()!, n] as const);
  const pages = new Map<string, number>();
  for (const [p, n] of paths) {
    const k = p.replace(/^\/(pl|en|it)(?=\/|$)/, "") || "/";
    pages.set(k, (pages.get(k) ?? 0) + n);
  }
  const List = ({ items, label, fmt }: { items: (readonly [string, number])[]; label: string; fmt?: (k: string) => string }) => {
    const max = Math.max(1, ...items.map((x) => x[1]));
    return (
      <Card title={label}>
        {!items.length ? <p className="text-sm opacity-50">{t.none}</p> : (
          <ul className="space-y-2">
            {items.slice(0, 15).map(([k, n]) => (
              <li key={k} className="relative text-sm">
                <span className="absolute inset-y-0 left-0 rounded bg-[#B08D57]/15" style={{ width: `${(n / max) * 100}%` }} />
                <span className="relative flex justify-between gap-3 px-2 py-1"><span className="truncate">{fmt ? fmt(k) : k}</span><b className="font-mono">{n}</b></span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    );
  };
  // The dollar of the National Bank of Poland, for the costs of the AI in the report of the month.
  const usd = await fetch("https://api.nbp.pl/api/exchangerates/rates/a/usd/?format=json", { next: { revalidate: 43200 }, signal: AbortSignal.timeout(3000) }).then((r) => r.json()).then((x: { rates?: { mid?: number }[] }) => Number(x.rates?.[0]?.mid) || 0).catch(() => 0) || set.fx.eur_pln * 0.86;
  const enabled = (setting?.value as { enabled?: boolean } | null)?.enabled !== false;
  return (
    <>
      <PageHead title={t.title} lead={t.lead} action={set.features.speedWatch !== false && <Link href="/admin/speed" className={btnGhost}>{({ pl: "Szybkość stron", en: "Speed of the pages", it: "Velocità delle pagine" } as Record<string, string>)[locale] ?? "Speed of the pages"}</Link>} />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="text-xs opacity-60">{t.range}:</span>
        {[[1, t.today], [7, t.week], [30, t.month], [90, t.quarter]].map(([n, l]) => (
          <a key={String(n)} href={`?d=${n}`} className={`h-8 rounded-full px-3 text-xs leading-8 ${days === n ? "bg-[#7A1E4E] text-white" : "bg-black/5 dark:bg-white/10"}`}>{l}</a>
        ))}
        {allowed("settings") && <span className="ml-auto"><StatsSwitch initial={enabled} label={t.on} saved={t.saved} /></span>}
      </div>
      <Card><MiniChart data={series} labels={{ orders: t.views, users: t.visits }} /></Card>
      {role === "admin" && set.features.monthReport !== false && <MonthReport eur={set.fx.eur_pln} usd={usd} subs={set.ai.subs.filter((x) => x.on && x.usd > 0 && (x.mode ?? "sub") === "sub").map((x) => ({ name: x.plan || x.p, usd: x.usd }))} reports={Object.fromEntries(Object.entries(set.gen.products).map(([k, p]) => [k, gl(p.title, locale)]))} readings={d.readings.kinds} />}
      {src && <div className="mt-6"><SaleSources locale={locale} all={sales.length} orders={sales.flatMap((o) => { const x = Array.isArray(o.order_sources) ? o.order_sources[0] : o.order_sources; return x ? [{ data: x.data, total: Number(o.total) * (o.currency === "EUR" ? set.fx.eur_pln : 1) }] : []; })} /></div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <List items={[...pages].sort((a, b) => b[1] - a[1])} label={t.pages} />
        <List items={pieces} label={t.pieces} />
        <List items={sum("ref")} label={t.refs} />
        <List items={sum("search")} label={t.search} />
        <List items={sum("miss")} label={{ pl: "Szukane bez wyniku", en: "Searched and not found", it: "Cercato e non trovato" }[locale] ?? "Searched and not found"} />
        <List items={sum("dev")} label={t.devs} fmt={(k) => t.dev[k as keyof typeof t.dev] ?? k} />
        <List items={sum("lang")} label={t.langs} fmt={(k) => k.toUpperCase()} />
      </div>
    </>
  );
}
