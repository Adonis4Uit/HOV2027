import { pointReason } from "@/lib/points-reason";
import { DoorCards } from "@/components/team/Doors";
import { isTeam } from "@/lib/team";
import { lightImg } from "@/lib/light-img";
import { DeckFace, DeckText } from "@/components/matrix/DeckBits";
import { getOracleHelpers } from "@/lib/oracle";
import Image from "next/image";
import { Fragment } from "react";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Panel, StatusBadge } from "@/components/account/ui";
import { ReferralCard } from "@/components/account/ReferralCard";
import { Icon, ZODIAC_ICONS, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getSiteImages, getUiMedia, ph } from "@/lib/site-media";
import { mediaPic } from "@/lib/tile-pics";
import { pointTexts } from "@/lib/brain/matrix-points";
import { saysOf } from "@/lib/matrix-side";
import { destinyMatrix, numerology } from "@/lib/numerology";
import type { AccountBlockKey } from "@/lib/account-page";
import { gl } from "@/lib/gen";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";
import { pickLang } from "@/lib/tarot";
import type { Sign } from "@hov/astro/zodiac";
import { VenusPortal } from "@/components/account/VenusPortal";
import { WeekStrip } from "@/components/account/WeekStrip";
import { YourDay } from "@/components/account/YourDay";
import { MarkdownPdfButton } from "@/components/ui/MarkdownPdfButton";

