import { DeckFace, DeckText } from "@/components/matrix/DeckBits";
import { getOracleHelpers } from "@/lib/oracle";
import Image from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Panel, StatusBadge } from "@/components/account/ui";
import { ReferralCard } from "@/components/account/ReferralCard";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getSiteImages, ph } from "@/lib/site-media";
import { destinyMatrix, numerology } from "@/lib/numerology";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";
import { pickLang } from "@/lib/tarot";
import type { Sign } from "@hov/astro/zodiac";
import { YourDay } from "@/components/account/YourDay";
import { MarkdownPdfButton } from "@/components/ui/MarkdownPdfButton";

export default async function AccountOverview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { portraits } = await getSiteImages();
  const { arcanum, meaning } = await getOracleHelpers();
  const { supabase, user, profile } = await getSession();
  if (!user) return null;
  const t = await getTranslations("Account");
  const ts = await getTranslations("Signs");
  const fmt = await getFormatter();
  const lang = pickLang(locale);
  const [{ data: orders }, { count: wish }, { data: readings }, { data: vp }] = await Promise.all([
    supabase.from("orders").select("id, number, status, total, currency, created_at").order("created_at", { ascending: false }).limit(3),
    supabase.from("wishlist").select("product_id", { count: "exact", head: true }),
    supabase.from("readings").select("id, kind, status").order("created_at", { ascending: false }).limit(5),
    // Venus Points: the last movements of the wallet (shared with the HOV APP).
    supabase.from("app_ledger").select("id, delta, balance, reason, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8),
  ]);
  const tw = await getTranslations("HovApp.wallet");
  const tt = await getTranslations("MyTransits");
  const tbo = await getTranslations("Astrology.bodies");
  const natal = (profile?.chart ?? null) as { sun?: { longitude?: number }; venus?: { longitude?: number } } | null;
  const { myTransits } = await import("@/lib/my-transits");
  const transits = natal ? myTransits({ venus: natal.venus?.longitude, sun: natal.sun?.longitude }).slice(0, 8) : [];
  const vpRows = (vp ?? []) as { id: number; delta: number; balance: number; reason: string; created_at: string }[];
  const birth = profile?.birth_date as string | null;
  const venus = profile?.venus_sign as Sign | null;
  const matrix = birth ? destinyMatrix(birth) : null;
  const nums = birth ? numerology(birth, profile?.full_name) : null;
  const core = matrix ? arcanum(matrix.core) : null;
  const money = (n: number, c: string) => fmt.number(Number(n), { style: "currency", currency: c, maximumFractionDigits: 0 });

  // «My year» invites from December to the end of January.
  const today = new Date(), mon = today.getMonth();
  const recapYear = mon === 0 ? today.getFullYear() - 1 : today.getFullYear();
  const yearOn = (mon === 11 || (mon === 0 && recapYear >= 2026)) && (await getSettings()).features.myYear !== false;
  const tyr = await getTranslations("MyYear");
  const staff = profile?.role && profile.role !== "customer";
  // «My profile as PDF»: the sky, the numbers and the matrix in one document (idea 50).
  const tst = await getTranslations("Style");
  const tm = await getTranslations("Matrix.points");
  const profilePdf = birth && venus ? [
    `## ${t("overview.astro")}`,
    (["sun", "moon", "venus", "ascendant"] as const).map((k) => { const s = profile?.[`${k}_sign`] as Sign | null; return s ? `- **${t(`planets.${k}`)}: ${ts(s)}** — ${tst(`${s}.archetype`)}. ${tst(`${s}.essence`)}` : ""; }).filter(Boolean).join("\n"),
    `### ${tst(`${venus}.archetype`)}`,
    `${tst(`${venus}.fabrics`)} · ${tst(`${venus}.signature`)}`,
    nums ? `## ${({ pl: "Liczby", en: "Numbers", it: "Numeri" } as Record<string, string>)[locale] ?? "Numbers"}` : "",
    nums ? [[t("overview.lifePath"), nums.lifePath] as const, [t("overview.personalYear"), nums.personalYear] as const].map(([l, n]) => { const m = meaning(n); return `- **${l}: ${n} · ${m.title[lang]}** — ${m.essence[lang]} ${m.style[lang]}`; }).join("\n") : "",
    matrix ? `## ${({ pl: "Matryca przeznaczenia", en: "Destiny matrix", it: "Matrice del destino" } as Record<string, string>)[locale] ?? "Matrix"}` : "",
    matrix ? (["core", "personality", "talent", "love", "money", "karmic"] as const).map((k) => { const a = arcanum(matrix[k]); return `### ${tm(`${k}.title`)} · ${a.numeral} ${a.title[lang]}\n\n${a.style[lang]}\n\n${a.keywords[lang].join(" · ")}`; }).join("\n\n") : "",
  ].filter(Boolean).join("\n\n") : "";
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      {staff && (
        <Link href="/admin" className="group flex flex-col gap-4 bg-ink p-6 text-bg transition-colors hover:bg-plum md:flex-row md:items-center md:justify-between md:p-8 xl:col-span-2">
          <span className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C6A15B] text-[#C6A15B]"><Icon name="shield" className="h-5 w-5" /></span>
            <span>
              <span className="block font-display text-2xl">{t("overview.adminTitle")}</span>
              <span className="mt-1 block text-sm text-bg/65">{t("overview.adminText")}</span>
            </span>
          </span>
          <span className="flex items-center gap-3 text-[11px] tracking-[0.24em] uppercase">{t("overview.adminCta")} <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
        </Link>
      )}
      {yearOn && (
        <Link href={`/account/year?y=${recapYear}`} className="group flex items-center justify-between gap-5 rounded-[18px] bg-[linear-gradient(120deg,#3b1d2c,#0C0B0D_70%)] p-6 text-[#F5EEE1] md:p-8 xl:col-span-2">
          <span><span className="block font-display text-3xl leading-tight">{tyr("title", { year: recapYear })}</span><span className="mt-1 block text-sm text-[#F5EEE1]/75">{tyr("banner")}</span></span>
          <Icon name="arrow" className="h-5 w-5 shrink-0 text-[#E3C98F] transition-transform group-hover:translate-x-1" />
        </Link>
      )}
      {birth && venus && <div className="xl:col-span-2"><YourDay venus={venus} birthDate={birth} /></div>}
      <div className="xl:col-span-2"><ReferralCard /></div>
      <Panel title={t("overview.astro")} className="xl:col-span-2" action={<span className="flex items-center gap-4">{profilePdf && <MarkdownPdfButton label="PDF" title={profile?.full_name || t("overview.astro")} kicker={`House of Venus · ${t("overview.astro")}`} subtitle={fmt.dateTime(new Date(`${birth}T12:00:00Z`), { dateStyle: "long" })} body={profilePdf} lang={locale} file="house-of-venus-profile" />}<Link href="/account/profile" className="text-[10px] tracking-[0.2em] text-muted uppercase hover:text-ink">{birth ? t("edit") : t("overview.setUp")}</Link></span>}>
        {birth && venus ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-[180px_1fr_160px] md:items-center">
            <div className="relative aspect-[3/4] overflow-hidden bg-[#0C0B0D]">
              <Image src={portraits[venus]!} alt="" fill sizes="180px" className="object-cover" placeholder={ph(portraits[venus]!)} />
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
              {(["sun", "moon", "venus", "ascendant"] as const).map((k) => {
                const s = profile?.[`${k}_sign`] as Sign | null;
                return (
                  <div key={k}>
                    <dt className="text-[10px] tracking-[0.24em] text-muted uppercase">{t(`planets.${k}`)}</dt>
                    <dd className="mt-1 flex items-center gap-2 font-display text-xl">
                      {s ? <><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-gold" />{ts(s)}</> : <span className="text-sm text-muted">{t("overview.needTime")}</span>}
                    </dd>
                  </div>
                );
              })}
              <div>
                <dt className="text-[10px] tracking-[0.24em] text-muted uppercase">{t("overview.lifePath")}</dt>
                <dd className="mt-1 font-display text-3xl">{nums?.lifePath}</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.24em] text-muted uppercase">{t("overview.personalYear")}</dt>
                <dd className="mt-1 font-display text-3xl">{nums?.personalYear}</dd>
              </div>
            </dl>
            {core && (
              <Link href="/matrix" className="group block text-center">
                <div className="relative mx-auto aspect-[2/3] w-full max-w-[160px] overflow-hidden rounded-[6px] shadow-xl transition-transform duration-700 group-hover:-translate-y-1">
                  <DeckFace n={core.n} sizes="160px" />
                </div>
                <p className="mt-3 text-[10px] tracking-[0.24em] text-muted uppercase">{t("overview.core")}</p>
                <p className="font-display text-lg italic">{core.numeral} · <DeckText n={core.n} field="title" /></p>
              </Link>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
            <p className="max-w-md font-display text-2xl leading-snug italic">{t("overview.astroEmpty")}</p>
            <Link href="/account/profile" className="inline-flex h-12 items-center gap-3 bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">
              <Icon name="venus" className="h-4 w-4" /> {t("overview.setUp")}
            </Link>
          </div>
        )}
      </Panel>

      <Panel title={t("overview.lastOrders")} action={<Link href="/account/orders" className="text-[10px] tracking-[0.2em] text-muted uppercase hover:text-ink">{t("seeAll")}</Link>}>
        {orders?.length ? (
          <ul className="divide-y divide-hairline">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="font-mono text-sm">#{o.number}</p>
                  <p className="text-xs text-muted">{fmt.dateTime(new Date(o.created_at), { dateStyle: "medium" })}</p>
                </div>
                <StatusBadge status={o.status} label={t(`status.${o.status}`)} />
                <p className="font-mono text-sm">{money(o.total, o.currency)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t("orders.empty")}</p>
        )}
      </Panel>

      {transits.length > 0 && (
        <Panel title={tt("title")} className="xl:col-span-2" action={<Link href="/horoscope" className="text-[10px] tracking-[0.2em] text-muted uppercase hover:text-ink">{tt("more")}</Link>}>
          <p className="mb-4 text-sm text-muted">{tt("lead")}</p>
          <ul className="grid gap-2 md:grid-cols-2">
            {transits.map((x) => (
              <li key={`${x.body}${x.point}${x.aspect}${x.at}`} className={`rounded-2xl border p-4 ${x.now ? "border-gold bg-gold/10" : "border-hairline"}`}>
                <p className="flex items-center justify-between gap-3 text-[10px] tracking-[0.22em] uppercase"><span className="text-gold">{x.now ? tt("now") : fmt.dateTime(new Date(x.at), { day: "numeric", month: "long" })}</span><span className="font-mono text-muted">{tt(`sym.${x.aspect}` as "sym.0")}</span></p>
                <p className="mt-1 font-display text-xl leading-tight">{tt("line", { planet: tbo(x.body), aspect: tt(`asp.${x.aspect}` as "asp.0"), point: tt(`point.${x.point}` as "point.venus") })}</p>
                <p className="mt-1 text-sm text-muted">{tt(`mean.${x.aspect}` as "mean.0")}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title={t("overview.vp")} className="xl:col-span-2" action={<Link href="/hovapp" className="text-[10px] tracking-[0.2em] text-muted uppercase hover:text-ink">{t("overview.vpMore")}</Link>}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex shrink-0 items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold bg-gold/10 font-display text-2xl text-gold">♀</span>
            <span>
              <span className="block font-display text-4xl leading-none">{vpRows[0]?.balance ?? 0}</span>
              <span className="mt-1 block text-[10px] tracking-[0.24em] text-muted uppercase">{t("overview.vpBalance")}</span>
            </span>
          </div>
          {vpRows.length ? (
            <ul className="min-w-0 flex-1 divide-y divide-hairline">
              {vpRows.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{tw(`reason.${["welcome", "order", "premium", "unlock", "grant"].includes(e.reason) ? e.reason : "other"}` as "reason.other")}<span className="ml-2 text-[11px] text-muted">{fmt.dateTime(new Date(e.created_at), { dateStyle: "medium" })}</span></span>
                  <span className={`shrink-0 font-mono tabular-nums ${e.delta < 0 ? "text-muted" : "text-gold"}`}>{e.delta > 0 ? "+" : ""}{e.delta}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">{t("overview.vpEmpty")}</p>}
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-6">
        <Link href="/account/readings" className="group border border-hairline p-6 transition-colors hover:border-gold md:p-8">
          <Icon name="reading" className="h-6 w-6 text-gold" />
          <p className="mt-6 font-display text-4xl">{readings?.filter((r) => r.status === "paid").length ?? 0}</p>
          <p className="mt-1 text-[10px] tracking-[0.24em] text-muted uppercase">{t("overview.readings")}</p>
        </Link>
        <Link href="/account/wishlist" className="group border border-hairline p-6 transition-colors hover:border-gold md:p-8">
          <Icon name="heart" className="h-6 w-6 text-gold" />
          <p className="mt-6 font-display text-4xl">{wish ?? 0}</p>
          <p className="mt-1 text-[10px] tracking-[0.24em] text-muted uppercase">{t("overview.wishlist")}</p>
        </Link>
        <Link href="/readings" className="col-span-2 flex items-center justify-between gap-4 bg-ink p-6 text-bg transition-colors hover:bg-plum md:p-8">
          <span>
            <span className="block text-[10px] tracking-[0.24em] text-bg/60 uppercase">{t("overview.deepKicker")}</span>
            <span className="mt-2 block font-display text-2xl italic">{t("overview.deepTitle")}</span>
          </span>
          <Icon name="arrow" className="h-5 w-5" />
        </Link>
      </div>
    </div>
  );
}
