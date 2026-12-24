import type { Sign } from "@hov/astro/zodiac";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { YearRecap, type YearFigure } from "@/components/account/YearRecap";
import { SiteDeck } from "@/components/matrix/OracleProvider";
import { YearRoom } from "@/components/mine/YearRoom";
import { Link } from "@/i18n/navigation";
import { numerology, personalCycles, yearArcanum } from "@/lib/numerology";
import { getOracleHelpers } from "@/lib/oracle";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";
import { PALETTES } from "@/lib/style";
import { pickLang } from "@/lib/tarot";

/** Idea 85 (approved 22/12): «my year», the recap of a member's year, and the first look at the next. */
export default async function YearPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ y?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("acc-year")).features.myYear === false) notFound();
  const { supabase, user, profile } = await getSession();
  if (!user) return null;
  const t = await getTranslations("MyYear");
  const lang = pickLang(locale);
  const { arcanum, meaning } = await getOracleHelpers();
  const now = new Date().getFullYear();
  const q = Number((await searchParams).y);
  const joined = Math.max(2026, new Date(user.created_at ?? Date.now()).getFullYear());
  const y = Number.isInteger(q) && q >= joined && q <= now ? q : now;
  const a = `${y}-01-01`, b = `${y + 1}-01-01`;
  const uid = user.id;
  const count = async (table: string, f?: (x: ReturnType<ReturnType<typeof supabase.from>["select"]>) => unknown, col = "created_at") => {
    let r = supabase.from(table).select("*", { count: "exact", head: true }).eq("user_id", uid).gte(col, a).lt(col, b);
    if (f) r = f(r as never) as typeof r;
    const { count: n } = await r;
    return n ?? 0;
  };
  const [orders, readings, reports, people, cards, diary, scans, hearts, points] = await Promise.all([
    count("orders", (x) => x.in("status", ["paid", "shipped", "delivered"]).eq("is_test", false)),
    count("readings", (x) => x.eq("status", "paid").eq("is_test", false)),
    count("gen_orders", (x) => x.eq("status", "ready").eq("is_test", false)),
    count("saved_charts"), count("app_daily_cards"), count("card_diary"),
    count("app_saves", (x) => x.in("kind", ["scan", "selfscan"])), count("wishlist"),
    supabase.from("app_ledger").select("delta").eq("user_id", uid).gt("delta", 0).gte("created_at", a).lt("created_at", b).limit(1000).then(({ data }) => (data ?? []).reduce((s, x) => s + Number(x.delta), 0)),
  ]);
  const figures = ([["orders", orders], ["reports", reports], ["readings", readings], ["people", people], ["cards", cards], ["diary", diary], ["scans", scans], ["hearts", hearts], ["points", points]] as [YearFigure["k"], number][]).filter(([, n]) => n > 0).map(([k, n]) => ({ k, n }));
  const birth = profile?.birth_date as string | null, venus = profile?.venus_sign as Sign | null;
  const look = (yy: number) => {
    if (!birth) return null;
    const c = arcanum(yearArcanum(birth, yy)), p = personalCycles(birth, new Date(yy, 5, 1)).year, m = meaning(p);
    return { year: yy, card: c.n, title: c.title[lang], style: c.style[lang], numeral: c.mark ?? c.numeral, personal: p, word: m.title[lang], essence: m.essence[lang] };
  };
  return (
    <div className="space-y-6">
      {now > joined && <div className="flex flex-wrap gap-2">{Array.from({ length: now - joined + 1 }, (_, i) => now - i).map((yy) => <Link key={yy} href={`/account/year?y=${yy}`} aria-current={yy === y ? "page" : undefined} className={`rounded-full border px-5 py-2 text-sm ${yy === y ? "border-gold bg-gold/15" : "border-hairline"}`}>{yy}</Link>)}</div>}
      <YearRecap year={y} name={((profile?.full_name as string | null) ?? "").split(" ")[0] ?? ""} figures={figures} now={look(y)} next={look(y + 1)} venus={venus} colours={venus ? [...PALETTES[venus]] : ["#0C0B0D", "#6E2340", "#C9A46A"]} path={birth ? numerology(birth).lifePath : null} />
      {!birth && <p className="rounded-[14px] border border-gold/50 bg-gold/5 p-4 text-sm">{t("needBirth")} <Link href="/account/profile" className="underline underline-offset-4">{t("addBirth")}</Link></p>}
      <div className="pt-12 md:pt-16"><SiteDeck><YearRoom year={y} /></SiteDeck></div>
    </div>
  );
}
