"use client";
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { useOracle } from "@/components/matrix/OracleProvider";
import { KeepReading } from "@/components/mine/KeepReading";
import { cn } from "@/lib/cn";
import { isClassic } from "@/lib/decks";
import { minorClassic, RANKS, SUITS } from "@/lib/minor";
import { useFeature } from "@/components/ui/SiteUi";
import { pickLang, type Arcanum } from "@/lib/tarot";

/** The classic ten-card Celtic cross with the 22 arcana, read for the wardrobe. Draws are kept in a diary (this browser). */
const DIARY = "hov.tarot.diary";
/** Name, picture, three words, style, shadow, 1 when the picture is the house's own. */
type Minor = [string, string, string[], string, string, 0 | 1];
type Draw = { at: number; q: string; cards: { n: number; rev: boolean }[] };
// Where each position sits: the cross (3×3) and the staff (column 4, from the bottom up).
const SPOT: { col: number; row: number }[] = [
  { col: 2, row: 2 }, { col: 2, row: 2 }, { col: 2, row: 3 }, { col: 1, row: 2 }, { col: 2, row: 1 }, { col: 3, row: 2 },
  { col: 4, row: 4 }, { col: 4, row: 3 }, { col: 4, row: 2 }, { col: 4, row: 1 },
];

/** 1–22 the major arcana, 23–78 the minor ones (cups, wands, pentacles, swords). */
function deal(size: number): Draw["cards"] {
  const pool = Array.from({ length: size }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j]!, pool[i]!]; }
  return pool.slice(0, 10).map((n) => ({ n, rev: Math.random() < 0.25 }));
}

