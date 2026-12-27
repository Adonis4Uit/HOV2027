import { markAnswers, normalizeAiMarks } from "@/lib/ai-marks";
import { aiAnswers } from "@/lib/ai-marks-server";
import { pieceMissing } from "@/lib/piece-i18n";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ChangesLog, type LogLine } from "@/components/admin/ChangesLog";
import { Reminders } from "@/components/admin/Reminders";
import { FrontPage } from "@/components/admin/FrontPage";
import { LinksCheck, type LinkRun } from "@/components/admin/LinksCheck";
import { LookGuard } from "@/components/admin/LookGuard";
import { type CheckRow, MorningCheck } from "@/components/admin/MorningCheck";
import { NoAccess } from "@/components/admin/NoAccess";
import { Card, PageHead } from "@/components/admin/ui";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { diffs, type ChangeRow } from "@/lib/admin-changes";
import type { ACCESS } from "@/lib/admin-i18n";
import { MORE_TEXT } from "@/lib/admin-more-text";
import { TODAY_TEXT } from "@/lib/admin-today-text";
import { cn } from "@/lib/cn";
import { lookReport } from "@/lib/look-guard";
import { getSettings } from "@/lib/settings";
import { weekAhead } from "@/lib/sky";
import { type Interest, stillPieces, type StillRow } from "@/lib/still-pieces";

export const dynamic = "force-dynamic";
type Health = {
  db: number; storage: Record<string, { n: number; bytes: number }>; errors_day: number; errors_week: number; errors_top: { path: string; message: string; n: number; last: string }[];
  mail_sent: number; mail_failed: number; mail_last: string | null; reports_wait: number; reports_failed: number; fx_at: string | null;
  jobs: { name: string; schedule: string; active: boolean; last: string | null; status: string | null; failed: number }[];
};
type Light = "ok" | "look" | "bad";
const STILL = { pl: "rzeczy, których nikt nie ogląda", en: "pieces nobody looks at", it: "capi che nessuno guarda" };
const STALE = { pl: "tłumaczenia do sprawdzenia", en: "translations to review", it: "traduzioni da rivedere" };
const MORNING = { pl: ["Poranna kontrola", "Co noc strona sama sprawdza, czy wszystko działa."], en: ["Morning check", "Every night the site tries by itself whether everything works."], it: ["Controllo del mattino", "Ogni notte il sito prova da solo se funziona tutto."] };
const LINKS = { pl: ["Linki i szybkość", "Raz w tygodniu strona przechodzi po sobie jak klientka: zerwane linki, wolne i zbyt ciężkie strony."], en: ["Links and speed", "Once a week the site walks through itself like a visitor: broken links, slow and heavy pages."], it: ["Link e velocità", "Una volta a settimana il sito si percorre da solo come farebbe una cliente: link rotti, pagine lente e troppo pesanti."] };
const LOOK = { pl: ["Wygląd strony", "Raz w tygodniu prawdziwa przeglądarka ogląda stronę na telefonie i na komputerze."], en: ["The look", "Once a week a real browser looks at the site on a phone and on a computer."], it: ["L'aspetto del sito", "Una volta a settimana un browser vero guarda il sito su telefono e su computer."] };
/** Parts of the dashboard that entered the history on 25/12 (D49). */
const TBL: Record<string, Record<string, string>> = { discount_codes: { pl: "Kod rabatowy", en: "Discount code", it: "Codice sconto" }, house_letters: { pl: "List", en: "Letter", it: "Lettera" }, editorial_items: { pl: "Kalendarz redakcji", en: "Editorial calendar", it: "Calendario editoriale" }, suppliers: { pl: "Dostawca", en: "Supplier", it: "Fornitore" } };
const FRONT = { pl: "Pierwsza strona", en: "Front page", it: "Prima pagina" };
const GB = 1024 ** 3, FREE_FILES = GB, FREE_DB = 500 * 1024 ** 2;

