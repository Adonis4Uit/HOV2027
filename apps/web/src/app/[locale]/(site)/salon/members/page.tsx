import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Avatar } from "@/components/salon/Avatar";
import { BackLink } from "@/components/ui/BackLink";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { me, type Member } from "@/lib/community";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { sectionOn } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { SIGNS, type Sign } from "@hov/astro/zodiac";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Members" });
  return { title: `${t("title")} · House of Venus` };
}

/** Everyone in the Salon who shows their page, filterable by Venus sign. */
export default async function Members({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ venus?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const venus = (await searchParams).venus;
  const sign = (SIGNS as readonly string[]).includes(venus ?? "") ? (venus as Sign) : null;
  const [t, fmt, ui, { signs }, { sb }] = await Promise.all([getTranslations("Members"), getFormatter(), getUiMedia(), signNames(), me()]);
  let q = sb.from("community_profiles").select("handle, display_name, avatar_url, venus_sign, bio, created_at").eq("visible", true).eq("banned", false).order("created_at", { ascending: false }).limit(300);
  if (sign) q = q.eq("venus_sign", sign);
  const { data } = await q;
  const list = (data ?? []) as Pick<Member, "handle" | "display_name" | "avatar_url" | "venus_sign" | "bio" | "created_at">[];
  return (
    <>
      <section className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        {ui["decor.salon-room"] && <Image src={ui["decor.salon-room"]} alt="" fill priority sizes="100vw" className="hov-kenburns object-cover opacity-50" />}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/60 to-transparent" />
        <div className="relative mx-auto max-w-[1440px] px-6 pt-10 pb-16 md:pt-14 md:pb-24">
          <BackLink href="/salon" tone="dark">{t("back")}</BackLink>
          <p className="mt-10 text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("kicker")}</p>
          <h1 className="mt-3 font-display text-[clamp(2.6rem,7vw,5.6rem)] leading-[0.9]">{t("title")}</h1>
          <p className="mt-4 max-w-xl text-[15px] text-[#EDE6DA]/75">{t("lead", { n: list.length })}</p>
        </div>
      </section>
      <section className="mx-auto max-w-[1440px] px-6 pt-10">
        <div className="hov-noscrollbar -mx-6 flex gap-2 overflow-x-auto px-6 pb-2">
          <Link href="/salon/members" aria-current={!sign ? "true" : undefined} className={cn("shrink-0 rounded-full border px-4 py-2 text-[10px] tracking-[0.16em] uppercase", !sign ? "border-gold bg-ink text-bg" : "border-hairline text-muted hover:border-ink")}>{t("all")}</Link>
          {SIGNS.map((s) => (
            <Link key={s} href={`/salon/members?venus=${s}`} aria-current={sign === s ? "true" : undefined} className={cn("flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-[10px] tracking-[0.16em] uppercase", sign === s ? "border-gold bg-ink text-bg" : "border-hairline text-muted hover:border-ink")}>
              <Icon name={ZODIAC_ICONS[s]} className="h-3.5 w-3.5 text-gold" /> {signs[s]}
            </Link>
          ))}
        </div>
        {list.length ? (
          <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" data-stagger>
            {list.map((m, i) => (
              <li key={m.handle} style={{ ["--i" as string]: Math.min(i, 12) }}>
                <Link href={`/u/${m.handle}`} className="group flex h-full flex-col items-center rounded-2xl border border-hairline p-5 text-center transition-all duration-500 hover:-translate-y-1 hover:border-gold">
                  <span className="relative">
                    <Avatar src={m.avatar_url} name={m.display_name} size={72} />
                    {m.venus_sign && <span className="absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full bg-bg ring-1 ring-hairline"><SignGlyph sign={m.venus_sign as Sign} className="h-4 w-4 text-gold" /></span>}
                  </span>
                  <span className="mt-3 w-full truncate font-display text-lg">{m.display_name}</span>
                  <span className="font-mono text-[10px] text-muted">@{m.handle}</span>
                  {m.bio && <span className="mt-2 line-clamp-2 text-xs text-muted">{m.bio}</span>}
                  <span className="mt-auto pt-3 text-[10px] tracking-[0.16em] text-muted uppercase">{t("since", { date: fmt.dateTime(new Date(m.created_at), { month: "short", year: "numeric" }) })}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 rounded-2xl border border-dashed border-hairline p-10 text-center text-muted">{t("none")}</p>
        )}
      </section>
    </>
  );
}
