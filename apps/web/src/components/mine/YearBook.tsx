"use client";
// Idea 35 of N48 (switch «yearBook»): the year as a book in PDF, month by month: the cards of the day with her notes, the readings with their answers, the numbers,
// the pieces. Made in the browser, from her own things: the file goes from here to her device and nowhere else.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useId, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { lightUrl } from "@/lib/light-img";
import type { MyYear } from "@/lib/my-year";
import { yearArcanum } from "@/lib/numerology";
import { usePieceNames } from "@/lib/piece-names";
import { downloadPdf } from "@/lib/pdf/download";
import { jpegBytes } from "@/lib/report-visuals";
import { track } from "@/lib/track";
import { seasonFromRef } from "@/lib/season-of";
import { GOLD_BTN, H2, type Laid, lineOf, useCardName } from "./kit";

const PARTS = ["cards", "readings", "texts", "numbers", "pieces"] as const;
type Part = (typeof PARTS)[number];
/** Her words go in the page as they are: the signs that the PDF reads as orders are taken away from the start of the lines. */
const plain = (s: string) => s.replace(/\s*\n+\s*/g, " ").replace(/[*_`[\]]/g, "").replace(/^[#@>\-\s]+/, "").trim();

export function YearBook({ year, data, app }: { year: number; data: MyYear | null; app?: boolean }) {
  const t = useTranslations("YearBook"), ta = useTranslations("AfterReading"), ts = useTranslations("SeasonSpread"), fmt = useFormatter(), locale = useLocale(), id = useId(), on = useFeature("yearBook"), { profile } = useAuth(), { arcanum, name, lang } = useCardName(), names = usePieceNames(!!data?.pieces.length);
  const [off, setOff] = useState<Set<Part>>(new Set()), [words, setWords] = useState(""), [busy, setBusy] = useState(false), [bad, setBad] = useState(false);
  const birth = (profile?.birth_date as string | null) ?? null, owner = ((profile?.full_name as string | null) ?? "").trim();
  const days = useMemo(() => {
    const m = new Map<string, { card: number; mood: number | null; note: string | null }>();
    data?.daily.forEach((d) => m.set(d.day, { card: d.card, mood: null, note: null })); data?.notes.forEach((d) => m.set(d.day, { card: d.card, mood: d.mood, note: d.note }));
    return [...m].map(([day, v]) => ({ day, ...v })).sort((a, b) => a.day.localeCompare(b.day));
  }, [data]);
  const count: Record<Part, number> = { cards: days.length, readings: (data?.readings.length ?? 0) + (data?.spreads.length ?? 0), texts: (data?.reports.length ?? 0) + (data?.paid.length ?? 0), numbers: data?.numbers.length ?? 0, pieces: data?.pieces.length ?? 0 };
  const has = PARTS.filter((p) => count[p] > 0), inside = has.filter((p) => !off.has(p)), line = lineOf(app);
  if (!on) return null;

  const make = async () => {
    if (!data || busy) return;
    setBusy(true); setBad(false); track("year.book");
    try {
      const use = new Set(inside), want = new Map<string, string>(), pic = (n: number) => { const g = arcanum(n).image, u = g ? (typeof g === "string" ? g : g.src) : null; if (!u) return ""; want.set(u, lightUrl(u, 384)); return `@img ${u}\n`; };
      const at = (iso: string) => fmt.dateTime(new Date(iso.length === 10 ? `${iso}T12:00:00` : iso), { day: "numeric", month: "long" }), list = (c: Laid[]) => c.map((x) => name(x)).join(" · "), body: string[] = [];
      if (words.trim()) body.push(`*${plain(words)}*`, "---");
      for (let mo = 0; mo < 12; mo++) {
        const key = `${year}-${String(mo + 1).padStart(2, "0")}`, here = (iso: string) => iso.startsWith(key), out: string[] = [], d = use.has("cards") ? days.filter((x) => here(x.day)) : [];
        for (const x of d.filter((z) => z.note || z.mood)) out.push(`${pic(x.card)}@k ${at(x.day)}\n@t ${name({ n: x.card })}${x.mood ? `\n@m ${t(`mood.${x.mood}` as "mood.1")}` : ""}${x.note ? `\n${plain(x.note)}` : ""}`);
        const bare = d.filter((z) => !z.note && !z.mood);
        if (bare.length) out.push(`**${t(d.length === bare.length ? "days" : "daysMore")}** ${bare.map((x) => `${Number(x.day.slice(8))} — ${name({ n: x.card })}`).join(" · ")}`);
        if (use.has("readings")) for (const r of data.readings.filter((x) => here(x.at))) out.push(`### ${plain(r.data.q ?? "") || t("reading")}`, `${at(r.at)}. ${list(r.data.cards)}`, ...(r.data.answer ? [`**${ta(r.data.answer)}.**${r.data.note ? ` ${plain(r.data.note)}` : ""}`] : []));
        if (use.has("texts")) { const s = [...data.reports.filter((x) => here(x.at)).map((x) => plain(x.title)), ...data.paid.filter((x) => here(x.at)).map(() => t("paid"))].filter(Boolean); if (s.length) out.push(`**${t("texts")}** ${s.join(" · ")}`); }
        if (out.length) { const m = fmt.dateTime(new Date(year, mo, 15), { month: "long" }); body.push(`## ${m[0]!.toUpperCase()}${m.slice(1)}`, ...out); }
      }
      if (use.has("readings") && data.spreads.length) { body.push(`## ${t("seasons")}`); for (const s of data.spreads) body.push(`**${ts(`n.${seasonFromRef(s.ref)?.n ?? 1}` as "n.1")}.** ${list(s.data.cards)}${s.data.note ? `\n\n${plain(s.data.note)}` : ""}`); }
      if (use.has("numbers") && data.numbers.length) { const m = new Map<string, number>(); data.numbers.forEach((x) => m.set(x.data.n, (m.get(x.data.n) ?? 0) + 1)); body.push(`## ${t("part.numbers")}`, [...m].sort((a, b) => b[1] - a[1]).map(([n, k]) => (k > 1 ? `**${n}** ${t("times", { n: k })}` : `**${n}**`)).join(" · ")); for (const x of data.numbers.filter((z) => z.data.note)) body.push(`${at(x.at)}. **${x.data.n}**: ${plain(x.data.note!)}`); }
      if (use.has("pieces") && data.pieces.length) { body.push(`## ${t("part.pieces")}`); for (const p of data.pieces) { if (p.img) want.set(p.img, lightUrl(p.img, 384)); body.push(`${p.img ? `@img ${p.img}\n` : ""}@t ${names?.[p.slug]?.[0] ?? p.title}\n@m ${t(p.bought ? "bought" : "loved")}`); } }
      if (birth) { const n = yearArcanum(birth, year + 1), a = arcanum(n); body.push(`## ${t("next", { year: year + 1 })}`, `${pic(n)}@t ${a.title[lang]}\n${plain(a.style[lang])}`); }
      const images = Object.fromEntries((await Promise.all([...want].map(async ([k, u]) => [k, await jpegBytes(u, 420)] as const))).filter((x): x is readonly [string, Uint8Array] => !!x[1]));
      const cards = (await Promise.all(data.top.map(async (c) => { const g = arcanum(c.n).image; const b = g ? await jpegBytes(lightUrl(typeof g === "string" ? g : g.src, 640), 640) : null; return b ? { img: b, label: arcanum(c.n).title[lang] } : null; }))).filter((x) => !!x);
      const facts = inside.map((p) => [t(`part.${p}`), fmt.number(count[p])] as [string, string]);
      await downloadPdf({ title: t("bookTitle", { year }), titleName: owner || undefined, kicker: t("title"), subtitle: "", body: body.join("\n\n"), lang: locale as "pl", footer: "House of Venus · houseofvenus.pl", file: `house-of-venus-${year}`, toc: t("toc"), hero: { facts, cards }, images, layout: { flow: "smart" } });
    } catch { setBad(true); } finally { setBusy(false); }
  };
  const best = data?.top[0], front = best?.n ?? (birth ? yearArcanum(birth, year) : 0), img = front ? arcanum(front).image : null, src = img ? (typeof img === "string" ? img : img.src) : null;
  return (
    <section id="book" className="grid items-center gap-10 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)] md:gap-14">
      {/* The book, closed: the card of the year on the cover. */}
      <div aria-hidden className="mx-auto w-[min(62vw,240px)] [perspective:1200px]">
        <div className="relative aspect-[3/4] rounded-l-[4px] rounded-r-[12px] bg-[#4A1428] text-center text-[#F3E3C6] shadow-[0_40px_60px_-30px_rgba(0,0,0,.7)] [transform:rotateY(-14deg)_rotateX(3deg)]">
          <span className="absolute inset-y-0 left-0 w-3 rounded-l-[4px] bg-black/25" /><span className="absolute inset-3 left-6 rounded-[6px] border border-[#C9A46A]/60" />
          <span className="absolute inset-x-6 top-7 left-9 font-display text-[22px] leading-tight">{owner.split(/\s+/)[0] || "House of Venus"}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src && <img src={lightUrl(src, 384)} alt="" loading="lazy" className="absolute top-[24%] left-1/2 aspect-[2/3] w-[46%] -translate-x-[42%] rounded-[6px] object-cover ring-1 ring-[#C9A46A]" />}
          <span className="absolute right-6 bottom-6 left-9 font-display text-[44px] leading-none text-[#E3C98F]">{year}</span>
        </div>
      </div>
      <div className="min-w-0">
        <h2 className={H2}>{t("title")}</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p>
        {!data ? <p role="status" className="mt-6 text-[16px] opacity-70">{t("wait")}</p> : !has.length ? <p className={cn("mt-6 max-w-2xl rounded-[18px] border p-5 text-[16px] leading-relaxed", line)}>{t("empty")}</p> : <>
          <fieldset className="mt-7">
            <legend className="text-[16px] font-medium">{t("inside")}</legend>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {has.map((p) => { const yes = !off.has(p); return (
                <label key={p} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-full border px-5 text-[15.5px] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#C9A46A]", yes ? "border-[#C9A46A] bg-[#C9A46A]/15" : cn(line, "opacity-70"))}>
                  <input type="checkbox" checked={yes} onChange={() => setOff((s) => { const n = new Set(s); if (yes) n.add(p); else n.delete(p); return n; })} className="h-4.5 w-4.5 accent-[#C9A46A]" />
                  {t(`part.${p}`)} <span className="tabular-nums opacity-65">{fmt.number(count[p])}</span>
                </label>); })}
            </div>
          </fieldset>
          <label htmlFor={id} className="mt-7 block text-[16px] font-medium">{t("words")}</label>
          <textarea id={id} rows={2} maxLength={300} value={words} onChange={(e) => setWords(e.target.value)} placeholder={t("wordsPh")} className={cn("mt-3 block w-full max-w-2xl rounded-2xl border bg-transparent p-4 text-[17px] leading-relaxed outline-none focus:border-[#C9A46A]", app ? "border-white/25" : "border-ink/25")} />
          <button type="button" disabled={busy || !inside.length} onClick={() => void make()} className={cn(GOLD_BTN, "mt-6 disabled:opacity-60")}>{busy ? t("busy") : t("make")}</button>
          {bad && <p role="alert" className="mt-3 text-[15px] text-[#C4524F]">{t("bad")}</p>}
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed opacity-70">{t("private")}</p>
        </>}
      </div>
    </section>
  );
}