/** Admin › Today: what waits for the team, the log of the changes with «undo», the health of the site. */
export default async function AdminToday({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string; n?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, role, d, allowed } = await getAdmin();
  if (!allowed("today")) return <NoAccess text={d.common.noAccess} />;
  const t = TODAY_TEXT[locale as "it"] ?? TODAY_TEXT.en, boss = role === "admin", more = MORE_TEXT[locale] ?? MORE_TEXT.en!, morn = MORNING[locale as "it"] ?? MORNING.en, link = LINKS[locale as "it"] ?? LINKS.en, look = LOOK[locale as "it"] ?? LOOK.en;
  const sp = await searchParams, q = sp.tab, news = (await getSettings()).features.frontPage !== false, tab = boss && (q === "log" || q === "links" || q === "look" || q === "health" || q === "content" || q === "morning") ? q : news && q !== "todo" ? "front" : "todo";
  return (
    <>
      <PageHead title={t.title} lead={tab === "front" ? "" : tab === "content" ? more.lead : tab === "morning" ? morn[1] : tab === "links" ? link[1] : tab === "look" ? look[1] : t.lead[tab]} />
      {(boss || news) && (
        <nav aria-label={t.title} className="mb-6 flex flex-wrap gap-2">
          {(["front", "todo", "morning", "links", "look", "content", "log", "health"] as const).filter((k) => (k === "front" ? news : boss || k === "todo")).map((k) => <Link key={k} href={k === "front" || (k === "todo" && !news) ? "/admin/today" : `/admin/today?tab=${k}`} aria-current={k === tab ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-full border px-5 text-sm transition", k === tab ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/10 hover:border-[#B08D57] dark:border-white/15")}>{k === "front" ? (FRONT[locale as "it"] ?? FRONT.en) : k === "content" ? more.tab : k === "morning" ? morn[0] : k === "links" ? link[0] : k === "look" ? look[0] : t.tabs[k]}</Link>)}
        </nav>
      )}
      {tab === "front" ? <FrontPage locale={locale} /> : tab === "todo" ? <Todo /> : tab === "log" ? <Log /> : tab === "content" ? <Content /> : tab === "morning" ? <Morning /> : tab === "links" ? <Links /> : tab === "look" ? <Look /> : <State />}
    </>
  );

  async function Morning() {
    const [{ data }, s] = await Promise.all([supabase.from("site_checks" as never).select("id, started_at, done_at, bad, results").order("id", { ascending: false }).limit(31), getSettings()]);
    return <MorningCheck rows={(data ?? []) as unknown as CheckRow[]} on={s.features.morningCheck !== false} />;
  }

  async function Links() {
    const [{ data, error }, s] = await Promise.all([supabase.from("site_links" as never).select("id, started_at, done_at, pages, total, dead, slow, results").order("id", { ascending: false }).limit(6), getSettings()]);
    return <LinksCheck rows={(data ?? []) as unknown as LinkRun[]} on={s.features.linkCheck !== false} missing={!!error} />;
  }

  async function Look() {
    const [rep, s] = await Promise.all([lookReport(), getSettings()]);
    return <LookGuard report={rep} on={s.features.lookGuard !== false} />;
  }

  async function Todo() {
    const [{ data: td }, settings, { data: prod }, { data: arts }, { data: auc }, tw, tb, tin, fmt] = await Promise.all([
      supabase.rpc("admin_todo"), getSettings(),
      allowed("products") ? supabase.from("products").select("*").eq("status", "available") : Promise.resolve({ data: null }),
      allowed("journal") ? supabase.from("articles").select("id, status") : Promise.resolve({ data: null }),
      allowed("extras") ? supabase.from("auctions").select("id, title, ends_at").eq("status", "live").gt("ends_at", new Date().toISOString()).order("ends_at") : Promise.resolve({ data: null }),
      getTranslations("WeekAhead"), getTranslations("Astrology.bodies"), getTranslations("SignsIn"), getFormatter(),
    ]);
    const looks = allowed("products") && settings.features.stillPieces !== false ? await supabase.rpc("piece_interest" as never, { p_days: 30 } as never) : null;
    const still = looks?.data ? stillPieces((prod ?? []) as StillRow[], looks.data as unknown as Interest[], () => false).filter((x) => x.still) : [];
    const late = allowed("content") && settings.features.staleTexts !== false ? (((await supabase.rpc("stale_texts" as never)).data ?? []) as unknown[]).length : 0;
    const aiCfg = allowed("ai") && settings.features.aiMarks !== false ? normalizeAiMarks((await supabase.from("site_settings").select("value").eq("key", "ai_marks").maybeSingle()).data?.value) : null;
    const weak = aiCfg ? markAnswers((await aiAnswers(supabase, 7)).rows, aiCfg).filter((x) => x.score < aiCfg.min).length : 0;
    const n = (td ?? {}) as Record<string, number>;
    const WHERE: [string, keyof typeof ACCESS, string, IconName][] = [["orders", "orders", "/admin/orders?status=pending", "orders"], ["readings", "readings", "/admin/readings", "reading"], ["app_orders", "hovapp", "/admin/hovapp", "star"], ["requests", "lab", "/admin/lab", "eye"], ["privacy", "users", "/admin/users", "shield"], ["reviews", "community", "/admin/community", "star"], ["reports", "community", "/admin/community", "shield"], ["holds", "products", "/admin/products", "bag"]];
    const wait = WHERE.filter(([k, s]) => (n[k] ?? 0) > 0 && allowed(s)).map(([k, , href, icon]) => ({ href, icon, n: n[k]!, text: t.wait[k as keyof typeof t.wait] }));
    const p = prod ?? [], noPic = p.filter((x) => !(x.images as string[] | null)?.length), noSize = p.filter((x) => !String(x.measurements ?? "").trim());
    const drafts = (arts ?? []).filter((a) => a.status !== "published").length;
    const care = [
      noPic.length ? { href: "/admin/products", icon: "shop" as IconName, n: noPic.length, text: t.care.noPic, more: noPic.slice(0, 3).map((x) => x.title).join(", ") } : null,
      noSize.length ? { href: "/admin/products", icon: "shop" as IconName, n: noSize.length, text: t.care.noSize, more: noSize.slice(0, 3).map((x) => x.title).join(", ") } : null,
      still.length ? { href: "/admin/products/still", icon: "eye" as IconName, n: still.length, text: STILL[locale as "it"] ?? STILL.en, more: still.slice(0, 3).map((x) => x.title).join(", ") } : null,
      late ? { href: "/admin/content?tab=stale", icon: "globe" as IconName, n: late, text: STALE[locale as "it"] ?? STALE.en, more: "" } : null,
      weak ? { href: "/admin/ai/marks", icon: "eye" as IconName, n: weak, text: ({ pl: "Odpowiedzi AI z tego tygodnia do przeczytania", it: "Risposte dell'IA di questa settimana da rileggere" } as Record<string, string>)[locale] ?? "AI answers of this week to read again", more: "" } : null,
      drafts ? { href: "/admin/journal", icon: "journal" as IconName, n: drafts, text: t.care.drafts, more: "" } : null,
      ...(auc ?? []).slice(0, 3).map((a) => ({ href: "/admin/extras?tab=auctions", icon: "star" as IconName, n: 0, text: t.care.auction.replace("{title}", a.title as string).replace("{when}", fmt.dateTime(new Date(a.ends_at as string), { weekday: "long", hour: "2-digit", minute: "2-digit" })), more: "" })),
    ].filter((x) => x !== null);
    // «+48 000 000 000» and «PL0000000000» are placeholders: nothing but zeros after the country code.
    const c = settings.contact, blank = (v?: string | null) => !/[1-9]/.test(String(v ?? "").replace(/^\s*\+48/, ""));
    const once = allowed("settings") ? [
      blank(c.nip) && t.once.nip, blank(c.regon) && t.once.regon, blank(c.phone) && t.once.phone, !settings.payment.iban && t.once.iban, !settings.shopEnabled && t.once.shop,
    ].filter((x): x is string => !!x) : [];
    const sky = weekAhead(new Date(), 7);
    const row = (x: { href: string; icon: IconName; n: number; text: string; more?: string }, i: number) => (
      <li key={i}><Link href={x.href} className="group flex min-h-14 items-center gap-4 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#B08D57]/15 text-[#8A6A38] dark:text-[#D9B978]"><Icon name={x.icon} className="h-4 w-4" /></span>
        <span className="min-w-0 flex-1 text-[15px] leading-snug"><span className="block first-letter:uppercase">{x.text}</span>{x.more && <span className="block truncate text-xs text-black/50 dark:text-white/50">{x.more}</span>}</span>
        {x.n > 0 && <span className="grid h-8 min-w-8 shrink-0 place-items-center rounded-full bg-[#B08D57] px-2 font-mono text-sm text-white">{x.n}</span>}
        <span aria-hidden className="shrink-0 text-black/35 group-hover:text-[#B08D57] dark:text-white/35">→</span>
      </Link></li>
    );
    return (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {(boss || ["shop_manager", "moderator"].some((r) => role.split("+").includes(r))) && <Reminders t={more.rem} />}
        <Card title={t.waitTitle}>{wait.length ? <ul className="-my-3 divide-y divide-black/[0.06] dark:divide-white/10">{wait.map(row)}</ul> : <p className="text-[15px]">{t.waitNone}</p>}</Card>
        <Card title={t.careTitle}>{care.length ? <ul className="-my-3 divide-y divide-black/[0.06] dark:divide-white/10">{care.map(row)}</ul> : <p className="text-[15px]">{t.careNone}</p>}</Card>
        {once.length > 0 && <Card title={t.onceTitle}><ul className="space-y-2.5 text-[15px]">{once.map((x) => <li key={x} className="flex gap-3"><span aria-hidden className="mt-1.5 h-3 w-3 shrink-0 rounded-[3px] border border-[#B08D57]" />{x}</li>)}</ul><Link href="/admin/settings" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-black/10 px-5 text-sm hover:border-[#B08D57] dark:border-white/15">{t.onceGo} →</Link></Card>}
        <Card title={t.skyTitle}>{sky.length ? <ul className="space-y-3 text-[15px]">{sky.map((e) => <li key={e.kind + e.date}><span className="block text-xs text-black/50 dark:text-white/50">{fmt.dateTime(new Date(e.date), { weekday: "long", day: "numeric", month: "long" })}</span>{e.kind === "ingress" ? tw("ingress", { body: tb(e.body!), sign: e.sign ? tin(e.sign) : "" }) : `${tw(e.kind)}${e.sign ? ` ${tw("inSign", { sign: tin(e.sign) })}` : ""}`}</li>)}</ul> : <p className="text-[15px]">{t.skyNone}</p>}<p className="mt-4 text-xs text-black/50 dark:text-white/50">{t.skyHint}</p></Card>
      </div>
    );
  }

  /** What is missing in pieces, articles and pages: photos, words, languages. */
  async function Content() {
    type L = Record<string, string | null> | null;
    const LANGS = ["pl", "en", "it"] as const, m = more.miss, has = (v?: string | null) => !!String(v ?? "").trim();
    const [{ data: ps }, { data: as }, { data: pg }] = await Promise.all([
      supabase.from("products").select("*").eq("status", "available").limit(500),
      supabase.from("articles").select("id, slug, title, excerpt, body, cover, status").eq("status", "published").limit(500),
      supabase.from("site_pages").select("slug, title, body").limit(200),
    ]);
    const say = (s: string, l: (typeof LANGS)[number]) => s.replace("{l}", more.lang[l]);
    const groups = [
      { k: "product" as const, list: (ps ?? []).map((p) => ({ name: p.title as string, href: `/admin/products/${p.id}`, miss: [!(p.images as string[] | null)?.length ? m.pic : (p.images as string[]).length === 1 ? m.onePic : "", String(p.note ?? "").trim().length < 40 ? m.desc : "", !has(p.measurements as string) ? m.size : "", !has(p.fabric as string) ? m.fabric : "", !(p.venus as string[] | null)?.length ? m.venus : "", String(p.slug).length > 75 ? m.slug : "", ...(p.i18n ? pieceMissing(p as Parameters<typeof pieceMissing>[0]).map((l) => say(m.lang, l)) : [])] })) },
      { k: "article" as const, list: (as ?? []).map((a) => { const ti = a.title as L, bo = a.body as L, ex = a.excerpt as L; return { name: ti?.[locale] || ti?.en || (a.slug as string), href: `/admin/journal/${a.id}`, miss: [!has(a.cover as string) ? m.cover : "", ...LANGS.map((l) => (!has(ti?.[l]) || !has(bo?.[l]) ? say(m.lang, l) : !has(ex?.[l]) ? say(m.excerpt, l) : String(ti?.[l]).length > 70 ? say(m.long, l) : ""))] }; }) },
      { k: "page" as const, list: (pg ?? []).map((a) => { const ti = a.title as L, bo = a.body as L; return { name: ti?.[locale] || ti?.en || (a.slug as string), href: "/admin/pages", miss: LANGS.map((l) => (!has(ti?.[l]) || !has(bo?.[l]) ? say(m.lang, l) : "")) }; }) },
    ].map((g) => ({ ...g, list: g.list.map((x) => ({ ...x, miss: x.miss.filter(Boolean) })).filter((x) => x.miss.length) }));
    const n = groups.reduce((s, g) => s + g.list.length, 0);
    return (
      <div className="space-y-4">
        <Card><p className="flex items-center gap-4 font-display text-2xl leading-tight md:text-3xl"><span aria-hidden className={cn("h-5 w-5 shrink-0 rounded-full", n ? "bg-amber-500" : "bg-emerald-500")} />{n ? more.some.replace("{n}", String(n)) : more.all}</p></Card>
        {groups.filter((g) => g.list.length).map((g) => (
          <Card key={g.k} title={`${more.group[g.k]} · ${g.list.length}`}>
            <ul className="-my-3 divide-y divide-black/[0.06] dark:divide-white/10">
              {g.list.slice(0, 60).map((x, i) => (
                <li key={i} className="flex items-center gap-4 py-3">
                  <div className="min-w-0 flex-1"><p className="truncate text-[15px]">{x.name}</p><p className="mt-0.5 text-[13px] leading-snug text-black/60 dark:text-white/60">{x.miss.join(" · ")}</p></div>
                  <Link href={x.href} className="inline-flex min-h-11 shrink-0 items-center text-sm underline underline-offset-4">{more.edit}</Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
        <Card title={more.copy.title}>
          <p className="max-w-3xl text-[15px] leading-relaxed">{more.copy.text}</p>
          <a href="/api/admin/backup" download className="mt-4 inline-flex min-h-11 items-center rounded-md bg-[#17151A] px-5 text-sm font-medium text-white hover:bg-[#3B2A3F] dark:bg-[#C6A15B] dark:text-[#111014]">{more.copy.go}</a>
          <p className="mt-4 max-w-3xl text-[13px] leading-relaxed text-black/55 dark:text-white/55">{more.copy.how}</p>
        </Card>
      </div>
    );
  }

  async function Log() {
    const fmt = await getFormatter();
    const cap = Math.min(900, Math.max(150, Number(sp.n) || 150));
    const kept = (await supabase.from("site_settings").select("value").eq("key", "changes_keep").maybeSingle()).data?.value as { days?: number } | null | undefined;
    const { data, error } = await supabase.from("admin_changes").select("id, at, user_id, tbl, row_key, op, before, after, undone_at").order("id", { ascending: false }).limit(cap);
    const rows = (data ?? []) as ChangeRow[];
    const ids = (tbl: string) => [...new Set(rows.filter((r) => r.tbl === tbl).map((r) => r.row_key))];
    const [{ data: who }, { data: ps }, { data: as }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email").in("id", [...new Set(rows.map((r) => r.user_id).filter((x): x is string => !!x))]),
      ids("products").length ? supabase.from("products").select("id, title").in("id", ids("products")) : Promise.resolve({ data: [] as { id: string; title: string }[] }),
      ids("articles").length ? supabase.from("articles").select("*").in("id", ids("articles")) : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    ]);
    const name = new Map((who ?? []).map((w) => [w.id as string, (w.full_name as string) || (w.email as string) || "—"]));
    const title = new Map<string, string>((ps ?? []).map((x) => [x.id as string, x.title as string]));
    for (const a of as ?? []) { const v = a as Record<string, unknown>, ti = v.title; title.set(v.id as string, typeof ti === "string" ? ti : ((ti as Record<string, string> | null)?.[locale] ?? (v[`title_${locale}`] as string) ?? (v.slug as string) ?? "")); }
    const word = (v: string) => (v === "true" ? t.on : v === "false" ? t.off : v);
    const lines: LogLine[] = rows.map((r) => {
      const { list, more } = r.op === "update" ? diffs(r.before, r.after) : { list: [], more: 0 };
      const old = (r.before ?? r.after) as { title?: unknown } | null;
      return { id: r.id, at: r.at, uid: r.user_id ?? "", tbl: r.tbl, when: fmt.dateTime(new Date(r.at), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), who: name.get(r.user_id ?? "") ?? "—", area: t.tbl[r.tbl as keyof typeof t.tbl] ?? TBL[r.tbl]?.[locale] ?? r.tbl, what: title.get(r.row_key) || (typeof old?.title === "string" ? old.title : "") || t.keys[r.row_key as keyof typeof t.keys] || r.row_key, op: r.op, undone: !!r.undone_at, list: list.map((x) => ({ ...x, from: word(x.from), to: word(x.to) })), more };
    });
    return <>{error ? <Card><p role="alert" className="text-[15px]">{t.fail}</p></Card> : <ChangesLog on={t.on} off={t.off} lines={lines} t={t.log} keep={kept?.days ?? 120} older={rows.length === cap && cap < 900 ? `?tab=log&n=${cap + 250}` : undefined} />}<p className="mt-6 text-xs leading-relaxed text-black/50 dark:text-white/50">{t.logNote}</p></>;
  }

  async function State() {
    const [{ data, error }, fmt] = await Promise.all([supabase.rpc("admin_health"), getFormatter()]);
    const h = data as Health | null;
    if (error || !h) return <Card><p role="alert" className="text-[15px]">{t.fail}</p></Card>;
    const H = t.health, files = Object.values(h.storage).reduce((s, x) => s + x.bytes, 0), size = (b: number) => (b > GB ? `${fmt.number(b / GB, { maximumFractionDigits: 2 })} GB` : `${Math.round(b / 1048576)} MB`);
    const pct = (a: number, b: number) => Math.round((a / b) * 100);
    const late = h.jobs.filter((j) => j.active && (j.failed > 0 || (j.status && j.status !== "succeeded" && j.status !== "running")));
    const fxOld = !h.fx_at || Date.now() - Date.parse(h.fx_at) > 4 * 864e5;
    const up = Math.round(process.uptime() / 3600), mem = Math.round(process.memoryUsage().rss / 1048576);
    const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
    const rows: { k: string; light: Light; title: string; text: string; href?: string }[] = [
      { k: "err", light: h.errors_day > 5 ? "bad" : h.errors_week > 0 ? "look" : "ok", title: H.errors, text: h.errors_week ? fill(H.errorsText, { d: h.errors_day, w: h.errors_week }) : H.errorsNone },
      { k: "mail", light: h.mail_failed > 3 ? "bad" : h.mail_failed ? "look" : "ok", title: H.mail, text: fill(H.mailText, { s: h.mail_sent, f: h.mail_failed }) + (h.mail_last ? ` ${H.mailLast}: ${h.mail_last}` : ""), href: "/admin/emails" },
      { k: "rep", light: h.reports_failed || h.reports_wait ? "bad" : "ok", title: H.reports, text: h.reports_failed || h.reports_wait ? fill(H.reportsText, { w: h.reports_wait, f: h.reports_failed }) : H.reportsNone, href: "/admin/reports?tab=problems" },
      { k: "jobs", light: late.length ? "bad" : "ok", title: H.jobs, text: late.length ? `${H.jobsBad}: ${late.map((j) => H.job[j.name as keyof typeof H.job] ?? j.name).join(", ")}` : fill(H.jobsOk, { n: h.jobs.filter((j) => j.active).length }) },
      { k: "files", light: files > FREE_FILES * 0.9 ? "bad" : files > FREE_FILES * 0.7 ? "look" : "ok", title: H.files, text: fill(H.filesText, { a: size(files), p: pct(files, FREE_FILES) }), href: "/admin/files" },
      { k: "db", light: h.db > FREE_DB * 0.9 ? "bad" : h.db > FREE_DB * 0.7 ? "look" : "ok", title: H.db, text: fill(H.dbText, { a: size(h.db), p: pct(h.db, FREE_DB) }) },
      { k: "fx", light: fxOld ? "look" : "ok", title: H.fx, text: h.fx_at ? fill(H.fxText, { d: fmt.dateTime(new Date(h.fx_at), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }) : H.fxNone },
      { k: "srv", light: mem > 1400 ? "look" : "ok", title: H.server, text: fill(H.serverText, { h: up, m: mem }) },
    ];
    const worst: Light = rows.some((r) => r.light === "bad") ? "bad" : rows.some((r) => r.light === "look") ? "look" : "ok";
    const dot = { ok: "bg-emerald-500", look: "bg-amber-500", bad: "bg-red-500" };
    return (
      <div className="space-y-4">
        <Card><p className="flex items-center gap-4 font-display text-2xl leading-tight md:text-3xl"><span aria-hidden className={cn("h-5 w-5 shrink-0 rounded-full", dot[worst])} />{H.all[worst]}</p></Card>
        <Card>
          <ul className="-my-3 divide-y divide-black/[0.06] dark:divide-white/10">
            {rows.map((r) => (
              <li key={r.k} className="flex items-start gap-4 py-4">
                <span role="img" aria-label={H.light[r.light]} className={cn("mt-1.5 h-3 w-3 shrink-0 rounded-full", dot[r.light])} />
                <div className="min-w-0 flex-1"><p className="text-[15px] font-medium">{r.title}</p><p className="mt-0.5 text-[14px] leading-relaxed break-words text-black/65 dark:text-white/65">{r.text}</p></div>
                {r.href && <Link href={r.href} className="inline-flex min-h-11 shrink-0 items-center text-sm underline underline-offset-4">{H.open}</Link>}
              </li>
            ))}
          </ul>
        </Card>
        {h.errors_top.length > 0 && <Card title={H.errorsList}><ul className="space-y-4 text-[14px]">{h.errors_top.map((e, i) => <li key={i}><p className="font-mono text-[13px] break-all">{e.path}</p><p className="mt-0.5 break-words text-black/65 dark:text-white/65">{e.message}</p><p className="mt-0.5 text-xs text-black/50 dark:text-white/50">{e.n}× · {fmt.dateTime(new Date(e.last), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p></li>)}</ul><p className="mt-5 text-xs leading-relaxed text-black/50 dark:text-white/50">{H.errorsHint}</p></Card>}
        <Card title={H.jobsList}><ul className="grid gap-x-8 gap-y-3 text-[14px] md:grid-cols-2">{h.jobs.map((j) => <li key={j.name} className="flex items-baseline justify-between gap-4"><span className="min-w-0">{H.job[j.name as keyof typeof H.job] ?? j.name}</span><span className="shrink-0 text-xs text-black/50 dark:text-white/50">{j.last ? fmt.dateTime(new Date(j.last), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : H.never}</span></li>)}</ul></Card>
      </div>
    );
  }
}
