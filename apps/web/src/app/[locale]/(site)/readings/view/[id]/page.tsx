import { PageText } from "@/components/ui/PageText";
import { CardName } from "@/components/matrix/CardName";
import { KeepThree } from "@/components/live/KeepThree";
import { HandLetter } from "@/components/readings/HandLetter";
import { TableSheet } from "@/components/live/TableSheet";
import { tarotFaces } from "@/lib/brain/tarot-read";
import { sheetOf, sheetPdf, tableOf } from "@/lib/live-sheet";
import { DeckFace } from "@/components/matrix/DeckBits";
import { ReadingFilm } from "@/components/live/ReadingFilm";
import { filmOf } from "@/lib/live-film";
import { getOracle, getOracleHelpers } from "@/lib/oracle";
import { computeChart } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import Image from "next/image";
import { notFound } from "next/navigation";
import { pointTexts } from "@/lib/brain/matrix-points";
import { saysOf } from "@/lib/matrix-side";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { PaymentInstructions } from "@/components/account/PaymentInstructions";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { PointsPay } from "@/components/pay/PointsPay";
import { TestPay } from "@/components/sim/TestPay";
import { PrintButton } from "@/components/readings/PrintButton";
import { ReadingPdfButton } from "@/components/readings/ReadingPdfButton";
import { VoicePlayer } from "@/components/readings/VoicePlayer";
import { ReportBody } from "@/components/reports/ReportView";
import { Link, redirect } from "@/i18n/navigation";
import { cityById } from "@/lib/cities";
import { getSiteImages, getUiMedia, ph } from "@/lib/site-media";

