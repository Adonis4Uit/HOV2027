import { getOracleHelpers } from "@/lib/oracle";
import { computeChart } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { PaymentInstructions } from "@/components/account/PaymentInstructions";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { PrintButton } from "@/components/readings/PrintButton";
import { PagePdfButton } from "@/components/ui/PagePdfButton";
import { ReportBody } from "@/components/reports/ReportView";
import { Link, redirect } from "@/i18n/navigation";
import { cityById } from "@/lib/cities";
import { getSiteImages, ph } from "@/lib/site-media";

import { destinyMatrix, numerology, reduce, type MatrixPointKey } from "@/lib/numerology";
import { getSettings } from "@/lib/settings";
import { PALETTES } from "@/lib/style";
import { getSession } from "@/lib/supabase/server";
import { pickLang } from "@/lib/tarot";
import { BackLink } from "@/components/ui/BackLink";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

const POINTS: MatrixPointKey[] = ["core", "personality", "talent", "material", "karmic", "love", "money", "motherAncestry", "fatherAncestry", "motherKarma", "fatherKarma"];
const PURPOSES: MatrixPointKey[] = ["sky", "earth", "personal", "male", "female", "social", "spiritual"];

export default async function ReadingView({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { portraits, purposes: purposeImgs } = await getSiteImages();
  const { arcanum, meaning } = await getOracleHelpers();
  const { supabase, user } = await getSession();
  if (!user) return redirect({ href: `/login?next=/readings/view/${id}`, locale });
  const { data: r } = await supabase.from("readings").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const t = await getTranslations("Readings");
  const tm = await getTranslations("Matrix.points");
  const tn = await getTranslations("Numerology.numbers");
  const tst = await getTranslations("Style");
  const ts = await getTranslations("Signs");
  const tp = await getTranslations("Account.planets");
  const fmt = await getFormatter();
  const lang = pickLang(locale);
  const subject = (r.subject ?? {}) as Record<string, string>;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(subject.date ?? "") ? subject.date! : null;

  if (r.status !== "paid") {
    const settings = await getSettings();
    return (
      <section className="mx-auto max-w-2xl px-6 py-24 text-center">
        <Icon name="lock" className="mx-auto h-10 w-10 text-gold" />
        <h1 className="mt-6 font-display text-4xl">{t(`kinds.${r.kind}.title`)}</h1>
        <p className="mt-4 text-muted">{t("waiting")}</p>
        {r.status === "pending" && (
          <div className="mt-8 text-left">
            <PaymentInstructions payment={settings.payment} reference={`HOV-R${r.number}`} amount={fmt.number(Number(r.price), { style: "currency", currency: r.currency, maximumFractionDigits: 0 })} />
          </div>
        )}
      </section>
    );
  }

  const show = (k: string) => r.kind === "complete" || r.kind === k;
  const m = date ? destinyMatrix(date) : null;
  const nums = date ? numerology(date, subject.name) : null;
  const city = subject.cityId ? cityById(Number(subject.cityId)) : null;
  let chart: ReturnType<typeof computeChart> | null = null;
  if (date && show("astral")) {
    try {
      chart = computeChart({ date, time: city && /^\d{2}:\d{2}$/.test(subject.time ?? "") ? subject.time : undefined, timeZone: city?.timeZone ?? "UTC", latitude: city?.latitude ?? 0, longitude: city?.longitude ?? 0 });
    } catch {}
  }
  const year = new Date().getFullYear();
  const [, mm, dd] = (date ?? "2000-01-01").split("-").map(Number) as [number, number, number];

  return (
    <article className="mx-auto max-w-[1100px] px-6 pt-14 pb-10 md:pt-20 print:pt-4">
      <header className="border-b border-hairline pb-10 text-center">
        <p className="text-[11px] tracking-[0.32em] text-gold uppercase">House of Venus · #{r.number}</p>
        <h1 className="mt-5 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.95]">{t(`kinds.${r.kind}.title`)}</h1>
        <p className="mt-4 font-display text-xl italic">{subject.name}{date ? ` · ${fmt.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "long" })}` : ""}{subject.city ? ` · ${subject.city}` : ""}</p>
        <div className="mt-8 flex justify-center gap-3 print:hidden">
          <PrintButton label={t("print")} />
          <PagePdfButton label="PDF" lang={locale} title={t(`kinds.${r.kind}.title`)} kicker={`House of Venus · #${r.number}`} subtitle={[subject.name, date ? fmt.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "long" }) : "", subject.city ?? ""].filter(Boolean).join(" · ")} file={`house-of-venus-reading-${r.number}`} />
          <BackLink href="/account/readings">{t("back")}</BackLink>
        </div>
      </header>

      {r.astrologer_note && (
        <section className="mx-auto mt-14 max-w-2xl border-l-2 border-gold pl-6">
          <p className="text-[10px] tracking-[0.28em] text-gold uppercase">{t("note")}</p>
          <p className="mt-4 font-display text-xl leading-relaxed whitespace-pre-line italic">{r.astrologer_note}</p>
        </section>
      )}

      {(r as { body?: string | null }).body && (
        <section className="mx-auto mt-14 max-w-2xl">
          <ReportBody text={(r as { body: string }).body} />
        </section>
      )}

      {chart && (
        <section className="mt-20 break-inside-avoid">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("sections.astral")}</p>
          <div className="mt-8 grid grid-cols-1 items-start gap-10 md:grid-cols-[240px_1fr]">
            <div className="relative aspect-[3/4] overflow-hidden bg-[#0C0B0D]">
              <Image src={portraits[chart.venus.sign]!} alt="" fill sizes="240px" placeholder={ph(portraits[chart.venus.sign]!)} className="object-cover" />
            </div>
            <div className="space-y-10">
              {(["venus", "sun", "moon", "ascendant"] as const).map((k) => {
                const pos = k === "ascendant" ? chart!.ascendant : chart![k];
                if (!pos) return null;
                const s = pos.sign as Sign;
                return (
                  <div key={k} className="grid grid-cols-[48px_1fr] gap-4">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold text-gold"><Icon name={ZODIAC_ICONS[s]} className="h-6 w-6" /></span>
                    <div>
                      <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{tp(k)} · {ts(s)}</p>
                      <p className="mt-1 font-display text-2xl">{tst(`${s}.archetype`)}</p>
                      <p className="mt-2 text-[15px] leading-relaxed">{tst(`${s}.essence`)}</p>
                      <p className="mt-2 text-sm text-muted">{tst(`${s}.fabrics`)} · {tst(`${s}.signature`)}</p>
                      <p className="mt-3 flex gap-2">{PALETTES[s].map((c) => <span key={c} className="h-6 w-6 rounded-full ring-1 ring-hairline" style={{ background: c }} />)}</p>
                    </div>
                  </div>
                );
              })}
              <p className="text-sm text-muted">{t(`texts.${k_moonNote(chart.timeKnown)}`)}</p>
            </div>
          </div>
        </section>
      )}

      {m && show("matrix") && (
        <section className="mt-24">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("sections.matrix")}</p>
          <div className="mt-8 space-y-12">
            {POINTS.map((k) => {
              const a = arcanum(m[k]);
              return (
                <div key={k} className="grid grid-cols-[90px_1fr] gap-6 break-inside-avoid md:grid-cols-[120px_1fr]">
                  <div className="relative aspect-[2/3] overflow-hidden rounded-md"><Image src={a.image} alt="" fill sizes="120px" placeholder="blur" className="object-cover" /></div>
                  <div>
                    <p className="text-[10px] tracking-[0.24em] text-gold uppercase">{tm(`${k}.title`)} · {a.numeral}</p>
                    <p className="mt-1 font-display text-2xl">{a.title[lang]} <span className="text-base text-muted italic">({a.name[lang]})</span></p>
                    <p className="mt-2 text-sm text-muted">{tm(`${k}.text`)}</p>
                    <p className="mt-3 text-[15px] leading-relaxed">{a.style[lang]}</p>
                    <p className="mt-2 text-sm text-muted"><b className="font-medium text-ink">{t("shadow")}:</b> {a.shadow[lang]} · {a.keywords[lang].join(" · ")}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-16 text-[11px] tracking-[0.32em] text-muted uppercase">{t("sections.purposes")}</p>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {PURPOSES.map((k) => {
              const a = arcanum(m[k]);
              return (
                <div key={k} className="grid grid-cols-[84px_1fr] gap-5 border border-hairline p-4 break-inside-avoid sm:grid-cols-[104px_1fr]">
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]">
                    <Image src={purposeImgs[k as keyof typeof purposeImgs]} alt="" fill sizes="104px" className="object-cover" />
                  </div>
                  <div>
                    <p className="text-[10px] tracking-[0.24em] text-gold uppercase">{t(`purposes.${k}.title`)} · {a.numeral} {a.title[lang]}</p>
                    <p className="mt-2 text-sm text-muted">{t(`purposes.${k}.text`)}</p>
                    <p className="mt-2 text-[15px] leading-relaxed">{a.style[lang]}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {nums && show("numerology") && (
        <section className="mt-24">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("sections.numerology")}</p>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {(["lifePath", "expression", "soulUrge", "personality", "birthday", "personalYear"] as const).map((k) => {
              const v = nums[k];
              if (v == null) return null;
              const mm2 = meaning(v);
              return (
                <div key={k} className="grid grid-cols-[72px_1fr] gap-4 border-t border-hairline pt-5 break-inside-avoid">
                  <p className="font-display text-6xl leading-none">{v}</p>
                  <div>
                    <p className="text-[10px] tracking-[0.24em] text-gold uppercase">{tn(`${k}.title`)}</p>
                    <p className="mt-1 font-display text-xl">{mm2.title[lang]}</p>
                    <p className="mt-2 text-sm text-muted">{mm2.essence[lang]}</p>
                    <p className="mt-2 text-[15px] leading-relaxed">{mm2.style[lang]}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-14 text-[11px] tracking-[0.32em] text-muted uppercase">{t("sections.years")}</p>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[year, year + 1, year + 2].map((y) => {
              const py = reduce(reduce(dd) + reduce(mm) + reduce(y), false);
              const mn = meaning(py);
              return (
                <div key={y} className="border border-hairline p-5 break-inside-avoid">
                  <p className="font-mono text-xs text-muted">{y}</p>
                  <p className="mt-2 font-display text-4xl">{py}</p>
                  <p className="mt-1 font-display text-lg italic">{mn.title[lang]}</p>
                  <p className="mt-2 text-sm text-muted">{t(`years.${py}`)}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <footer className="mt-24 border-t border-hairline pt-8 text-center text-xs text-muted">{t("footer")}</footer>
    </article>
  );
}

function k_moonNote(timeKnown: boolean) {
  return timeKnown ? "timeKnown" : "timeUnknown";
}
