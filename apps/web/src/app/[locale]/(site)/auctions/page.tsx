import { pageMeta } from "@/lib/page-meta";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ExtrasHead } from "@/components/extras/ExtrasHead";
import { NeonSign } from "@/components/extras/NeonSign";
import { Countdown } from "@/components/home/Countdown";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { pieceNames } from "@/lib/catalog";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

type Row = { id: string; title: string; image: string | null; note: Record<string, string> | null; start_price: number; currency: "PLN" | "EUR"; starts_at: string; ends_at: string; status: string; win_amount: number | null };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Extras.auction" });
  return pageMeta(`${t("pageTitle")} · House of Venus`, t("lead"), locale);
}

/** Flash auctions of rare pieces: live, coming, just closed. Bidding is for members. */
export default async function AuctionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("auctions");
  if (!s.features.auction) notFound();
  const t = await getTranslations("Extras.auction");
  const { data } = await createPublicClient().from("auctions").select("id, title, image, note, start_price, currency, starts_at, ends_at, status, win_amount").neq("status", "draft").order("ends_at", { ascending: false }).limit(40);
  const names = await pieceNames(locale), rows = ((data ?? []) as Row[]).map((r) => ({ ...r, title: names.of(null, r.title) }));
  const now = Date.now();
  const live = rows.filter((r) => r.status === "live" && new Date(r.ends_at).getTime() > now).sort((a, b) => a.ends_at.localeCompare(b.ends_at));
  const running = live.filter((r) => new Date(r.starts_at).getTime() <= now);
  const tn = await getTranslations("Scenes2.neon");
  const past = rows.filter((r) => !live.includes(r)).slice(0, 9);
  const money = (n: number, c: string) => new Intl.NumberFormat(locale, { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);
  const note = (r: Row) => r.note?.[locale] || r.note?.en || r.note?.pl || "";
  const card = (r: Row, on: boolean) => (
    <Link key={r.id} href={`/auctions/${r.id}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-ink/5">
        {r.image ? <Image src={r.image} alt={r.title} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-transform duration-[1400ms] group-hover:scale-105" /> : <div className="flex h-full items-center justify-center"><Icon name="star" className="h-10 w-10 text-gold" /></div>}
        <span className={`absolute top-3 left-3 px-3 py-1 text-[11px] tracking-[0.18em] uppercase ${on ? "bg-plum text-white" : "bg-bg/90 text-ink"}`}>{on ? (new Date(r.starts_at).getTime() > now ? t("soon") : t("live")) : t("closed")}</span>
      </div>
      <h2 className="mt-4 font-display text-2xl leading-tight">{r.title}</h2>
      {note(r) && <p className="mt-1 line-clamp-2 text-sm text-muted">{note(r)}</p>}
      <p className="mt-2 flex flex-wrap items-center gap-x-3 font-mono text-sm">
        <span>{on ? t("from", { price: money(r.start_price, r.currency) }) : r.win_amount != null ? money(r.win_amount, r.currency) : "—"}</span>
        {on && <span className="text-muted"><Countdown to={new Date(r.starts_at).getTime() > now ? r.starts_at : r.ends_at} compact /></span>}
      </p>
    </Link>
  );
  return (
    <>
    <div>
      <ExtrasHead pic="tile.auctions" up={["shop"]} kicker={t("kicker")} title={t("pageTitle")} lead={t("lead")} />
      {s.features.neonSign !== false && <div className="mx-auto max-w-[1200px] hov-x"><NeonSign ends={running[0]?.ends_at ?? null} labels={{ off: tn("off"), live: tn("live"), last: tn("last") }} /></div>}
      <section className="mx-auto max-w-[1200px] hov-x">
        {live.length ? <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{live.map((r) => card(r, true))}</div> : <EmptyBox icon="star" title={t("none")} />}
        {past.length > 0 && (
          <>
            <h2 className="mt-20 text-[11px] tracking-[0.28em] text-muted uppercase">{t("past")}</h2>
            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-10 opacity-80 lg:grid-cols-3">{past.map((r) => card(r, false))}</div>
          </>
        )}
      </section>
    </div>
      <NextPages page="auctions" here="/auctions" />
    </>
  );
}