import { destinyMatrix, numerology, reduce, type MatrixPointKey } from "@/lib/numerology";
import { getSettings } from "@/lib/settings";
import { COLOURS } from "@/lib/style";
import { getSession } from "@/lib/supabase/server";
import { pickLang } from "@/lib/tarot";
import { StaffPanel } from "@/components/team/Staff";
import { AfterReading, type After } from "@/components/readings/AfterReading";
import { pageOf, STAFF_COLS, type StaffCard } from "@/lib/staff";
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
  const lang = pickLang(locale), tsd = await getTranslations("Side"), arcTexts = await pointTexts(lang);
  const subject = (r.subject ?? {}) as Record<string, string>;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(subject.date ?? "") ? subject.date! : null;

  if (r.status !== "paid") {
    const settings = await getSettings();
    return (
      <section className="mx-auto max-w-2xl hov-x py-24 text-center">
        <Icon name="lock" className="mx-auto h-10 w-10 text-gold" />
        <h1 className="mt-6 font-display text-4xl">{t(`kinds.${r.kind}.title`)}</h1>
        <p className="mt-4 text-muted">{t("waiting")}</p>
        {r.status === "pending" && (
          <div className="mt-8 text-left">
            <PaymentInstructions payment={settings.payment} reference={`HOV-R${r.number}`} amount={fmt.number(Number(r.price), { style: "currency", currency: r.currency, maximumFractionDigits: 0 })} />
            {r.user_id === user.id && <PointsPay kind="reading" id={r.id} pln={Number(settings.readingPrices[r.kind as keyof typeof settings.readingPrices]?.PLN ?? 0)} item={r.kind} uid={user.id} className="mt-4" />}
            {r.user_id === user.id && <TestPay kind="reading" id={r.id} title={`HOV-R${r.number}`} className="mt-4" />}
          </div>
        )}
      </section>
    );
  }

  // Given at a live table: the cards that lay there are kept with it, each one goes back beside its words.
  const lay = r.kind === "tarot" ? tableOf((r.subject as { table?: unknown } | null)?.table) : null, told = pickLang(subject.lang ?? locale);
  const deckFaces = lay ? Object.fromEntries(await Promise.all([...new Set(lay.map((x) => x.deck ?? ""))].map(async (d) => [d, await tarotFaces("classic", d, told)] as const))) : {};
  const rounds = lay ? sheetOf(String((r as { body?: string | null }).body ?? ""), lay, (d, n) => deckFaces[d ?? ""]?.find((f) => f.n === n)) : null;

  const show = (k: string) => r.kind === "complete" || r.kind === k;
  const cards = r.kind === "tarot"; // a reading on the cards: only the text, no numbers nor chart
  const m = date && !cards ? destinyMatrix(date) : null;
  const nums = date && !cards ? numerology(date, subject.name) : null;
  const city = subject.cityId ? cityById(Number(subject.cityId)) : null;
  let chart: ReturnType<typeof computeChart> | null = null;
  if (date && show("astral")) {
    try {
      chart = computeChart({ date, time: city && /^\d{2}:\d{2}$/.test(subject.time ?? "") ? subject.time : undefined, timeZone: city?.timeZone ?? "UTC", latitude: city?.latitude ?? 0, longitude: city?.longitude ?? 0 });
    } catch {}
  }
  const year = new Date().getFullYear();
  const [, mm, dd] = (date ?? "2000-01-01").split("-").map(Number) as [number, number, number];

  const born = date ? fmt.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "long" }) : "";
  // The same reading as text for the PDF: with its pictures (graphic) or only words (simple). Format: lib/pdf/markdown-pdf.ts.
  const url = (x: unknown) => (typeof x === "string" ? x : (x as { src?: string } | null)?.src ?? "");
  const out: string[] = [];
  const card = (x: { img?: unknown; n?: string | number; k?: string; t?: string; m?: string[]; c?: readonly string[]; text?: string }) =>
    out.push([x.img ? `@img ${url(x.img)}` : "", x.n != null ? `@n ${x.n}` : "", x.k ? `@k ${x.k}` : "", x.t ? `@t ${x.t}` : "", x.text ?? "", ...(x.m ?? []).filter(Boolean).map((l) => `@m ${l}`), x.c ? `@c ${x.c.join(" ")}` : ""].map((l) => l.replace(/\n+/g, " ").trim()).filter(Boolean).join("\n"));
  if (r.astrologer_note) out.push(`## ${t("note")}`, ...String(r.astrologer_note).split(/\n{2,}/).map((x) => `^ ${x.replace(/\n/g, " ")}`));
  if ((r as { body?: string | null }).body) out.push(rounds ? sheetPdf(rounds) : String((r as { body: string }).body));
  if (chart) {
    out.push(`## ${t("sections.astral")}`);
    for (const k of ["venus", "sun", "moon", "ascendant"] as const) {
      const pos = k === "ascendant" ? chart.ascendant : chart[k];
      if (!pos) continue;
      const s = pos.sign as Sign;
      card({ img: portraits[s], k: `${tp(k)} · ${ts(s)}`, t: tst(`${s}.archetype`), text: tst(`${s}.essence`), m: [`${tst(`${s}.fabrics`)} · ${tst(`${s}.signature`)}`], c: COLOURS[s] });
    }
    out.push(`@m ${t(`texts.${k_moonNote(chart.timeKnown)}`)}`);
  }
  if (m && show("matrix")) {
    out.push(`## ${t("sections.matrix")}`);
    for (const k of POINTS) { const a = arcanum(m[k]); card({ img: a.image, k: `${tm(`${k}.title`)} · ${a.numeral}`, t: a.full[lang], text: arcTexts[a.n]?.[saysOf("classic", k)[0]] ?? "", m: [tm(`${k}.text`), `${tsd("couture")}: ${a.style[lang]} ${a.shadow[lang]}`, a.keywords[lang].join(" · ")] }); }
    out.push(`## ${t("sections.purposes")}`);
    for (const k of PURPOSES) { const a = arcanum(m[k]); card({ img: purposeImgs[k as keyof typeof purposeImgs], k: `${t(`purposes.${k}.title`)} · ${a.numeral}`, t: a.full[lang], text: arcTexts[a.n]?.purpose ?? "", m: [t(`purposes.${k}.text`), `${tsd("couture")}: ${a.style[lang]}`] }); }
  }
  if (nums && show("numerology")) {
    out.push(`## ${t("sections.numerology")}`);
    for (const k of ["lifePath", "expression", "soulUrge", "personality", "birthday", "personalYear"] as const) { const v = nums[k]; if (v == null) continue; const x = meaning(v); card({ n: v, k: tn(`${k}.title`), t: x.title[lang], text: x.essence[lang], m: [`${tsd("couture")}: ${x.style[lang]}`] }); }
    out.push(`## ${t("sections.years")}`);
    for (const yy of [year, year + 1, year + 2]) { const py = reduce(reduce(dd) + reduce(mm) + reduce(yy), false); card({ n: py, k: String(yy), t: meaning(py).title[lang], text: t(`years.${py}`) }); }
  }
  out.push("---", `@m ${t("footer")}`);
  const facts = [
    subject.name && [t("name"), subject.name], born && [t("pdf.born"), subject.time && city ? `${born}, ${subject.time}` : born], subject.city && [t("pdf.place"), subject.city],
    ...(chart ? (["venus", "sun", "moon", "ascendant"] as const).map((k) => { const pos = k === "ascendant" ? chart!.ascendant : chart![k]; return pos ? [tp(k), ts(pos.sign as Sign)] : null; }) : []),
    nums?.lifePath != null && [tn("lifePath.title"), String(nums.lifePath)],
  ].filter(Boolean) as [string, string][];
  const covers = m ? (["core", "personality", "love"] as const).map((k) => ({ img: url(arcanum(m[k]).image), label: arcanum(m[k]).full[lang] })).filter((c, i, l) => l.findIndex((q) => q.img === c.img) === i) : [];
  const settings = await getSettings(), mineNow = r.user_id === user.id, decks = lay ? (await getOracle()).decks : [], backs = (lay ?? []).map((x) => decks.find((d) => d.slug === x.deck)?.back ?? null), after = mineNow && r.body ? (((await supabase.from("reading_after" as never).select("stars, words, show, said_at, q, q_at, a, a_at").eq("reading_id", r.id).maybeSingle()).data as After | null) ?? null) : null;
  const ui = await getUiMedia(), writer = r.written_by && r.body ? (((await supabase.from("staff_cards" as never).select(STAFF_COLS).eq("user_id", r.written_by).eq("shown", true).maybeSingle()).data as StaffCard | null) ?? null) : null;

  return (
    <article className="mx-auto max-w-[1200px] hov-x pt-6 pb-10 md:pt-10 print:pt-4">
      <BackLink href="/account/readings" className="print:hidden">{t("back")}</BackLink>
      <header className="mt-6 border-b border-hairline pb-10 text-center md:mt-8">
        <p className="text-[11px] tracking-[0.32em] text-gold uppercase">House of Venus · #{r.number}</p>
        <h1 className="mt-5 font-display hov-h1">{t(`kinds.${r.kind}.title`)}</h1>
        {/* Always on one line: the letters follow the width of the screen. */}
        <p className="mt-4 overflow-hidden font-display text-[clamp(11px,3.55vw,1.25rem)] text-ellipsis whitespace-nowrap italic">{[subject.name, born, subject.city].filter(Boolean).join(" · ")}</p>
        {Number(r.price) === 0 && <p className="mt-5 text-[17px]"><Icon name="gift" className="mr-2 inline-block h-5 w-5 align-[-3px] text-gold" />{t("giftLine")}</p>}
        <div className="relative mt-8 flex flex-wrap items-start justify-center gap-3 print:hidden">
          <PageText />
          <PrintButton label={t("print")} />
          <ReadingPdfButton
            title={t(`kinds.${r.kind}.title`)} kicker={t("pdf.kicker", { n: r.number })} subtitle={[subject.name, born, subject.city].filter(Boolean).join(" · ")} lang={locale} file={`house-of-venus-reading-${r.number}`}
            body={out.join("\n\n")} facts={facts} cards={covers} banner={ui["report.banner"] ?? null}
          />
        </div>
      </header>

      {(r as { voice_path?: string | null }).voice_path && (
        <VoicePlayer path={(r as { voice_path: string }).voice_path} secs={Number((r as { voice_secs?: number }).voice_secs) || 1} title={t("voice.title")} className="mx-auto mt-14 max-w-2xl" />
      )}

      {r.astrologer_note && (
        <section className="mx-auto mt-14 max-w-2xl border-l-2 border-gold pl-6">
          <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{t("note")}</p>
          <p className="mt-4 font-display text-xl leading-relaxed whitespace-pre-line italic">{r.astrologer_note}</p>
        </section>
      )}

      {rounds && settings.features.readingFilm !== false && <ReadingFilm rounds={rounds} film={filmOf(rounds, (r.subject as { film?: unknown }).film, lay!.map((x) => [...x.cards].sort((a, b) => a.p - b.p).map((c) => (c as { t?: number }).t)))} backs={backs} scene={settings.live.scene} reader={writer?.name} lang={told} />}
      {(r as { body?: string | null }).body && (
        rounds ? <section lang={told} className="mx-auto mt-12 max-w-4xl"><TableSheet rounds={rounds} /><KeepThree rounds={rounds} id={r.id} lang={told} className="mt-16" /></section> : <section className="mx-auto mt-14 max-w-2xl">
          <ReportBody text={(r as { body: string }).body} />
        </section>
      )}

      {writer && <aside className="mx-auto mt-12 max-w-2xl break-inside-avoid"><p className="mb-3 text-[16px] text-muted">{t("byWho")}</p><StaffPanel c={writer} lang={lang}>{pageOf(writer) && <Link href={pageOf(writer)!} className="mt-4 inline-flex min-h-11 items-center text-[16px] underline underline-offset-4 hover:text-gold print:hidden">{t("herPage")}</Link>}</StaffPanel></aside>}
      {r.body && mineNow && settings.features.handLetter === true && <HandLetter id={r.id} payment={settings.payment} className="mx-auto mt-12 max-w-3xl" />}
      {r.body && mineNow && <AfterReading id={r.id} first={after} say={settings.features.afterCare !== false || !!after?.said_at} ask={settings.features.oneMore !== false && !after?.q && !!r.body_at && Date.parse(r.body_at) + settings.after.hours * 3600_000 > Date.now()} until={r.body_at ? new Date(Date.parse(r.body_at) + settings.after.hours * 3600_000).toISOString() : undefined} />}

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
                      <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{tp(k)} · {ts(s)}</p>
                      <p className="mt-1 font-display text-2xl">{tst(`${s}.archetype`)}</p>
                      <p className="mt-2 text-[15px] leading-relaxed">{tst(`${s}.essence`)}</p>
                      <p className="mt-2 text-sm text-muted">{tst(`${s}.fabrics`)} · {tst(`${s}.signature`)}</p>
                      <p className="mt-3 flex gap-2">{COLOURS[s].map((c) => <span key={c} className="h-6 w-6 rounded-full ring-1 ring-hairline" style={{ background: c }} />)}</p>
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
                  <div className="relative aspect-[2/3] overflow-hidden rounded-md"><DeckFace n={a.n} sizes="120px" /></div>
                  <div>
                    <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{tm(`${k}.title`)} · {a.numeral}</p>
                    <p className="mt-1 font-display text-2xl"><CardName t={a.full[lang]} /></p>
                    <p className="mt-2 text-sm text-muted">{tm(`${k}.text`)}</p>
                    <p className="mt-3 text-[16px] leading-relaxed">{arcTexts[a.n]?.[saysOf("classic", k)[0]]}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted"><b className="font-medium text-ink">{t("shadow")}:</b> {arcTexts[a.n]?.minus}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted"><b className="font-medium text-ink">{tsd("couture")}:</b> {a.style[lang]}</p>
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
                    <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{t(`purposes.${k}.title`)} · {a.numeral} {a.full[lang]}</p>
                    <p className="mt-2 text-sm text-muted">{t(`purposes.${k}.text`)}</p>
                    <p className="mt-2 text-[16px] leading-relaxed">{arcTexts[a.n]?.purpose}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted"><b className="font-medium text-ink">{tsd("couture")}:</b> {a.style[lang]}</p>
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
                    <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{tn(`${k}.title`)}</p>
                    <p className="mt-1 font-display text-xl">{mm2.title[lang]}</p>
                    <p className="mt-2 text-[16px] leading-relaxed">{mm2.essence[lang]}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted"><b className="font-medium text-ink">{tsd("couture")}:</b> {mm2.style[lang]}</p>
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
