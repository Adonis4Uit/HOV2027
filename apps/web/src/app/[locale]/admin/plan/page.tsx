import { getMessages, setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { EndsLine } from "@/components/admin/EndsLine";
import { PlanBoard } from "@/components/admin/PlanBoard";
import { type SkyDone, SkyDrafts } from "@/components/admin/SkyDrafts";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { categoryLabel, getCategories } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { expiring } from "@/lib/expiring";
import { FEATURE_DEFS } from "@/lib/features";
import { type PieceI18n, pieceText } from "@/lib/piece-i18n";
import { type PickPiece, PLAN_PAGE, type Planned } from "@/lib/plan";
import { getSettings } from "@/lib/settings";
import { signWords, skyDraft, skyMoments } from "@/lib/sky-drafts";

export const dynamic = "force-dynamic";

/** Admin › Plan: what starts and ends by itself (idea B42) and the drafts made from the sky (idea B43). */
export default async function AdminPlan({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string; letter?: string }> }) {
  const { locale } = await params, q = await searchParams, lg = locale as "it";
  setRequestLocale(locale);
  const { supabase, d, allowed, role } = await getAdmin(), s = await getSettings(), plan = s.features.planAhead !== false, sky = s.features.skyDrafts !== false;
  if (!allowed("plan") || (!plan && !sky)) return <NoAccess text={d.common.noAccess} />;
  const t = PLAN_PAGE[lg] ?? PLAN_PAGE.en, onEnds = q.tab === "ends", onSky = !onEnds && sky && (q.tab === "sky" || !plan), boss = role === "admin";
  const [pl, en, it] = await Promise.all((["pl", "en", "it"] as const).map((l) => getMessages({ locale: l })));
  const drafts = skyMoments().map((m) => skyDraft(m, signWords({ pl: pl!, en: en!, it: it! })));

  let body: React.ReactNode;
  if (onEnds) body = <EndsLine items={await expiring(supabase as never, lg, s.campaigns)} lang={lg} now={new Date().toISOString()} />;
  else if (onSky) {
    const [{ data: strips }, { data: posts }, { data: letters }] = await Promise.all([
      supabase.from("planned_changes" as never).select("data, status").eq("what", "banner").in("status", ["waiting", "on"]),
      supabase.from("editorial_items").select("day, title").eq("kind", "social").gte("day", drafts[0]?.day ?? "2100-01-01"),
      supabase.from("house_letters" as never).select("id, title").order("created_at", { ascending: false }).limit(100),
    ]);
    const done: SkyDone = {};
    for (const x of drafts) {
      const names = [x.name.pl, x.name.en, x.name.it], l = ((letters ?? []) as unknown as { id: string; title: { pl?: string } }[]).find((r) => r.title?.pl === x.title.pl);
      done[x.id] = { strip: ((strips ?? []) as unknown as { data: { sky?: string } }[]).some((r) => r.data?.sky === x.id), post: (posts ?? []).some((r) => r.day === x.day && names.includes(r.title)), ...(l ? { letter: l.id } : {}) };
    }
    body = <SkyDrafts drafts={drafts} done={done} boss={boss} write={allowed("journal")} letters={allowed("letters") && s.features.clientGroups !== false} />;
  } else {
    const [{ data: rows }, { data: pieces }, { data: letters }, cats] = await Promise.all([
      supabase.from("planned_changes" as never).select("*").order("at", { ascending: true }).limit(200),
      supabase.from("products").select("id, title, i18n, status, price, sale_price, sale_ends_at, images, category").in("status", ["available", "draft"]).order("created_at", { ascending: false }).limit(600),
      supabase.from("house_letters" as never).select("id, title").eq("status", "draft").order("updated_at", { ascending: false }).limit(50),
      getCategories(),
    ]);
    const list: PickPiece[] = (pieces ?? []).map((r) => ({ id: r.id, title: pieceText("title", r.title, r.i18n as PieceI18n | null, lg), status: r.status, price: Number(r.price), sale: r.sale_price !== null && (!r.sale_ends_at || Date.parse(r.sale_ends_at) > Date.now()) ? Number(r.sale_price) : null, image: ((r.images ?? []) as string[])[0] ?? "", category: cats.find((c) => c.slug === r.category) ? categoryLabel(cats.find((c) => c.slug === r.category)!, r.category ?? "", locale) : "" }));
    const next = (k: string) => drafts.find((x) => x.kind === k && Date.parse(x.at) > Date.now());
    body = (
      <PlanBoard
        initial={(rows ?? []) as unknown as Planned[]} pieces={list} boss={boss} shop={allowed("discounts")} letter={q.letter}
        categories={cats.filter((c) => list.some((p) => p.category === categoryLabel(c, c.slug, locale))).map((c) => ({ slug: c.slug, label: categoryLabel(c, c.slug, locale) }))}
        features={boss ? FEATURE_DEFS.map((f) => ({ key: f.key, label: f.label[lg], on: s.features[f.key] !== false })) : []}
        campaigns={boss ? s.campaigns.map((c) => ({ slug: c.slug, title: c.title[lg] || c.title.pl, on: c.on })) : []}
        letters={((letters ?? []) as unknown as { id: string; title: Record<string, string> }[]).map((x) => ({ id: x.id, title: x.title?.[locale] || x.title?.pl || "…" }))}
        moments={[next("new"), next("full"), next("Venus")].filter((x) => !!x).map((x) => ({ id: x.id, at: x.at, name: x.name[lg] }))}
      />
    );
  }
  const tab = (on: boolean) => cn("inline-flex min-h-11 items-center rounded-full border px-5 text-[15px] leading-tight", on ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/15 hover:border-[#B08D57] dark:border-white/20");
  return (
    <>
      <PageHead title={t.title} lead={t.lead} />
      <nav aria-label={t.title} className="mb-6 flex flex-wrap gap-2">
        {plan && <Link href="/admin/plan" aria-current={!onSky && !onEnds ? "page" : undefined} className={tab(!onSky && !onEnds)}>{t.tabPlan}</Link>}
        {sky && <Link href="/admin/plan?tab=sky" aria-current={onSky ? "page" : undefined} className={tab(onSky)}>{t.tabSky}</Link>}
        <Link href="/admin/plan?tab=ends" aria-current={onEnds ? "page" : undefined} className={tab(onEnds)}>{t.tabEnds}</Link>
      </nav>
      {body}
    </>
  );
}
