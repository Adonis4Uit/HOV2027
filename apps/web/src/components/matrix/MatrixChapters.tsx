"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { yearArcanum, type Matrix, type MatrixPointKey } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { ArcanumCard } from "./ArcanumCard";
import { useOracle } from "./OracleProvider";

type Chapter = { key: string; icon: IconName; points: MatrixPointKey[]; free?: boolean; year?: boolean };
/** The same book as in the HOV app: three chapters open to everyone, the rest belongs to the written reading. */
const CHAPTERS: Chapter[] = [
  { key: "self", icon: "account", points: ["personality", "core"], free: true },
  { key: "talents", icon: "star", points: ["talent"], free: true },
  { key: "year", icon: "sun", points: [], free: true, year: true },
  { key: "love", icon: "heart", points: ["love"] },
  { key: "money", icon: "bag", points: ["material", "money"] },
  { key: "karma", icon: "moon", points: ["karmic"] },
  { key: "family", icon: "users", points: ["fatherAncestry", "motherAncestry", "fatherKarma", "motherKarma"] },
  { key: "purpose", icon: "matrix", points: ["sky", "earth", "personal", "male", "female", "social", "spiritual"] },
];
const PURPOSE = new Set<MatrixPointKey>(["sky", "earth", "personal", "male", "female", "social", "spiritual"]);

/** The Destiny Matrix read as a book of chapters, under the diagram. Tapping a point of a chapter lights it on the diagram. */
export function MatrixChapters({ date, m, unlockAll, onSelect }: { date: string; m: Matrix; unlockAll?: boolean; onSelect?: (k: MatrixPointKey) => void }) {
  const t = useTranslations("Matrix");
  const tc = useTranslations("HovApp.matrix");
  const tr = useTranslations("Readings");
  const lang = pickLang(useLocale());
  const { arcanum } = useOracle();
  const [open, setOpen] = useState<string | null>("self");
  const [year, setYear] = useState(2026);
  useEffect(() => setYear(new Date().getFullYear()), []);
  return (
    <section className="mt-24" data-print-hide>
      <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("chapters.kicker")}</p>
      <h2 className="mt-3 max-w-2xl font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[0.98]">{t("chapters.title")}</h2>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{t("chapters.lead")}</p>
      <ol className="mt-10 grid gap-3 lg:grid-cols-2">
        {CHAPTERS.map((c, i) => {
          const isOpen = open === c.key, isLocked = !c.free && !unlockAll;
          const nums = c.year ? [yearArcanum(date, year), yearArcanum(date, year + 1)] : c.points.map((k) => m[k]);
          return (
            <li key={c.key} className={cn("overflow-hidden rounded-3xl border transition-colors duration-300", isOpen ? "border-gold/70 lg:col-span-2" : "border-hairline")} data-reveal="rise" style={{ ["--rd" as string]: `${i * 50}ms` }}>
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.key)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-3 p-5 text-left sm:flex-nowrap sm:gap-4">
                <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full border", isLocked ? "border-hairline text-muted" : "border-gold text-gold")}><Icon name={isLocked ? "lock" : c.icon} className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] tracking-[0.10em] text-muted uppercase sm:tracking-[0.24em]">{tc("chapter", { n: i + 1 })}{c.free ? ` · ${tc("free")}` : ""}</span>
                  <span className="block font-display text-2xl leading-tight">{tc(`ch.${c.key}.title`)}</span>
                  <span className="mt-0.5 hidden text-xs leading-snug text-muted sm:block">{tc(`ch.${c.key}.lead`)}</span>
                </span>
                <span className="flex shrink-0 -space-x-1.5">
                  {nums.slice(0, 3).map((n, j) => <span key={j} className={cn("flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-bg font-mono text-xs", isLocked && "blur-[5px] select-none")}>{n}</span>)}
                </span>
                <Icon name="arrow" className={cn("h-4 w-4 shrink-0 transition-transform duration-300", isOpen ? "-rotate-90" : "rotate-90")} />
                <span className="w-full text-xs leading-snug text-muted sm:hidden">{tc(`ch.${c.key}.lead`)}</span>
              </button>
              {isOpen && (
                <div className="animate-[hov-fade-in_.4s_both] px-5 pb-6">
                  {isLocked ? (
                    <div className="rounded-2xl border border-gold/50 bg-gold/5 p-6">
                      <p className="font-display text-2xl leading-tight">{t("chapters.lockedTitle")}</p>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{t("chapters.lockedText")}</p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Link href="/readings?kind=matrix#reading-matrix" className="inline-flex h-11 items-center gap-2 bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum">{t("chapters.reading")} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>
                        <Link href="/hovapp/oracle" className="inline-flex h-11 items-center gap-2 border border-ink px-6 text-[11px] tracking-[0.22em] uppercase hover:bg-ink hover:text-bg">{t("chapters.app")}</Link>
                      </div>
                    </div>
                  ) : (
                    <ul className="grid gap-6 md:grid-cols-2">
                      {(c.year ? [year, year + 1].map((y) => ({ id: String(y), label: String(y), text: "", n: yearArcanum(date, y), k: null as MatrixPointKey | null }))
                        : c.points.map((k) => ({ id: k, label: PURPOSE.has(k) ? tr(`purposes.${k}.title`) : t(`points.${k}.title`), text: PURPOSE.has(k) ? tr(`purposes.${k}.text`) : t(`points.${k}.text`), n: m[k], k: PURPOSE.has(k) ? null : k }))
                      ).map((p) => {
                        const a = arcanum(p.n);
                        return (
                          <li key={p.id} className="grid grid-cols-[6rem_1fr] gap-5">
                            <button type="button" disabled={!p.k || !onSelect} onClick={() => p.k && onSelect?.(p.k)} className="self-start text-left disabled:cursor-default" aria-label={p.label}><ArcanumCard a={a} lang={lang} className="w-24" sizes="100px" /></button>
                            <div className="min-w-0">
                              <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{p.label}</p>
                              <p className="mt-1 font-display text-2xl leading-none">{a.numeral} · {a.title[lang]}</p>
                              {p.text && <p className="mt-2 text-sm leading-relaxed text-muted">{p.text}</p>}
                              <p className="mt-3 font-display text-lg leading-snug">{a.style[lang]}</p>
                              <p className="mt-2 text-xs text-muted"><span className="tracking-[0.2em] uppercase">{t("shadow")}</span> · {a.shadow[lang]}</p>
                              <p className="mt-3 flex flex-wrap items-center gap-1.5">
                                {a.palette.map((col) => <span key={col} className="h-5 w-5 rounded-full ring-1 ring-hairline" style={{ background: col }} />)}
                                {a.keywords[lang].slice(0, 3).map((w) => <span key={w} className="border border-hairline px-2 py-0.5 text-[11px] tracking-[0.08em] uppercase">{w}</span>)}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