export default async function AccountOverview({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ portal?: string }> }) {
  const [{ locale }, { portal }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const { portraits } = await getSiteImages();
  const { arcanum, meaning } = await getOracleHelpers();
  const { supabase, user, profile } = await getSession();
  if (!user) return null;
  const t = await getTranslations("Account");
  const ts = await getTranslations("Signs");
  const fmt = await getFormatter();
  const lang = pickLang(locale);
  const set = await getSettings("account");
  // Always the member's own rows: the staff may read everybody's, but this is their personal page.
  const [{ data: ordersD }, { count: wish }, { data: readingsD }, { data: vp }, { data: genD }, { count: unread }] = await Promise.all([
    supabase.from("orders").select("id, number, status, total, currency, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("wishlist").select("product_id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("readings").select("id, number, kind, status").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    // Venus Points: the last movements of the wallet (shared with the HOV APP).
    supabase.from("app_ledger").select("id, delta, balance, reason, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("gen_orders").select("id, number, product, status, title, created_at, ready_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("direct_messages").select("id", { count: "exact", head: true }).eq("recipient_id", user.id).is("read_at", null),
  ]);
  const orders = (ordersD ?? []) as { id: string; number: number; status: string; total: number; currency: string; created_at: string }[];
  const readings = (readingsD ?? []) as { id: string; number: number; kind: string; status: string }[];
  const gens = (genD ?? []) as { id: string; number: number; product: string; status: string; title: string | null; created_at: string; ready_at: string | null }[];
  const tg = await getTranslations("Reports");
  const tk = await getTranslations("Readings.kinds");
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

  const accPics = set.features.accountPics !== false, uiPics = await getUiMedia();
  // «My year» invites from December to the end of January.
  const today = new Date(), mon = today.getMonth();
  const recapYear = mon === 0 ? today.getFullYear() - 1 : today.getFullYear();
  const yearOn = (mon === 11 || (mon === 0 && recapYear >= 2026)) && set.features.myYear !== false;
  const tyr = await getTranslations("MyYear");
  const tpo = await getTranslations("Scenes2.portal");
  const firstName = String(profile?.full_name ?? "").trim().split(" ")[0];
  const staff = isTeam(profile);
  // «My profile as PDF»: the sky, the numbers and the matrix in one document (idea 50).
  const tst = await getTranslations("Style");
  const tm = await getTranslations("Matrix.points"), tsd = await getTranslations("Side"), arcTexts = matrix ? await pointTexts(lang) : {};
  const profilePdf = birth && venus ? [
    `## ${t("overview.astro")}`,
    (["sun", "moon", "venus", "ascendant"] as const).map((k) => { const s = profile?.[`${k}_sign`] as Sign | null; return s ? `- **${t(`planets.${k}`)}: ${ts(s)}** — ${tst(`${s}.archetype`)}. ${tst(`${s}.essence`)}` : ""; }).filter(Boolean).join("\n"),
    `### ${tst(`${venus}.archetype`)}`,
    `${tst(`${venus}.fabrics`)} · ${tst(`${venus}.signature`)}`,
    nums ? `## ${({ pl: "Liczby", en: "Numbers", it: "Numeri" } as Record<string, string>)[locale] ?? "Numbers"}` : "",
    nums ? [[t("overview.lifePath"), nums.lifePath] as const, [t("overview.personalYear"), nums.personalYear] as const].map(([l, n]) => { const m = meaning(n); return `- **${l}: ${n} · ${m.title[lang]}** — ${m.essence[lang]} ${m.style[lang]}`; }).join("\n") : "",
    matrix ? `## ${({ pl: "Matryca przeznaczenia", en: "Destiny matrix", it: "Matrice del destino" } as Record<string, string>)[locale] ?? "Matrix"}` : "",
    matrix ? (["core", "personality", "talent", "love", "money", "karmic"] as const).map((k) => { const a = arcanum(matrix[k]); const say = (f: string) => (f === "style" ? a.style[lang] : f === "shade" ? a.shadow[lang] : (arcTexts[a.n]?.[f] ?? "")); return `### ${tm(`${k}.title`)} · ${a.numeral} ${a.full[lang]}\n\n**${tsd("classic")}.** ${say(saysOf("classic", k)[0])}${set.readingRooms.matrix.couture.points ? `\n\n**${tsd("couture")}.** ${say(saysOf("couture", k)[0])}` : ""}\n\n${a.keywords[lang].join(" · ")}`; }).join("\n\n") : "",
  ].filter(Boolean).join("\n\n") : "";
  // «To do now»: only what waits for the member, most urgent first.
  const label = (r: { title: string | null; product: string; number: number }) => r.title || gl(set.gen.products[r.product]?.title, locale) || `#${r.number}`;
  const fresh = Date.now() - 3 * 86_400_000;
  const todo: { icon: IconName; text: string; cta: string; href: string; strong?: boolean }[] = [
    ...orders.filter((o) => o.status === "pending").map((o) => ({ icon: "bag" as const, text: t("todo.payOrder", { n: String(o.number) }), cta: t("todo.pay"), href: `/account/orders#o-${o.number}`, strong: true })),
    ...readings.filter((r) => r.status === "pending").map((r) => ({ icon: "reading" as const, text: t("todo.payReading", { title: tk(`${r.kind}.title` as "matrix.title") }), cta: t("todo.pay"), href: "/account/readings", strong: true })),
    ...gens.filter((g) => g.status === "pending").map((g) => ({ icon: "journal" as const, text: t("todo.payReport", { title: label(g) }), cta: t("todo.pay"), href: `/account/reports/${g.id}`, strong: true })),
    ...gens.filter((g) => g.status === "ready" && g.ready_at && Date.parse(g.ready_at) > fresh).slice(0, 2).map((g) => ({ icon: "journal" as const, text: t("todo.ready", { title: label(g) }), cta: t("todo.read"), href: `/account/reports/${g.id}` })),
    ...gens.filter((g) => ["paid", "generating", "retry"].includes(g.status)).map((g) => ({ icon: "journal" as const, text: t("todo.writing", { title: label(g) }), cta: t("todo.follow"), href: `/account/reports/${g.id}` })),
    ...orders.filter((o) => o.status === "shipped").map((o) => ({ icon: "bag" as const, text: t("todo.shipped", { n: String(o.number) }), cta: t("todo.follow"), href: `/account/orders#o-${o.number}` })),
    ...(unread && set.sections.community ? [{ icon: "mail" as const, text: t("todo.messages", { n: unread }), cta: t("todo.read"), href: "/account/messages" }] : []),
    ...(birth && !profile?.birth_time ? [{ icon: "moon" as const, text: t("todo.time"), cta: t("todo.add"), href: "/account/profile" }] : []),
  ];
  const paidReadings = readings.filter((r) => r.status === "paid").length;
  const showWish = set.shopEnabled && set.sections.wishlist;
  const blocks: Record<AccountBlockKey, React.ReactNode> = {
    todo: todo.length > 0 && (
      <Panel title={t("todo.title")} className="border-gold/60 bg-gold/[0.04] xl:col-span-2">
        <ul className="divide-y divide-hairline">
          {todo.slice(0, 8).map((x, i) => (
            <li key={i}>
              <Link href={x.href} className="group flex items-center gap-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline text-gold group-hover:border-gold"><Icon name={x.icon} className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1 text-[15px] leading-snug">{x.text}</span>
                <span className={`shrink-0 px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase ${x.strong ? "bg-ink text-bg group-hover:bg-plum" : "border border-hairline group-hover:border-gold"}`}>{x.cta}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    ),
    day: birth && venus && <div className="xl:col-span-2"><YourDay venus={venus} birthDate={birth} /></div>,
    week: set.features.weekStrip !== false && <WeekStrip birth={birth} className="xl:col-span-2" />,
    reports: (gens.length > 0 || (set.gen.on && set.sections.reports)) && (
      <Panel title={t("overview.lastReports")} action={<Link href={gens.length ? "/account/reports" : "/reports"} className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">{gens.length ? t("seeAll") : tg("discover")}</Link>}>
        {gens.length ? (
          <ul className="divide-y divide-hairline">
            {gens.slice(0, 3).map((g) => (
              <li key={g.id}>
                <Link href={`/account/reports/${g.id}`} className="group flex items-center gap-4 py-3">
                  {set.gen.products[g.product]?.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img {...lightImg(set.gen.products[g.product]!.icon, 64)} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                  ) : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hairline text-gold"><Icon name="journal" className="h-5 w-5" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-lg leading-tight group-hover:text-gold">{label(g)}</span>
                    <span className="mt-0.5 block text-xs text-muted">{fmt.dateTime(new Date(g.created_at), { dateStyle: "medium" })} · {tg(`st.${g.status}` as "st.ready")}</span>
                  </span>
                  <span aria-hidden className="shrink-0 text-muted group-hover:text-gold">→</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">{tg("empty")}</p>}
      </Panel>
    ),
    orders: (orders.length > 0 || set.shopEnabled) && (
      <Panel title={t("overview.lastOrders")} action={<Link href="/account/orders" className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">{t("seeAll")}</Link>}>
        {orders.length ? (
          <ul className="divide-y divide-hairline">
            {orders.slice(0, 3).map((o) => (
              <li key={o.id}><Link href={`/account/orders#o-${o.number}`} className="flex items-center justify-between gap-4 py-3 hover:text-gold">
                <div>
                  <p className="font-mono text-sm">#{o.number}</p>
                  <p className="text-xs whitespace-nowrap text-muted">{fmt.dateTime(new Date(o.created_at), { dateStyle: "medium" })}</p>
                </div>
                <StatusBadge status={o.status} label={t(`status.${o.status}`)} />
                <p className="shrink-0 font-mono text-sm">{money(o.total, o.currency)}</p>
              </Link></li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t("orders.empty")}</p>
        )}
      </Panel>
    ),
    astro: (
      <Panel title={t("overview.astro")} className="xl:col-span-2" action={<span className="flex items-center gap-4">{profilePdf && <MarkdownPdfButton label="PDF" title={profile?.full_name || t("overview.astro")} kicker={`House of Venus · ${t("overview.astro")}`} subtitle={fmt.dateTime(new Date(`${birth}T12:00:00Z`), { dateStyle: "long" })} body={profilePdf} lang={locale} file="house-of-venus-profile" />}<Link href="/account/profile" className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">{birth ? t("edit") : t("overview.setUp")}</Link></span>}>
        {birth && venus ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-[180px_1fr_160px] md:items-center md:gap-8">
            <Link href={pageOn("/account/venus", set.features, set.placeOff) ? "/account/venus" : `/venus/${venus}`} aria-label={t("nav.venus")} className="group relative block aspect-[3/4] overflow-hidden bg-[#0C0B0D]">
              <Image src={portraits[venus]!} alt="" fill sizes="180px" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" placeholder={ph(portraits[venus]!)} />
              {pageOn("/account/venus", set.features, set.placeOff) && <span className="absolute inset-x-0 bottom-0 flex min-h-12 items-end justify-between gap-2 bg-gradient-to-t from-black/85 to-transparent p-3 pt-10 text-[15px] text-[#F3E9DD]">{t("nav.venus")}<Icon name="arrow" className="mb-1 h-4 w-4 shrink-0" /></span>}
            </Link>
            <dl className="order-last col-span-2 grid grid-cols-2 gap-x-6 gap-y-5 md:order-none md:col-span-1">
              {(["sun", "moon", "venus", "ascendant"] as const).map((k) => {
                const s = profile?.[`${k}_sign`] as Sign | null;
                return (
                  <div key={k}>
                    <dt className="text-[11px] tracking-[0.19em] text-muted uppercase">{t(`planets.${k}`)}</dt>
                    <dd className="mt-1 flex items-center gap-2 font-display text-xl">
                      {s ? <><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-gold" />{ts(s)}</> : <span className="text-sm text-muted">{t("overview.needTime")}</span>}
                    </dd>
                  </div>
                );
              })}
              <div>
                <dt className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("overview.lifePath")}</dt>
                <dd className="mt-1 font-display text-3xl">{nums?.lifePath}</dd>
              </div>
              <div>
                <dt className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("overview.personalYear")}</dt>
                <dd className="mt-1 font-display text-3xl">{nums?.personalYear}</dd>
              </div>
            </dl>
            {core && (
              <Link href={pageOn("/account/matrix", set.features, set.placeOff) ? "/account/matrix" : "/matrix"} className="group block text-center">
                <div className="relative mx-auto aspect-[2/3] w-full max-w-[160px] overflow-hidden rounded-[6px] shadow-xl transition-transform duration-700 group-hover:-translate-y-1">
                  <DeckFace n={core.n} sizes="160px" />
                </div>
                <p className="mt-3 text-[11px] tracking-[0.19em] text-muted uppercase">{t("overview.core")}</p>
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
    ),
    transits: transits.length > 0 && (
        <Panel title={tt("title")} className="xl:col-span-2" action={<Link href="/horoscope" className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">{tt("more")}</Link>}>
          <p className="mb-4 text-sm text-muted">{tt("lead")}</p>
          <ul className="grid gap-2 md:grid-cols-2">
            {transits.map((x) => (
              <li key={`${x.body}${x.point}${x.aspect}${x.at}`} className={`rounded-2xl border p-4 ${x.now ? "border-gold bg-gold/10" : "border-hairline"}`}>
                <p className="flex items-center justify-between gap-3 text-[11px] tracking-[0.18em] uppercase"><span className="text-gold">{x.now ? tt("now") : fmt.dateTime(new Date(x.at), { day: "numeric", month: "long" })}</span><span className="font-mono text-muted">{tt(`sym.${x.aspect}` as "sym.0")}</span></p>
                <p className="mt-1 font-display text-xl leading-tight">{tt("line", { planet: tbo(x.body), aspect: tt(`asp.${x.aspect}` as "asp.0"), point: tt(`point.${x.point}` as "point.venus") })}</p>
                <p className="mt-1 text-sm text-muted">{tt(`mean.${x.aspect}` as "mean.0")}</p>
              </li>
            ))}
          </ul>
        </Panel>
    ),
    tiles: (
      <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4 xl:col-span-2">
        {([
          ["/account/readings", "reading", String(paidReadings), t("overview.readings"), true],
          ["/account/wishlist", "heart", String(wish ?? 0), t("overview.wishlist"), showWish],
          ["/account/calendar", "moon", fmt.dateTime(new Date(), { day: "numeric", month: "short" }), t("nav.calendar"), set.features.myCalendar !== false],
          ["/account/passports", "calculator", "♀", t("nav.passports"), true],
        ] as [string, IconName, string, string, boolean][]).filter((x) => x[4]).map(([href, icon, big, name]) => (
          <Link key={href} href={href} className="group rounded-2xl border border-hairline p-5 transition-colors hover:border-gold md:p-7">
            <Icon name={icon} className="h-6 w-6 text-gold" />
            <p className="mt-5 font-display text-3xl whitespace-nowrap md:text-4xl">{big}</p>
            <p className="mt-1 text-[11px] leading-relaxed tracking-[0.16em] text-muted uppercase">{name}</p>
          </Link>
        ))}
        {set.sections.readings && (
          <Link href="/readings" className="group relative isolate col-span-2 flex min-h-32 items-center justify-between gap-4 overflow-hidden rounded-2xl bg-[#100a0c] p-6 text-[#F5EEE1] md:min-h-40 md:p-8 lg:col-span-4">
            {accPics && <span aria-hidden className="absolute inset-y-0 right-0 -z-10 w-[62%] [mask-image:linear-gradient(90deg,transparent,#000_62%)] md:w-[46%]"><Image src={mediaPic(uiPics, "tile.readings")!} alt="" fill sizes="(min-width: 768px) 420px, 60vw" className="object-cover opacity-80 transition-transform duration-1000 group-hover:scale-105" /></span>}
            <span className="max-w-[58%] md:max-w-[70%]">
              <span className="block text-[15px] text-[#E8C27A]">{t("overview.deepKicker")}</span>
              <span className="mt-2 block font-display text-2xl italic">{t("overview.deepTitle")}</span>
            </span>
            <Icon name="arrow" className="h-5 w-5 shrink-0" />
          </Link>
        )}
      </div>
    ),
    points: (
      <Panel title={t("overview.vp")} className="xl:col-span-2" action={<Link href="/hovapp" className="text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">{t("overview.vpMore")}</Link>}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex shrink-0 items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-gold bg-gold/10 font-display text-2xl text-gold">♀</span>
            <span>
              <span className="block font-display text-4xl leading-none">{vpRows[0]?.balance ?? 0}</span>
              <span className="mt-1 block text-[11px] tracking-[0.19em] text-muted uppercase">{t("overview.vpBalance")}</span>
            </span>
          </div>
          {vpRows.length ? (
            <ul className="min-w-0 flex-1 divide-y divide-hairline">
              {vpRows.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">{tw(pointReason(e.reason))}<span className="ml-2 text-[11px] text-muted">{fmt.dateTime(new Date(e.created_at), { dateStyle: "medium" })}</span></span>
                  <span className={`shrink-0 font-mono tabular-nums ${e.delta < 0 ? "text-muted" : "text-gold"}`}>{e.delta > 0 ? "+" : ""}{e.delta}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">{t("overview.vpEmpty")}</p>}
        </div>
      </Panel>
    ),
    referral: <div className="xl:col-span-2"><ReferralCard /></div>,
  };
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-flow-dense xl:grid-cols-2">
      {set.features.venusPortal !== false && <VenusPortal created={user.created_at ?? null} force={portal === "1"} labels={{ hello: firstName ? tpo("helloName", { name: firstName }) : tpo("hello"), text: tpo("text"), enter: tpo("enter"), skip: tpo("skip") }} />}
      {staff && (
        <DoorCards className="xl:col-span-2" />
      )}
      {yearOn && (
        <Link href={`/account/year?y=${recapYear}`} className="group relative isolate flex min-h-32 items-center justify-between gap-5 overflow-hidden rounded-[18px] bg-[linear-gradient(120deg,#3b1d2c,#0C0B0D_70%)] p-6 text-[#F5EEE1] md:min-h-40 md:p-8 xl:col-span-2">
          {accPics && <span aria-hidden className="absolute inset-y-0 right-0 -z-10 w-[62%] [mask-image:linear-gradient(90deg,transparent,#000_62%)] md:w-[46%]"><Image src={mediaPic(uiPics, "tile.year")!} alt="" fill sizes="(min-width: 768px) 420px, 60vw" className="object-cover opacity-80 transition-transform duration-1000 group-hover:scale-105" /></span>}
          <span className="max-w-[56%] md:max-w-[72%]"><span className="block font-display text-3xl leading-tight">{tyr("title", { year: recapYear })}</span><span className="mt-1 block text-sm text-[#F5EEE1]/75">{tyr("banner")}</span></span>
          <Icon name="arrow" className="h-5 w-5 shrink-0 text-[#E3C98F] transition-transform group-hover:translate-x-1" />
        </Link>
      )}
      {/* A new member first meets «Your sky», where the birth date goes. */}
      {[...set.accountBlocks].filter((b) => b.visible).sort((a, b) => (birth ? 0 : Number(b.key === "astro") - Number(a.key === "astro"))).map((b) => <Fragment key={b.key}>{blocks[b.key]}</Fragment>)}
    </div>
  );
}