export function CelticCross() {
  const t = useTranslations("CelticCross");
  const { arcanum: major, deck } = useOracle(), rws = isClassic(deck);
  const t78 = useTranslations("Cross78");
  const on78 = useFeature("cross78");
  const [size, setSize] = useState<22 | 78>(22);
  const [minor, setMinor] = useState<Minor[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const locale = useLocale();
  const lang = pickLang(locale);
  const [q, setQ] = useState("");
  const [cur, setCur] = useState<Draw | null>(null);
  const [shown, setShown] = useState(0);
  const [sel, setSel] = useState(0);
  const [diary, setDiary] = useState<Draw[]>([]);
  const load = async () => {
    if (minor) return minor;
    try { const r = await fetch(`/api/minor?l=${lang}`); if (!r.ok) return null; const d = (await r.json()) as Minor[]; setMinor(d); return d; } catch { return null; }
  };
  const same = (x: string) => ({ pl: x, en: x, it: x });
  const arcanum = (n: number): Arcanum => {
    if (n <= 22) return major(n);
    const i = n - 23, m = minor?.[i], pic = m && rws ? minorClassic(SUITS[Math.floor(i / 14)]!, RANKS[i % 14]!, true) : m?.[1] ?? "";
    return { n, numeral: "", image: pic, name: same(m?.[0] ?? "…"), title: same(m?.[0] ?? "…"), full: same(m?.[0] ?? "…"), style: same(m?.[3] ?? ""), shadow: same(m?.[4] ?? ""), keywords: { pl: [], en: [], it: [], [lang]: m?.[2] ?? [] } as unknown as Arcanum["keywords"], palette: ["#6E2340", "#C6A15B", "#F3ECE0"] };
  };
  const label = (a: Arcanum) => (a.numeral ? `${a.numeral} · ${a.full[lang]}` : a.full[lang]);
  const old = (n: number) => n > 22 && (rws || !minor?.[n - 23]?.[5]);
  const pos = t.raw("pos") as { name: string; hint: string }[];

  // An old spread with minor arcana needs their texts too.
  const needs = [...(cur?.cards ?? []), ...diary.flatMap((d) => d.cards)].some((x) => x.n > 22);
  useEffect(() => { if (needs) void load(); }, [needs, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { setDiary(JSON.parse(localStorage.getItem(DIARY) ?? "[]")); } catch { /* storage blocked */ } }, []);
  useEffect(() => {
    if (!cur || shown >= 10) return;
    const id = setTimeout(() => setShown((s) => s + 1), 220);
    return () => clearTimeout(id);
  }, [cur, shown]);

  const save = (next: Draw[]) => { setDiary(next); try { localStorage.setItem(DIARY, JSON.stringify(next)); } catch { /* storage blocked */ } };
  const lay = async () => {
    setFail(false);
    if (size === 78) { setBusy(true); const m = await load(); setBusy(false); if (!m) return setFail(true); }
    const d = { at: Date.now(), q: q.trim(), cards: deal(size) };
    setCur(d); setShown(0); setSel(0);
    save([d, ...diary].slice(0, 30));
  };
  const text = (c: { n: number; rev: boolean }) => { const a = arcanum(c.n); return c.rev ? a.shadow[lang] : a.style[lang]; };
  const pdf = async (d: Draw) => {
    const { downloadPdf } = await import("@/lib/pdf/download");
    const body = [
      d.q ? `> ${d.q}` : "",
      ...d.cards.map((c, i) => { const a = arcanum(c.n); return `### ${i + 1}. ${pos[i]?.name ?? ""} — ${label(a)}${c.rev ? ` (${t("reversed")})` : ""}\n\n${pos[i]?.hint ?? ""}\n\n${text(c)}\n\n${a.keywords[lang].join(" · ")}`; }),
      "---",
      t("disclaimer"),
    ].filter(Boolean).join("\n\n");
    await downloadPdf({ title: t("title"), kicker: "House of Venus · Tarot", subtitle: new Date(d.at).toLocaleString(locale, { dateStyle: "long", timeStyle: "short" }), body, lang, footer: "House of Venus · houseofvenus.pl", file: `house-of-venus-celtic-cross-${new Date(d.at).toISOString().slice(0, 10)}` });
  };

  const c = cur?.cards[sel];
  const a = c ? arcanum(c.n) : null;
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void lay(); }} className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={160} placeholder={t("ph")} className="h-12 flex-1 border-b border-hairline bg-transparent text-[15px] placeholder:text-muted focus:border-gold focus:outline-none" />
        <button type="submit" className="h-12 bg-ink px-7 text-[11px] tracking-[0.24em] text-bg uppercase transition hover:bg-plum">{busy ? t78("wait") : cur ? t("again") : t("lay")}</button>
      </form>
      {on78 && <div role="group" aria-label={t78("which")} className="mt-4 flex flex-wrap gap-2">{([22, 78] as const).map((k) => <button key={k} type="button" aria-pressed={k === size} onClick={() => { setSize(k); setFail(false); if (k === 78) void load(); }} className={cn("min-h-11 rounded-full border px-5 text-[14px] transition-colors", k === size ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{t78(k === 22 ? "major" : "all")}</button>)}</div>}
      {fail && <p role="alert" className="mt-3 text-[14px]">{t78("fail")}</p>}

      {cur && (
        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,560px)_1fr]">
          <div className="grid grid-cols-4 grid-rows-4 gap-2 sm:gap-3" style={{ gridTemplateRows: "repeat(4, auto)" }}>
            {cur.cards.map((x, i) => {
              const s = SPOT[i]!;
              const ar = arcanum(x.n);
              return (
                <button key={i} type="button" onClick={() => setSel(i)} aria-label={`${i + 1}. ${pos[i]?.name} · ${ar.full[lang]}`}
                  className={cn("relative self-center justify-self-center transition-all duration-500", i < shown ? "opacity-100" : "translate-y-3 opacity-0", i === 1 ? "z-10 w-[62%] rotate-90" : "w-full", sel === i && "drop-shadow-[0_0_14px_rgba(201,164,106,0.55)]")}
                  style={{ gridColumn: s.col, gridRow: s.row }}>
                  <span className={cn("block", x.rev && "[&>div]:rotate-180")}><ArcanumCard a={ar} lang={lang} sizes="140px" contain={old(x.n)} /></span>
                  <span className={cn("absolute -top-2 -left-2 flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px]", sel === i ? "bg-gold text-[#17151A]" : "bg-ink text-bg")}>{i + 1}</span>
                </button>
              );
            })}
          </div>
          <div className="lg:sticky lg:top-32">
            {cur.q && <p className="mb-4 font-display text-xl italic">“{cur.q}”</p>}
            {a && c && (
              <div key={sel} className="animate-[hov-fade-in_.4s_both] border border-hairline p-6">
                <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{sel + 1} · {pos[sel]?.name}</p>
                <p className="mt-1 text-sm text-muted">{pos[sel]?.hint}</p>
                <h3 className="mt-4 font-display text-3xl">{label(a)}{c.rev && <span className="ml-2 text-base text-muted italic">({t("reversed")})</span>}</h3>
                <p className="mt-3 text-[15px] leading-relaxed">{text(c)}</p>
                <p className="mt-3 text-xs tracking-[0.12em] text-muted uppercase">{a.keywords[lang].join(" · ")}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setSel((sel + 9) % 10)} className="inline-flex h-10 items-center gap-2 border border-hairline px-4 text-[11px] tracking-[0.2em] uppercase hover:border-gold"><Icon name="arrow" className="h-3.5 w-3.5 rotate-180" />{t("prev")}</button>
                  <button type="button" onClick={() => setSel((sel + 1) % 10)} className="inline-flex h-10 items-center gap-2 border border-hairline px-4 text-[11px] tracking-[0.2em] uppercase hover:border-gold">{t("next")}<Icon name="arrow" className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => void pdf(cur)} className="inline-flex h-10 items-center gap-2 border border-ink px-4 text-[11px] tracking-[0.2em] uppercase hover:bg-ink hover:text-bg"><Icon name="upload" className="h-3.5 w-3.5 rotate-180" />PDF</button>
                </div>
              </div>
            )}
            <p className="mt-4 text-xs leading-relaxed text-muted">{t("disclaimer")}</p>
          </div>
        </div>
      )}

      {cur && shown >= 10 && <KeepReading key={cur.at} className="mt-10" kind="cross" question={cur.q} cards={cur.cards} pos={pos.map((p) => p.name)} />}

      {diary.length > 0 && (
        <details className="group mt-14 border-t border-hairline pt-6">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[11px] tracking-[0.24em] uppercase">
            {t("diary")} · {diary.length}
            <span aria-hidden className="text-gold transition-transform group-open:rotate-45">＋</span>
          </summary>
          <p className="mt-3 text-xs text-muted">{t("diaryNote")}</p>
          <ul className="mt-4 divide-y divide-hairline">
            {diary.map((d) => (
              <li key={d.at} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <button type="button" onClick={() => { setCur(d); setShown(10); setSel(0); }} className="min-w-0 flex-1 text-left hover:text-gold">
                  <span className="font-mono text-xs text-muted">{new Date(d.at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}</span>{" "}
                  {d.q ? `“${d.q.slice(0, 60)}”` : t("noQ")} · <span className="text-muted"><CardName t={arcanum(d.cards[0]!.n).full[lang]} /> / <CardName t={arcanum(d.cards[9]!.n).full[lang]} /></span>
                </button>
                <span className="flex gap-3">
                  <button type="button" onClick={() => void pdf(d)} className="text-xs text-muted underline-offset-4 hover:text-ink hover:underline">PDF</button>
                  <button type="button" onClick={() => save(diary.filter((x) => x.at !== d.at))} className="text-xs text-muted underline-offset-4 hover:text-ink hover:underline">{t("del")}</button>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => save([])} className="mt-3 text-xs text-muted underline-offset-4 hover:text-ink hover:underline">{t("clear")}</button>
        </details>
      )}
    </div>
  );
}
